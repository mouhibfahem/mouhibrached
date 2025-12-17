import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { CustomerService, Customer } from '../services/customer.service';

@Component({
  selector: 'app-customers',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './customers.component.html',
  styleUrls: ['./customers.component.scss']
})
export class CustomersComponent implements OnInit {
  customers: Customer[] = [];
  loading = true;

  // New customer form model
  newCustomer: Partial<Customer> = { name: '', email: '', phone: '', address: '' };

  constructor(private cs: CustomerService) {}

  ngOnInit(): void {
    this.loadCustomers();
  }

  loadCustomers(): void {
    this.loading = true;
    this.cs.getCustomers().subscribe({ next: (data) => { this.customers = data; this.loading = false; }, error: () => { this.loading = false; } });
  }

  addCustomer(): void {
    if (!this.newCustomer.name || !this.newCustomer.email) {
      alert('Le nom et l\'email sont requis');
      return;
    }

    this.cs.createCustomer(this.newCustomer as Customer).subscribe({ next: (created) => {
      alert('Client ajouté');
      this.newCustomer = { name: '', email: '', phone: '', address: '' };
      this.loadCustomers();
    }, error: (err) => {
      console.error('Erreur création client', err);
      alert('Erreur lors de l\'ajout du client');
    } });
  }
}
