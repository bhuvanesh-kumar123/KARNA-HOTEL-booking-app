'use strict';

/**
 * Lightweight MySQL document mapper.
 *
 * The controllers/services were written against Mongoose. Rather than rewriting
 * every business rule, this module implements the small, well-defined slice of
 * the Mongoose API that the application actually uses, backed by parameterised
 * MySQL queries. Every value is stored in MySQL; no MongoDB driver is loaded.
 */

const crypto = require('crypto');
const { getPool } = require('../config/db');

const SQL_CMP = { $lt: '<', $lte: '<=', $gt: '>', $gte: '>=', $eq: '=' };
const RESERVED_KEYS = new Set(['__v']);

const newId = () => crypto.randomBytes(12).toString('hex');

// Models register themselves here when they are defined. References are
// resolved lazily so model files never need to import each other directly.
const registry = Object.create(null);

const resolveModel = (name) => {
  if (registry[name]) return registry[name];
  // Fall back to a lazy require (covers unusual module load orders).
  // eslint-disable-next-line global-require, import/no-dynamic-require
  return require('../models/' + name);
};

const clonePlain = (value) => {
  if (value === null || value === undefined) return value;
  if (value instanceof Date) return new Date(value.getTime());
  if (value instanceof Document) return value._id;
  if (Array.isArray(value)) return value.map(clonePlain);
  if (typeof value === 'object') {
    const out = {};
    for (const [key, val] of Object.entries(value)) out[key] = clonePlain(val);
    return out;
  }
  return value;
};

// A stable representation used for change detection (Dates -> ISO strings,
// Documents -> their id, object keys sorted).
const normalize = (value) => {
  if (value === undefined) return null;
  if (value instanceof Date) return value.toISOString();
  if (value instanceof Document) return value._id;
  if (Array.isArray(value)) return value.map(normalize);
  if (value && typeof value === 'object') {
    const out = {};
    for (const key of Object.keys(value).sort()) out[key] = normalize(value[key]);
    return out;
  }
  return value;
};

const stable = (value) => JSON.stringify(normalize(value));
const equalish = (a, b) => stable(a) === stable(b);

const serializeValue = (value, nested) => {
  if (value === null || value === undefined) return value;
  if (value instanceof Document) return nested ? value.toObject() : value.toJSON();
  if (value instanceof Date) return value;
  if (Array.isArray(value)) return value.map((item) => serializeValue(item, nested));
  if (typeof value === 'object') {
    const out = {};
    for (const [key, val] of Object.entries(value)) out[key] = serializeValue(val, nested);
    return out;
  }
  return value;
};

const validationError = (errors) => {
  const err = new Error('Validation failed');
  err.name = 'ValidationError';
  err.errors = errors;
  return err;
};

class Document {
  constructor(model, data, options = {}) {
    this._model = model;
    this._isNew = Boolean(options.isNew);
    this._data = data || {};
    this._original = this._isNew ? null : model.snapshot(this._data);
    this._populated = Object.create(null);

    for (const field of model.fieldNames) {
      if (field === '_id') continue;
      Object.defineProperty(this, field, {
        enumerable: true,
        configurable: true,
        get: () => this._data[field],
        set: (value) => {
          this._data[field] = value;
          delete this._populated[field];
        },
      });
    }
    Object.defineProperty(this, '_id', {
      enumerable: true,
      configurable: true,
      get: () => this._data._id,
    });

    for (const [name, fn] of Object.entries(model.methods)) {
      if (!(name in this)) this[name] = fn;
    }
  }

  _changed(field) {
    if (this._isNew) return true;
    const current = this._model.toStorageField(field, this._data[field]);
    const previous = this._original && field in this._original ? this._original[field] : null;
    return !equalish(current, previous);
  }

  _getPopulated(field) {
    return field in this._populated ? this._populated[field] : undefined;
  }

  toJSON() {
    return this._model.serialize(this, false);
  }

  toObject() {
    return this._model.serialize(this, true);
  }

  toString() {
    return String(this._id);
  }

  async save() {
    const model = this._model;
    model.validateData(this._data, { partial: !this._isNew });
    if (model.beforeSave) await model.beforeSave(this);

    if (this._isNew) {
      if (!this._data._id) this._data._id = newId();
      if (model.timestamps) {
        if (!this._data.createdAt) this._data.createdAt = new Date();
        if (!this._data.updatedAt) this._data.updatedAt = this._data.createdAt;
      }
      const columns = [];
      const placeholders = [];
      const values = [];
      for (const field of model.fieldNames) {
        const def = model.fields[field];
        columns.push('`' + def.column + '`');
        placeholders.push('?');
        values.push(model.toStorageField(field, this._data[field]));
      }
      await getPool().query(
        'INSERT INTO `' + model.table + '` (' + columns.join(',') + ') VALUES (' + placeholders.join(',') + ')',
        values
      );
      this._isNew = false;
      this._original = model.snapshot(this._data);
      return this;
    }

    if (model.timestamps) this._data.updatedAt = new Date();

    const assignments = [];
    const values = [];
    for (const field of model.fieldNames) {
      if (field === '_id') continue;
      if (!this._changed(field)) continue;
      assignments.push('`' + model.fields[field].column + '` = ?');
      values.push(model.toStorageField(field, this._data[field]));
    }
    if (assignments.length) {
      values.push(this._data._id);
      await getPool().query(
        'UPDATE `' + model.table + '` SET ' + assignments.join(', ') + ' WHERE `id` = ?',
        values
      );
    }
    this._original = model.snapshot(this._data);
    return this;
  }

  async populate(path, select) {
    const parts = path.split('.');
    const def = this._model.fields[parts[0]];

    if (parts.length === 1) {
      if (!def || !def.ref) return this;
      const current = this._data[parts[0]];
      if (current === null || current === undefined || current === '') {
        this._data[parts[0]] = null;
        return this;
      }
      if (current instanceof Document) return this;
      const Related = resolveModel(def.ref);
      let query = Related.findById(current);
      if (select) query = query.select(select);
      this._data[parts[0]] = await query;
      return this;
    }

    // Nested JSON arrays, e.g. cart "items.product".
    const nestedDef = def && def.nested ? def.nested[parts[1]] : null;
    if (!nestedDef || !nestedDef.ref) return this;
    const array = this._data[parts[0]];
    if (!Array.isArray(array) || array.length === 0) return this;

    const ids = [
      ...new Set(
        array
          .map((item) => {
            const raw = item && item[parts[1]];
            return raw instanceof Document ? raw._id : raw;
          })
          .filter(Boolean)
          .map(String)
      ),
    ];
    if (!ids.length) return this;

    const Related = resolveModel(nestedDef.ref);
    let query = Related.find({ _id: { $in: ids } });
    if (select) query = query.select(select);
    const docs = await query;
    const byId = new Map(docs.map((doc) => [doc._id, doc]));

    for (const item of array) {
      if (!item) continue;
      const raw = item[parts[1]];
      if (raw === null || raw === undefined) {
        item[parts[1]] = null;
        continue;
      }
      const id = raw instanceof Document ? raw._id : String(raw);
      item[parts[1]] = byId.get(id) || null;
    }
    return this;
  }
}

// ---------------------------------------------------------------------------
// Query building
// ---------------------------------------------------------------------------

const toParam = (def, value) => {
  if (value === undefined) return null;
  if (value instanceof Document) value = value._id;
  if (value === null) return null;
  if (def.type === 'boolean') return value ? 1 : 0;
  if (def.type === 'number') return Number(value);
  if (def.type === 'date') return value instanceof Date ? value : new Date(value);
  if (def.type === 'json') return typeof value === 'string' ? value : JSON.stringify(clonePlain(value));
  if (def.type === 'id') return String(value);
  return String(value);
};

const isOperatorObject = (value) =>
  value &&
  typeof value === 'object' &&
  !Array.isArray(value) &&
  !(value instanceof Date) &&
  !(value instanceof Document) &&
  Object.keys(value).some((key) => key.startsWith('$'));

const fieldCondition = (model, field, value, params) => {
  const def = model.fields[field];
  const col = '`' + def.column + '`';

  if (value instanceof Document) value = value._id;

  if (value === null) return col + ' IS NULL';

  if (value instanceof RegExp) {
    const source = value.ignoreCase ? value.source.toLowerCase() : value.source;
    params.push(source);
    return value.ignoreCase ? 'LOWER(' + col + ') REGEXP ?' : col + ' REGEXP ?';
  }

  if (isOperatorObject(value)) {
    const parts = [];
    for (const [op, operand] of Object.entries(value)) {
      if (op === '$ne') {
        if (operand === null) parts.push(col + ' IS NOT NULL');
        else {
          parts.push(col + ' <> ?');
          params.push(toParam(def, operand));
        }
      } else if (op === '$in' || op === '$nin') {
        const list = Array.isArray(operand) ? operand : [];
        if (list.length === 0) {
          parts.push(op === '$in' ? '0=1' : '1=1');
        } else {
          parts.push(col + (op === '$in' ? ' IN (' : ' NOT IN (') + list.map(() => '?').join(',') + ')');
          for (const item of list) params.push(toParam(def, item));
        }
      } else if (op === '$gt' || op === '$gte' || op === '$lt' || op === '$lte') {
        const sqlOp = { $gt: '>', $gte: '>=', $lt: '<', $lte: '<=' }[op];
        parts.push(col + ' ' + sqlOp + ' ?');
        params.push(toParam(def, operand));
      } else if (op === '$regex') {
        const source = operand instanceof RegExp ? operand.source : String(operand);
        const caseInsensitive =
          (operand instanceof RegExp && operand.ignoreCase) ||
          (value.$options && String(value.$options).includes('i'));
        params.push(caseInsensitive ? source.toLowerCase() : source);
        parts.push(caseInsensitive ? 'LOWER(' + col + ') REGEXP ?' : col + ' REGEXP ?');
      } else if (op === '$options') {
        // handled together with $regex
      } else if (op === '$exists') {
        parts.push(operand ? col + ' IS NOT NULL' : col + ' IS NULL');
      }
    }
    return parts.length ? parts.join(' AND ') : '1=1';
  }

  if (Array.isArray(value)) {
    if (value.length === 0) return '1=1';
    if (def.type === 'json') {
      params.push(JSON.stringify(clonePlain(value)));
      return col + ' = ?';
    }
    return col + ' IN (' + value.map(() => '?').join(',') + ')';
  }

  params.push(toParam(def, value));
  return col + ' = ?';
};

const exprOperand = (model, operand, params) => {
  if (typeof operand === 'string' && operand.startsWith('$')) {
    const field = operand.slice(1);
    const def = model.fields[field];
    if (!def) throw new Error('Unknown field in $expr: ' + field);
    return '`' + def.column + '`';
  }
  params.push(operand instanceof Document ? operand._id : operand);
  return '?';
};

const buildExpr = (model, expr, params) => {
  const entry = Object.entries(expr || {})[0];
  if (!entry) return '1=1';
  const [op, operands] = entry;
  const sqlOp = SQL_CMP[op];
  if (!sqlOp || !Array.isArray(operands) || operands.length < 2) {
    throw new Error('Unsupported $expr operator: ' + op);
  }
  return (
    exprOperand(model, operands[0], params) + ' ' + sqlOp + ' ' + exprOperand(model, operands[1], params)
  );
};

const buildText = (model, spec, params) => {
  const term = String((spec && spec.$search) || '').toLowerCase();
  const fields = model.textSearch && model.textSearch.length ? model.textSearch : ['name'];
  const clauses = fields.map((field) => {
    const def = model.fields[field];
    if (!def) return null;
    params.push('%' + term + '%');
    return 'LOWER(`' + def.column + '`) LIKE ?';
  });
  const cleaned = clauses.filter(Boolean);
  return cleaned.length ? '(' + cleaned.join(' OR ') + ')' : '1=1';
};

const buildNested = (model, path, value, params) => {
  const [root, ...rest] = path.split('.');
  const def = model.fields[root];
  if (!def || def.type !== 'json') return '1=1';
  const lookup = value instanceof Document ? value._id : String(value);
  params.push(lookup);
  return (
    'JSON_SEARCH(`' + def.column + "`, 'one', ?, NULL, '$[*]." + rest.join('.') + "') IS NOT NULL"
  );
};

const buildFilter = (model, filter, params) => {
  if (!filter) return '';
  const clauses = [];

  for (const [key, value] of Object.entries(filter)) {
    if (key === '$or' || key === '$and') {
      const list = Array.isArray(value) ? value : [];
      const joiner = key === '$or' ? ' OR ' : ' AND ';
      const subs = list.map((sub) => buildFilter(model, sub, params)).filter(Boolean);
      clauses.push('(' + (subs.length ? subs.join(joiner) : key === '$or' ? '0=1' : '1=1') + ')');
    } else if (key === '$expr') {
      clauses.push(buildExpr(model, value, params));
    } else if (key === '$text') {
      clauses.push(buildText(model, value, params));
    } else if (key.includes('.')) {
      clauses.push(buildNested(model, key, value, params));
    } else if (model.fields[key]) {
      clauses.push(fieldCondition(model, key, value, params));
    }
  }

  return clauses.join(' AND ');
};

const buildWhere = (model, filter) => {
  const params = [];
  const sql = buildFilter(model, filter, params);
  return { sql, params };
};

const buildOrder = (model, spec) => {
  if (!spec) return '';
  let entries;
  if (typeof spec === 'string') {
    entries = spec
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .map((token) => (token[0] === '-' ? [token.slice(1), -1] : [token, 1]));
  } else {
    entries = Object.entries(spec);
  }
  const parts = [];
  for (const [field, direction] of entries) {
    const def = model.fields[field];
    if (!def) continue;
    parts.push('`' + def.column + '` ' + (Number(direction) < 0 ? 'DESC' : 'ASC'));
  }
  return parts.join(', ');
};

const makeProjection = (model, select) => {
  if (!select) {
    return (data) => {
      const out = {};
      for (const [field, value] of Object.entries(data)) {
        if (field !== '_id' && model.hiddenFields.has(field)) continue;
        out[field] = value;
      }
      return out;
    };
  }

  const include = new Set();
  const exclude = new Set();
  for (const token of String(select).split(/\s+/).filter(Boolean)) {
    if (token[0] === '+') include.add(token.slice(1));
    else if (token[0] === '-') exclude.add(token.slice(1));
    else include.add(token);
  }
  const hasPositive = [...include].some((field) => !model.hiddenFields.has(field));

  return (data) => {
    const out = {};
    for (const [field, value] of Object.entries(data)) {
      if (field === '_id') {
        if (!exclude.has('_id')) out._id = value;
        continue;
      }
      const hidden = model.hiddenFields.has(field);
      if (hasPositive) {
        if (!include.has(field)) continue;
      } else {
        if (hidden && !include.has(field)) continue;
        if (exclude.has(field)) continue;
      }
      out[field] = value;
    }
    return out;
  };
};

class Query {
  constructor(model, filter, options = {}) {
    this._model = model;
    this._filter = filter || {};
    this._single = Boolean(options.single);
    this._sort = null;
    this._skip = 0;
    this._limit = this._single ? 1 : null;
    this._select = null;
    this._populates = [];
  }

  sort(spec) {
    this._sort = spec;
    return this;
  }

  skip(count) {
    this._skip = Math.max(0, Number(count) || 0);
    return this;
  }

  limit(count) {
    this._limit = Math.max(0, Number(count) || 0);
    return this;
  }

  select(spec) {
    this._select = spec;
    return this;
  }

  populate(path, select) {
    this._populates.push({ path, select });
    return this;
  }

  async exec() {
    const model = this._model;
    const where = buildWhere(model, this._filter);
    let sql = 'SELECT * FROM `' + model.table + '`';
    if (where.sql) sql += ' WHERE ' + where.sql;
    const order = buildOrder(model, this._sort);
    if (order) sql += ' ORDER BY ' + order;
    if (this._limit !== null) sql += ' LIMIT ' + Math.max(0, Math.floor(this._limit));
    if (this._skip) {
      if (this._limit === null) sql += ' LIMIT 18446744073709551615';
      sql += ' OFFSET ' + Math.max(0, Math.floor(this._skip));
    }

    const [rows] = await getPool().query(sql, where.params);
    const project = makeProjection(model, this._select);
    const docs = rows.map((row) => new Document(model, project(model.rowToData(row)), { isNew: false }));

    for (const item of this._populates) {
      for (const doc of docs) {
        await doc.populate(item.path, item.select);
      }
    }

    return this._single ? docs[0] || null : docs;
  }

  then(resolve, reject) {
    return this.exec().then(resolve, reject);
  }

  catch(reject) {
    return this.exec().catch(reject);
  }

  finally(callback) {
    return this.exec().finally(callback);
  }
}

const splitUpdate = (update) => {
  const parts = { set: {}, inc: {}, setOnInsert: {}, unset: {} };
  const source = update || {};
  const hasOperators = Object.keys(source).some((key) => key.startsWith('$'));
  if (!hasOperators) {
    parts.set = { ...source };
  } else {
    parts.set = { ...(source.$set || {}) };
    parts.inc = { ...(source.$inc || {}) };
    parts.setOnInsert = { ...(source.$setOnInsert || {}) };
    parts.unset = { ...(source.$unset || {}) };
  }
  return parts;
};

const buildAssignments = (model, parts, params, { forInsert = false } = {}) => {
  const assignments = [];
  const source = forInsert ? { ...parts.setOnInsert, ...parts.set } : parts.set;

  for (const [field, value] of Object.entries(source)) {
    const def = model.fields[field];
    if (!def || field === '_id') continue;
    assignments.push('`' + def.column + '` = ?');
    params.push(toParam(def, value));
  }
  if (!forInsert) {
    for (const [field, value] of Object.entries(parts.inc)) {
      const def = model.fields[field];
      if (!def || field === '_id') continue;
      assignments.push('`' + def.column + '` = `' + def.column + '` + ?');
      params.push(Number(value) || 0);
    }
    for (const field of Object.keys(parts.unset)) {
      const def = model.fields[field];
      if (!def || field === '_id') continue;
      assignments.push('`' + def.column + '` = NULL');
    }
  }
  return assignments;
};

const applyUpdate = async (model, filter, parts) => {
  const params = [];
  const assignments = buildAssignments(model, parts, params);
  if (!assignments.length) return { acknowledged: true, matchedCount: 0, modifiedCount: 0 };
  if (model.timestamps && !Object.prototype.hasOwnProperty.call(parts.set, 'updatedAt')) {
    assignments.push('`updated_at` = ?');
    params.push(new Date());
  }
  const where = buildWhere(model, filter);
  params.push(...where.params);
  const [result] = await getPool().query(
    'UPDATE `' + model.table + '` SET ' + assignments.join(', ') + ' WHERE ' + (where.sql || '1=1'),
    params
  );
  return {
    acknowledged: true,
    matchedCount: result.affectedRows,
    modifiedCount: result.changedRows,
  };
};

const equalityFilterFields = (filter) => {
  const data = {};
  for (const [key, value] of Object.entries(filter || {})) {
    if (key.startsWith('$') || key.includes('.')) continue;
    if (value instanceof Date || value instanceof Document) {
      data[key] = value instanceof Document ? value._id : value;
    } else if (value === null || typeof value !== 'object') {
      data[key] = value;
    }
  }
  return data;
};

// ---------------------------------------------------------------------------
// Aggregation: rows are read from MySQL and the pipeline is evaluated in JS.
// This keeps the (small) analytics/reporting pipelines in the document shape
// the controllers expect without reproducing MongoDB's aggregation in SQL.
// ---------------------------------------------------------------------------

const pathValue = (source, path) =>
  String(path)
    .split('.')
    .reduce((value, key) => (value === null || value === undefined ? value : value[key]), source);

const pad2 = (value) => String(value).padStart(2, '0');

const formatDate = (value, format) => {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  const map = {
    '%Y': String(date.getFullYear()),
    '%m': pad2(date.getMonth() + 1),
    '%d': pad2(date.getDate()),
    '%H': pad2(date.getHours()),
    '%M': pad2(date.getMinutes()),
    '%S': pad2(date.getSeconds()),
  };
  return String(format).replace(/%[YmdHMS]/g, (token) => map[token] || token);
};

const evalExpr = (expr, doc) => {
  if (typeof expr === 'string' && expr.startsWith('$')) return pathValue(doc, expr.slice(1));
  if (expr === null || typeof expr !== 'object') return expr;
  if (Array.isArray(expr)) return expr.map((item) => evalExpr(item, doc));
  if (expr.$literal !== undefined) return expr.$literal;
  if (expr.$dateToString) {
    const spec = expr.$dateToString;
    return formatDate(evalExpr(spec.date, doc), spec.format || '%Y-%m-%d');
  }
  if (expr.$multiply) {
    return expr.$multiply.reduce((product, item) => product * Number(evalExpr(item, doc) || 0), 1);
  }
  if (expr.$add) {
    return expr.$add.reduce((sum, item) => sum + Number(evalExpr(item, doc) || 0), 0);
  }
  if (expr.$subtract) {
    return expr.$subtract.reduce((diff, item) => diff - Number(evalExpr(item, doc) || 0));
  }
  return expr;
};

const matchValue = (actual, expected) => {
  if (expected instanceof RegExp) return expected.test(String(actual));
  if (
    expected &&
    typeof expected === 'object' &&
    !Array.isArray(expected) &&
    Object.keys(expected).some((key) => key.startsWith('$'))
  ) {
    for (const [op, operand] of Object.entries(expected)) {
      if (op === '$ne' && equalish(actual, operand)) return false;
      if (op === '$in' && !(Array.isArray(operand) ? operand : []).some((item) => equalish(actual, item))) return false;
      if (op === '$nin' && (Array.isArray(operand) ? operand : []).some((item) => equalish(actual, item))) return false;
      if (op === '$gt' && !(actual > operand)) return false;
      if (op === '$gte' && !(actual >= operand)) return false;
      if (op === '$lt' && !(actual < operand)) return false;
      if (op === '$lte' && !(actual <= operand)) return false;
      if (op === '$exists' && (actual !== undefined && actual !== null) !== Boolean(operand)) return false;
      if (op === '$regex') {
        const regex =
          operand instanceof RegExp
            ? operand
            : new RegExp(String(operand), String(expected.$options || '').replace(/[^gimsuy]/g, ''));
        if (!regex.test(String(actual))) return false;
      }
    }
    return true;
  }
  if (Array.isArray(actual) && !Array.isArray(expected)) {
    return actual.some((item) => equalish(item, expected));
  }
  return equalish(actual, expected);
};

const matchDoc = (doc, filter) => {
  for (const [key, expected] of Object.entries(filter || {})) {
    if (key === '$or') {
      if (!(Array.isArray(expected) ? expected : []).some((sub) => matchDoc(doc, sub))) return false;
      continue;
    }
    if (key === '$and') {
      if (!(Array.isArray(expected) ? expected : []).every((sub) => matchDoc(doc, sub))) return false;
      continue;
    }
    if (!matchValue(pathValue(doc, key), expected)) return false;
  }
  return true;
};

const groupStage = (docs, spec) => {
  const groups = new Map();
  for (const doc of docs) {
    const id = evalExpr(spec._id, doc);
    const key = stable(id === undefined ? null : id);
    let entry = groups.get(key);
    if (!entry) {
      const out = { _id: id === undefined ? null : id };
      for (const [field, acc] of Object.entries(spec)) {
        if (field === '_id') continue;
        out[field] = acc && acc.$avg !== undefined ? 0 : 0;
      }
      entry = { out, counts: Object.create(null) };
      groups.set(key, entry);
    }
    for (const [field, acc] of Object.entries(spec)) {
      if (field === '_id' || !acc) continue;
      if (acc.$sum !== undefined) entry.out[field] += Number(evalExpr(acc.$sum, doc) || 0);
      else if (acc.$avg !== undefined) {
        entry.out[field] += Number(evalExpr(acc.$avg, doc) || 0);
        entry.counts[field] = (entry.counts[field] || 0) + 1;
      }
    }
  }

  const result = [];
  for (const { out, counts } of groups.values()) {
    for (const field of Object.keys(counts)) out[field] = out[field] / counts[field];
    result.push(out);
  }
  return result;
};

const unwindStage = (docs, spec) => {
  const path = String(spec).replace(/^\$/, '');
  const output = [];
  for (const doc of docs) {
    const value = pathValue(doc, path);
    if (Array.isArray(value)) {
      for (const item of value) {
        const clone = { ...doc };
        const keys = path.split('.');
        let target = clone;
        for (let i = 0; i < keys.length - 1; i += 1) {
          target[keys[i]] = target[keys[i]] && { ...target[keys[i]] };
          target = target[keys[i]] || {};
        }
        target[keys[keys.length - 1]] = item;
        output.push(clone);
      }
    }
  }
  return output;
};

const sortStage = (docs, spec) => {
  const entries = Object.entries(spec || {});
  return docs.slice().sort((a, b) => {
    for (const [field, direction] of entries) {
      const av = pathValue(a, field);
      const bv = pathValue(b, field);
      if (av === bv) continue;
      if (av === undefined || av === null) return 1;
      if (bv === undefined || bv === null) return -1;
      const sign = Number(direction) < 0 ? -1 : 1;
      if (typeof av === 'string' && typeof bv === 'string') return av.localeCompare(bv) * sign;
      return (av < bv ? -1 : 1) * sign;
    }
    return 0;
  });
};

const aggregate = async (model, pipeline) => {
  const stages = Array.isArray(pipeline) ? pipeline.slice() : [];
  let docs;

  const first = stages[0];
  if (first && first.$match) {
    const where = buildWhere(model, first.$match);
    let sql = 'SELECT * FROM `' + model.table + '`';
    if (where.sql) sql += ' WHERE ' + where.sql;
    const [rows] = await getPool().query(sql, where.params);
    docs = rows.map((row) => model.rowToData(row));
    stages.shift();
  } else {
    const [rows] = await getPool().query('SELECT * FROM `' + model.table + '`');
    docs = rows.map((row) => model.rowToData(row));
  }

  for (const stage of stages) {
    if (stage.$match) docs = docs.filter((doc) => matchDoc(doc, stage.$match));
    else if (stage.$unwind) docs = unwindStage(docs, stage.$unwind);
    else if (stage.$group) docs = groupStage(docs, stage.$group);
    else if (stage.$sort) docs = sortStage(docs, stage.$sort);
    else if (stage.$skip) docs = docs.slice(Number(stage.$skip) || 0);
    else if (stage.$limit) docs = docs.slice(0, Number(stage.$limit) || 0);
    else if (stage.$count) docs = [{ [stage.$count]: docs.length }];
  }

  return docs;
};

// ---------------------------------------------------------------------------
// Model factory
// ---------------------------------------------------------------------------

const F = {
  id: (column = 'id') => ({ column, type: 'id' }),
  string: (column, defaultValue = '') => ({ column, type: 'string', default: defaultValue }),
  number: (column, defaultValue = 0) => ({ column, type: 'number', default: defaultValue }),
  boolean: (column, defaultValue = false) => ({ column, type: 'boolean', default: defaultValue }),
  date: (column, defaultValue = null) => ({ column, type: 'date', default: defaultValue }),
  json: (column, defaultValue = null, nested = null) => ({ column, type: 'json', default: defaultValue, nested }),
  ref: (column, modelName, defaultValue = null) => ({ column, type: 'id', ref: modelName, default: defaultValue }),
};

const parseJson = (value) => {
  if (value === null || value === undefined) return null;
  if (typeof value === 'string') {
    try {
      return JSON.parse(value);
    } catch (err) {
      return value;
    }
  }
  return value;
};

const toStorageValue = (field, value) => {
  if (value instanceof Document) value = value._id;
  if (value === undefined) return null;

  switch (field.type) {
    case 'id':
      if (value === null || value === '') return null;
      return String(value);
    case 'boolean':
      return value ? 1 : 0;
    case 'number':
      return value === null || value === '' ? null : Number(value);
    case 'date':
      if (value === null || value === '') return null;
      return value instanceof Date ? value : new Date(value);
    case 'json':
      if (value === null) return null;
      return typeof value === 'string' ? value : JSON.stringify(clonePlain(value));
    default:
      if (value === null) return null;
      return String(value);
  }
};

const defineModel = (spec) => {
  const {
    name,
    table,
    fields,
    virtuals = {},
    hidden = [],
    methods = {},
    statics = {},
    beforeSave = null,
    timestamps = true,
    textSearch = null,
  } = spec;

  const fieldNames = Object.keys(fields);
  const hiddenFields = new Set(hidden);

  const model = {
    name,
    table,
    fields,
    fieldNames,
    hiddenFields,
    virtuals,
    methods,
    beforeSave,
    timestamps,
    textSearch,

    validateData() {},

    applyDefaults(data = {}) {
      const out = {};
      for (const field of fieldNames) {
        const def = fields[field].default;
        if (data[field] !== undefined) out[field] = data[field];
        else if (typeof def === 'function') out[field] = def();
        else if (def && typeof def === 'object') out[field] = clonePlain(def);
        else out[field] = def;
      }
      return out;
    },

    toStorageField(field, value) {
      const def = fields[field];
      return def ? toStorageValue(def, value) : value;
    },

    rowToData(row) {
      const data = {};
      for (const field of fieldNames) {
        const def = fields[field];
        const raw = row[def.column];
        if (raw === null || raw === undefined) {
          data[field] = null;
          continue;
        }
        if (def.type === 'boolean') data[field] = Boolean(Number(raw));
        else if (def.type === 'number') data[field] = Number(raw);
        else if (def.type === 'date') data[field] = raw instanceof Date ? raw : new Date(raw);
        else if (def.type === 'json') data[field] = parseJson(raw);
        else data[field] = String(raw);
      }
      return data;
    },

    snapshot(data) {
      const out = {};
      for (const field of fieldNames) out[field] = model.toStorageField(field, data[field]);
      return out;
    },

    serialize(doc, nested) {
      const data = doc._data;
      const out = {};
      for (const field of fieldNames) {
        if (hiddenFields.has(field) || !(field in data)) continue;
        out[field] = serializeValue(data[field], nested);
      }
      for (const [virtualName, resolver] of Object.entries(virtuals)) {
        if (virtualName in out) continue;
        const value = resolver(doc);
        if (value !== undefined) out[virtualName] = value;
      }
      return out;
    },
  };

  const Model = function Model(data) {
    return new Document(model, model.applyDefaults(data || {}), { isNew: true });
  };

  Model.modelName = name;
  Model.table = table;
  Model.fields = fields;

  Model.find = (filter = {}) => new Query(model, filter);
  Model.findOne = (filter = {}) => new Query(model, filter, { single: true });
  Model.findById = (id) => {
    const value = id instanceof Document ? id._id : id;
    return new Query(model, { _id: value === undefined ? null : value }, { single: true });
  };

  Model.create = async (data) => {
    if (Array.isArray(data)) {
      const docs = [];
      for (const item of data) docs.push(await Model.create(item));
      return docs;
    }
    const doc = new Document(model, model.applyDefaults(data || {}), { isNew: true });
    await doc.save();
    return doc;
  };

  Model.insertMany = (items) => Model.create(items);

  Model.countDocuments = async (filter = {}) => {
    const where = buildWhere(model, filter);
    let sql = 'SELECT COUNT(*) AS count FROM `' + model.table + '`';
    if (where.sql) sql += ' WHERE ' + where.sql;
    const [rows] = await getPool().query(sql, where.params);
    return Number(rows[0].count) || 0;
  };

  Model.exists = async (filter = {}) => (await Model.countDocuments(filter)) > 0;

  Model.updateOne = (filter, update) => applyUpdate(model, filter, splitUpdate(update));
  Model.updateMany = (filter, update) => applyUpdate(model, filter, splitUpdate(update));

  Model.deleteOne = async (filter = {}) => {
    const where = buildWhere(model, filter);
    let sql = 'DELETE FROM `' + model.table + '`';
    if (where.sql) sql += ' WHERE ' + where.sql;
    const [result] = await getPool().query(sql, where.params);
    return { acknowledged: true, deletedCount: result.affectedRows };
  };
  Model.deleteMany = (filter = {}) => Model.deleteOne(filter);

  Model.findOneAndUpdate = async (filter = {}, update = {}, options = {}) => {
    const existing = await new Query(model, filter, { single: true }).exec();
    const parts = splitUpdate(update);

    if (!existing) {
      if (!options.upsert) return null;
      const seed = {
        ...equalityFilterFields(filter),
        ...parts.setOnInsert,
        ...parts.set,
      };
      for (const [field, amount] of Object.entries(parts.inc)) {
        seed[field] = (Number(seed[field]) || 0) + Number(amount || 0);
      }
      const doc = new Document(model, model.applyDefaults(seed), { isNew: true });
      await doc.save();
      return doc;
    }

    await applyUpdate(model, { _id: existing._id }, parts);
    if (options.new === false) return existing;
    return new Query(model, { _id: existing._id }, { single: true }).exec();
  };

  Model.findByIdAndUpdate = (id, update, options = {}) => {
    const value = id instanceof Document ? id._id : id;
    return Model.findOneAndUpdate({ _id: value }, update, options);
  };

  Model.findOneAndDelete = async (filter = {}) => {
    const doc = await new Query(model, filter, { single: true }).exec();
    if (!doc) return null;
    await Model.deleteOne({ _id: doc._id });
    return doc;
  };
  Model.findByIdAndDelete = (id) => {
    const value = id instanceof Document ? id._id : id;
    return Model.findOneAndDelete({ _id: value });
  };

  Model.aggregate = (pipeline) => aggregate(model, pipeline);

  for (const [staticName, fn] of Object.entries(statics)) Model[staticName] = fn;

  registry[name] = Model;
  return Model;
};

module.exports = {
  Document,
  Query,
  defineModel,
  F,
  newId,
  clonePlain,
  stable,
  equalish,
  validationError,
};
