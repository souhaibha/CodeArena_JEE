import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { Router, RouterLink } from '@angular/router';
import { catchError, switchMap, throwError } from 'rxjs';
import { AuthService } from '../../core/auth.service';
import { BrandLogoComponent } from '../../shared/brand-logo.component';
import { ThemeToggleComponent } from '../../shared/theme-toggle.component';
import { BinaryMatrixBgComponent } from '../../shared/binary-matrix-bg.component';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, BrandLogoComponent, ThemeToggleComponent, BinaryMatrixBgComponent],
  template: `
    <div class="relative min-h-screen bg-surface-subtle text-on-surface font-body flex items-center justify-center p-lg sm:p-2xl overflow-hidden">
      <!-- Bidirectional Matrix Binary (0/1) Rising & Falling Background -->
      <app-binary-matrix-bg />

      <!-- Top-right Animated Light/Dark switch -->
      <app-theme-toggle class="fixed top-5 right-5 z-20" />

      <main class="relative z-10 w-full max-w-md ca-animate-scale">
        <section aria-labelledby="login-title" class="w-full ca-card p-xl sm:p-2xl flex flex-col gap-xl shadow-2xl border-outline-strong/80">
          <!-- Wordmark + Title -->
          <div class="flex flex-col gap-md">
            <a routerLink="/" class="inline-flex items-center text-on-surface w-fit">
              <app-brand-logo />
            </a>
            <div class="flex flex-col gap-xs pt-xs">
              <h1 id="login-title" class="font-title text-[28px] leading-[34px] font-semibold tracking-[-0.03em] text-on-surface">
                Welcome <span class="font-editorial font-normal text-[34px]">back.</span>
              </h1>
              <p class="font-body text-body-sm text-on-surface-muted">Sign in to access your course exercises and submissions.</p>
            </div>
          </div>

          <!-- Form -->
          <form (ngSubmit)="submit()" class="flex flex-col gap-lg" novalidate>
            <label class="flex flex-col gap-xs">
              <span class="font-label text-label-md text-on-surface">Username or email</span>
              <input
                type="text"
                name="identifier"
                [(ngModel)]="identifier"
                autocomplete="username"
                placeholder="student"
                class="w-full px-md py-2.5 rounded border border-outline bg-surface text-body-md text-on-surface placeholder:text-on-surface-muted focus:border-on-surface focus:outline-none transition-colors"
              />
            </label>

            <div class="flex flex-col gap-xs">
              <label for="login-password" class="font-label text-label-md text-on-surface">Password</label>
              <div class="relative flex items-center">
                <input
                  id="login-password"
                  [type]="showPassword ? 'text' : 'password'"
                  name="password"
                  [(ngModel)]="password"
                  autocomplete="current-password"
                  [attr.aria-invalid]="errorMsg ? 'true' : null"
                  [ngClass]="errorMsg ? 'border-verdict-wa bg-verdict-wa-bg' : 'border-outline bg-surface focus:border-on-surface'"
                  class="w-full pl-md pr-2xl py-2.5 rounded border text-body-md text-on-surface placeholder:text-on-surface-muted focus:outline-none transition-colors"
                />
                <button
                  type="button"
                  (click)="showPassword = !showPassword"
                  [attr.aria-label]="showPassword ? 'Hide password' : 'Show password'"
                  class="absolute right-sm inline-flex items-center justify-center w-7 h-7 rounded-sm text-on-surface-muted hover:text-on-surface"
                >
                  @if (showPassword) {
                    <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/>
                      <line x1="1" y1="1" x2="23" y2="23"/>
                    </svg>
                  } @else {
                    <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
                      <circle cx="12" cy="12" r="3"/>
                    </svg>
                  }
                </button>
              </div>
              @if (errorMsg) {
                <span role="alert" class="font-body text-body-sm text-on-verdict-wa-bg">{{ errorMsg }}</span>
              }
            </div>

            <button
              type="submit"
              [disabled]="submitting"
              class="w-full inline-flex items-center justify-center px-lg py-2.5 rounded ca-btn-primary disabled:opacity-50 font-label text-label-md"
            >
              {{ submitting ? 'Signing in...' : 'Sign in ↗' }}
            </button>
          </form>

          <!-- Footer link -->
          <div class="pt-md border-t border-outline text-center">
            <p class="font-body text-body-sm text-on-surface-muted">
              No account yet?
              <a routerLink="/register" class="font-label text-label-md text-on-surface underline underline-offset-4 ml-xs">Create one</a>
            </p>
          </div>
        </section>
      </main>
    </div>
  `
})
export class LoginComponent implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  identifier = '';
  password = '';
  showPassword = false;
  submitting = false;
  errorMsg = '';

  ngOnInit() {
    this.auth.initCsrf();
  }

  submit() {
    this.errorMsg = '';
    if (!this.identifier.trim() || !this.password) {
      this.errorMsg = 'Invalid username or password.';
      return;
    }

    this.submitting = true;
    const payload = {
      login: this.identifier.trim(),
      password: this.password
    };
    this.http
      .post('/api/auth/login', payload)
      .pipe(
        catchError((err) => {
          if (err?.status === 403) {
            return this.http
              .get('/api/auth/csrf')
              .pipe(switchMap(() => this.http.post('/api/auth/login', payload)));
          }
          return throwError(() => err);
        })
      )
      .subscribe({
      next: () => {
        this.auth.refreshSession().subscribe((user) => {
          this.submitting = false;
          const destination = this.auth.landingPath();
          if (!user || !destination) {
            this.errorMsg = 'Your account could not be loaded. Please try again.';
            return;
          }
          this.router.navigateByUrl(destination);
        });
      },
      error: (err) => {
        this.submitting = false;
        this.errorMsg = err?.error?.error || err?.error?.message || 'Invalid username or password.';
      }
    });
  }
}
