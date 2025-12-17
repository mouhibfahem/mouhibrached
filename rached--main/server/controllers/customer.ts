import Customer, { ICustomer } from '../models/customer';
import BaseCtrl from './base';

class CustomerCtrl extends BaseCtrl<ICustomer> {
  model = Customer;
}

export default CustomerCtrl;
