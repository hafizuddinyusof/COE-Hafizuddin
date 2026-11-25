import { Component, OnInit, signal, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { Product } from '../../models/product.model';
import { ProductService } from '../../services/product';

@Component({
  selector: 'app-product-detail',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './product-detail.html',
  styleUrl: './product-detail.css'
})
export class ProductDetailComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private http = inject(HttpClient);
  public productService = inject(ProductService);

  product = signal<Product | null>(null);
  isLoading = signal<boolean>(true);
  errorMessage = signal<string>('');
  errorDetails = signal<string>('');

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (id && !isNaN(+id)) {
      this.fetchProductById(+id);
    } else {
      this.errorMessage.set('Invalid or missing product ID in URL.');
      this.isLoading.set(false);
    }
  }

  fetchProductById(id: number): void {
    this.isLoading.set(true);
    this.errorMessage.set('');
    this.errorDetails.set('');

    this.http.get<Product>(`/api/products/${id}`).subscribe({
      next: (data) => {
        this.product.set(data);
        this.isLoading.set(false);
      },
      error: (err) => {
        console.error('Failed to load product:', err);
        const msg = err.error?.message || 'Product could not be found or has been removed.';
        this.errorMessage.set(msg);
        this.errorDetails.set(`Status: ${err.status} | Endpoint: /api/products/${id}`);
        this.isLoading.set(false);
      }
    });
  }

  retry(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (id && !isNaN(+id)) {
      this.fetchProductById(+id);
    }
  }
}
