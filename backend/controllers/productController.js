const Product = require('../models/Product');
const Category = require('../models/Category');
const Inventory = require('../models/Inventory');
const Review = require('../models/Review');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { uniqueSlug } = require('../utils/helpers');

const listProducts = asyncHandler(async (req, res) => {
  const {
    isVeg,
    category,
    search,
    bestseller,
    available,
    sort,
    page = 1,
    limit = 12,
    minPrice,
    maxPrice,
  } = req.query;

  const filter = {};
  if (isVeg !== undefined && isVeg !== '') filter.isVeg = isVeg === 'true' || isVeg === '1';
  if (available !== 'all') filter.isAvailable = true;
  if (bestseller === 'true') filter.isBestseller = true;
  if (category) {
    const cat = await Category.findOne({ $or: [{ slug: category }, { _id: category.match(/^[a-f\d]{24}$/i) ? category : null }] });
    if (cat) filter.category = cat._id;
    else filter.category = null;
  }
  if (minPrice || maxPrice) {
    filter.price = {};
    if (minPrice) filter.price.$gte = Number(minPrice);
    if (maxPrice) filter.price.$lte = Number(maxPrice);
  }
  if (search) filter.$text = { $search: search };

  const sortMap = {
    price_asc: { price: 1 },
    price_desc: { price: -1 },
    rating: { ratingAverage: -1 },
    popular: { ratingCount: -1 },
    newest: { createdAt: -1 },
  };
  const sortBy = sortMap[sort] || { isBestseller: -1, createdAt: -1 };

  const pageNum = Math.max(1, Number(page) || 1);
  const perPage = Math.min(60, Math.max(1, Number(limit) || 12));

  const [products, total] = await Promise.all([
    Product.find(filter)
      .populate('category', 'name slug type')
      .sort(sortBy)
      .skip((pageNum - 1) * perPage)
      .limit(perPage),
    Product.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: {
      products,
      pagination: {
        total,
        page: pageNum,
        limit: perPage,
        pages: Math.ceil(total / perPage),
      },
    },
  });
});

const getProduct = asyncHandler(async (req, res) => {
  const { identifier } = req.params;
  const query = identifier.match(/^[a-f\d]{24}$/i) ? { _id: identifier } : { slug: identifier };
  const product = await Product.findOne(query).populate('category', 'name slug type');
  if (!product) throw new ApiError(404, 'Food item not found');

  const related = await Product.find({
    category: product.category?._id,
    _id: { $ne: product._id },
    isAvailable: true,
  }).limit(4);

  res.json({ success: true, data: { product, related } });
});

const createProduct = asyncHandler(async (req, res) => {
  const category = await Category.findById(req.body.category);
  if (!category) throw new ApiError(400, 'Category not found');

  const slug = await uniqueSlug(Product, req.body.name);
  const product = await Product.create({ ...req.body, slug });

  await Inventory.create({
    product: product._id,
    quantity: req.body.stock ?? 100,
    lowStockThreshold: req.body.lowStockThreshold ?? 10,
  });

  res.status(201).json({ success: true, message: 'Food item created', data: { product } });
});

const updateProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) throw new ApiError(404, 'Food item not found');

  if (req.body.category) {
    const category = await Category.findById(req.body.category);
    if (!category) throw new ApiError(400, 'Category not found');
  }

  const oldName = product.name;
  Object.assign(product, req.body);
  if (req.body.name && req.body.name.trim() !== oldName) {
    product.slug = await uniqueSlug(Product, req.body.name);
  }
  if (req.body.stock !== undefined) {
    await Inventory.findOneAndUpdate(
      { product: product._id },
      { quantity: req.body.stock },
      { upsert: true }
    );
  }
  await product.save();

  res.json({ success: true, message: 'Food item updated', data: { product } });
});

const deleteProduct = asyncHandler(async (req, res) => {
  const product = await Product.findByIdAndDelete(req.params.id);
  if (!product) throw new ApiError(404, 'Food item not found');
  await Promise.all([
    Inventory.deleteOne({ product: product._id }),
    Review.deleteMany({ product: product._id }),
  ]);
  res.json({ success: true, message: 'Food item deleted' });
});

const getFeatured = asyncHandler(async (req, res) => {
  const [bestsellers, chefSpecials] = await Promise.all([
    Product.find({ isBestseller: true, isAvailable: true }).limit(6),
    Product.find({ isAvailable: true }).sort('-ratingAverage').limit(4),
  ]);
  res.json({ success: true, data: { bestsellers, chefSpecials } });
});

module.exports = {
  listProducts,
  getProduct,
  createProduct,
  updateProduct,
  deleteProduct,
  getFeatured,
};
