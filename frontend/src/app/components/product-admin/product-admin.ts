import { Component, inject, signal, computed, OnInit, PLATFORM_ID, ViewChild, ElementRef } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { Product } from '../../models/product.model';
import { ProductService } from '../../services/product';
import { ToastService } from '../../services/toast.service';
import { ConfirmDialogService } from '../../services/confirm-dialog.service';

@Component({
  selector: 'app-product-admin',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './product-admin.html',
  styleUrl: './product-admin.css'
})
export class ProductAdminComponent implements OnInit {
  private http = inject(HttpClient);
  private platformId = inject(PLATFORM_ID);
  public productService = inject(ProductService);
  private toastService = inject(ToastService);
  private confirmService = inject(ConfirmDialogService);

  @ViewChild('fileInput') fileInput?: ElementRef<HTMLInputElement>;

  products = signal<Product[]>([]);
  isEditing = signal<boolean>(false);
  isSaving = signal<boolean>(false);
  
  categories = ['Electronics', 'Apparel', 'Accessories', 'Home'];

  // Form State
  currentProduct: Product = this.getEmptyProduct();
  selectedFile: File | null = null;

  // Pagination State (7 items per page)
  currentPage = signal<number>(1);
  pageSize = 7;

  // Compute total pages
  totalPages = computed(() => {
    return Math.ceil(this.products().length / this.pageSize) || 1;
  });

  // Slice 7 items for current page
  paginatedProducts = computed(() => {
    const start = (this.currentPage() - 1) * this.pageSize;
    const end = start + this.pageSize;
    return this.products().slice(start, end);
  });

  ngOnInit(): void {
    this.loadProducts();
  }

  loadProducts(): void {
    if (isPlatformBrowser(this.platformId)) {
      this.http.get<Product[]>('/api/products').subscribe({
        next: (data) => this.products.set(data),
        error: (err) => {
          console.error('Failed to load products:', err);
          this.toastService.error('Catalog Unavailable', 'Failed to retrieve products from server.');
        }
      });
    }
  }

  getEmptyProduct(): Product {
    return { id: 0, name: '', category: 'Electronics', price: 0, rating: 5.0, stock: 0, image: '' };
  }

  onFileSelected(event: any): void {
    const file: File = event.target.files[0];
    if (file) {
      if (file.size > 10 * 1024 * 1024) {
        this.toastService.warning('File Too Large', 'Maximum image file size is 10MB.');
        if (this.fileInput) {
          this.fileInput.nativeElement.value = '';
        }
        return;
      }
      this.selectedFile = file;
    }
  }

  // Combined single multipart request for saving/uploading products
  saveProduct(): void {
    if (!this.currentProduct.name || !this.currentProduct.name.trim()) {
      this.toastService.warning('Required Information', 'Please enter a product name before saving.');
      return;
    }

    if ((this.currentProduct.price ?? 0) < 0) {
      this.toastService.warning('Invalid Price', 'Product price cannot be negative.');
      return;
    }

    this.isSaving.set(true);

    const formData = new FormData();
    formData.append('name', this.currentProduct.name.trim());
    formData.append('category', this.currentProduct.category);
    formData.append('price', (this.currentProduct.price ?? 0).toString());
    formData.append('rating', (this.currentProduct.rating ?? 0).toString());
    formData.append('stock', (this.currentProduct.stock ?? 0).toString());

    if (this.selectedFile) {
      formData.append('image', this.selectedFile);
    }

    if (this.isEditing()) {
      this.http.put<Product>(`/api/products/${this.currentProduct.id}`, formData)
        .subscribe({
          next: () => {
            this.toastService.success('Product Updated', `"${this.currentProduct.name}" has been updated successfully.`);
            this.isSaving.set(false);
            this.loadProducts();
            this.resetForm();
          },
          error: (err) => {
            this.isSaving.set(false);
            console.error('Failed to update product:', err);
            const msg = err.error?.message || 'Failed to update product on the server.';
            this.toastService.error('Update Failed', msg);
          }
        });
    } else {
      this.http.post<Product>('/api/products', formData)
        .subscribe({
          next: () => {
            this.toastService.success('Product Created', `"${this.currentProduct.name}" was uploaded successfully.`);
            this.isSaving.set(false);
            this.loadProducts();
            this.resetForm();
          },
          error: (err) => {
            this.isSaving.set(false);
            console.error('Failed to upload product:', err);
            const msg = err.error?.message || 'Failed to upload product to the server.';
            this.toastService.error('Upload Failed', msg);
          }
        });
    }
  }

  // Quick Stock Actions directly from the Admin Table
  adjustStock(product: Product, delta: number): void {
    const currentStock = product.stock ?? 0;
    const newStock = Math.max(0, currentStock + delta);
    if (newStock === currentStock) return;

    const updatedProduct = { ...product, stock: newStock };
    this.http.put<Product>(`/api/products/${product.id}`, updatedProduct)
      .subscribe({
        next: () => {
          this.products.update(prods => prods.map(p => p.id === product.id ? updatedProduct : p));
        },
        error: (err) => {
          console.error('Failed to update stock:', err);
          this.toastService.error('Stock Update Failed', err.error?.message || 'Failed to update product stock.');
        }
      });
  }
  
  editProduct(product: Product): void {
    this.currentProduct = { ...product };
    this.isEditing.set(true);
    this.selectedFile = null;
    if (this.fileInput) {
      this.fileInput.nativeElement.value = '';
    }
  }

  async deleteProduct(product: Product): Promise<void> {
    if (!product || product.id === undefined) return;

    const confirmed = await this.confirmService.confirm({
      title: 'Delete Product',
      message: `Are you sure you want to permanently delete "${product.name}"? This action cannot be reversed.`,
      confirmText: 'Delete Permanently',
      cancelText: 'Cancel',
      type: 'danger'
    });

    if (confirmed) {
      this.productService.deleteProduct(product.id).subscribe({
        next: () => {
          this.toastService.success('Product Removed', `"${product.name}" was successfully deleted.`);
          this.loadProducts();
        },
        error: (err) => {
          console.error('Failed to delete product:', err);
          const msg = err.error?.message || 'Could not delete product from server.';
          this.toastService.error('Delete Failed', msg);
        }
      });
    }
  }

  resetForm(): void {
    this.currentProduct = this.getEmptyProduct();
    this.selectedFile = null;
    this.isEditing.set(false);
    if (this.fileInput) {
      this.fileInput.nativeElement.value = '';
    }
  }

  // Pagination Control Methods
  goToPage(page: number): void {
    if (page >= 1 && page <= this.totalPages()) {
      this.currentPage.set(page);
    }
  }

  nextPage(): void {
    if (this.currentPage() < this.totalPages()) {
      this.currentPage.update(p => p + 1);
    }
  }

  prevPage(): void {
    if (this.currentPage() > 1) {
      this.currentPage.update(p => p - 1);
    }
  }
}
