import { Component, OnInit, OnDestroy, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule, Router, NavigationEnd } from '@angular/router';
import { filter } from 'rxjs/operators';
import { OrderService } from '../services/order.service';
import { CustomerService } from '../services/customer.service';

interface MonthlySales {
  month: string;
  amount: number;
  growth: number;
}

interface CategoryData {
  name: string;
  percentage: number;
  value: number;
}

interface Order {
  id: string;
  customer: string;
  date: string;
  amount: number;
  status: 'delivered' | 'pending' | 'processing' | 'cancelled';
}

interface Product {
  name: string;
  category: string;
  price: number;
  sales: number;
  stock: 'in-stock' | 'low-stock' | 'out-of-stock';
  imageUrl?: string;
}

interface QuickStat {
  icon: string;
  title: string;
  value: string;
}

interface Notification {
  id: number;
  title: string;
  message: string;
  time: string;
  read: boolean;
  type: 'order' | 'stock' | 'message' | 'system';
}

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.scss']
})
export class DashboardComponent implements OnInit, OnDestroy {
  // Sidebar state
  isSidebarCollapsed = false;
  activeMenu = 'dashboard';
  
  // User info
  userName = 'Alexandre Martin';
  orderCount = 12;
  notificationCount = 5;
  searchQuery = '';
  
  // Current date
  currentDate = new Date();
  
  // Notifications
  notifications: Notification[] = [
    { id: 1, title: 'Nouvelle commande', message: 'Commande #TS-00125 reçue', time: 'Il y a 5 min', read: false, type: 'order' },
    { id: 2, title: 'Stock faible', message: 'iPhone 14 Pro - Stock critique', time: 'Il y a 1h', read: false, type: 'stock' },
    { id: 3, title: 'Message client', message: 'Sophie Martin a laissé un message', time: 'Il y a 2h', read: true, type: 'message' },
    { id: 4, title: 'Mise à jour système', message: 'Nouvelle version disponible', time: 'Il y a 1 jour', read: true, type: 'system' },
    { id: 5, title: 'Commande expédiée', message: 'Commande #TS-00124 expédiée', time: 'Il y a 2 jours', read: true, type: 'order' }
  ];
  
  // Dashboard data
  dashboardData = {
    sales: 45820,
    orders: 2254,
    customers: 5842,
    averageRevenue: 156.30,
    
    monthlySales: [
      { month: 'Jan', amount: 22000, growth: 8 },
      { month: 'Fév', amount: 28000, growth: 15 },
      { month: 'Mar', amount: 32000, growth: 12 },
      { month: 'Avr', amount: 45000, growth: 25 },
      { month: 'Mai', amount: 38000, growth: 18 },
      { month: 'Juin', amount: 52000, growth: 32 }
    ] as MonthlySales[],
    
    topCategories: [
      { name: 'Ordinateurs', percentage: 75, value: 28435 },
      { name: 'Téléphones', percentage: 60, value: 22748 },
      { name: 'Gaming', percentage: 45, value: 18061 },
      { name: 'TV & Audio', percentage: 30, value: 11374 }
    ] as CategoryData[],
    
    recentOrders: [
      { id: '#TS-00124', customer: 'Martin Dubois', date: '15/10/2023', amount: 2250, status: 'delivered' },
      { id: '#TS-00123', customer: 'Sophie Martin', date: '14/10/2023', amount: 1890, status: 'pending' },
      { id: '#TS-00122', customer: 'Jean Petit', date: '13/10/2023', amount: 3150, status: 'processing' },
      { id: '#TS-00121', customer: 'Laura Blanc', date: '12/10/2023', amount: 1540, status: 'delivered' },
      { id: '#TS-00120', customer: 'Thomas Leroy', date: '11/10/2023', amount: 2780, status: 'cancelled' },
      { id: '#TS-00119', customer: 'Emma Rousseau', date: '10/10/2023', amount: 950, status: 'delivered' },
      { id: '#TS-00118', customer: 'Lucas Moreau', date: '09/10/2023', amount: 4250, status: 'processing' }
    ] as Order[],
    
    popularProducts: [
      { name: 'MacBook Pro M2', category: 'Ordinateurs', price: 2199, sales: 342, stock: 'in-stock', imageUrl: '/assets/products/macbook.svg' },
      { name: 'iPhone 14 Pro', category: 'Téléphones', price: 1299, sales: 298, stock: 'low-stock', imageUrl: '/assets/products/iphone.svg' },
      { name: 'PlayStation 5', category: 'Gaming', price: 549, sales: 176, stock: 'in-stock', imageUrl: '/assets/products/ps5.svg' },
      { name: 'Ecran Samsung 4K', category: 'TV & Audio', price: 899, sales: 154, stock: 'in-stock', imageUrl: '/assets/products/samsung.svg' },
      { name: 'Casque Sony WH-1000XM5', category: 'Accessoires', price: 399, sales: 220, stock: 'out-of-stock', imageUrl: '/assets/products/iphone-real.svg' },
      { name: 'iPad Pro M1', category: 'Tablettes', price: 1099, sales: 198, stock: 'low-stock', imageUrl: '/assets/products/ipad.svg' },
      { name: 'Clavier mécanique Logitech', category: 'Accessoires', price: 149, sales: 156, stock: 'in-stock', imageUrl: '/assets/products/macbook.svg' }
    ] as Product[]
  };

  // Chart filters
  salesFilter = 'Cette année';
  categoriesFilter = 'Ce mois';

  // Quick stats
  quickStats: QuickStat[] = [
    { icon: 'fa-shipping-fast', title: 'Commandes en cours', value: '24 commandes à traiter' },
    { icon: 'fa-exclamation-triangle', title: 'Produits en alerte', value: '8 produits en stock faible' },
    { icon: 'fa-star', title: 'Évaluations', value: '4.8/5 moyenne clients' },
    { icon: 'fa-comments', title: 'Messages', value: '12 messages non lus' }
  ];

  // Mobile responsive
  isMobile = false;
  
  private updateInterval: any;
  private dataUpdateInterval: any;

  constructor(private router: Router, private orderService: OrderService, private customerService: CustomerService) {
    this.checkMobile();
  }

  ngOnInit(): void {
    this.updateDate();
    this.simulateDataUpdates();
    this.updateUnreadNotifications();
    
    // Surveiller les changements de route pour mettre à jour le menu actif
    this.router.events
      .pipe(filter(event => event instanceof NavigationEnd))
      .subscribe((event: NavigationEnd) => {
        this.updateActiveMenuFromRoute(event.url);
      });
      
    // Initialiser le menu actif basé sur l'URL actuelle
    this.updateActiveMenuFromRoute(this.router.url);

    // Charger les compteurs réels depuis l'API
    this.loadCountsAndRecent();
  }

  ngOnDestroy(): void {
    if (this.updateInterval) {
      clearInterval(this.updateInterval);
    }
    if (this.dataUpdateInterval) {
      clearInterval(this.dataUpdateInterval);
    }
  }

  @HostListener('window:resize', ['$event'])
  onResize(event: any) {
    this.checkMobile();
    if (this.isMobile && !this.isSidebarCollapsed) {
      this.isSidebarCollapsed = true;
    }
  }

  private checkMobile(): void {
    this.isMobile = window.innerWidth < 992;
    if (this.isMobile) {
      this.isSidebarCollapsed = true;
    }
  }

  private updateUnreadNotifications(): void {
    this.notificationCount = this.notifications.filter(n => !n.read).length;
  }

  updateDate(): void {
    this.updateInterval = setInterval(() => {
      this.currentDate = new Date();
    }, 60000);
  }

  simulateDataUpdates(): void {
    this.dataUpdateInterval = setInterval(() => {
      // Mettre à jour les compteurs
      const variation = Math.floor(Math.random() * 3) - 1;
      this.orderCount = Math.max(1, this.orderCount + variation);
      
      // Mettre à jour les ventes
      this.dashboardData.sales += Math.floor(Math.random() * 200) - 100;
      this.dashboardData.sales = Math.max(0, this.dashboardData.sales);
      
      // Mettre à jour les commandes
      this.dashboardData.orders += Math.floor(Math.random() * 5);
      
      // Ajouter occasionnellement une notification
      if (Math.random() > 0.7) {
        this.addRandomNotification();
      }
    }, 45000);
  }

  private loadCountsAndRecent(): void {
    // Orders
    this.orderService.getOrders().subscribe({ next: (orders) => {
      this.orderCount = orders.length;
      this.dashboardData.orders = orders.length;
      // Recent orders: use first 5
      this.dashboardData.recentOrders = orders.slice(0,5).map(o => ({ id: o.orderNumber, customer: o.customerName, date: o.createdAt ? new Date(o.createdAt).toLocaleDateString() : '', amount: o.total, status: o.status as any }));
    }, error: () => {} });

    // Customers
    this.customerService.getCustomers().subscribe({ next: (customers) => {
      this.dashboardData.customers = customers.length;
    }, error: () => {} });
  }

  private addRandomNotification(): void {
    const types: Notification['type'][] = ['order', 'stock', 'message', 'system'];
    const messages = [
      'Nouvelle commande reçue',
      'Stock faible détecté',
      'Message client non lu',
      'Mise à jour système disponible',
      'Paiement confirmé'
    ];
    
    const newNotification: Notification = {
      id: Date.now(),
      title: 'Nouvelle activité',
      message: messages[Math.floor(Math.random() * messages.length)],
      time: 'À l\'instant',
      read: false,
      type: types[Math.floor(Math.random() * types.length)]
    };
    
    this.notifications.unshift(newNotification);
    this.updateUnreadNotifications();
    
    if (!this.isMobile) {
      this.showToast(`Nouvelle notification: ${newNotification.message}`, 'info');
    }
  }

  toggleSidebar(): void {
    this.isSidebarCollapsed = !this.isSidebarCollapsed;
  }

  setActiveMenu(menu: string): void {
    this.activeMenu = menu;
    
    // Navigation basée sur le menu sélectionné
    switch(menu) {
      case 'dashboard':
        this.router.navigate(['/dashboard']);
        break;
      case 'products':
        this.router.navigate(['/dashboard/produit']);
        break;
      case 'categories':
        this.router.navigate(['/dashboard/categories']);
        break;
      case 'orders':
        this.router.navigate(['/dashboard/orders']);
        break;
      case 'customers':
        this.router.navigate(['/dashboard/customers']);
        break;
      case 'analytics':
        this.router.navigate(['/dashboard/analytics']);
        break;
      case 'settings':
        this.router.navigate(['/dashboard/settings']);
        break;
    }
    
    this.showToast(`Navigation vers ${this.getMenuTitle(menu)}`, 'info');
    
    if (this.isMobile) {
      this.isSidebarCollapsed = true;
    }
  }

  /**
   * Met à jour le menu actif en fonction de l'URL courante
   */
  updateActiveMenuFromRoute(url: string): void {
    if (url.includes('/produit') || url.includes('/products')) {
      this.activeMenu = 'products';
    } else if (url.includes('/categories')) {
      this.activeMenu = 'categories';
    } else if (url.includes('/dashboard') || url === '/') {
      this.activeMenu = 'dashboard';
    } else if (url.includes('/orders') || url.includes('/commandes')) {
      this.activeMenu = 'orders';
    } else if (url.includes('/customers') || url.includes('/clients')) {
      this.activeMenu = 'customers';
    } else if (url.includes('/analytics') || url.includes('/analyses')) {
      this.activeMenu = 'analytics';
    } else if (url.includes('/settings') || url.includes('/parametres')) {
      this.activeMenu = 'settings';
    }
  }

  /**
   * Vérifie si la route actuelle est le dashboard
   */
  isDashboardRoute(): boolean {
    return this.router.url === '/dashboard' || this.router.url === '/';
  }

  private getMenuTitle(menu: string): string {
    const titles: {[key: string]: string} = {
      'dashboard': 'Tableau de bord',
      'orders': 'Commandes',
      'products': 'Produits',
      'customers': 'Clients',
      'analytics': 'Analyses',
      'categories': 'Catégories',
      'settings': 'Paramètres'
    };
    return titles[menu] || menu;
  }

  onSearch(): void {
    if (this.searchQuery.trim()) {
      this.showToast(`Recherche: "${this.searchQuery}"`, 'info');
      // Simulation de recherche
      const results = [
        ...this.dashboardData.recentOrders.filter(o => 
          o.customer.toLowerCase().includes(this.searchQuery.toLowerCase()) ||
          o.id.toLowerCase().includes(this.searchQuery.toLowerCase())
        ),
        ...this.dashboardData.popularProducts.filter(p =>
          p.name.toLowerCase().includes(this.searchQuery.toLowerCase()) ||
          p.category.toLowerCase().includes(this.searchQuery.toLowerCase())
        )
      ];
      
      if (results.length > 0) {
        this.showToast(`${results.length} résultat(s) trouvé(s)`, 'success');
      } else {
        this.showToast('Aucun résultat trouvé', 'warning');
      }
      
      this.searchQuery = '';
    }
  }

  showNotifications(): void {
    const unreadCount = this.notificationCount;
    const notificationsList = this.notifications
      .slice(0, 5)
      .map(n => `${n.read ? '✓' : '●'} ${n.title}: ${n.message} (${n.time})`)
      .join('\n\n');
    
    if (confirm(`Notifications (${unreadCount} non lues):\n\n${notificationsList}\n\nVoulez-vous marquer toutes comme lues?`)) {
      this.markAllAsRead();
    }
  }

  private markAllAsRead(): void {
    this.notifications.forEach(n => n.read = true);
    this.updateUnreadNotifications();
    this.showToast('Toutes les notifications sont marquées comme lues', 'success');
  }

  logout(event: Event): void {
    event.preventDefault();
    if (confirm('Êtes-vous sûr de vouloir vous déconnecter?')) {
      this.showToast('Déconnexion en cours...', 'info');
      setTimeout(() => {
        // Rediriger vers la page de login
        this.router.navigate(['/logout']);
      }, 1500);
    }
  }

  getStatusText(status: string): string {
    const statusMap: {[key: string]: string} = {
      'delivered': 'Livré',
      'pending': 'En attente',
      'processing': 'Traitement',
      'cancelled': 'Annulé'
    };
    return statusMap[status] || 'Inconnu';
  }

  getStockText(stock: string): string {
    const stockMap: {[key: string]: string} = {
      'in-stock': 'En stock',
      'low-stock': 'Stock faible',
      'out-of-stock': 'Rupture'
    };
    return stockMap[stock] || 'Inconnu';
  }

  onSalesFilterChange(filter: string): void {
    this.salesFilter = filter;
    
    switch(filter) {
      case 'Cette année':
        this.dashboardData.monthlySales = [
          { month: 'Jan', amount: 22000, growth: 8 },
          { month: 'Fév', amount: 28000, growth: 15 },
          { month: 'Mar', amount: 32000, growth: 12 },
          { month: 'Avr', amount: 45000, growth: 25 },
          { month: 'Mai', amount: 38000, growth: 18 },
          { month: 'Juin', amount: 52000, growth: 32 }
        ];
        break;
      case 'L\'année dernière':
        this.dashboardData.monthlySales = [
          { month: 'Jan', amount: 18000, growth: 5 },
          { month: 'Fév', amount: 22000, growth: 10 },
          { month: 'Mar', amount: 25000, growth: 8 },
          { month: 'Avr', amount: 35000, growth: 18 },
          { month: 'Mai', amount: 30000, growth: 12 },
          { month: 'Juin', amount: 42000, growth: 25 }
        ];
        break;
      case 'Tous les temps':
        this.dashboardData.monthlySales = [
          { month: 'Jan', amount: 28000, growth: 12 },
          { month: 'Fév', amount: 35000, growth: 20 },
          { month: 'Mar', amount: 42000, growth: 18 },
          { month: 'Avr', amount: 58000, growth: 32 },
          { month: 'Mai', amount: 45000, growth: 25 },
          { month: 'Juin', amount: 65000, growth: 42 }
        ];
        break;
    }
    
    this.showToast(`Filtre des ventes: ${filter}`, 'info');
  }

  onCategoriesFilterChange(filter: string): void {
    this.categoriesFilter = filter;
    
    switch(filter) {
      case 'Ce mois':
        this.dashboardData.topCategories = [
          { name: 'Ordinateurs', percentage: 75, value: 28435 },
          { name: 'Téléphones', percentage: 60, value: 22748 },
          { name: 'Gaming', percentage: 45, value: 18061 },
          { name: 'TV & Audio', percentage: 30, value: 11374 }
        ];
        break;
      case 'Le mois dernier':
        this.dashboardData.topCategories = [
          { name: 'Téléphones', percentage: 70, value: 26500 },
          { name: 'Ordinateurs', percentage: 65, value: 25200 },
          { name: 'Gaming', percentage: 40, value: 15800 },
          { name: 'Accessoires', percentage: 25, value: 9100 }
        ];
        break;
      case 'Ce trimestre':
        this.dashboardData.topCategories = [
          { name: 'Ordinateurs', percentage: 80, value: 31500 },
          { name: 'Téléphones', percentage: 65, value: 25800 },
          { name: 'TV & Audio', percentage: 50, value: 20200 },
          { name: 'Gaming', percentage: 35, value: 14500 }
        ];
        break;
    }
    
    this.showToast(`Filtre des catégories: ${filter}`, 'info');
  }

  viewAllOrders(): void {
    this.setActiveMenu('orders');
  }

  viewAllProducts(): void {
    this.setActiveMenu('products');
  }

  refreshDashboard(): void {
    this.showToast('Mise à jour du tableau de bord...', 'info');
    
    // Animation de rafraîchissement
    const refreshBtn = document.querySelector('.refresh-btn i');
    if (refreshBtn) {
      refreshBtn.classList.add('refreshing');
      setTimeout(() => refreshBtn.classList.remove('refreshing'), 1000);
    }
    
    // Réinitialiser la date
    this.currentDate = new Date();
    
    // Mettre à jour les données
    setTimeout(() => {
      this.orderCount = Math.floor(Math.random() * 8) + 10;
      this.notificationCount = Math.floor(Math.random() * 4) + 1;
      
      // Mettre à jour les statistiques
      this.dashboardData.sales = 45820 + Math.floor(Math.random() * 1000) - 500;
      this.dashboardData.orders = 2254 + Math.floor(Math.random() * 30);
      this.dashboardData.customers = 5842 + Math.floor(Math.random() * 15);
      this.dashboardData.averageRevenue = 156.30 + (Math.random() * 10 - 5);
      
      // Ajouter une commande aléatoire
      this.addRandomOrder();
      
      this.showToast('Tableau de bord rafraîchi avec succès!', 'success');
    }, 1000);
  }

  private addRandomOrder(): void {
    const customers = ['Marie Durand', 'Pierre Bernard', 'Julie Lambert', 'Nicolas Petit', 'Isabelle Roux'];
    const statuses: Order['status'][] = ['delivered', 'pending', 'processing', 'cancelled'];
    
    const newOrder: Order = {
      id: `#TS-${(Date.now() % 10000).toString().padStart(5, '0')}`,
      customer: customers[Math.floor(Math.random() * customers.length)],
      date: new Date().toLocaleDateString('fr-FR'),
      amount: Math.floor(Math.random() * 3000) + 500,
      status: statuses[Math.floor(Math.random() * statuses.length)]
    };
    
    this.dashboardData.recentOrders.unshift(newOrder);
    
    // Garder seulement les 7 dernières commandes
    if (this.dashboardData.recentOrders.length > 7) {
      this.dashboardData.recentOrders.pop();
    }
  }

  private showToast(message: string, type: 'success' | 'error' | 'info' | 'warning' = 'info'): void {
    const toast = document.createElement('div');
    toast.textContent = message;
    
    const colors = {
      success: '#10b981',
      error: '#ef4444',
      info: '#3b82f6',
      warning: '#f59e0b'
    };
    
    const icons = {
      success: '✓',
      error: '✗',
      info: 'ℹ',
      warning: '⚠'
    };
    
    toast.style.cssText = `
      position: fixed;
      top: 30px;
      right: 30px;
      background: ${colors[type]};
      color: white;
      padding: 16px 24px;
      border-radius: 12px;
      z-index: 9999;
      box-shadow: 0 10px 25px rgba(0,0,0,0.2);
      font-weight: 600;
      display: flex;
      align-items: center;
      gap: 12px;
      animation: slideIn 0.3s cubic-bezier(0.4, 0, 0.2, 1);
      max-width: 400px;
      backdrop-filter: blur(10px);
      border: 1px solid rgba(255, 255, 255, 0.2);
    `;
    
    toast.innerHTML = `
      <span style="font-size: 20px;">${icons[type]}</span>
      <span>${message}</span>
    `;
    
    document.body.appendChild(toast);
    
    setTimeout(() => {
      toast.style.animation = 'slideOut 0.3s cubic-bezier(0.4, 0, 0.2, 1)';
      setTimeout(() => {
        if (document.body.contains(toast)) {
          document.body.removeChild(toast);
        }
      }, 300);
    }, 4000);
  }

  getSalesChartHeight(amount: number): string {
    const maxAmount = Math.max(...this.dashboardData.monthlySales.map(s => s.amount));
    const height = (amount / maxAmount) * 100;
    return `${Math.max(height, 15)}%`;
  }

  getFormattedAmount(amount: number): string {
    if (amount >= 1000000) {
      return `${(amount / 1000000).toFixed(1)}M DT`;
    } else if (amount >= 1000) {
      return `${(amount / 1000).toFixed(0)}K DT`;
    }
    return `${amount} DT`;
  }

  simulateNewOrder(): void {
    const customers = ['Nouveau Client', 'Client VIP', 'Entreprise Corp', 'École Nationale'];
    const newOrder: Order = {
      id: `#TS-${(Date.now() % 100000).toString().padStart(5, '0')}`,
      customer: customers[Math.floor(Math.random() * customers.length)],
      date: new Date().toLocaleDateString('fr-FR'),
      amount: Math.floor(Math.random() * 5000) + 1000,
      status: 'pending'
    };
    
    this.dashboardData.recentOrders.unshift(newOrder);
    this.orderCount++;
    this.dashboardData.orders++;
    this.dashboardData.sales += newOrder.amount;
    
    // Ajouter une notification
    this.notifications.unshift({
      id: Date.now(),
      title: 'Nouvelle commande',
      message: `${newOrder.id} - ${newOrder.customer}`,
      time: 'À l\'instant',
      read: false,
      type: 'order'
    });
    
    this.updateUnreadNotifications();
    
    this.showToast(`Nouvelle commande ${newOrder.id} reçue! Montant: ${newOrder.amount.toLocaleString('fr-FR')} DT`, 'success');
  }

  simulateStockUpdate(): void {
    const randomIndex = Math.floor(Math.random() * this.dashboardData.popularProducts.length);
    const product = this.dashboardData.popularProducts[randomIndex];
    
    const stockStates: Array<'in-stock' | 'low-stock' | 'out-of-stock'> = ['in-stock', 'low-stock', 'out-of-stock'];
    const currentIndex = stockStates.indexOf(product.stock);
    const newIndex = (currentIndex + 1) % stockStates.length;
    
    product.stock = stockStates[newIndex];
    
    // Ajouter une notification si stock faible ou rupture
    if (product.stock !== 'in-stock') {
      this.notifications.unshift({
        id: Date.now(),
        title: 'Alerte stock',
        message: `${product.name}: ${this.getStockText(product.stock)}`,
        time: 'À l\'instant',
        read: false,
        type: 'stock'
      });
      this.updateUnreadNotifications();
    }
    
    this.showToast(`Stock mis à jour: ${product.name} - ${this.getStockText(product.stock)}`, 'info');
  }

  // Méthode pour obtenir la couleur du badge selon le type de notification
  getNotificationColor(type: Notification['type']): string {
    const colors = {
      'order': 'var(--primary-color)',
      'stock': 'var(--warning-color)',
      'message': 'var(--success-color)',
      'system': 'var(--info-color)'
    };
    return colors[type];
  }
}