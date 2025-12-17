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
    const { name, category, price, sales } = req.body;
    // treat incoming "stock" as numeric quantity when provided
    const qtyRaw = (req.body && req.body.stock) ? Number(req.body.stock) : 0;
    const quantity = Number.isFinite(qtyRaw) ? qtyRaw : 0;

    // determine stock status from quantity
    const stockStatus = quantity === 0 ? 'out-of-stock' : (quantity <= 10 ? 'low-stock' : 'in-stock');

    let imageUrl = '';
    const reqAny: any = req;
    console.log('Creating product, body:', req.body, 'filePresent:', !!reqAny.file);
    if (reqAny.file) {
      // Expose as /uploads/<filename>
      imageUrl = `/uploads/${reqAny.file.filename}`;
    }

    const prod = await Product.create({
      name,
      category,
      price: price ? Number(price) : 0,
      sales: sales ? Number(sales) : 0,
      quantity,
      stock: stockStatus,
      imageUrl
    });

    res.json(prod);
  } catch (err) {
    console.error('Error creating product:', err);
    // Include some helpful information for debug (not sensitive)
    res.status(500).json({ error: 'Erreur serveur', details: (err as any).message || err });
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

// Bulk import products (accepts JSON array of products)
router.post('/api/products/bulk', async (req: Request, res: Response) => {
  try {
    const items = Array.isArray(req.body) ? req.body : [];
    if (!items.length) {
      res.status(400).json({ error: 'Aucun produit fourni' });
      return;
    }

    const created: any[] = [];

    for (const it of items) {
      try {
        let imageUrl = '';

        // If image is a data URL (base64), save to uploads
        if (it.image && typeof it.image === 'string' && it.image.startsWith('data:')) {
          const matches = it.image.match(/^data:(.+);base64,(.*)$/);
          if (matches) {
            const mime = matches[1];
            const base64 = matches[2];
            const ext = mime.split('/').pop() || 'png';
            const fileName = `${Date.now()}-${Math.round(Math.random()*1e9)}.${ext}`;
            const filePath = path.join(uploadsDir, fileName);
            fs.writeFileSync(filePath, Buffer.from(base64, 'base64'));
            imageUrl = `/uploads/${fileName}`;
          }
        } else if (it.image && typeof it.image === 'string' && (it.image.startsWith('assets/') || it.image.startsWith('/assets/'))) {
          // Keep asset path as is (client uses assets)
          imageUrl = it.image;
        } else if (it.image && typeof it.image === 'string' && it.image.startsWith('/uploads/')) {
          imageUrl = it.image;
        }

        const qty = typeof it.stock === 'number' ? it.stock : (it.quantity ? Number(it.quantity) : (it.stock && !isNaN(Number(it.stock)) ? Number(it.stock) : 0));
        const stockStatus = qty === 0 ? 'out-of-stock' : (qty <= 10 ? 'low-stock' : 'in-stock');

        const doc = await Product.create({
          name: it.name || 'Produit',
          category: it.category || '',
          price: it.price ? Number(it.price) : 0,
          sales: it.sales ? Number(it.sales) : 0,
          quantity: qty,
          stock: stockStatus,
          imageUrl,
          createdAt: it.createdAt ? new Date(it.createdAt) : undefined
        });

        created.push(doc);
      } catch (errInner) {
        console.warn('Skipped an item due to error:', (errInner as any).message || errInner);
      }
    }

    res.json({ inserted: created.length, items: created });
  } catch (err) {
    console.error('Bulk import error:', err);
    res.status(500).json({ error: 'Erreur serveur', details: (err as any).message || err });
  }
});

export default router;
