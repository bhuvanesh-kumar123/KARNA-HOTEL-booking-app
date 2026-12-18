const crypto = require('crypto');

const round2 = (value) => Math.round((Number(value) + Number.EPSILON) * 100) / 100;

const generateOrderNumber = async () => {
  const date = new Date();
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  const random = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `KH-${y}${m}${d}-${random}`;
};

const generateResetToken = () => crypto.randomBytes(32).toString('hex');

const slugify = (value) =>
  String(value)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

const uniqueSlug = async (Model, base) => {
  let slug = slugify(base);
  let exists = await Model.exists({ slug });
  let attempt = 1;
  while (exists) {
    slug = `${slugify(base)}-${crypto.randomBytes(2).toString('hex')}`;
    exists = await Model.exists({ slug });
    attempt += 1;
    if (attempt > 10) break;
  }
  return slug;
};

const hashToken = (token) => crypto.createHash('sha256').update(token).digest('hex');

module.exports = {
  round2,
  generateOrderNumber,
  generateResetToken,
  hashToken,
  slugify,
  uniqueSlug,
};
