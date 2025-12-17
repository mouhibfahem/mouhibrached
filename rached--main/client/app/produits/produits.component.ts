import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { HttpClient, HttpClientModule } from '@angular/common/http';
import { RouterModule, Router } from '@angular/router';
import { ProductService } from '../services/product.service';

// Interface maintenant définie dans le service
interface Product {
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

@Component({
  selector: 'app-produits',
  standalone: true,
  imports: [
    CommonModule, 
    FormsModule, 
    ReactiveFormsModule, 
    HttpClientModule,
    RouterModule
  ],
  templateUrl: './produits.component.html',
  styleUrls: ['./produits.component.scss']
})
export class ProduitsComponent implements OnInit {
  // Données des produits
  products: Product[] = [];
  filteredProducts: Product[] = [];
  
  // Filtres
  selectedCategory: string = 'Tous les produits';
  selectedStatus: string = 'Tous';
  searchQuery: string = '';
  
  // Pagination
  currentPage: number = 1;
  itemsPerPage: number = 10;
  totalPages: number = 1;
  
  // Modal
  showModal: boolean = false;
  modalTitle: string = '';
  isEditing: boolean = false;
  selectedProduct: Product | null = null;
  
  // Formulaire
  productForm!: FormGroup;
  
  // Upload d'image
  selectedFile: File | null = null;
  imagePreview: string | ArrayBuffer | null = null;
  
  // Catégories
  categories: string[] = [];

  // État de chargement
  loading: boolean = false;

  constructor(
    private fb: FormBuilder,
    private http: HttpClient,
    private router: Router,
    private productService: ProductService
  ) {
    this.initForm();
  }
  
  ngOnInit(): void {
    this.loadProducts();
    this.loadCategories();
  }
  
  private initForm(): void {
    this.productForm = this.fb.group({
      name: ['', [Validators.required, Validators.minLength(3)]],
      category: ['', Validators.required],
      regularPrice: [0, [Validators.required, Validators.min(0)]],
      salePrice: [0, [Validators.min(0)]],
      isOnSale: [false],
      discountPercentage: [0],
      stock: [0, [Validators.required, Validators.min(0)]],
      description: ['', Validators.required],
      sku: ['', Validators.required],
      brand: ['', Validators.required],
      status: ['in-stock', Validators.required]
    });

    // Écouter les changements pour calculer automatiquement
    this.productForm.get('regularPrice')?.valueChanges.subscribe(() => {
      this.calculateSalePrice();
    });

    this.productForm.get('discountPercentage')?.valueChanges.subscribe(() => {
      this.calculateSalePrice();
    });

    this.productForm.get('isOnSale')?.valueChanges.subscribe(() => {
      this.calculateSalePrice();
    });
  }
  
  loadCategories(): void {
    // Récupérer les catégories depuis les produits existants
    const serviceCategories = this.productService.getCategories();
    if (serviceCategories.length > 0) {
      this.categories = serviceCategories;
    } else {
      // Catégories par défaut
      this.categories = [
        'Ordinateurs',
        'Téléphones',
        'Tablettes',
        'Accessoires',
        'Gaming',
        'TV & Audio',
        'Photographie',
        'Maison Connectée'
      ];
    }
  }

  private calculateSalePrice(): void {
    const regularPrice = this.productForm.get('regularPrice')?.value || 0;
    const discountPercentage = this.productForm.get('discountPercentage')?.value || 0;
    const isOnSale = this.productForm.get('isOnSale')?.value;

    if (isOnSale && discountPercentage > 0) {
      const discountAmount = (regularPrice * discountPercentage) / 100;
      const salePrice = regularPrice - discountAmount;
      this.productForm.get('salePrice')?.setValue(salePrice, { emitEvent: false });
    } else {
      this.productForm.get('salePrice')?.setValue(0, { emitEvent: false });
    }
  }
  
  loadProducts(): void {
    this.loading = true;

    // Prefer server products when available, fallback to local/demo
    this.productService.fetchProductsFromServer().subscribe(serverProducts => {
      if (serverProducts && serverProducts.length > 0) {
        // Map server product shape to client Product interface
        this.products = serverProducts.map((sp: any, idx: number) => {
          const qty = typeof sp.quantity === 'number' ? sp.quantity : (typeof sp.stock === 'number' ? sp.stock : (sp.stock && !isNaN(Number(sp.stock)) ? Number(sp.stock) : 0));
          return {
            id: idx + 1,
            name: sp.name || 'Produit',
            category: sp.category || 'Autre',
            price: sp.price || 0,
            regularPrice: sp.price || 0,
            salePrice: sp.salePrice || 0,
            stock: qty,
            sales: sp.sales || 0,
            status: (qty === 0) ? 'out-of-stock' : (qty <= 10 ? 'low-stock' : 'in-stock'),
            image: sp.imageUrl || this.getDefaultImageByCategory(sp.category),
            description: sp.description || '',
            lastUpdated: sp.createdAt ? new Date(sp.createdAt).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
            sku: sp.sku || '',
            brand: sp.brand || '',
            rating: sp.rating || 4.5,
            discountPercentage: sp.discountPercentage || 0,
            isOnSale: sp.isOnSale || false
          } as Product;
        });

        // update local service cache as well
        this.products.forEach(p => this.productService.addProduct(p));

        this.filteredProducts = [...this.products];
        this.updatePagination();
        this.loading = false;
        return;
      }

      // fallback to local/demo if server returns nothing
      const productsFromService = this.productService.getProducts();

      if (productsFromService && productsFromService.length > 0) {
        this.products = productsFromService;
        this.filteredProducts = [...this.products];
        this.updatePagination();
        this.loading = false;
      } else {
        // Si le service est vide, charger les données de démo
        setTimeout(() => {
          this.products = [
            {
              id: 1,
              name: 'MacBook Pro M2 14"',
              category: 'Ordinateurs',
              price: 1899,
              regularPrice: 2199,
              salePrice: 1899,
              stock: 25,
              sales: 342,
              status: 'in-stock',
              image: 'assets/products/macbook-real.svg',
              description: 'Ordinateur portable Apple avec processeur M2, 16GB RAM, 512GB SSD',
              lastUpdated: '2024-01-15',
              sku: 'APP-MBP-M2-14-512',
              brand: 'Apple',
              rating: 4.8,
              discountPercentage: 15,
              isOnSale: true
            },
            {
              id: 2,
              name: 'iPhone 14 Pro',
              category: 'Téléphones',
              price: 1199,
              regularPrice: 1299,
              salePrice: 1199,
              stock: 8,
              sales: 298,
              status: 'low-stock',
              image: 'assets/products/iphone-real.svg',
              description: 'Smartphone Apple iPhone 14 Pro 256GB, écran Super Retina XDR',
              lastUpdated: '2024-01-10',
              sku: 'APP-IPH14-PRO-256',
              brand: 'Apple',
              rating: 4.7,
              discountPercentage: 8,
              isOnSale: true
            }
          ];

          // Sauvegarder les produits dans le service
          this.products.forEach(product => {
            const existingProduct = this.productService.getProductById(product.id);
            if (!existingProduct) {
              this.productService.addProduct(product);
            }
          });

          this.filteredProducts = [...this.products];
          this.updatePagination();
          this.loading = false;
        }, 1500);
      }
    });
  }
  
  applyFilters(): void {
    this.filteredProducts = this.products.filter(product => {
      // Filtre par catégorie
      if (this.selectedCategory !== 'Tous les produits' && product.category !== this.selectedCategory) {
        return false;
      }
      
      // Filtre par statut
      if (this.selectedStatus !== 'Tous' && product.status !== this.selectedStatus) {
        return false;
      }
      
      // Filtre par recherche
      if (this.searchQuery) {
        const query = this.searchQuery.toLowerCase();
        return (
          product.name.toLowerCase().includes(query) ||
          product.category.toLowerCase().includes(query) ||
          product.sku.toLowerCase().includes(query) ||
          product.brand.toLowerCase().includes(query) ||
          product.description.toLowerCase().includes(query)
        );
      }
      
      return true;
    });
    
    this.currentPage = 1;
    this.updatePagination();
  }
  
  updatePagination(): void {
    this.totalPages = Math.ceil(this.filteredProducts.length / this.itemsPerPage);
  }
  
  get paginatedProducts(): Product[] {
    const startIndex = (this.currentPage - 1) * this.itemsPerPage;
    const endIndex = startIndex + this.itemsPerPage;
    return this.filteredProducts.slice(startIndex, endIndex);
  }
  
  get totalProducts(): number {
    return this.filteredProducts.length;
  }
  
  get totalInStock(): number {
    return this.products.filter(p => p.status === 'in-stock').length;
  }
  
  get totalLowStock(): number {
    return this.products.filter(p => p.status === 'low-stock').length;
  }
  
  get totalOutOfStock(): number {
    return this.products.filter(p => p.status === 'out-of-stock').length;
  }
  
  get totalOnSale(): number {
    return this.products.filter(p => p.isOnSale).length;
  }
  
  get totalValue(): number {
    return this.products.reduce((sum, product) => sum + (product.price * product.stock), 0);
  }
  
  goToPage(page: number): void {
    if (page >= 1 && page <= this.totalPages) {
      this.currentPage = page;
    }
  }
  
  getPageNumbers(): number[] {
    const pages = [];
    const maxPages = 5;
    
    if (this.totalPages <= maxPages) {
      for (let i = 1; i <= this.totalPages; i++) {
        pages.push(i);
      }
    } else {
      let start = Math.max(1, this.currentPage - 2);
      let end = Math.min(this.totalPages, start + maxPages - 1);
      
      if (end - start < maxPages - 1) {
        start = Math.max(1, end - maxPages + 1);
      }
      
      for (let i = start; i <= end; i++) {
        pages.push(i);
      }
    }
    
    return pages;
  }
  
  // Navigation
  goToDashboard(): void {
    this.router.navigate(['/dashboard']);
  }
  
  // CRUD operations
  openAddModal(): void {
    this.modalTitle = 'Ajouter un nouveau produit';
    this.isEditing = false;
    this.selectedProduct = null;
    this.productForm.reset({
      name: '',
      category: '',
      regularPrice: 0,
      salePrice: 0,
      isOnSale: false,
      discountPercentage: 0,
      stock: 0,
      description: '',
      sku: '',
      brand: '',
      status: 'in-stock'
    });
    this.selectedFile = null;
    this.imagePreview = null;
    this.showModal = true;
  }
  
  openEditModal(product: Product): void {
    this.modalTitle = 'Modifier le produit';
    this.isEditing = true;
    this.selectedProduct = product;
    
    this.productForm.patchValue({
      name: product.name,
      category: product.category,
      regularPrice: product.regularPrice,
      salePrice: product.salePrice,
      isOnSale: product.isOnSale,
      discountPercentage: product.discountPercentage,
      stock: product.stock,
      description: product.description,
      sku: product.sku,
      brand: product.brand,
      status: product.status
    });
    
    this.imagePreview = product.image;
    this.showModal = true;
  }
  
  closeModal(): void {
    this.showModal = false;
    this.productForm.reset({
      name: '',
      category: '',
      regularPrice: 0,
      salePrice: 0,
      isOnSale: false,
      discountPercentage: 0,
      stock: 0,
      description: '',
      sku: '',
      brand: '',
      status: 'in-stock'
    });
    this.selectedFile = null;
    this.imagePreview = null;
  }

  // Clear localStorage and reload seeded demo products so images show
  resetDemoProducts(): void {
    if (confirm('Réinitialiser les produits de démonstration ? Ceci supprimera les produits enregistrés localement.')) {
      this.productService.clearStorage();
      this.loadProducts();
      this.showToast('Produits réinitialisés et rechargés', 'success');
    }
  }
  
  onFileSelected(event: any): void {
    const file = event.target.files[0];
    if (file) {
      this.selectedFile = file;
      
      // Vérifier la taille du fichier (max 5MB)
      if (file.size > 5 * 1024 * 1024) {
        this.showToast('Le fichier est trop volumineux (max 5MB)', 'error');
        return;
      }
      
      const reader = new FileReader();
      reader.onload = (e) => {
        this.imagePreview = e.target?.result || null;
        this.showToast('Image chargée avec succès', 'success');
      };
      reader.onerror = (error) => {
        console.error('Erreur lors de la lecture du fichier:', error);
        this.showToast('Erreur lors du chargement de l\'image', 'error');
      };
      reader.readAsDataURL(file);
    }
  }
  
  triggerFileInput(): void {
    const fileInput = document.getElementById('productImage') as HTMLInputElement;
    fileInput.click();
  }
  
  // CORRECTION CRITIQUE : saveProduct() - Version corrigée
  saveProduct(): void {
    if (this.productForm.invalid) {
      this.markFormGroupTouched(this.productForm);
      return;
    }
    
    const formValue = this.productForm.value;
    const finalPrice = formValue.isOnSale && formValue.salePrice > 0 ? formValue.salePrice : formValue.regularPrice;
    
    this.loading = true;

    // Always attempt to save on server first; fallback to local if server is unreachable
    const tryUploadToServer = true;

    const performLocalSave = () => {
      // existing simulated local save flow
      setTimeout(() => {
        if (this.isEditing && this.selectedProduct) {
        // Mise à jour du produit
        const index = this.products.findIndex(p => p.id === this.selectedProduct!.id);
        if (index !== -1) {
          // CORRECTION : Garder l'image DataURL si disponible, sinon utiliser l'image existante
          let productImage = this.selectedProduct!.image;
          if (this.imagePreview && typeof this.imagePreview === 'string') {
            productImage = this.imagePreview;
          }
          
          const updatedProduct = {
            ...this.selectedProduct!,
            ...formValue,
            price: finalPrice,
            lastUpdated: new Date().toISOString().split('T')[0],
            image: productImage
          };
          
          this.products[index] = updatedProduct;
          
          // Mettre à jour le service
          this.productService.updateProduct(updatedProduct);
          
          this.applyFilters();
          this.showToast('Produit mis à jour avec succès', 'success');
        }
        } else {
        // Création d'un nouveau produit
        // CORRECTION : Utiliser l'imagePreview (DataURL) ou une image par défaut basée sur la catégorie
        let productImage = '';
        
        if (this.imagePreview && typeof this.imagePreview === 'string') {
          // Utiliser la DataURL de l'image uploadée
          productImage = this.imagePreview;
        } else {
          // Utiliser une image par défaut basée sur la catégorie
          productImage = this.getDefaultImageByCategory(formValue.category);
        }
        
        const newProduct: Product = {
          id: this.products.length > 0 ? Math.max(...this.products.map(p => p.id)) + 1 : 1,
          name: formValue.name,
          category: formValue.category,
          price: finalPrice,
          regularPrice: formValue.regularPrice,
          salePrice: formValue.salePrice,
          stock: formValue.stock,
          sales: 0,
          status: formValue.status,
          image: productImage,
          description: formValue.description,
          lastUpdated: new Date().toISOString().split('T')[0],
          sku: formValue.sku,
          brand: formValue.brand,
          rating: Math.random() * 2 + 3,  // Note aléatoire entre 3 et 5
          discountPercentage: formValue.discountPercentage,
          isOnSale: formValue.isOnSale
        };
        
        this.products.unshift(newProduct);
        
        // Ajouter le produit au service
        this.productService.addProduct(newProduct);
        
        // Ajouter la catégorie si elle n'existe pas
        if (!this.categories.includes(formValue.category)) {
          this.categories.push(formValue.category);
        }
        
        this.applyFilters();
        this.showToast('Produit créé avec succès', 'success');
        }

        this.closeModal();
        this.loading = false;
      }, 1500);
    };

    if (tryUploadToServer) {
      const fd = new FormData();
      fd.append('name', this.productForm.value.name);
      fd.append('category', this.productForm.value.category);
      fd.append('price', String(finalPrice));
      fd.append('sales', '0');
      fd.append('stock', String(this.productForm.value.stock));
      fd.append('status', this.productForm.value.status);
      fd.append('description', this.productForm.value.description);
      fd.append('sku', this.productForm.value.sku);
      fd.append('brand', this.productForm.value.brand);
      if (this.selectedFile) fd.append('image', this.selectedFile, this.selectedFile.name);

      this.productService.createProductOnServer(fd).subscribe(res => {
        if (res && res._id) {
          // Use server response to build product object and persist locally as well
          const serverProduct: any = res;
          const newProduct: any = {
            id: this.products.length > 0 ? Math.max(...this.products.map(p => p.id)) + 1 : 1,
            name: serverProduct.name,
            category: serverProduct.category,
            price: serverProduct.price,
            regularPrice: serverProduct.price,
            salePrice: 0,
            stock: serverProduct.quantity || serverProduct.stock || 0,
            sales: serverProduct.sales || 0,
            status: (serverProduct.quantity === 0 || serverProduct.stock === 0) ? 'out-of-stock' : ( (serverProduct.quantity && serverProduct.quantity <= 10) || serverProduct.stock === 'low-stock' ? 'low-stock' : 'in-stock' ),
            image: serverProduct.imageUrl || this.getDefaultImageByCategory(serverProduct.category),
            description: serverProduct.description || '',
            lastUpdated: new Date().toISOString().split('T')[0],
            sku: serverProduct.sku || '',
            brand: serverProduct.brand || '',
            rating: 4.5,
            discountPercentage: 0,
            isOnSale: false
          };

          this.products.unshift(newProduct);
          this.productService.addProduct(newProduct);
          if (!this.categories.includes(newProduct.category)) this.categories.push(newProduct.category);

          this.applyFilters();
          this.showToast('Produit enregistré sur le serveur et localement', 'success');
          this.closeModal();
          this.loading = false;
        } else {
          // Fallback to local save if server fails
          this.showToast('Échec de l\'envoi au serveur — sauvegarde locale effectuée', 'warning');
          performLocalSave();
        }
      }, err => {
        console.error('Upload error', err);
        this.showToast('Erreur réseau — sauvegarde locale effectuée', 'error');
        performLocalSave();
      });
    } else {
      performLocalSave();
    }
  }
  
  // Méthode pour obtenir une image par défaut basée sur la catégorie
  private getDefaultImageByCategory(category: string): string {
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
  
  deleteProduct(product: Product): void {
    if (confirm(`Êtes-vous sûr de vouloir supprimer "${product.name}" ? Cette action est irréversible.`)) {
      this.loading = true;
      
      setTimeout(() => {
        const index = this.products.findIndex(p => p.id === product.id);
        if (index !== -1) {
          this.products.splice(index, 1);
          
          // Supprimer du service
          this.productService.deleteProduct(product.id);
          
          this.applyFilters();
          this.showToast('Produit supprimé avec succès', 'success');
        }
        this.loading = false;
      }, 1000);
    }
  }
  
  updateStock(product: Product, newStock: number): void {
    if (newStock < 0) return;
    
    const updatedProduct = {
      ...product,
      stock: newStock,
      status: this.getStockStatus(newStock)
    };
    
    const index = this.products.findIndex(p => p.id === product.id);
    if (index !== -1) {
      this.products[index] = {
        ...updatedProduct,
        lastUpdated: new Date().toISOString().split('T')[0]
      };
      
      // Mettre à jour le service
      this.productService.updateProduct(this.products[index]);
      
      this.applyFilters();
      this.showToast('Stock mis à jour avec succès', 'success');
    }
  }
  
  private getStockStatus(stock: number): 'in-stock' | 'low-stock' | 'out-of-stock' {
    if (stock === 0) return 'out-of-stock';
    if (stock <= 10) return 'low-stock';
    return 'in-stock';
  }
  
  viewProductDetails(product: Product): void {
    alert(`Détails du produit :\n\nNom: ${product.name}\nCatégorie: ${product.category}\nMarque: ${product.brand}\nSKU: ${product.sku}\nPrix: ${product.price} DT\nStock: ${product.stock}\nStatut: ${this.getStatusText(product.status)}\nDescription: ${product.description}`);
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

  // Retourne le src final de l'image en gérant DataURLs, URLs externes et assets locaux
  getImageSrc(product: Product): string {
    if (!product) return 'assets/products/macbook.svg';

    // Support both server-side `imageUrl` and client `image` fields
    const candidate = ((product as any).image || (product as any).imageUrl) || '';
    if (!candidate) return 'assets/products/macbook.svg';

    const img = candidate.toString();
    if (img.startsWith('http') || img.startsWith('data:') || img.startsWith('assets/') || img.startsWith('/assets/') || img.startsWith('/uploads/')) {
      return img;
    }

    return 'assets/products/' + img;
  }
  
  exportToCSV(): void {
    const headers = ['ID', 'Nom', 'Catégorie', 'SKU', 'Marque', 'Prix Régulier', 'Prix Soldé', 'Prix Actuel', 'Stock', 'Statut', 'En Solde'];
    const csvData = this.filteredProducts.map(product => [
      product.id,
      `"${product.name}"`,
      product.category,
      product.sku,
      product.brand,
      product.regularPrice.toFixed(2),
      product.isOnSale ? product.salePrice.toFixed(2) : 'N/A',
      product.price.toFixed(2),
      product.stock,
      this.getStatusText(product.status),
      product.isOnSale ? 'Oui' : 'Non'
    ]);
    
    const csvContent = [
      headers.join(','),
      ...csvData.map(row => row.join(','))
    ].join('\n');
    
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `produits_${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    
    this.showToast('Export CSV généré avec succès', 'success');
  }
  
  private markFormGroupTouched(formGroup: FormGroup): void {
    Object.values(formGroup.controls).forEach(control => {
      control.markAsTouched();
      if (control instanceof FormGroup) {
        this.markFormGroupTouched(control);
      }
    });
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