import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { OrderService, Order } from '../services/order.service';

@Component({
  selector: 'app-orders',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule],
  templateUrl: './orders.component.html',
  styleUrls: ['./orders.component.scss']
})
export class OrdersComponent implements OnInit {
  orders: Order[] = [];
  loading = true;

  // Modal / form state
  showModal = false;
  isEditing = false;
  selectedOrder: Order | null = null;

  orderForm: Partial<Order> = {
    orderNumber: '',
    customerName: '',
    items: [{ name: '', quantity: 1, price: 0 }],
    total: 0,
    status: 'pending'
  };

  constructor(private orderService: OrderService) {}

  ngOnInit(): void {
    this.reload();
  }

  reload(): void {
    this.loading = true;
    this.orderService.getOrders().subscribe({ next: (data) => { this.orders = data; this.loading = false; }, error: () => { this.loading = false; } });
  }

  openAddOrder(): void {
    this.isEditing = false;
    this.selectedOrder = null;
    this.orderForm = {
      orderNumber: '',
      customerName: '',
      items: [{ name: '', quantity: 1, price: 0 }],
      total: 0,
      status: 'pending'
    };
    this.showModal = true;
  }

  openEditOrder(order: Order): void {
    this.isEditing = true;
    this.selectedOrder = order;
    this.orderForm = JSON.parse(JSON.stringify(order));
    this.showModal = true;
  }

  addItemRow(): void {
    if (!this.orderForm.items) this.orderForm.items = [];
    this.orderForm.items.push({ name: '', quantity: 1, price: 0 });
  }

  removeItemRow(index: number): void {
    if (!this.orderForm.items) return;
    this.orderForm.items.splice(index, 1);
  }

  calculateTotal(): number {
    if (!this.orderForm.items) return 0;
    return this.orderForm.items.reduce((sum: number, it: any) => sum + (Number(it.price || 0) * Number(it.quantity || 0)), 0);
  }

  saveOrder(): void {
    // basic client-side validation
    if (!this.orderForm.customerName || !this.orderForm.items || this.orderForm.items.length === 0) {
      alert('Veuillez renseigner le client et au moins un article.');
      return;
    }

    const payload = { ...this.orderForm } as any;
    payload.total = this.calculateTotal();

    if (this.isEditing && this.selectedOrder?._id) {
      this.orderService.updateOrder(this.selectedOrder._id!, payload).subscribe({ next: () => {
        alert('Commande mise à jour');
        this.showModal = false;
        this.reload();
      }, error: (err) => { alert('Erreur: ' + (err?.error?.error || err.message || 'unknown')); } });
    } else {
      this.orderService.createOrder(payload).subscribe({ next: () => {
        alert('Commande créée');
        this.showModal = false;
        this.reload();
      }, error: (err) => { alert('Erreur: ' + (err?.error?.error || err.message || 'unknown')); } });
    }
  }

  deleteOrder(order: Order): void {
    if (!confirm('Supprimer cette commande ?')) return;
    if (!order._id) return;
    this.orderService.deleteOrder(order._id).subscribe({ next: () => { alert('Commande supprimée'); this.reload(); }, error: (err) => { alert('Erreur suppression: ' + err?.message); } });
  }

  closeModal(): void {
    this.showModal = false;
  }
}
