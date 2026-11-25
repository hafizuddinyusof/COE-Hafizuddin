import { Routes } from '@angular/router';
import { ProductListComponent } from './components/product-list/product-list';
import { ProductDetailComponent } from './components/product-detail/product-detail';
import { ProductAdminComponent } from './components/product-admin/product-admin';
import { LoginComponent } from './components/login/login';
import { NotFoundComponent } from './components/not-found/not-found.component';
import { adminGuard } from './guard/auth.guard';

export const routes: Routes = [
  { path: '', redirectTo: 'products', pathMatch: 'full' },
  { path: 'products', component: ProductListComponent },
  { path: 'products/:id', component: ProductDetailComponent },
  { path: 'login', component: LoginComponent },
  { path: 'signup', redirectTo: 'login', pathMatch: 'full' },
  { path: 'admin', component: ProductAdminComponent, canActivate: [adminGuard] },
  { path: '**', component: NotFoundComponent }
];
