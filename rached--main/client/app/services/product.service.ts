import { Injectable, inject } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { HttpClient } from '@angular/common/http';
import { catchError } from 'rxjs/operators';
import { of } from 'rxjs';

export interface Product {
  id: number;
  name: string;
  category: string;
  price: number;
  regularPrice: number;
  salePrice: number;
  stock: number;
  sales: number;
  status: 'in-stock' | 'low-stock' | 'out-of-stock';
  image: string;
  description: string;
  lastUpdated: string;
  sku: string;
  brand: string;
  rating: number;
  discountPercentage: number;
  isOnSale: boolean;
}

@Injectable({
  providedIn: 'root'
})
export class ProductService {
  private products: Product[] = [];
  private productsSubject = new BehaviorSubject<Product[]>(this.products);
  products$ = this.productsSubject.asObservable();

  private http = inject(HttpClient);

  constructor() {
    this.loadFromLocalStorage();
  }

  // Méthodes pour manipuler les produits
  getProducts(): Product[] {
    return [...this.products];
  }

  getProductsByCategory(category: string): Product[] {
    return this.products.filter(product => product.category === category);
  }

  getCategories(): string[] {
    const categories = this.products.map(product => product.category);
    return [...new Set(categories)];
  }

  addProduct(product: Product): void {
    console.log('📤 Ajout produit au service:', product.name);
    this.products.push(product);
    this.updateProducts();
  }

  // Try to create product on server with FormData (image + fields)
  createProductOnServer(formData: FormData) {
    return this.http.post<any>('/api/products', formData).pipe(
      catchError(err => {
        console.error('Erreur API createProductOnServer', err);
        return of(null);
      })
    );
  }

  // Fetch products from server
  fetchProductsFromServer() {
    return this.http.get<Product[]>('/api/products').pipe(
      catchError(err => {
        console.error('Erreur API fetchProductsFromServer', err);
        return of([] as Product[]);
      })
    );
  }

  updateProduct(updatedProduct: Product): void {
    const index = this.products.findIndex(p => p.id === updatedProduct.id);
    if (index !== -1) {
      console.log('🔄 Mise à jour produit:', updatedProduct.name);
      this.products[index] = updatedProduct;
      this.updateProducts();
    }
  }

  deleteProduct(productId: number): void {
    this.products = this.products.filter(p => p.id !== productId);
    this.updateProducts();
  }

  getProductById(id: number): Product | undefined {
    return this.products.find(p => p.id === id);
  }

  // Mettre à jour et sauvegarder
  private updateProducts(): void {
    console.log('💾 Mise à jour des produits:', this.products.length);
    this.productsSubject.next([...this.products]);
    this.saveToLocalStorage();
  }

  // Persistance locale
  private saveToLocalStorage(): void {
    try {
      // Optimiser les DataURL trop grandes et normaliser les chemins d'images
      const optimizedProducts = this.products.map(product => {
        let img = product.image || '';

        // Keep data URLs and server uploads as valid paths. Only normalize legacy asset names.
        // Do NOT replace long data URLs automatically — keep user-uploaded images intact.
        if (typeof img === 'string') {
          img = img.replace('macbook.svg', 'macbook-real.svg')
                   .replace('iphone.svg', 'iphone-real.svg')
                   .replace('ps5.svg', 'ps5-real.svg')
                   .replace('samsung.svg', 'samsung-real.svg')
                   .replace('ipad.svg', 'ipad-real.svg')
                   .replace('default-product.jpg', 'assets/products/macbook-real.svg');
        }

        return {
          ...product,
          image: img
        };
      });
      
      localStorage.setItem('products', JSON.stringify(optimizedProducts));
      console.log('💾 Produits sauvegardés dans localStorage');
    } catch (error) {
      console.error('❌ Erreur de sauvegarde:', error);
    }
  }

  private loadFromLocalStorage(): void {
    try {
      const savedProducts = localStorage.getItem('products');
      if (savedProducts) {
        const parsed: Product[] = JSON.parse(savedProducts);

        // Normaliser les images et appliquer des images locales par défaut si nécessaire
        this.products = parsed.map(p => {
          let img = (p.image || '').toString().trim();

          // Si aucune image ou placeholder ancien, utiliser une image par catégorie
          if (!img || img === 'default-product.jpg') {
            img = this.getDefaultImageForCategory(p.category);
          }

          // Si c'est juste un nom de fichier (pas http, data, assets, ni /uploads), préfixer
          if (!img.startsWith('http') && !img.startsWith('data:') && !img.startsWith('assets/') && !img.startsWith('/assets/') && !img.startsWith('/uploads/')) {
            img = 'assets/products/' + img;
          }

          // Normaliser noms anciens -> nouveaux (-real) (n'affecte pas /uploads/ paths)
          if (typeof img === 'string') {
            img = img.replace('macbook.svg', 'macbook-real.svg')
                     .replace('iphone.svg', 'iphone-real.svg')
                     .replace('ps5.svg', 'ps5-real.svg')
                     .replace('samsung.svg', 'samsung-real.svg')
                     .replace('ipad.svg', 'ipad-real.svg');
          }

          return {
            ...p,
            image: img
          };
        });

        this.productsSubject.next([...this.products]);
        console.log('📥 Produits chargés depuis localStorage:', this.products.length);
      }
    } catch (error) {
      console.error('❌ Erreur de chargement:', error);
      this.products = [];
    }
  }

  clearStorage(): void {
    localStorage.removeItem('products');
    this.products = [];
    this.productsSubject.next([]);
    console.log('🗑️ localStorage vidé');
  }

  // Fournit une image locale par défaut basée sur la catégorie (mirroir de la logique dans le composant)
  private getDefaultImageForCategory(category: string): string {
    const defaultImages: { [key: string]: string } = {
      'Ordinateurs': 'assets/products/macbook-real.svg',
      'Téléphones': 'assets/products/iphone-real.svg',
      'Tablettes': 'assets/products/ipad-real.svg',
      'Gaming': 'assets/products/ps5-real.svg',
      'Accessoires': 'assets/products/ps5-real.svg',
      'TV & Audio': 'assets/products/ps5-real.svg',
      'Photographie': 'assets/products/macbook-real.svg',
      'Maison Connectée': 'assets/products/macbook-real.svg',
      'default': 'assets/products/macbook-real.svg'
    };

    return defaultImages[category] || defaultImages['default'];
  }
}