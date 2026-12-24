import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { Router, RouterLink } from '@angular/router';
import { catchError, switchMap, throwError } from 'rxjs';
import { AuthService } from '../../core/auth.service';
import { I18nService } from '../../core/i18n.service';
import { ToastService } from '../../core/toast.service';
import { StudentOnboardingService } from '../../core/student-onboarding.service';
import { BrandLogoComponent } from '../../shared/brand-logo.component';
import { ThemeToggleComponent } from '../../shared/theme-toggle.component';
import { LangToggleComponent } from '../../shared/lang-toggle.component';
import { BinaryMatrixBgComponent } from '../../shared/binary-matrix-bg.component';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, BrandLogoComponent, ThemeToggleComponent, LangToggleComponent, BinaryMatrixBgComponent],
  template: `
    <div class="relative min-h-screen bg-surface-subtle text-on-surface font-body flex flex-col items-center justify-center p-lg pt-20 sm:p-2xl sm:pt-24 overflow-hidden">
      <!-- Bidirectional Matrix Binary (0/1) Rising & Falling Background -->
      <app-binary-matrix-bg />

      <div class="fixed top-5 right-5 z-20 flex items-center gap-2">
        <app-lang-toggle />
        <app-theme-toggle />
      </div>

      <main class="relative z-10 w-full max-w-md ca-animate-scale">
        <section aria-labelledby="register-title" class="w-full ca-card p-xl sm:p-2xl flex flex-col gap-xl shadow-2xl border-outline-strong/80">
          <!-- Wordmark + Title -->
          <div class="flex flex-col gap-md">
            <a routerLink="/" class="inline-flex items-center text-on-surface w-fit">
              <app-brand-logo />
            </a>
            <div class="flex flex-col gap-xs pt-xs">
              <h1 id="register-title" class="font-title text-[28px] leading-[34px] font-semibold tracking-[-0.03em] text-on-surface">
                {{ i18n.pick('Créer un', 'Create an') }} <span class="font-editorial font-normal text-[34px]">{{ i18n.pick('compte.', 'account.') }}</span>
              </h1>
              <p class="font-body text-body-sm text-on-surface-muted">{{ i18n.pick('Rejoignez vos cours d’ingénierie et commencez à résoudre des exercices.', 'Join your engineering classes and start solving problems.') }}</p>
            </div>
          </div>

          <!-- Form -->
          <form (ngSubmit)="submit()" class="flex flex-col gap-lg" novalidate>
            <label class="flex flex-col gap-xs">
              <span class="font-label text-label-md text-on-surface">{{ i18n.pick('Nom d’utilisateur', 'Username') }}</span>
              <input
                type="text"
                name="username"
                [(ngModel)]="username"
                autocomplete="username"
                placeholder="yassine.bennani"
                [attr.aria-invalid]="usernameError ? 'true' : null"
                [ngClass]="usernameError ? 'border-verdict-wa bg-verdict-wa-bg' : 'border-outline bg-surface focus:border-on-surface'"
                class="w-full px-md py-2.5 rounded border text-body-md text-on-surface placeholder:text-on-surface-muted focus:outline-none transition-colors"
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
                placeholder="student@codearena.edu"
                class="w-full px-md py-2.5 rounded border border-outline bg-surface text-body-md text-on-surface placeholder:text-on-surface-muted focus:border-on-surface focus:outline-none transition-colors"
              />
            </label>

            <div class="flex flex-col gap-xs">
              <label for="register-password" class="font-label text-label-md text-on-surface">{{ i18n.pick('Mot de passe', 'Password') }}</label>
              <div class="relative flex items-center">
                <input
                  id="register-password"
                  [type]="showPassword ? 'text' : 'password'"
                  name="password"
                  [(ngModel)]="password"
                  autocomplete="new-password"
                  aria-describedby="password-hint"
                  class="w-full pl-md pr-2xl py-2.5 rounded border border-outline bg-surface text-body-md text-on-surface placeholder:text-on-surface-muted focus:border-on-surface focus:outline-none transition-colors"
                />
                <button
                  type="button"
                  (click)="showPassword = !showPassword"
                  [attr.aria-label]="showPassword ? 'Hide password' : 'Show password'"
                  class="absolute right-sm inline-flex items-center justify-center w-7 h-7 rounded-sm text-on-surface-muted hover:text-on-surface"
                >
                  <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
                    <circle cx="12" cy="12" r="3"/>
                  </svg>
                </button>
              </div>
              <span id="password-hint" class="font-body text-body-sm text-on-surface-muted">{{ i18n.pick('Au moins 8 caractères.', 'At least 8 characters.') }}</span>
            </div>

            <div class="flex flex-col gap-xs">
              <label for="register-confirm-password" class="font-label text-label-md text-on-surface">{{ i18n.pick('Confirmer le mot de passe', 'Confirm password') }}</label>
              <div class="relative flex items-center">
                <input
                  id="register-confirm-password"
                  [type]="showConfirm ? 'text' : 'password'"
                  name="confirmPassword"
                  [(ngModel)]="confirmPassword"
                  autocomplete="new-password"
                  class="w-full pl-md pr-2xl py-2.5 rounded border border-outline bg-surface text-body-md text-on-surface placeholder:text-on-surface-muted focus:border-on-surface focus:outline-none transition-colors"
                />
                <button
                  type="button"
                  (click)="showConfirm = !showConfirm"
                  [attr.aria-label]="showConfirm ? 'Hide password' : 'Show password'"
                  class="absolute right-sm inline-flex items-center justify-center w-7 h-7 rounded-sm text-on-surface-muted hover:text-on-surface"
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

            <p class="font-body text-body-sm text-on-surface-muted">{{ i18n.pick('Les nouveaux comptes sont créés avec le rôle Étudiant.', 'New accounts are created with the Student role.') }}</p>

            <button
              type="submit"
              [disabled]="submitting"
              class="w-full inline-flex items-center justify-center px-lg py-2.5 rounded ca-btn-primary disabled:opacity-50 font-label text-label-md"
            >
              {{ submitting ? i18n.pick('Création du compte…', 'Creating account...') : i18n.pick('Créer le compte ↗', 'Create account ↗') }}
            </button>
          </form>

          <!-- Footer link -->
          <div class="pt-md border-t border-outline text-center">
            <p class="font-body text-body-sm text-on-surface-muted">
              {{ i18n.pick('Déjà un compte ?', 'Already have an account?') }}
              <a routerLink="/login" class="font-label text-label-md text-on-surface underline underline-offset-4 ml-xs">{{ i18n.pick('Se connecter', 'Sign in') }}</a>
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
  readonly i18n = inject(I18nService);
  private readonly toast = inject(ToastService);
  private readonly onboarding = inject(StudentOnboardingService);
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
      this.usernameError = this.i18n.pick('Le nom d’utilisateur est obligatoire.', 'Username is required.');
      return;
    }
    if (!this.email.trim()) {
      this.formError = this.i18n.pick('L’adresse email est obligatoire.', 'Email is required.');
      return;
    }
    if (this.password.length < 8) {
      this.formError = this.i18n.pick('Le mot de passe doit contenir au moins 8 caractères.', 'Password must be at least 8 characters.');
      return;
    }
    if (this.password !== this.confirmPassword) {
      this.formError = this.i18n.pick('Les mots de passe ne correspondent pas.', 'Passwords do not match.');
      return;
    }

    this.submitting = true;
    const payload = {
      username: this.username.trim(),
      email: this.email.trim(),
      password: this.password
    };
    this.http
      .post('/api/auth/register', payload)
      .pipe(
        catchError((err) => {
          if (err?.status === 403) {
            return this.http
              .get('/api/auth/csrf')
              .pipe(switchMap(() => this.http.post('/api/auth/register', payload)));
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
            this.formError = 'Your account was created, but your session could not be loaded. Please log in.';
            return;
          }
          if (user.role === 'STUDENT' && user.username) {
            this.onboarding.queueForNewStudent(user.username);
          }
          this.toast.success(
            this.i18n.pick('Compte créé avec succès !', 'Account created!'),
            this.i18n.pick(`Bienvenue sur CodeArena, ${user.username}.`, `Welcome to CodeArena, ${user.username}.`)
          );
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
