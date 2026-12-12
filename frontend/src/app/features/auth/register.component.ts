import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <div class="min-h-screen bg-surface-subtle text-on-surface font-body flex items-center justify-center p-lg sm:p-2xl">
      <main class="w-full max-w-md">
        <section aria-labelledby="register-title" class="w-full bg-surface border border-outline rounded-md p-xl sm:p-2xl flex flex-col gap-xl">
          <!-- Wordmark + Title -->
          <div class="flex flex-col gap-lg">
            <a routerLink="/" class="inline-flex items-center gap-sm text-on-surface w-fit rounded-sm">
              <span class="font-code text-code-md text-primary px-xs py-xs rounded-sm bg-surface-subtle border border-outline">{{ '{ }' }}</span>
              <span class="font-code text-card-title text-on-surface">CodeArena</span>
            </a>
            <h1 id="register-title" class="font-title text-section-heading text-on-surface">Create an account</h1>
          </div>

          <!-- Form -->
          <form (ngSubmit)="submit()" class="flex flex-col gap-lg" novalidate>
            <label class="flex flex-col gap-xs">
              <span class="font-label text-label-md text-on-surface">Username</span>
              <input
                type="text"
                name="username"
                [(ngModel)]="username"
                autocomplete="username"
                placeholder="yassine.bennani"
                [attr.aria-invalid]="usernameError ? 'true' : null"
                [ngClass]="usernameError ? 'border-verdict-wa bg-verdict-wa-bg focus:border-verdict-wa focus:ring-verdict-wa' : 'border-outline bg-surface focus:border-primary focus:ring-primary'"
                class="w-full px-md py-sm rounded border text-body-md text-on-surface placeholder:text-on-surface-muted focus:ring-1 focus:outline-none transition-colors duration-state-change ease-state-change"
              />
              @if (usernameError) {
                <span role="alert" class="font-body text-body-sm text-on-verdict-wa-bg">{{ usernameError }}</span>
              }
            </label>

            <label class="flex flex-col gap-xs">
              <span class="font-label text-label-md text-on-surface">Email</span>
              <input
                type="email"
                name="email"
                [(ngModel)]="email"
                autocomplete="email"
                placeholder="y.bennani@ensiasd.ac.ma"
                class="w-full px-md py-sm rounded border border-outline bg-surface text-body-md text-on-surface placeholder:text-on-surface-muted focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none transition-colors duration-state-change ease-state-change"
              />
            </label>

            <div class="flex flex-col gap-xs">
              <label for="register-password" class="font-label text-label-md text-on-surface">Password</label>
              <div class="relative flex items-center">
                <input
                  id="register-password"
                  [type]="showPassword ? 'text' : 'password'"
                  name="password"
                  [(ngModel)]="password"
                  autocomplete="new-password"
                  aria-describedby="password-hint"
                  class="w-full pl-md pr-2xl py-sm rounded border border-outline bg-surface text-body-md text-on-surface placeholder:text-on-surface-muted focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none transition-colors duration-state-change ease-state-change"
                />
                <button
                  type="button"
                  (click)="showPassword = !showPassword"
                  [attr.aria-label]="showPassword ? 'Hide password' : 'Show password'"
                  class="absolute right-sm inline-flex items-center justify-center w-7 h-7 rounded-sm text-on-surface-muted hover:text-on-surface focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
                >
                  <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
                    <circle cx="12" cy="12" r="3"/>
                  </svg>
                </button>
              </div>
              <span id="password-hint" class="font-body text-body-sm text-on-surface-muted">At least 8 characters.</span>
            </div>

            <div class="flex flex-col gap-xs">
              <label for="register-confirm-password" class="font-label text-label-md text-on-surface">Confirm password</label>
              <div class="relative flex items-center">
                <input
                  id="register-confirm-password"
                  [type]="showConfirm ? 'text' : 'password'"
                  name="confirmPassword"
                  [(ngModel)]="confirmPassword"
                  autocomplete="new-password"
                  class="w-full pl-md pr-2xl py-sm rounded border border-outline bg-surface text-body-md text-on-surface placeholder:text-on-surface-muted focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none transition-colors duration-state-change ease-state-change"
                />
                <button
                  type="button"
                  (click)="showConfirm = !showConfirm"
                  [attr.aria-label]="showConfirm ? 'Hide password' : 'Show password'"
                  class="absolute right-sm inline-flex items-center justify-center w-7 h-7 rounded-sm text-on-surface-muted hover:text-on-surface focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
                >
                  <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
                    <circle cx="12" cy="12" r="3"/>
                  </svg>
                </button>
              </div>
            </div>

            @if (formError) {
              <div role="alert" class="rounded border border-verdict-wa bg-verdict-wa-bg px-md py-sm font-body text-body-sm text-on-verdict-wa-bg">
                {{ formError }}
              </div>
            }

            <p class="font-body text-body-sm text-on-surface-muted">New accounts are created with the Student role.</p>

            <button
              type="submit"
              [disabled]="submitting"
              class="w-full inline-flex items-center justify-center px-lg py-sm rounded bg-primary text-on-primary hover:bg-primary-hover disabled:opacity-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary transition-colors duration-state-change ease-state-change font-label text-label-md"
            >
              {{ submitting ? 'Creating account...' : 'Create account' }}
            </button>
          </form>

          <!-- Footer link -->
          <div class="pt-md border-t border-outline">
            <p class="font-body text-body-sm text-on-surface-muted">
              Already have an account?
              <a routerLink="/login" class="font-label text-label-md text-primary hover:underline ml-xs">Log in</a>
            </p>
          </div>
        </section>
      </main>
    </div>
  `
})
export class RegisterComponent implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  username = '';
  email = '';
  password = '';
  confirmPassword = '';
  showPassword = false;
  showConfirm = false;
  submitting = false;
  usernameError = '';
  formError = '';

  ngOnInit() {
    this.auth.initCsrf();
  }

  submit() {
    this.usernameError = '';
    this.formError = '';

    if (!this.username.trim()) {
      this.usernameError = 'Username is required.';
      return;
    }
    if (!this.email.trim()) {
      this.formError = 'Email is required.';
      return;
    }
    if (this.password.length < 8) {
      this.formError = 'Password must be at least 8 characters.';
      return;
    }
    if (this.password !== this.confirmPassword) {
      this.formError = 'Passwords do not match.';
      return;
    }

    this.submitting = true;
    this.http.post('/api/auth/register', {
      username: this.username.trim(),
      email: this.email.trim(),
      password: this.password
    }).subscribe({
      next: () => {
        this.auth.refreshSession().subscribe((user) => {
          this.submitting = false;
          const destination = this.auth.landingPath();
          if (!user || !destination) {
            this.formError = 'Your account was created, but your session could not be loaded. Please log in.';
            return;
          }
          this.router.navigateByUrl(destination);
        });
      },
      error: (err) => {
        this.submitting = false;
        const msg = err?.error?.error || err?.error?.message || 'Unable to create account.';
        if (msg.toLowerCase().includes('username')) {
          this.usernameError = msg;
        } else {
          this.formError = msg;
        }
      }
    });
  }
}
