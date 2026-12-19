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
    <div class="relative min-h-screen ca-obsidian ca-grid-bg font-body flex items-center justify-center p-lg sm:p-2xl overflow-hidden">
      <div class="pointer-events-none absolute -top-24 -left-24 w-[420px] h-[420px] rounded-full ca-aurora-emerald blur-3xl" aria-hidden="true"></div>
      <div class="pointer-events-none absolute -bottom-24 -right-24 w-[420px] h-[420px] rounded-full ca-aurora-amber blur-3xl" aria-hidden="true"></div>
      <main class="relative z-10 w-full max-w-md ca-animate-scale">
        <section aria-labelledby="login-title" class="w-full ca-bento-dark p-xl sm:p-2xl flex flex-col gap-xl">
          <!-- Wordmark + Title -->
          <div class="flex flex-col gap-md">
            <a routerLink="/" class="inline-flex items-center gap-2.5 text-white w-fit rounded-sm group">
              <span class="inline-flex items-center justify-center px-2 py-1 rounded bg-emerald-500/15 text-emerald-400 border border-emerald-500/35 font-code text-code-sm font-bold">{{ '{ }' }}</span>
              <span class="font-title font-bold text-[19px] tracking-[-0.03em] text-white">CodeArena</span>
            </a>
            <div class="flex flex-col gap-xs pt-xs">
              <h1 id="login-title" class="font-title text-[26px] leading-[32px] font-bold tracking-[-0.03em] text-white">Welcome back</h1>
              <p class="font-body text-body-sm text-slate-400">Sign in to access your course exercises and Docker sandbox.</p>
            </div>
          </div>

          <!-- Form -->
          <form (ngSubmit)="submit()" class="flex flex-col gap-lg" novalidate>
            <label class="flex flex-col gap-xs">
              <span class="font-label text-label-md text-slate-200">Username or email</span>
              <input
                type="text"
                name="identifier"
                [(ngModel)]="identifier"
                autocomplete="username"
                placeholder="student"
                class="w-full px-md py-2.5 rounded-lg border border-white/15 bg-black/40 text-body-md text-white placeholder:text-slate-500 focus:border-emerald-400 focus:ring-2 focus:ring-emerald-500/25 focus:outline-none transition-all duration-state-change"
              />
            </label>

            <div class="flex flex-col gap-xs">
              <label for="login-password" class="font-label text-label-md text-slate-200">Password</label>
              <div class="relative flex items-center">
                <input
                  id="login-password"
                  [type]="showPassword ? 'text' : 'password'"
                  name="password"
                  [(ngModel)]="password"
                  autocomplete="current-password"
                  [attr.aria-invalid]="errorMsg ? 'true' : null"
                  [ngClass]="errorMsg ? 'border-rose-500/60 bg-rose-950/30 focus:border-rose-400 focus:ring-rose-500/25' : 'border-white/15 bg-black/40 focus:border-emerald-400 focus:ring-emerald-500/25'"
                  class="w-full pl-md pr-2xl py-2.5 rounded-lg border text-body-md text-white placeholder:text-slate-500 focus:ring-2 focus:outline-none transition-all duration-state-change"
                />
                <button
                  type="button"
                  (click)="showPassword = !showPassword"
                  [attr.aria-label]="showPassword ? 'Hide password' : 'Show password'"
                  class="absolute right-sm inline-flex items-center justify-center w-7 h-7 rounded-sm text-slate-400 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-400"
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
                <span role="alert" class="font-body text-body-sm text-rose-400">{{ errorMsg }}</span>
              }
            </div>

            <button
              type="submit"
              [disabled]="submitting"
              class="w-full inline-flex items-center justify-center px-lg py-3 rounded-xl ca-btn-emerald disabled:opacity-50 font-title text-[14.5px]"
            >
              {{ submitting ? 'Signing in...' : 'Sign in →' }}
            </button>
          </form>

          <!-- Footer link -->
          <div class="pt-md border-t border-white/10 text-center">
            <p class="font-body text-body-sm text-slate-400">
              No account yet?
              <a routerLink="/register" class="font-label text-label-md text-emerald-400 hover:underline ml-xs">Create one</a>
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
