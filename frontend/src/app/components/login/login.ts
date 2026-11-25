import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { ToastService } from '../../services/toast.service';
import { AlertBannerComponent } from '../alert-banner/alert-banner.component';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule, AlertBannerComponent],
  templateUrl: './login.html',
  styleUrl: './login.css'
})
export class LoginComponent {
  private authService = inject(AuthService);
  private router = inject(Router);
  private toastService = inject(ToastService);

  isSignUp = false;
  isSubmitting = signal<boolean>(false);
  formError = signal<string>('');
  formSuccess = signal<string>('');

  form = {
    username: '',
    email: '',
    contactNo: '',
    password: '',
    role: 'USER'
  };

  toggleMode(): void {
    this.isSignUp = !this.isSignUp;
    this.formError.set('');
    this.formSuccess.set('');
  }

  submit(): void {
    this.formError.set('');
    this.formSuccess.set('');

    if (!this.form.username || !this.form.username.trim()) {
      this.formError.set('Please enter your username.');
      return;
    }

    if (!this.form.password || !this.form.password.trim()) {
      this.formError.set('Please enter your password.');
      return;
    }

    this.isSubmitting.set(true);

    if (this.isSignUp) {
      this.authService.signup(this.form).subscribe({
        next: (res) => {
          this.isSubmitting.set(false);
          const successMsg = res?.message || 'Registration successful! Please log in.';
          this.formSuccess.set(successMsg);
          this.toastService.success('Registration Complete', successMsg);
          this.isSignUp = false;
        },
        error: (err) => {
          this.isSubmitting.set(false);
          const message = err.error?.message || (typeof err.error === 'string' ? err.error : 'Registration failed. Please check your details.');
          this.formError.set(message);
        }
      });
    } else {
      this.authService.login({ username: this.form.username.trim(), password: this.form.password }).subscribe({
        next: () => {
          this.isSubmitting.set(false);
          this.toastService.success('Welcome Back', `Successfully signed in as ${this.form.username}`);
          if (this.authService.isAdmin()) {
            this.router.navigate(['/admin']);
          } else {
            this.router.navigate(['/products']);
          }
        },
        error: (err) => {
          this.isSubmitting.set(false);
          const message = err.error?.message || (typeof err.error === 'string' ? err.error : 'Invalid username or password.');
          this.formError.set(message);
        }
      });
    }
  }
}
