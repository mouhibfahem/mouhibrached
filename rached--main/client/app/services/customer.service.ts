import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface Customer { _id?: string; name: string; email: string; phone?: string; address?: string; createdAt?: string }

@Injectable({ providedIn: 'root' })
export class CustomerService {
  constructor(private http: HttpClient) {}

  getCustomers(): Observable<Customer[]> {
    return this.http.get<Customer[]>('/api/customers');
  }

  getCustomer(id: string) {
    return this.http.get<Customer>(`/api/customer/${id}`);
  }

  // Create a new customer on server
  createCustomer(customer: Customer) {
    return this.http.post<Customer>('/api/customer', customer);
  }
}
