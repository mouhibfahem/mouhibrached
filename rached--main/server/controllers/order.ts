import Order, { IOrder } from '../models/order';
import BaseCtrl from './base';
import { Request, Response } from 'express';

class OrderCtrl extends BaseCtrl<IOrder> {
  model = Order;

  // Override insert to compute total and ensure orderNumber
  override insert = async (req: Request, res: Response) => {
    try {
      const body = req.body;

      // Validate items
      if (!Array.isArray(body.items) || body.items.length === 0) {
        return res.status(400).json({ error: 'Order must contain at least one item' });
      }

      // Compute total server-side
      const total = body.items.reduce((sum: number, it: any) => sum + (Number(it.price || 0) * Number(it.quantity || 0)), 0);
      body.total = total;

      // Ensure orderNumber
      if (!body.orderNumber) {
        body.orderNumber = `ORD-${Math.floor(1000 + Math.random() * 9000)}`;
      }

      const obj = await new this.model(body).save();
      return res.status(201).json(obj);
    } catch (err) {
      return res.status(400).json({ error: (err as Error).message });
    }
  };

  // Override update to recompute total if items provided
  override update = async (req: Request, res: Response) => {
    try {
      const body = req.body;
      if (Array.isArray(body.items)) {
        const total = body.items.reduce((sum: number, it: any) => sum + (Number(it.price || 0) * Number(it.quantity || 0)), 0);
        body.total = total;
      }
      await this.model.findOneAndUpdate({ _id: req.params.id }, body);
      return res.sendStatus(200);
    } catch (err) {
      return res.status(400).json({ error: (err as Error).message });
    }
  };
}

export default OrderCtrl;
