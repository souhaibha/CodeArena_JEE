import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { catchError, switchMap, throwError } from 'rxjs';
import { AuthService } from '../../core/auth.service';
import { I18nService } from '../../core/i18n.service';
import { ToastService } from '../../core/toast.service';
import { BrandLogoComponent } from '../../shared/brand-logo.component';
import { ThemeToggleComponent } from '../../shared/theme-toggle.component';
import { LangToggleComponent } from '../../shared/lang-toggle.component';
import { BinaryMatrixBgComponent } from '../../shared/binary-matrix-bg.component';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, BrandLogoComponent, ThemeToggleComponent, LangToggleComponent, BinaryMatrixBgComponent],
  template: `
    <div class="relative min-h-screen bg-surface-subtle text-on-surface font-body flex flex-col items-center justify-center p-lg pt-20 sm:p-2xl sm:pt-24 overflow-hidden">
      <!-- Bidirectional Matrix Binary (0/1) Rising & Falling Background -->
      <app-binary-matrix-bg />

      <!-- Top-right Language & Light/Dark switch -->
      <div class="fixed top-5 right-5 z-20 flex items-center gap-2">
        <app-lang-toggle />
        <app-theme-toggle />
      </div>

      <main class="relative z-10 w-full max-w-md ca-animate-scale">
        <section aria-labelledby="login-title" class="w-full ca-card p-xl sm:p-2xl flex flex-col gap-xl shadow-2xl border-outline-strong/80">
          <!-- Wordmark + Title -->
          <div class="flex flex-col gap-md">
            <a routerLink="/" class="inline-flex items-center text-on-surface w-fit">
              <app-brand-logo />
            </a>
            <div class="flex flex-col gap-xs pt-xs">
              <h1 id="login-title" class="font-title text-[28px] leading-[34px] font-semibold tracking-[-0.03em] text-on-surface">
                {{ i18n.pick('Bon', 'Welcome') }} <span class="font-editorial font-normal text-[34px]">{{ i18n.pick('retour.', 'back.') }}</span>
              </h1>
              <p class="font-body text-body-sm text-on-surface-muted">{{ i18n.pick('Connectez-vous pour accéder à vos exercices et soumissions.', 'Sign in to access your course exercises and submissions.') }}</p>
            </div>
          </div>

          <!-- Form -->
          <form (ngSubmit)="submit()" class="flex flex-col gap-lg" novalidate>
            <label class="flex flex-col gap-xs">
              <span class="font-label text-label-md text-on-surface">{{ i18n.pick('Nom d’utilisateur ou email', 'Username or email') }}</span>
              <input
                type="text"
                name="identifier"
                [(ngModel)]="identifier"
                autocomplete="username"
                placeholder="ENSIASD@STUDENT.com"
                class="w-full px-md py-2.5 rounded border border-outline bg-surface text-body-md text-on-surface placeholder:text-on-surface-muted focus:border-on-surface focus:outline-none transition-colors"
              />
            </label>

            <div class="flex flex-col gap-xs">
              <label for="login-password" class="font-label text-label-md text-on-surface">{{ i18n.pick('Mot de passe', 'Password') }}</label>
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
              @if (errorMsg && !bannedAccount) {
                <span role="alert" class="font-body text-body-sm text-on-verdict-wa-bg">{{ errorMsg }}</span>
              }
            </div>

            @if (bannedAccount) {
              <div
                role="alert"
                class="rounded-xl border border-verdict-wa bg-verdict-wa-bg p-md flex items-start gap-3 ca-animate-scale"
              >
                <span class="inline-flex items-center justify-center w-9 h-9 rounded-lg border border-verdict-wa bg-surface text-on-verdict-wa-bg shrink-0 mt-0.5" aria-hidden="true">
                  <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <circle cx="12" cy="12" r="10"/>
                    <line x1="4.93" y1="4.93" x2="19.07" y2="19.07"/>
                  </svg>
                </span>
                <div class="flex flex-col gap-1 min-w-0">
                  <span class="font-title text-[14.5px] font-semibold text-on-verdict-wa-bg">
                    {{ i18n.pick('Vous êtes banni', 'Account suspended') }}
                  </span>
                  <p class="font-body text-[12.5px] leading-relaxed text-on-verdict-wa-bg opacity-90">
                    {{ i18n.pick('Votre compte a été suspendu par un administrateur. Vous ne pouvez plus accéder à CodeArena. Contactez l’administration si vous pensez qu’il s’agit d’une erreur.', 'Your account has been suspended by an administrator. Contact administration if you believe this is a mistake.') }}
                  </p>
                </div>
              </div>
            }

            <button
              type="submit"
              [disabled]="submitting"
              class="w-full inline-flex items-center justify-center px-lg py-2.5 rounded ca-btn-primary disabled:opacity-50 font-label text-label-md"
            >
              {{ submitting ? i18n.pick('Connexion…', 'Signing in...') : i18n.pick('Se connecter ↗', 'Sign in ↗') }}
            </button>
          </form>

          <!-- Footer link -->
          <div class="pt-md border-t border-outline text-center">
            <p class="font-body text-body-sm text-on-surface-muted">
              {{ i18n.pick('Pas encore de compte ?', 'No account yet?') }}
              <a routerLink="/register" class="font-label text-label-md text-on-surface underline underline-offset-4 ml-xs">{{ i18n.pick('Créer un compte', 'Create one') }}</a>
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
  readonly i18n = inject(I18nService);
  private readonly toast = inject(ToastService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  identifier = '';
  password = '';
  showPassword = false;
  submitting = false;
  errorMsg = '';
  bannedAccount = false;

  ngOnInit() {
    this.auth.initCsrf();
    if (this.route.snapshot.queryParamMap.get('banned') === '1') {
      this.bannedAccount = true;
    }
  }

  submit() {
    this.errorMsg = '';
    this.bannedAccount = false;
    if (!this.identifier.trim() || !this.password) {
      this.errorMsg = this.i18n.pick('Veuillez saisir votre identifiant et votre mot de passe.', 'Please enter your username/email and password.');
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
          const code = err?.error?.error;
          if (err?.status === 403 && code !== 'ACCOUNT_BANNED') {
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
            this.errorMsg = this.i18n.pick('Impossible de charger votre session. Réessayez.', 'Your account could not be loaded. Please try again.');
            return;
          }
          this.toast.success(
            this.i18n.pick(`Bienvenue, ${user.username}`, `Welcome back, ${user.username}`),
            this.i18n.pick('Connexion réussie à votre espace CodeArena.', 'Signed in to your CodeArena workspace.')
          );
          this.router.navigateByUrl(destination);
        });
      },
      error: (err) => {
        this.submitting = false;
        const code = err?.error?.error;
        if (code === 'ACCOUNT_BANNED') {
          this.bannedAccount = true;
          this.errorMsg = this.i18n.pick('Vous êtes banni.', 'Account suspended.');
          return;
        }
        if (err?.status === 429) {
          this.errorMsg = this.i18n.pick('Trop de tentatives échouées. Patientez quelques minutes avant de réessayer.', 'Too many failed attempts. Please wait a few minutes.');
          return;
        }
        this.errorMsg = code || err?.error?.message || this.i18n.pick('Identifiant ou mot de passe invalide.', 'Invalid username or password.');
      }
    });
  }
}
