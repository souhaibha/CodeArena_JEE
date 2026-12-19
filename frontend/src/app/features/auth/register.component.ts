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
    <div class="relative min-h-screen ca-obsidian ca-grid-bg font-body flex items-center justify-center p-lg sm:p-2xl overflow-hidden">
      <div class="pointer-events-none absolute -top-24 -left-24 w-[420px] h-[420px] rounded-full ca-aurora-emerald blur-3xl" aria-hidden="true"></div>
      <div class="pointer-events-none absolute -bottom-24 -right-24 w-[420px] h-[420px] rounded-full ca-aurora-amber blur-3xl" aria-hidden="true"></div>
      <main class="relative z-10 w-full max-w-md ca-animate-scale">
        <section aria-labelledby="register-title" class="w-full ca-bento-dark p-xl sm:p-2xl flex flex-col gap-xl">
          <!-- Wordmark + Title -->
          <div class="flex flex-col gap-md">
            <a routerLink="/" class="inline-flex items-center gap-2.5 text-white w-fit rounded-sm">
              <span class="inline-flex items-center justify-center px-2 py-1 rounded bg-emerald-500/15 text-emerald-400 border border-emerald-500/35 font-code text-code-sm font-bold">{{ '{ }' }}</span>
              <span class="font-title font-bold text-[19px] tracking-[-0.03em] text-white">CodeArena</span>
            </a>
            <div class="flex flex-col gap-xs pt-xs">
              <h1 id="register-title" class="font-title text-[26px] leading-[32px] font-bold tracking-[-0.03em] text-white">Create an account</h1>
              <p class="font-body text-body-sm text-slate-400">Join your engineering classes and start solving problems.</p>
            </div>
          </div>

          <!-- Form -->
          <form (ngSubmit)="submit()" class="flex flex-col gap-lg" novalidate>
            <label class="flex flex-col gap-xs">
              <span class="font-label text-label-md text-slate-200">Username</span>
              <input
                type="text"
                name="username"
                [(ngModel)]="username"
                autocomplete="username"
                placeholder="yassine.bennani"
                [attr.aria-invalid]="usernameError ? 'true' : null"
                [ngClass]="usernameError ? 'border-rose-500/60 bg-rose-950/30 focus:border-rose-400 focus:ring-rose-500/25' : 'border-white/15 bg-black/40 focus:border-emerald-400 focus:ring-emerald-500/25'"
                class="w-full px-md py-2.5 rounded-lg border text-body-md text-white placeholder:text-slate-500 focus:ring-2 focus:outline-none transition-all duration-state-change"
              />
              @if (usernameError) {
                <span role="alert" class="font-body text-body-sm text-rose-400">{{ usernameError }}</span>
              }
            </label>

            <label class="flex flex-col gap-xs">
              <span class="font-label text-label-md text-slate-200">Email</span>
              <input
                type="email"
                name="email"
                [(ngModel)]="email"
                autocomplete="email"
                placeholder="y.bennani@ensiasd.ac.ma"
                class="w-full px-md py-2.5 rounded-lg border border-white/15 bg-black/40 text-body-md text-white placeholder:text-slate-500 focus:border-emerald-400 focus:ring-2 focus:ring-emerald-500/25 focus:outline-none transition-all duration-state-change"
              />
            </label>

            <div class="flex flex-col gap-xs">
              <label for="register-password" class="font-label text-label-md text-slate-200">Password</label>
              <div class="relative flex items-center">
                <input
                  id="register-password"
                  [type]="showPassword ? 'text' : 'password'"
                  name="password"
                  [(ngModel)]="password"
                  autocomplete="new-password"
                  aria-describedby="password-hint"
                  class="w-full pl-md pr-2xl py-2.5 rounded-lg border border-white/15 bg-black/40 text-body-md text-white placeholder:text-slate-500 focus:border-emerald-400 focus:ring-2 focus:ring-emerald-500/25 focus:outline-none transition-all duration-state-change"
                />
                <button
                  type="button"
                  (click)="showPassword = !showPassword"
                  [attr.aria-label]="showPassword ? 'Hide password' : 'Show password'"
                  class="absolute right-sm inline-flex items-center justify-center w-7 h-7 rounded-sm text-slate-400 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-400"
                >
                  <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
                    <circle cx="12" cy="12" r="3"/>
                  </svg>
                </button>
              </div>
              <span id="password-hint" class="font-body text-body-sm text-slate-500">At least 8 characters.</span>
            </div>

            <div class="flex flex-col gap-xs">
              <label for="register-confirm-password" class="font-label text-label-md text-slate-200">Confirm password</label>
              <div class="relative flex items-center">
                <input
                  id="register-confirm-password"
                  [type]="showConfirm ? 'text' : 'password'"
                  name="confirmPassword"
                  [(ngModel)]="confirmPassword"
                  autocomplete="new-password"
                  class="w-full pl-md pr-2xl py-2.5 rounded-lg border border-white/15 bg-black/40 text-body-md text-white placeholder:text-slate-500 focus:border-emerald-400 focus:ring-2 focus:ring-emerald-500/25 focus:outline-none transition-all duration-state-change"
                />
                <button
                  type="button"
                  (click)="showConfirm = !showConfirm"
                  [attr.aria-label]="showConfirm ? 'Hide password' : 'Show password'"
                  class="absolute right-sm inline-flex items-center justify-center w-7 h-7 rounded-sm text-slate-400 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-400"
                >
                  <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
                    <circle cx="12" cy="12" r="3"/>
                  </svg>
                </button>
              </div>
            </div>

            @if (formError) {
              <div role="alert" class="rounded-lg border border-rose-500/40 bg-rose-950/40 px-md py-sm font-body text-body-sm text-rose-300">
                {{ formError }}
              </div>
            }

            <p class="font-body text-body-sm text-slate-500">New accounts are created with the Student role.</p>

            <button
              type="submit"
              [disabled]="submitting"
              class="w-full inline-flex items-center justify-center px-lg py-3 rounded-xl ca-btn-emerald disabled:opacity-50 font-title text-[14.5px]"
            >
              {{ submitting ? 'Creating account...' : 'Create account →' }}
            </button>
          </form>

          <!-- Footer link -->
          <div class="pt-md border-t border-white/10 text-center">
            <p class="font-body text-body-sm text-slate-400">
              Already have an account?
              <a routerLink="/login" class="font-label text-label-md text-emerald-400 hover:underline ml-xs">Sign in</a>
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
