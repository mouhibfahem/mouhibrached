import { Schema, model } from 'mongoose';

const ProductSchema = new Schema({
  name: { type: String, required: true },
  category: { type: String, default: '' },
  price: { type: Number, default: 0 },
  sales: { type: Number, default: 0 },
  // quantity represents the numeric stock count; stock is the status string
  quantity: { type: Number, default: 0 },
  stock: { type: String, enum: ['in-stock','low-stock','out-of-stock'], default: 'in-stock' },
  imageUrl: { type: String, default: '' },
  createdAt: { type: Date, default: Date.now }
});

export default model('Product', ProductSchema);
