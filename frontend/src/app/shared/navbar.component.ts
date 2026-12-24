import { Component, ElementRef, HostListener, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { SeasonService } from '../core/season.service';
import { StudentOnboardingService } from '../core/student-onboarding.service';
import { I18nService } from '../core/i18n.service';
import { CommandPaletteService } from './command-palette.service';
import { BrandLogoComponent } from './brand-logo.component';
import { ThemeToggleComponent } from './theme-toggle.component';
import { LangToggleComponent } from './lang-toggle.component';
import { RoleIconComponent } from './role-icon.component';
import { SeasonalAmbienceComponent } from './seasonal-ambience.component';
import { Role } from '../core/models';

type NavIcon = 'code' | 'history' | 'trophy' | 'classes' | 'dashboard' | 'review' | 'users' | 'progress';

interface NavigationItem {
  labelFr: string;
  labelEn: string;
  path: string;
  icon: NavIcon;
}

const NAVIGATION: Record<'STUDENT' | 'TEACHER' | 'ADMIN', readonly NavigationItem[]> = {
  STUDENT: [
    { labelFr: 'Exercices', labelEn: 'Problems', path: '/problems', icon: 'code' },
    { labelFr: 'Soumissions', labelEn: 'Submissions', path: '/submissions', icon: 'history' },
    { labelFr: 'Classement', labelEn: 'Ranking', path: '/ranking', icon: 'trophy' },
    { labelFr: 'Mes classes', labelEn: 'My classes', path: '/classes', icon: 'classes' }
  ],
  TEACHER: [
    { labelFr: 'Tableau de bord', labelEn: 'Dashboard', path: '/dashboard', icon: 'dashboard' },
    { labelFr: 'Mes classes', labelEn: 'My classes', path: '/classes', icon: 'classes' },
    { labelFr: 'Mes exercices', labelEn: 'My problems', path: '/creator/problems', icon: 'code' },
    { labelFr: 'Progression', labelEn: 'Progress', path: '/creator/progress', icon: 'progress' }
  ],
  ADMIN: [
    { labelFr: 'Tableau de bord', labelEn: 'Dashboard', path: '/dashboard', icon: 'dashboard' },
    { labelFr: 'Validation', labelEn: 'Review queue', path: '/admin/problems', icon: 'review' },
    { labelFr: 'Classes', labelEn: 'Classes', path: '/admin/classes', icon: 'classes' },
    { labelFr: 'Utilisateurs', labelEn: 'Users', path: '/admin/users', icon: 'users' }
  ]
};

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive, BrandLogoComponent, ThemeToggleComponent, LangToggleComponent, RoleIconComponent, SeasonalAmbienceComponent],
  template: `
    <header class="sticky top-0 z-40 w-full bg-surface border-b border-outline ca-vt-header">
      <app-seasonal-ambience />
      <nav aria-label="Primary navigation" class="relative z-30 max-w-[1440px] mx-auto px-3 sm:px-page-x h-16 flex items-center justify-between gap-2 sm:gap-md">
        <div class="flex items-center gap-md xl:gap-lg min-w-0">
          <a routerLink="/" class="flex shrink-0 items-center text-on-surface">
            <app-brand-logo />
          </a>

          @if (auth.isLoggedIn()) {
            <ul class="ca-nav-tabs hidden lg:flex items-center gap-1 relative list-none m-0 p-0">
              @for (item of navigationItems(); track item.path) {
                <li class="relative z-10">
                  <a
                    [routerLink]="item.path"
                    routerLinkActive="is-active text-on-surface font-semibold"
                    [routerLinkActiveOptions]="{ exact: false }"
                    ariaCurrentWhenActive="page"
                    class="ca-nav-link inline-flex items-center gap-1.5 px-2.5 xl:px-3 py-2 rounded-full whitespace-nowrap font-body text-[13.5px] font-medium text-on-surface-muted hover:text-on-surface transition-colors duration-200"
                  >
                    @switch (item.icon) {
                      @case ('code') {
                        <svg class="ca-nav-icon w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                          <polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/>
                        </svg>
                      }
                      @case ('history') {
                        <svg class="ca-nav-icon w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                          <circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15 14"/>
                        </svg>
                      }
                      @case ('trophy') {
                        <svg class="ca-nav-icon w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                          <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/>
                          <path d="M4 22h16"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/>
                        </svg>
                      }
                      @case ('classes') {
                        <svg class="ca-nav-icon w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                          <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/>
                        </svg>
                      }
                      @case ('dashboard') {
                        <svg class="ca-nav-icon w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                          <rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/>
                          <rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/>
                        </svg>
                      }
                      @case ('review') {
                        <svg class="ca-nav-icon w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                          <path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>
                        </svg>
                      }
                      @case ('users') {
                        <svg class="ca-nav-icon w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                          <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/>
                          <path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>
                        </svg>
                      }
                      @case ('progress') {
                        <svg class="ca-nav-icon w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                          <path d="M3 3v18h18"/><path d="m19 9-5 5-4-4-3 3"/>
                        </svg>
                      }
                    }
                    <span>{{ i18n.pick(item.labelFr, item.labelEn) }}</span>
                  </a>
                </li>
              }
            </ul>
          }
        </div>

        <div class="flex shrink-0 items-center gap-1.5 sm:gap-sm">
          <!-- Automatic Live Date, Clock & Seasonal Ambience Enable/Disable Toggle (All Profiles) -->
          <div
            [title]="seasonService.fullDateTime() + ' · ' + seasonService.seasonLabel(seasonService.activeSeason())"
            class="hidden sm:inline-flex items-center gap-2 h-9 pl-1.5 pr-1.5 md:pr-3 rounded-full border border-outline bg-surface-subtle text-on-surface-muted select-none"
          >
            <button
              type="button"
              role="switch"
              [attr.aria-checked]="seasonService.ambienceEnabled()"
              (click)="seasonService.toggleAmbience()"
              [attr.aria-label]="seasonService.ambienceEnabled() ? i18n.pick('Désactiver l’animation saisonnière', 'Disable seasonal animation') : i18n.pick('Activer l’animation saisonnière', 'Enable seasonal animation')"
              [title]="seasonService.ambienceEnabled() ? i18n.pick('Animation saisonnière : ON (cliquer pour désactiver)', 'Seasonal animation: ON (click to disable)') : i18n.pick('Animation saisonnière : OFF (cliquer pour activer)', 'Seasonal animation: OFF (click to enable)')"
              [ngClass]="seasonService.ambienceEnabled()
                ? 'border-outline-strong bg-surface text-on-surface'
                : 'border-transparent bg-transparent text-on-surface-muted opacity-65 hover:opacity-100'"
              class="relative inline-flex items-center gap-1 h-6 px-2 rounded-full border transition-all duration-300 active:scale-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-on-surface"
            >
              @if (seasonService.justEnabled()) {
                <span class="ca-season-btn-ripple" aria-hidden="true"></span>
              }
              <span class="inline-flex items-center justify-center" [class.ca-season-icon-pop]="seasonService.togglePulse()">
              @switch (seasonService.activeSeason()) {
                @case ('winter') {
                  <svg class="w-3.5 h-3.5 shrink-0 transition-colors duration-300" [ngClass]="seasonService.ambienceEnabled() ? 'text-sky-400' : 'text-on-surface-muted'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <line x1="12" y1="2" x2="12" y2="22"/>
                    <line x1="3.34" y1="7" x2="20.66" y2="17"/>
                    <line x1="20.66" y1="7" x2="3.34" y2="17"/>
                  </svg>
                }
                @case ('spring') {
                  <svg class="w-3.5 h-3.5 shrink-0 transition-colors duration-300" [ngClass]="seasonService.ambienceEnabled() ? 'text-emerald-500' : 'text-on-surface-muted'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z"/>
                    <path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12"/>
                  </svg>
                }
                @case ('summer') {
                  <svg class="w-3.5 h-3.5 shrink-0 transition-colors duration-300" [ngClass]="seasonService.ambienceEnabled() ? 'text-amber-500' : 'text-on-surface-muted'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <circle cx="12" cy="12" r="4"/>
                    <path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/>
                    <path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/>
                    <path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/>
                  </svg>
                }
                @case ('autumn') {
                  <svg class="w-3.5 h-3.5 shrink-0 transition-colors duration-300" [ngClass]="seasonService.ambienceEnabled() ? 'text-orange-500' : 'text-on-surface-muted'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <path d="M12 2 9.5 8 4.5 6.5 7 12l-3 2 5 2-1 4 4-2 4 2-1-4 5-2-3-2 2.5-5.5L14.5 8 12 2Z"/>
                  </svg>
                }
              }
              </span>
              <span class="font-code text-[9.5px] uppercase tracking-[0.06em]">
                {{ seasonService.ambienceEnabled() ? 'On' : 'Off' }}
              </span>
            </button>
            <time
              [attr.datetime]="seasonService.isoDateTime()"
              class="hidden md:inline-flex items-center gap-1.5 font-code text-[11.5px] font-medium tabular-nums whitespace-nowrap"
            >
              <span class="hidden 2xl:inline text-on-surface">{{ seasonService.shortDate() }}</span>
              <span class="hidden 2xl:inline opacity-40" aria-hidden="true">·</span>
              <span class="text-on-surface">{{ seasonService.formattedTime() }}</span>
            </time>
          </div>

          <!-- Command Palette Trigger (Workspace only — hidden on landing page) -->
          @if (auth.isLoggedIn()) {
            <button
              type="button"
              (click)="palette.open()"
              aria-label="Open command palette"
              title="Command palette (Ctrl+K)"
              class="hidden sm:inline-flex items-center gap-2 h-9 px-3.5 rounded-full border border-outline bg-surface-subtle text-on-surface-muted hover:text-on-surface hover:border-on-surface transition-colors"
            >
              <svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <circle cx="11" cy="11" r="8"/>
                <path d="m21 21-4.3-4.3"/>
              </svg>
              <span class="hidden 2xl:inline font-body text-[13px] font-medium tracking-[-0.01em]">{{ i18n.pick('Rechercher…', 'Search…') }}</span>
              <kbd class="hidden sm:inline-flex ca-kbd !rounded-full !px-2">{{ shortcutHint }}</kbd>
            </button>
          }

          <!-- FR / EN Language Switch -->
          <app-lang-toggle />

          <!-- Animated Sun/Moon Monochrome Theme Switch -->
          <app-theme-toggle [compactLabelOnMobile]="true" />

          @if (auth.user(); as u) {
            <!-- Sleek Interactive Profile Menu -->
            <div class="relative">
              <button
                type="button"
                (click)="toggleProfileMenu()"
                [attr.aria-expanded]="profileOpen()"
                aria-haspopup="menu"
                class="inline-flex items-center gap-2 h-9 pl-1.5 pr-2.5 rounded-full border border-outline bg-surface hover:border-on-surface transition-colors"
              >
                <span class="relative inline-flex items-center justify-center">
                  @if (u.avatarUrl) {
                    <img
                      [src]="u.avatarUrl"
                      [alt]="u.username"
                      class="w-6 h-6 rounded-full object-cover border border-outline-strong bg-surface-subtle"
                    />
                  } @else {
                    <app-role-icon [role]="u.role" size="sm" />
                  }
                  <span class="absolute -bottom-0.5 -right-0.5 w-2 h-2 rounded-full bg-emerald-500 ring-2 ring-surface" aria-hidden="true"></span>
                </span>
                <span class="hidden sm:inline font-body text-[13px] font-medium tracking-[-0.01em] text-on-surface max-w-[110px] truncate">
                  {{ u.username }}
                </span>
                <svg
                  class="w-3.5 h-3.5 text-on-surface-muted transition-transform duration-200"
                  [class.rotate-180]="profileOpen()"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  aria-hidden="true"
                >
                  <polyline points="6 9 12 15 18 9"/>
                </svg>
              </button>

              @if (profileOpen()) {
                <div
                  role="menu"
                  aria-label="Account menu"
                  class="ca-menu-pop absolute right-0 mt-2 w-60 max-w-[calc(100vw-1.5rem)] rounded-md border border-outline-strong bg-surface shadow-xl overflow-hidden z-50"
                >
                  <!-- Account Identity Header -->
                  <div class="px-4 py-3.5 border-b border-outline bg-surface-subtle flex items-center gap-3">
                    @if (u.avatarUrl) {
                      <img
                        [src]="u.avatarUrl"
                        [alt]="u.username"
                        class="w-10 h-10 rounded-full object-cover border border-outline-strong shrink-0 bg-surface"
                      />
                    } @else {
                      <app-role-icon [role]="u.role" size="lg" />
                    }
                    <div class="flex flex-col min-w-0">
                      <span class="font-title font-semibold text-[14.5px] tracking-[-0.01em] text-on-surface truncate">{{ u.username }}</span>
                      <span class="font-body text-[12px] text-on-surface-muted truncate">
                        {{ u.bio || i18n.pick('Compte ' + displayRole(u.role), displayRole(u.role) + ' account') }}
                      </span>
                    </div>
                  </div>

                  <!-- Quick Navigation inside Profile Menu -->
                  <div class="py-1.5 px-1.5 flex flex-col gap-0.5">
                    @if (canCustomizeProfile(u.role)) {
                      <a
                        routerLink="/profile"
                        (click)="profileOpen.set(false)"
                        role="menuitem"
                        class="flex items-center justify-between px-3 py-2 rounded font-body text-[13.5px] font-medium text-on-surface hover:bg-surface-subtle transition-colors"
                      >
                        <span class="inline-flex items-center gap-2">
                          <svg class="w-3.5 h-3.5 text-on-surface-muted shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                            <circle cx="12" cy="8" r="4"/>
                            <path d="M20 21a8 8 0 1 0-16 0"/>
                          </svg>
                          <span>{{ i18n.pick('Profil & Personnalisation', 'Profile & Personalization') }}</span>
                        </span>
                        <span class="font-code text-[10.5px] text-on-surface-muted" aria-hidden="true">↗</span>
                      </a>
                      <div class="my-1 border-t border-outline" aria-hidden="true"></div>
                    }
                    @for (item of navigationItems(); track item.path) {
                      <a
                        [routerLink]="item.path"
                        (click)="profileOpen.set(false)"
                        role="menuitem"
                        class="flex items-center justify-between px-3 py-2 rounded font-body text-[13.5px] text-on-surface hover:bg-surface-subtle transition-colors"
                      >
                        <span>{{ i18n.pick(item.labelFr, item.labelEn) }}</span>
                        <span class="font-code text-[10.5px] text-on-surface-muted" aria-hidden="true">↗</span>
                      </a>
                    }
                    @if (u.role === 'STUDENT') {
                      <button
                        type="button"
                        role="menuitem"
                        (click)="replayStudentGuide()"
                        class="w-full flex items-center justify-between px-3 py-2 rounded font-body text-[13.5px] font-medium text-on-surface hover:bg-surface-subtle transition-colors"
                      >
                        <span class="inline-flex items-center gap-2">
                          <svg class="w-3.5 h-3.5 text-emerald-500 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                            <rect x="4" y="8" width="16" height="12" rx="4"/>
                            <path d="M12 8V4"/>
                            <circle cx="12" cy="3" r="1"/>
                            <circle cx="9" cy="14" r="1.2" fill="currentColor" stroke="none"/>
                            <circle cx="15" cy="14" r="1.2" fill="currentColor" stroke="none"/>
                          </svg>
                          <span>Guide ArenaBot</span>
                        </span>
                        <span class="font-code text-[10.5px] text-on-surface-muted" aria-hidden="true">↗</span>
                      </button>
                    }
                    <button
                      type="button"
                      role="menuitem"
                      (click)="openPaletteFromMenu()"
                      class="w-full flex items-center justify-between px-3 py-2 rounded font-body text-[13.5px] text-on-surface hover:bg-surface-subtle transition-colors"
                    >
                      <span>{{ i18n.pick('Accès rapide', 'Quick jump') }}</span>
                      <kbd class="ca-kbd">{{ shortcutHint }}</kbd>
                    </button>
                  </div>

                  <!-- Sign Out Footer -->
                  <div class="p-1.5 border-t border-outline">
                    <button
                      type="button"
                      role="menuitem"
                      (click)="logout()"
                      class="w-full flex items-center gap-2.5 px-3 py-2 rounded font-label text-[13px] text-on-verdict-wa-bg hover:bg-verdict-wa-bg transition-colors"
                    >
                      <svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                        <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
                        <polyline points="16 17 21 12 16 7"/>
                        <line x1="21" y1="12" x2="9" y2="12"/>
                      </svg>
                      <span>{{ i18n.pick('Déconnexion', 'Sign out') }}</span>
                    </button>
                  </div>
                </div>
              }
            </div>
          } @else {
            <a
              routerLink="/login"
              class="inline-flex items-center justify-center h-9 px-2.5 sm:px-4 rounded ca-btn-secondary font-label text-label-sm sm:text-label-md whitespace-nowrap"
            >
              {{ i18n.pick('Connexion', 'Sign in') }}
            </a>
            <a
              routerLink="/register"
              class="group inline-flex items-center justify-center gap-1 sm:gap-1.5 h-9 px-2.5 sm:px-4 rounded ca-btn-primary font-label text-label-sm sm:text-label-md whitespace-nowrap"
            >
              <span>{{ i18n.pick('Commencer', 'Start') }}<span class="hidden sm:inline">{{ i18n.pick('', ' now') }}</span></span>
              <span class="hidden sm:inline transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true">↗</span>
            </a>
          }
        </div>
      </nav>

      @if (auth.isLoggedIn()) {
        <div class="relative z-10 lg:hidden border-t border-outline bg-surface px-page-x py-xs flex items-center gap-xs overflow-x-auto">
          @for (item of navigationItems(); track item.path) {
            <a
              [routerLink]="item.path"
              routerLinkActive="bg-primary-tint text-on-surface font-semibold"
              [routerLinkActiveOptions]="{ exact: false }"
              class="inline-flex items-center px-md py-xs rounded whitespace-nowrap font-label text-label-sm text-on-surface-muted"
            >
              {{ i18n.pick(item.labelFr, item.labelEn) }}
            </a>
          }
        </div>
      }
    </header>
  `
})
export class NavbarComponent {
  readonly auth = inject(AuthService);
  readonly seasonService = inject(SeasonService);
  readonly palette = inject(CommandPaletteService);
  readonly i18n = inject(I18nService);
  private readonly onboarding = inject(StudentOnboardingService);
  private readonly router = inject(Router);
  private readonly host = inject(ElementRef<HTMLElement>);

  readonly profileOpen = signal(false);

  readonly shortcutHint =
    typeof navigator !== 'undefined' && /Mac|iPhone|iPad/i.test(navigator.platform || navigator.userAgent)
      ? '⌘K'
      : 'Ctrl K';

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent) {
    if (this.profileOpen() && !this.host.nativeElement.contains(event.target as Node)) {
      this.profileOpen.set(false);
    }
  }

  @HostListener('document:keydown.escape')
  onEscape() {
    if (this.profileOpen()) {
      this.profileOpen.set(false);
    }
  }

  toggleProfileMenu() {
    this.profileOpen.update((v) => !v);
  }

  openPaletteFromMenu() {
    this.profileOpen.set(false);
    this.palette.open();
  }

  replayStudentGuide() {
    this.profileOpen.set(false);
    this.onboarding.startManualTour();
  }

  navigationItems(): NavigationItem[] {
    const role = this.auth.role();
    return role ? [...NAVIGATION[role]] : [];
  }

  logout() {
    if (this.auth.logoutState() !== 'idle') return;
    const uname = this.auth.user()?.username ?? '';
    this.profileOpen.set(false);
    this.auth.logoutWithAnimation(uname, () => {
      void this.router.navigate(['/']);
    });
  }

  initials(username: string): string {
    const parts = username.split(/[._\-\s]+/).filter(Boolean);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return username.slice(0, 2).toUpperCase();
  }

  displayRole(role: Role): string {
    switch (role) {
      case 'STUDENT': return this.i18n.pick('Étudiant', 'Student');
      case 'TEACHER': return this.i18n.pick('Enseignant', 'Teacher');
      case 'ADMIN': return this.i18n.pick('Admin', 'Admin');
    }
  }

  canCustomizeProfile(role: Role): boolean {
    return role === 'STUDENT' || role === 'TEACHER';
  }
}
