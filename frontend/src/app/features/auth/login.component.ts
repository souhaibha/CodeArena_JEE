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
    <div class="min-h-screen bg-surface-subtle text-on-surface font-body flex items-center justify-center p-2xl">
      <main class="w-full" style="max-width: 400px;">
        <section aria-labelledby="login-title" class="w-full bg-surface border border-outline rounded p-2xl flex flex-col gap-xl">
          <!-- Wordmark + Title -->
          <div class="flex flex-col gap-lg">
            <a routerLink="/" class="inline-flex items-center gap-sm text-on-surface w-fit focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary rounded-sm">
              <span class="font-code text-code-md text-primary px-xs py-xs rounded-sm bg-surface-subtle border border-outline">{{ '{ }' }}</span>
              <span class="font-code text-card-title text-on-surface">CodeArena</span>
            </a>
            <h1 id="login-title" class="font-title text-section-heading text-on-surface">Log in</h1>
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
                class="w-full px-md py-sm rounded border border-outline bg-surface text-body-md text-on-surface placeholder:text-on-surface-muted focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none transition-colors duration-state-change ease-state-change"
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
                  [ngClass]="errorMsg ? 'border-verdict-wa bg-verdict-wa-bg focus:border-verdict-wa focus:ring-verdict-wa' : 'border-outline bg-surface focus:border-primary focus:ring-primary'"
                  class="w-full pl-md pr-2xl py-sm rounded border text-body-md text-on-surface placeholder:text-on-surface-muted focus:ring-1 focus:outline-none transition-colors duration-state-change ease-state-change"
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
              class="w-full inline-flex items-center justify-center px-lg py-sm rounded bg-primary text-on-primary hover:bg-primary-hover disabled:opacity-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary transition-colors duration-state-change ease-state-change font-label text-label-md"
            >
              {{ submitting ? 'Logging in...' : 'Log in' }}
            </button>
          </form>

          <!-- Footer link -->
          <div class="pt-md border-t border-outline">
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
        this.auth.refreshSession().subscribe(() => {
          this.submitting = false;
          this.router.navigate(['/problems']);
        });
      },
      error: (err) => {
        this.submitting = false;
        if (err?.status === 404 || err?.status === 0) {
          // Dev stub fallback when /api/auth/login is not yet wired
          this.router.navigate(['/problems']);
          return;
        }
        this.errorMsg = err?.error?.error || err?.error?.message || 'Invalid username or password.';
      }
    });
  }
}
