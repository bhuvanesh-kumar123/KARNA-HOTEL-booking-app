const Category = require('../models/Category');
const Product = require('../models/Product');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { uniqueSlug } = require('../utils/helpers');

const listCategories = asyncHandler(async (req, res) => {
  const filter = req.user && ['admin', 'super_admin'].includes(req.user.role) && req.query.all === 'true'
    ? {}
    : { isActive: true };
  const categories = await Category.find(filter).sort('sortOrder name');
  res.json({ success: true, data: { categories } });
});

const getCategory = asyncHandler(async (req, res) => {
  const category = await Category.findOne({ slug: req.params.slug });
  if (!category) throw new ApiError(404, 'Category not found');
  res.json({ success: true, data: { category } });
});

const createCategory = asyncHandler(async (req, res) => {
  const slug = await uniqueSlug(Category, req.body.name);
  const category = await Category.create({ ...req.body, slug });
  res.status(201).json({ success: true, message: 'Category created', data: { category } });
});

const updateCategory = asyncHandler(async (req, res) => {
  const category = await Category.findById(req.params.id);
  if (!category) throw new ApiError(404, 'Category not found');
  const oldName = category.name;
  Object.assign(category, req.body);
  if (req.body.name && req.body.name.trim() !== oldName) {
    category.slug = await uniqueSlug(Category, req.body.name);
  }
  await category.save();
  res.json({ success: true, message: 'Category updated', data: { category } });
});

const deleteCategory = asyncHandler(async (req, res) => {
  const count = await Product.countDocuments({ category: req.params.id });
  if (count > 0) {
    throw new ApiError(400, 'Cannot delete a category that still has food items. Move or delete them first.');
  }
  const category = await Category.findByIdAndDelete(req.params.id);
  if (!category) throw new ApiError(404, 'Category not found');
  res.json({ success: true, message: 'Category deleted' });
});

module.exports = { listCategories, getCategory, createCategory, updateCategory, deleteCategory };
