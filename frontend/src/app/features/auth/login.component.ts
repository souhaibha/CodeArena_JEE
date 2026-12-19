import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <div class="min-h-screen ca-auth-backdrop text-on-surface font-body flex items-center justify-center p-lg sm:p-2xl">
      <main class="w-full max-w-md">
        <section aria-labelledby="login-title" class="w-full ca-card p-xl sm:p-2xl flex flex-col gap-xl">
          <!-- Wordmark + Title -->
          <div class="flex flex-col gap-md">
            <a routerLink="/" class="inline-flex items-center gap-sm text-on-surface w-fit rounded-sm group">
              <span class="inline-flex items-center justify-center px-2 py-1 rounded ca-brand-icon font-code text-code-sm font-bold">{{ '{ }' }}</span>
              <span class="font-title font-bold text-[18px] text-on-surface">CodeArena</span>
            </a>
            <div class="flex flex-col gap-xs pt-xs">
              <h1 id="login-title" class="font-title text-[24px] leading-[32px] font-bold text-on-surface">Welcome back</h1>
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
                placeholder="yassine.bennani"
                class="w-full px-md py-2.5 rounded border border-outline bg-surface text-body-md text-on-surface placeholder:text-on-surface-muted focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-all duration-state-change ease-state-change"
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
                  [ngClass]="errorMsg ? 'border-verdict-wa bg-verdict-wa-bg focus:border-verdict-wa focus:ring-rose-500/20' : 'border-outline bg-surface focus:border-primary focus:ring-primary/20'"
                  class="w-full pl-md pr-2xl py-2.5 rounded border text-body-md text-on-surface placeholder:text-on-surface-muted focus:ring-2 focus:outline-none transition-all duration-state-change ease-state-change"
                />
                <button
                  type="button"
                  (click)="showPassword = !showPassword"
                  [attr.aria-label]="showPassword ? 'Hide password' : 'Show password'"
                  class="absolute right-sm inline-flex items-center justify-center w-7 h-7 rounded-sm text-on-surface-muted hover:text-on-surface focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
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
              {{ submitting ? 'Logging in...' : 'Log in' }}
            </button>
          </form>

          <!-- Footer link -->
          <div class="pt-md border-t border-outline text-center">
            <p class="font-body text-body-sm text-on-surface-muted">
              No account yet?
              <a routerLink="/register" class="font-label text-label-md text-primary hover:underline ml-xs">Create one</a>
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
    this.http.post('/api/auth/login', {
      login: this.identifier.trim(),
      password: this.password
    }).subscribe({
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
