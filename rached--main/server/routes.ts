import { Router, Application } from 'express';

import CatCtrl from './controllers/cat';
import UserCtrl from './controllers/user';
import CustomerCtrl from './controllers/customer';
import OrderCtrl from './controllers/order';
import productRoutes from './controllers/product';

const setRoutes = (app: Application): void => {
  const router = Router();
  const catCtrl = new CatCtrl();
  const userCtrl = new UserCtrl();

  // Cats
  router.route('/cats').get(catCtrl.getAll);
  router.route('/cats/count').get(catCtrl.count);
  router.route('/cat').post(catCtrl.insert);
  router.route('/cat/:id').get(catCtrl.get);
  router.route('/cat/:id').put(catCtrl.update);
  router.route('/cat/:id').delete(catCtrl.delete);

  // Users
  router.route('/login').post(userCtrl.login);
  router.route('/users').get(userCtrl.getAll);
  router.route('/users/count').get(userCtrl.count);
  router.route('/user').post(userCtrl.insert);
  router.route('/user/:id').get(userCtrl.get);
  router.route('/user/:id').put(userCtrl.update);
  router.route('/user/:id').delete(userCtrl.delete);

  // Customers
  const customerCtrl = new CustomerCtrl();
  router.route('/customers').get(customerCtrl.getAll);
  router.route('/customer').post(customerCtrl.insert);
  router.route('/customer/:id').get(customerCtrl.get);
  router.route('/customer/:id').put(customerCtrl.update);
  router.route('/customer/:id').delete(customerCtrl.delete);

  // Orders
  const orderCtrl = new OrderCtrl();
  router.route('/orders').get(orderCtrl.getAll);
  router.route('/order').post(orderCtrl.insert);
  router.route('/order/:id').get(orderCtrl.get);
  router.route('/order/:id').put(orderCtrl.update);
  router.route('/order/:id').delete(orderCtrl.delete);

  // Products (file upload + CRUD)
  // mount productRoutes which exposes /api/products and /api/products
  app.use('/', productRoutes);

  // Test routes
  if (process.env.NODE_ENV === 'test') {
    router.route('/cats/delete').delete(catCtrl.deleteAll);
    router.route('/users/delete').delete(userCtrl.deleteAll);
    router.route('/customers/delete').delete(customerCtrl.deleteAll);
    router.route('/orders/delete').delete(orderCtrl.deleteAll);
  }

  // Apply the routes to our application with the prefix /api
  app.use('/api', router);

};

export default setRoutes;
