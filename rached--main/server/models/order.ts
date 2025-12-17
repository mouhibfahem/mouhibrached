import mongoose, { Document, Schema } from 'mongoose';

export interface IOrderItem {
  productId?: number | string;
  name: string;
  quantity: number;
  price: number;
}

export interface IOrder extends Document {
  orderNumber: string;
  customerName: string;
  customerId?: mongoose.Types.ObjectId;
  items: IOrderItem[];
  total: number;
  status: 'pending' | 'paid' | 'shipped' | 'cancelled';
  createdAt: Date;
}

const OrderItemSchema: Schema = new Schema({
  productId: { type: Schema.Types.Mixed },
  name: { type: String, required: true },
  quantity: { type: Number, required: true, default: 1 },
  price: { type: Number, required: true }
});

const OrderSchema: Schema = new Schema({
  orderNumber: { type: String, required: true, unique: true },
  customerName: { type: String, required: true },
  customerId: { type: Schema.Types.ObjectId, ref: 'Customer' },
  items: { type: [OrderItemSchema], default: [] },
  total: { type: Number, required: true },
  status: { type: String, enum: ['pending','paid','shipped','cancelled'], default: 'pending' },
  createdAt: { type: Date, default: Date.now }
});

export default mongoose.model<IOrder>('Order', OrderSchema);
