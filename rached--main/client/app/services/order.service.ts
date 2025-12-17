import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface OrderItem { productId?: any; name: string; quantity: number; price: number; }
export interface Order { _id?: string; orderNumber: string; customerName: string; items: OrderItem[]; total: number; status: string; createdAt?: string }

@Injectable({ providedIn: 'root' })
export class OrderService {
  constructor(private http: HttpClient) {}

  getOrders(): Observable<Order[]> {
    return this.http.get<Order[]>('/api/orders');
  }

  getOrder(id: string) {
    return this.http.get<Order>(`/api/order/${id}`);
  }

  createOrder(payload: Partial<Order>) {
    return this.http.post<Order>('/api/order', payload);
  }

  updateOrder(id: string, payload: Partial<Order>) {
    return this.http.put(`/api/order/${id}`, payload);
  }

  deleteOrder(id: string) {
    return this.http.delete(`/api/order/${id}`);
  }
}
