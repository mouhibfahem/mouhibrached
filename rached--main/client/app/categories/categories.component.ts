import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { ProductService, Product } from '../services/product.service';
import { Subscription } from 'rxjs';

interface Category {
  name: string;
  icon: string;
  color: string;
}

@Component({
  selector: 'app-categories',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './categories.component.html',
  styleUrls: ['./categories.component.scss']
})
export class CategoriesComponent implements OnInit, OnDestroy {
  searchQuery = '';
  selectedCategory: string = 'all';
  sortBy: 'name' | 'price' | 'rating' = 'name';
  
  products: Product[] = [];
  filteredProducts: Product[] = [];
  
  categories: Category[] = [
    { name: 'all', icon: 'fas fa-th', color: '#F5E6D3' },
    { name: 'Ordinateurs', icon: 'fas fa-laptop', color: '#E8D0B3' },
    { name: 'Téléphones', icon: 'fas fa-mobile-alt', color: '#D4BFA0' },
    { name: 'Gaming', icon: 'fas fa-gamepad', color: '#C0AD8C' },
    { name: 'Tablettes', icon: 'fas fa-tablet-alt', color: '#D4BFA0' },
    { name: 'Accessoires', icon: 'fas fa-keyboard', color: '#C0AD8C' },
    { name: 'TV & Audio', icon: 'fas fa-tv', color: '#F5E6D3' },
    { name: 'Photographie', icon: 'fas fa-camera', color: '#E8D0B3' },
    { name: 'Maison Connectée', icon: 'fas fa-home', color: '#D4BFA0' }
  ];
  
  viewMode: 'grid' | 'list' = 'grid';
  loading: boolean = true;
  private subscription: Subscription = new Subscription();

  productToDelete: Product | null = null;
  showDeleteConfirm: boolean = false;

  constructor(private productService: ProductService) {}

  ngOnInit(): void {
    console.log('✅ CategoriesComponent initialisé');
    
    this.loadProducts();
    
    this.subscription = this.productService.products$.subscribe(products => {
      console.log('📦 PRODUITS REÇUS DU SERVICE:', products.length);
      
      this.products = products;
      this.updateCategoriesFromProducts();
      this.filterProducts();
      this.loading = false;
    });
  }

  ngOnDestroy(): void {
    this.subscription.unsubscribe();
  }

  loadProducts(): void {
    this.loading = true;
    this.products = this.productService.getProducts();
    console.log('📥 Produits chargés depuis service:', this.products.length);
    this.updateCategoriesFromProducts();
    this.filterProducts();
    
    setTimeout(() => {
      this.loading = false;
    }, 500);
  }

  updateCategoriesFromProducts(): void {
    const uniqueCategories = [...new Set(this.products.map(p => p.category))];
    
    uniqueCategories.forEach(categoryName => {
      if (categoryName && !this.categories.find(c => c.name === categoryName)) {
        this.categories.push({
          name: categoryName,
          icon: this.getCategoryIcon(categoryName),
          color: this.getCategoryColor(categoryName)
        });
      }
    });
  }

  confirmDelete(product: Product): void {
    this.productToDelete = product;
    this.showDeleteConfirm = true;
  }

  deleteProduct(): void {
    if (this.productToDelete) {
      const productName = this.productToDelete.name;
      
      this.productService.deleteProduct(this.productToDelete.id);
      
      this.products = this.productService.getProducts();
      this.filterProducts();
      
      this.showToast(`Produit "${productName}" supprimé avec succès`, 'success');
      
      this.cancelDelete();
    }
  }

  cancelDelete(): void {
    this.productToDelete = null;
    this.showDeleteConfirm = false;
  }

  getCategoryCount(categoryName: string): number {
    if (categoryName === 'all') {
      return this.products.length;
    }
    return this.products.filter(p => p.category === categoryName).length;
  }

  getAllProductsCount(): number {
    return this.products.length;
  }

  isCategoryActive(categoryName: string): boolean {
    return this.selectedCategory === categoryName;
  }

  filterProducts(): void {
    let result = [...this.products];
    
    if (this.searchQuery.trim()) {
      const query = this.searchQuery.toLowerCase();
      result = result.filter(product =>
        product.name.toLowerCase().includes(query) ||
        product.description.toLowerCase().includes(query) ||
        product.category.toLowerCase().includes(query) ||
        product.brand.toLowerCase().includes(query) ||
        product.sku.toLowerCase().includes(query)
      );
    }
    
    if (this.selectedCategory !== 'all') {
      result = result.filter(product => product.category === this.selectedCategory);
    }
    
    result.sort((a, b) => {
      switch (this.sortBy) {
        case 'name':
          return a.name.localeCompare(b.name);
        case 'price':
          return a.price - b.price;
        case 'rating':
          return b.rating - a.rating;
        default:
          return 0;
      }
    });
    
    this.filteredProducts = result;
  }

  onSearch(): void {
    this.filterProducts();
  }

  selectCategory(category: string): void {
    this.selectedCategory = category;
    this.filterProducts();
  }

  changeSort(sortBy: 'name' | 'price' | 'rating'): void {
    this.sortBy = sortBy;
    this.filterProducts();
  }

  toggleViewMode(): void {
    this.viewMode = this.viewMode === 'grid' ? 'list' : 'grid';
  }

  getStars(rating: number): number[] {
    return Array(5).fill(0).map((_, i) => i < Math.floor(rating) ? 1 : 0);
  }

  getProductImage(product: Product): string {
    if (!product.image || product.image.trim() === '') {
      return this.getDefaultImageByCategory(product.category);
    }
    
    if (product.image.startsWith('data:')) {
      return product.image;
    }
    
    if (product.image.startsWith('http://') || product.image.startsWith('https://')) {
      return product.image;
    }
    
    if (!product.image.includes('/') && 
        !product.image.startsWith('http') && 
        !product.image.startsWith('data:')) {
      return this.getDefaultImageByCategory(product.category);
    }
    
    return this.getDefaultImageByCategory(product.category);
  }

  private getDefaultImageByCategory(category: string): string {
    const defaultImages: { [key: string]: string } = {
      'Ordinateurs': 'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=400&h=300&fit=crop',
      'Téléphones': 'https://images.unsplash.com/photo-1592750475338-74b7b21085ab?w=400&h=300&fit=crop',
      'Tablettes': 'https://images.unsplash.com/photo-1544244015-0df4b3ffc6b0?w=400&h=300&fit=crop',
      'Gaming': 'https://images.unsplash.com/photo-1606144042614-b2417e99c4e3?w=400&h=300&fit=crop',
      'Accessoires': 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=400&h=300&fit=crop',
      'TV & Audio': 'https://images.unsplash.com/photo-1593640408182-31c70c8268f5?w=400&h=300&fit=crop',
      'Photographie': 'https://images.unsplash.com/photo-1516035069371-29a1b244cc32?w=400&h=300&fit=crop',
      'Maison Connectée': 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=400&h=300&fit=crop',
      'default': 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=400&h=300&fit=crop'
    };
    
    return defaultImages[category] || defaultImages['default'];
  }

  addToCart(product: Product): void {
    this.showToast(`"${product.name}" ajouté au panier !`, 'success');
  }

  viewDetails(product: Product): void {
    alert(`Détails du produit:\n\n` +
          `Nom: ${product.name}\n` +
          `Catégorie: ${product.category}\n` +
          `Marque: ${product.brand}\n` +
          `SKU: ${product.sku}\n` +
          `Prix: ${product.price} DT\n` +
          `Prix régulier: ${product.regularPrice} DT\n` +
          `En solde: ${product.isOnSale ? 'Oui' : 'Non'}\n` +
          `Remise: ${product.discountPercentage}%\n` +
          `Stock: ${product.stock} unités\n` +
          `Statut: ${this.getStatusText(product.status)}\n` +
          `Note: ${product.rating}/5\n` +
          `Description: ${product.description}`);
  }

  getStatusText(status: string): string {
    const statusMap: { [key: string]: string } = {
      'in-stock': 'En stock',
      'low-stock': 'Stock faible',
      'out-of-stock': 'Rupture'
    };
    return statusMap[status] || 'Inconnu';
  }

  getStatusClass(status: string): string {
    const classMap: { [key: string]: string } = {
      'in-stock': 'status-in-stock',
      'low-stock': 'status-low-stock',
      'out-of-stock': 'status-out-of-stock'
    };
    return classMap[status] || '';
  }

  getCategoryIcon(categoryName: string): string {
    const iconMap: { [key: string]: string } = {
      'Ordinateurs': 'fas fa-laptop',
      'Téléphones': 'fas fa-mobile-alt',
      'Gaming': 'fas fa-gamepad',
      'Tablettes': 'fas fa-tablet-alt',
      'Accessoires': 'fas fa-keyboard',
      'TV & Audio': 'fas fa-tv',
      'Photographie': 'fas fa-camera',
      'Maison Connectée': 'fas fa-home',
      'Audio': 'fas fa-headphones',
      'Moniteurs': 'fas fa-desktop'
    };
    return iconMap[categoryName] || 'fas fa-box';
  }

  getCategoryColor(categoryName: string): string {
    const colors = ['#F5E6D3', '#E8D0B3', '#D4BFA0', '#C0AD8C', '#AB9B79'];
    const index = this.categories.findIndex(c => c.name === categoryName);
    return colors[index % colors.length] || '#F5E6D3';
  }

  getTotalStock(): number {
    return this.products.reduce((sum, p) => sum + p.stock, 0);
  }

  getAverageRating(): string {
    if (this.products.length === 0) return '0.0';
    const total = this.products.reduce((sum, p) => sum + p.rating, 0);
    return (total / this.products.length).toFixed(1);
  }

  getTotalValue(): number {
    return this.products.reduce((sum, p) => sum + (p.price * p.stock), 0);
  }

  getTotalProducts(): number {
    return this.products.length;
  }

  getTotalCategories(): number {
    const uniqueCategories = new Set(this.products.map(p => p.category));
    return uniqueCategories.size;
  }

  getProductsOnSale(): number {
    return this.products.filter(p => p.isOnSale).length;
  }

  getLowStockProducts(): number {
    return this.products.filter(p => p.status === 'low-stock').length;
  }

  refreshProducts(): void {
    this.loading = true;
    this.loadProducts();
  }
  
  forceRefresh(): void {
    console.log('🔄 Forcer le rafraîchissement...');
    this.loading = true;
    
    this.productService.clearStorage();
    setTimeout(() => {
      this.loadProducts();
    }, 1000);
  }
  
  private showToast(message: string, type: 'success' | 'error' | 'info' | 'warning'): void {
    const toast = document.createElement('div');
    toast.textContent = message;
    toast.className = `toast toast-${type}`;
    document.body.appendChild(toast);
    
    setTimeout(() => {
      toast.style.animation = 'fadeOut 0.3s ease';
      setTimeout(() => {
        if (document.body.contains(toast)) {
          document.body.removeChild(toast);
        }
      }, 300);
    }, 3000);
  }
}