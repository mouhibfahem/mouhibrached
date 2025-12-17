import { Request, Response, Router } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import Product from '../models/product';

const router = Router();

// Ensure uploads folder exists next to server compiled output
const uploadsDir = path.join(__dirname, '..', '..', 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: function (req: any, file: any, cb: any) {
    cb(null, uploadsDir);
  },
  filename: function (req: any, file: any, cb: any) {
    const ext = path.extname(file.originalname);
    const name = `${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`;
    cb(null, name);
  }
});

const upload = multer({ storage });

// Create product with optional image
router.post('/api/products', upload.single('image'), async (req: Request, res: Response) => {
  try {
    const { name, category, price, sales, stock } = req.body;
    let imageUrl = '';
    const reqAny: any = req;
    if (reqAny.file) {
      // Expose as /uploads/<filename>
      imageUrl = `/uploads/${reqAny.file.filename}`;
    }

    const prod = await Product.create({
      name,
      category,
      price: price ? Number(price) : 0,
      sales: sales ? Number(sales) : 0,
      stock: stock || 'in-stock',
      imageUrl
    });

    res.json(prod);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// List products
router.get('/api/products', async (_req: Request, res: Response) => {
  try {
    const list = await Product.find().sort({ createdAt: -1 }).lean();
    res.json(list);
  } catch (err) {
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

export default router;
