import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { NavbarComponent } from './shared/navbar.component';
import { CommandPaletteComponent } from './shared/command-palette.component';
import { BrandLogoComponent } from './shared/brand-logo.component';
import { RobotMascotGuideComponent } from './shared/robot-mascot-guide.component';
import { ToastStackComponent } from './shared/toast-stack.component';
import { AuthService } from './core/auth.service';
import { ThemeService } from './core/theme.service';
import { I18nService } from './core/i18n.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, RouterOutlet, NavbarComponent, CommandPaletteComponent, BrandLogoComponent, RobotMascotGuideComponent, ToastStackComponent],
  template: `
    <div [ngClass]="isAuthPage ? '' : 'min-h-screen flex flex-col bg-surface-subtle text-on-surface font-body'">
      @if (!isAuthPage) {
        <app-navbar />
      }
      <div [ngClass]="isAuthPage ? '' : 'ca-vt-main flex-1 min-h-0'">
        <router-outlet />
      </div>
      @if (!isAuthPage) {
        <footer class="ca-vt-footer w-full border-t border-outline bg-surface">
          <div class="max-w-[1440px] mx-auto px-page-x py-lg flex flex-wrap items-center justify-between gap-md">
            <app-brand-logo size="sm" />
            <span class="font-body text-body-sm text-on-surface-muted">
              © 2026 CodeArena
            </span>
          </div>
        </footer>
      }
    </div>
    <app-command-palette />
    <app-robot-mascot-guide />
    <app-toast-stack />

    <!-- Sleek Full-Viewport Sign-Out Transition Overlay -->
    @if (auth.logoutState() !== 'idle') {
      <div
        role="status"
        aria-live="polite"
        class="ca-logout-overlay fixed inset-0 z-[100] flex items-center justify-center p-lg"
        [class.is-fading]="auth.logoutState() === 'fading'"
      >
        <div class="ca-logout-card ca-card w-full max-w-sm p-2xl flex flex-col items-center text-center gap-lg shadow-2xl border-outline-strong">
          <!-- Animated Ring + Icon -->
          <div class="relative w-16 h-16 flex items-center justify-center">
            <!-- Rotating / Drawing Progress SVG Ring -->
            <svg class="absolute inset-0 w-16 h-16 -rotate-90" viewBox="0 0 64 64" aria-hidden="true">
              <circle cx="32" cy="32" r="28" fill="none" stroke="var(--color-outline)" stroke-width="2.5" />
              <circle
                cx="32"
                cy="32"
                r="28"
                fill="none"
                [attr.stroke]="auth.logoutState() === 'closing' ? 'var(--color-on-surface)' : '#10B981'"
                stroke-width="2.5"
                stroke-linecap="round"
                pathLength="100"
                [class.ca-logout-ring]="auth.logoutState() === 'closing'"
                [attr.stroke-dasharray]="auth.logoutState() === 'closing' ? '100' : '100'"
                [attr.stroke-dashoffset]="auth.logoutState() === 'closing' ? null : '0'"
                class="transition-colors duration-300"
              />
            </svg>
            @if (auth.logoutState() === 'done' || auth.logoutState() === 'fading') {
              <span class="ca-logout-done-ripple" aria-hidden="true"></span>
            }

            <div
              class="relative w-12 h-12 rounded-full flex items-center justify-center transition-colors duration-300"
              [ngClass]="auth.logoutState() === 'done' || auth.logoutState() === 'fading'
                ? 'bg-verdict-accepted-bg text-on-verdict-accepted-bg'
                : 'bg-surface-subtle text-on-surface'"
            >
              @if (auth.logoutState() === 'closing') {
                <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
                  <g class="ca-logout-arrow">
                    <polyline points="16 17 21 12 16 7"/>
                    <line x1="21" y1="12" x2="9" y2="12"/>
                  </g>
                </svg>
              } @else {
                <svg class="w-6 h-6 ca-logout-check" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <polyline points="20 6 9 17 4 12"/>
                </svg>
              }
            </div>
          </div>

          <div class="flex flex-col gap-1.5">
            <span class="font-code text-[10.5px] uppercase tracking-[0.16em] text-on-surface-muted">
              {{ auth.logoutState() === 'closing' ? i18n.pick('Fermeture de session', 'Closing session') : i18n.pick('Session fermée', 'Session cleared') }}
            </span>
            <h2 class="font-title text-[26px] font-semibold tracking-[-0.025em] text-on-surface">
              @if (auth.logoutState() === 'closing') {
                {{ i18n.pick('Déconnexion', 'Signing') }} <span class="font-editorial font-normal">{{ i18n.pick('en cours…', 'out…') }}</span>
              } @else {
                {{ i18n.pick('À très', 'See you') }} <span class="font-editorial font-normal">{{ i18n.pick('bientôt.', 'soon.') }}</span>
              }
            </h2>
            @if (auth.logoutUsername()) {
              <p class="font-body text-[13px] text-on-surface-muted">
                {{ auth.logoutState() === 'closing'
                  ? i18n.pick('Sauvegarde des brouillons et fermeture de ' + auth.logoutUsername(), 'Saving drafts & revoking session for ' + auth.logoutUsername())
                  : i18n.pick('Déconnecté en toute sécurité de ' + auth.logoutUsername(), 'Signed out safely from ' + auth.logoutUsername()) }}
              </p>
            }
          </div>

          <!-- Smooth Progress Bar -->
          <div class="w-full h-1.5 rounded-full bg-surface-subtle border border-outline overflow-hidden" aria-hidden="true">
            <div
              class="h-full rounded-full transition-colors duration-300"
              [ngClass]="auth.logoutState() === 'closing' ? 'ca-logout-progress bg-on-surface' : 'w-full bg-emerald-500'"
            ></div>
          </div>
        </div>
      </div>
    }
  `
})
export class AppComponent implements OnInit {
  readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  // Instantiate ThemeService & I18nService eagerly on boot so saved preferences apply immediately
  readonly theme = inject(ThemeService);
  readonly i18n = inject(I18nService);

  isAuthPage = false;

  ngOnInit() {
    this.auth.initCsrf();
    this.auth.refreshSession().subscribe();
    this.updateRouteFlags(this.router.url);
    this.router.events
      .pipe(filter((e): e is NavigationEnd => e instanceof NavigationEnd))
      .subscribe((e) => this.updateRouteFlags(e.urlAfterRedirects));
  }

  private updateRouteFlags(url: string) {
    const clean = url.split('?')[0];
    this.isAuthPage = clean === '/login' || clean === '/register';
  }
}
