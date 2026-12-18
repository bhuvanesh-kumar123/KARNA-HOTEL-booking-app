const Inventory = require('../models/Inventory');
const Product = require('../models/Product');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

const listInventory = asyncHandler(async (req, res) => {
  const items = await Inventory.find().populate('product', 'name image stock price isAvailable');
  const enriched = items.map((item) => ({
    ...item.toObject(),
    isLowStock: item.quantity <= item.lowStockThreshold,
  }));
  res.json({ success: true, data: { inventory: enriched } });
});

const updateInventory = asyncHandler(async (req, res) => {
  const quantity = Number(req.body.quantity);
  if (!Number.isInteger(quantity) || quantity < 0) throw new ApiError(400, 'Quantity must be a non-negative integer');

  const item = await Inventory.findById(req.params.id);
  if (!item) throw new ApiError(404, 'Inventory record not found');

  item.quantity = quantity;
  if (req.body.lowStockThreshold !== undefined) item.lowStockThreshold = Number(req.body.lowStockThreshold);
  item.lastRestockedAt = new Date();
  await item.save();

  await Product.updateOne({ _id: item.product }, { stock: quantity });

  res.json({ success: true, message: 'Inventory updated', data: { inventory: item } });
});

const restock = asyncHandler(async (req, res) => {
  const amount = Number(req.body.amount);
  if (!Number.isInteger(amount) || amount <= 0) throw new ApiError(400, 'Restock amount must be positive');

  const item = await Inventory.findById(req.params.id);
  if (!item) throw new ApiError(404, 'Inventory record not found');

  item.quantity += amount;
  item.lastRestockedAt = new Date();
  await item.save();
  await Product.updateOne({ _id: item.product }, { stock: item.quantity });

  res.json({ success: true, message: 'Inventory restocked', data: { inventory: item } });
});

module.exports = { listInventory, updateInventory, restock };
