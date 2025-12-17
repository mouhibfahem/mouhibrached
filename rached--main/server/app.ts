import 'dotenv/config';
import express from 'express';
import morgan from 'morgan';
import { join as pathJoin } from 'path';
import path from 'path';

import { connectToMongo } from './mongo';
import setRoutes from './routes';
import Customer from './models/customer';
import Order from './models/order';

const app = express();
app.set('port', (process.env.PORT || 3000));
app.use('/', express.static(pathJoin(__dirname, '../public')));
app.use(express.json());
app.use(express.urlencoded({ extended: false }));
// Serve uploaded images
app.use('/uploads', express.static(path.join(__dirname, '..', 'uploads')));
if (process.env.NODE_ENV !== 'test') {
  app.use(morgan('dev'));
}

setRoutes(app);

const main = async (): Promise<void> => {
  try {
    await connectToMongo();

    // Seed demo customers and orders if collections are empty.
    // Wrap seeding in try/catch so server can still start if DB is unavailable.
    try {
      const customerCount = await Customer.countDocuments();
      const orderCount = await Order.countDocuments();

      if (customerCount === 0) {
        console.log('Seeding demo customers...');
        const customers = await Customer.create([
          { name: 'Amina Ben', email: 'amina@example.com', phone: '+21612345678', address: 'Tunis, Tunisia' },
          { name: 'Salah K.', email: 'salah@example.com', phone: '+21687654321', address: 'Ariana, Tunisia' }
        ]);

        if (orderCount === 0) {
          console.log('Seeding demo orders...');
          await Order.create([
            { orderNumber: 'ORD-1001', customerName: customers[0].name, customerId: customers[0]._id, items: [{ name: 'MacBook Pro M2', quantity: 1, price: 1899 }], total: 1899, status: 'paid' },
            { orderNumber: 'ORD-1002', customerName: customers[1].name, customerId: customers[1]._id, items: [{ name: 'iPhone 14 Pro', quantity: 1, price: 1199 }, { name: 'Coque', quantity: 1, price: 29 }], total: 1228, status: 'pending' }
          ]);
        }
      }
    } catch (seedErr) {
      const seedMsg = seedErr && (seedErr as any).message ? (seedErr as any).message : seedErr;
      console.warn('Skipping DB seeding: ', seedMsg);
      console.warn('Server will continue without seeded data.');
    }

    app.get('/*', (req, res) => {
      res.sendFile(pathJoin(__dirname, '../public/index.html'));
    });

    // Start server and handle listen errors (EADDRINUSE)
    const server = app.listen(app.get('port'), () => console.log(`Angular Full Stack listening on port ${app.get('port')}`));
    server.on('error', (err: NodeJS.ErrnoException) => {
      if (err && err.code === 'EADDRINUSE') {
        console.error(`Port ${app.get('port')} is already in use. Make sure no other process is listening on that port.`);
        process.exit(1);
      }
      console.error('Server error:', err);
      process.exit(1);
    });
    // Graceful shutdown on signals (useful for nodemon restarts)
    const shutdown = () => {
      console.log('Shutting down server...');
      server.close(() => {
        console.log('Server closed.');
        process.exit(0);
      });
    };
    process.on('SIGINT', shutdown);
    process.on('SIGTERM', shutdown);
  } catch (err) {
    console.error(err);
  }
};

if (process.env.NODE_ENV !== 'test') {
  main();
}

export { app };
