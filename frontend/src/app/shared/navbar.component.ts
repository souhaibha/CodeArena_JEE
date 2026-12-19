import { Component, ElementRef, HostListener, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { SeasonMode, SeasonService } from '../core/season.service';
import { CommandPaletteService } from './command-palette.service';
import { BrandLogoComponent } from './brand-logo.component';
import { ThemeToggleComponent } from './theme-toggle.component';
import { RoleIconComponent } from './role-icon.component';
import { SeasonalAmbienceComponent } from './seasonal-ambience.component';
import { Role } from '../core/models';

type NavIcon = 'code' | 'history' | 'trophy' | 'classes' | 'dashboard' | 'review' | 'users';

interface NavigationItem {
  label: string;
  path: string;
  icon: NavIcon;
}

const NAVIGATION: Record<'STUDENT' | 'TEACHER' | 'ADMIN', readonly NavigationItem[]> = {
  STUDENT: [
    { label: 'Problems', path: '/problems', icon: 'code' },
    { label: 'Submissions', path: '/submissions', icon: 'history' },
    { label: 'Ranking', path: '/ranking', icon: 'trophy' },
    { label: 'My classes', path: '/classes', icon: 'classes' }
  ],
  TEACHER: [
    { label: 'Dashboard', path: '/dashboard', icon: 'dashboard' },
    { label: 'My classes', path: '/classes', icon: 'classes' },
    { label: 'My problems', path: '/creator/problems', icon: 'code' }
  ],
  ADMIN: [
    { label: 'Dashboard', path: '/dashboard', icon: 'dashboard' },
    { label: 'Review queue', path: '/admin/problems', icon: 'review' },
    { label: 'Classes', path: '/admin/classes', icon: 'classes' },
    { label: 'Users', path: '/admin/users', icon: 'users' }
  ]
};

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive, BrandLogoComponent, ThemeToggleComponent, RoleIconComponent, SeasonalAmbienceComponent],
  template: `
    <header class="sticky top-0 z-40 w-full bg-surface/92 backdrop-blur-md border-b border-outline ca-vt-header">
      <app-seasonal-ambience />
      <nav aria-label="Primary navigation" class="relative z-10 max-w-[1440px] mx-auto px-page-x h-16 flex items-center justify-between gap-lg">
        <div class="flex items-center gap-2xl min-w-0">
          <a routerLink="/" class="flex shrink-0 items-center text-on-surface">
            <app-brand-logo />
          </a>

          @if (auth.isLoggedIn()) {
            <div class="hidden lg:flex items-center gap-xs">
              @for (item of navigationItems(); track item.path) {
                <a
                  [routerLink]="item.path"
                  routerLinkActive="is-active text-on-surface font-semibold"
                  [routerLinkActiveOptions]="{ exact: false }"
                  ariaCurrentWhenActive="page"
                  class="ca-nav-link inline-flex items-center gap-2 px-md py-2 rounded whitespace-nowrap font-body text-[13.5px] font-medium text-on-surface-muted hover:text-on-surface transition-colors"
                >
                  @switch (item.icon) {
                    @case ('code') {
                      <svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                        <polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/>
                      </svg>
                    }
                    @case ('history') {
                      <svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                        <circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15 14"/>
                      </svg>
                    }
                    @case ('trophy') {
                      <svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                        <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/>
                        <path d="M4 22h16"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/>
                      </svg>
                    }
                    @case ('classes') {
                      <svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                        <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/>
                      </svg>
                    }
                    @case ('dashboard') {
                      <svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                        <rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/>
                        <rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/>
                      </svg>
                    }
                    @case ('review') {
                      <svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                        <path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>
                      </svg>
                    }
                    @case ('users') {
                      <svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                        <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/>
                        <path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>
                      </svg>
                    }
                  }
                  <span>{{ item.label }}</span>
                </a>
              }
            </div>
          }
        </div>

        <div class="flex shrink-0 items-center gap-sm">
          <!-- Live Date & Dynamic Season Pill (All Profiles) -->
          <div class="relative">
            <button
              type="button"
              (click)="toggleSeasonMenu()"
              [attr.aria-expanded]="seasonMenuOpen()"
              aria-haspopup="menu"
              [title]="seasonService.fullDate() + ' · Season: ' + seasonService.seasonLabel(seasonService.activeSeason())"
              class="inline-flex items-center gap-2 h-9 px-3 rounded-full border border-outline bg-surface-subtle text-on-surface-muted hover:text-on-surface hover:border-on-surface transition-colors"
            >
              @switch (seasonService.activeSeason()) {
                @case ('winter') {
                  <svg class="w-3.5 h-3.5 shrink-0 text-sky-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <line x1="12" y1="2" x2="12" y2="22"/>
                    <line x1="3.34" y1="7" x2="20.66" y2="17"/>
                    <line x1="20.66" y1="7" x2="3.34" y2="17"/>
                  </svg>
                }
                @case ('spring') {
                  <svg class="w-3.5 h-3.5 shrink-0 text-emerald-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z"/>
                    <path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12"/>
                  </svg>
                }
                @case ('summer') {
                  <svg class="w-3.5 h-3.5 shrink-0 text-amber-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <circle cx="12" cy="12" r="4"/>
                    <path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/>
                    <path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/>
                    <path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/>
                  </svg>
                }
                @case ('autumn') {
                  <svg class="w-3.5 h-3.5 shrink-0 text-orange-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <path d="M12 2 9.5 8 4.5 6.5 7 12l-3 2 5 2-1 4 4-2 4 2-1-4 5-2-3-2 2.5-5.5L14.5 8 12 2Z"/>
                  </svg>
                }
                @default {
                  <svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <rect x="3" y="4" width="18" height="18" rx="2"/>
                    <line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/>
                    <line x1="3" y1="10" x2="21" y2="10"/>
                  </svg>
                }
              }
              <time class="hidden md:inline font-code text-[11.5px] font-medium tabular-nums text-on-surface whitespace-nowrap">
                {{ seasonService.shortDate() }}
              </time>
            </button>

            @if (seasonMenuOpen()) {
              <div
                role="menu"
                aria-label="Date and seasonal ambience"
                class="ca-menu-pop absolute right-0 mt-2 w-60 rounded-md border border-outline-strong bg-surface shadow-xl overflow-hidden z-50"
              >
                <div class="px-3.5 py-2.5 border-b border-outline bg-surface-subtle flex flex-col gap-0.5">
                  <span class="font-code text-[10px] uppercase tracking-[0.14em] text-on-surface-muted">Today</span>
                  <span class="font-title font-semibold text-[13.5px] text-on-surface">{{ seasonService.fullDate() }}</span>
                  <span class="font-body text-[11.5px] text-on-surface-muted">
                    Detected season: {{ seasonService.seasonLabel(seasonService.detectedSeason()) }}
                  </span>
                </div>

                <div class="p-1.5 flex flex-col gap-0.5">
                  @for (opt of seasonOptions; track opt.value) {
                    <button
                      type="button"
                      role="menuitemradio"
                      [attr.aria-checked]="seasonService.mode() === opt.value"
                      (click)="selectSeason(opt.value)"
                      class="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded font-body text-[13px] transition-colors"
                      [ngClass]="seasonService.mode() === opt.value
                        ? 'bg-primary text-on-primary font-medium'
                        : 'text-on-surface hover:bg-surface-subtle'"
                    >
                      <span class="flex items-center gap-2 min-w-0">
                        <span class="font-code text-[11px] opacity-80" aria-hidden="true">{{ opt.badge }}</span>
                        <span class="truncate">{{ opt.label }}</span>
                      </span>
                      @if (seasonService.mode() === opt.value) {
                        <svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                          <polyline points="20 6 9 17 4 12"/>
                        </svg>
                      }
                    </button>
                  }
                </div>
              </div>
            }
          </div>

          <!-- Command Palette Trigger (Unified Pill) -->
          <button
            type="button"
            (click)="palette.open()"
            aria-label="Open command palette"
            title="Command palette (Ctrl+K)"
            class="inline-flex items-center gap-2 h-9 px-3.5 rounded-full border border-outline bg-surface-subtle text-on-surface-muted hover:text-on-surface hover:border-on-surface transition-colors"
          >
            <svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <circle cx="11" cy="11" r="8"/>
              <path d="m21 21-4.3-4.3"/>
            </svg>
            <span class="hidden md:inline font-body text-[13px] font-medium tracking-[-0.01em]">Search…</span>
            <kbd class="hidden sm:inline-flex ca-kbd !rounded-full !px-2">{{ shortcutHint }}</kbd>
          </button>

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
                  class="ca-menu-pop absolute right-0 mt-2 w-60 rounded-md border border-outline-strong bg-surface shadow-xl overflow-hidden z-50"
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
                        {{ u.bio || (displayRole(u.role) + ' account') }}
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
                          <span>Profile &amp; Personalization</span>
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
                        <span>{{ item.label }}</span>
                        <span class="font-code text-[10.5px] text-on-surface-muted" aria-hidden="true">↗</span>
                      </a>
                    }
                    <button
                      type="button"
                      role="menuitem"
                      (click)="openPaletteFromMenu()"
                      class="w-full flex items-center justify-between px-3 py-2 rounded font-body text-[13.5px] text-on-surface hover:bg-surface-subtle transition-colors"
                    >
                      <span>Quick jump</span>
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
                      <span>Sign out</span>
                    </button>
                  </div>
                </div>
              }
            </div>
          } @else {
            <a
              routerLink="/login"
              class="inline-flex items-center justify-center h-9 px-4 rounded ca-btn-secondary font-label text-label-md"
            >
              Sign in
            </a>
            <a
              routerLink="/register"
              class="group inline-flex items-center justify-center gap-1.5 h-9 px-4 rounded ca-btn-primary font-label text-label-md"
            >
              <span>Get started</span>
              <span class="transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true">↗</span>
            </a>
          }
        </div>
      </nav>

      @if (auth.isLoggedIn()) {
        <div class="relative z-10 lg:hidden border-t border-outline bg-surface/90 px-page-x py-xs flex items-center gap-xs overflow-x-auto">
          @for (item of navigationItems(); track item.path) {
            <a
              [routerLink]="item.path"
              routerLinkActive="bg-primary-tint text-on-surface font-semibold"
              [routerLinkActiveOptions]="{ exact: false }"
              class="inline-flex items-center px-md py-xs rounded whitespace-nowrap font-label text-label-sm text-on-surface-muted"
            >
              {{ item.label }}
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
  private readonly router = inject(Router);
  private readonly host = inject(ElementRef<HTMLElement>);

  readonly profileOpen = signal(false);
  readonly seasonMenuOpen = signal(false);

  readonly seasonOptions: readonly { value: SeasonMode; label: string; badge: string }[] = [
    { value: 'auto', label: 'Auto (By date)', badge: 'AUTO' },
    { value: 'winter', label: 'Winter · Snow', badge: 'WIN' },
    { value: 'spring', label: 'Spring · Trees', badge: 'SPR' },
    { value: 'summer', label: 'Summer · Sun & Sea', badge: 'SUM' },
    { value: 'autumn', label: 'Autumn · Leaves', badge: 'AUT' },
    { value: 'off', label: 'Ambience off', badge: 'OFF' }
  ];

  readonly shortcutHint =
    typeof navigator !== 'undefined' && /Mac|iPhone|iPad/i.test(navigator.platform || navigator.userAgent)
      ? '⌘K'
      : 'Ctrl K';

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent) {
    if ((this.profileOpen() || this.seasonMenuOpen()) && !this.host.nativeElement.contains(event.target as Node)) {
      this.profileOpen.set(false);
      this.seasonMenuOpen.set(false);
    }
  }

  @HostListener('document:keydown.escape')
  onEscape() {
    if (this.profileOpen()) {
      this.profileOpen.set(false);
    }
    if (this.seasonMenuOpen()) {
      this.seasonMenuOpen.set(false);
    }
  }

  toggleProfileMenu() {
    this.seasonMenuOpen.set(false);
    this.profileOpen.update((v) => !v);
  }

  toggleSeasonMenu() {
    this.profileOpen.set(false);
    this.seasonMenuOpen.update((v) => !v);
  }

  selectSeason(mode: SeasonMode) {
    this.seasonService.setMode(mode);
    this.seasonMenuOpen.set(false);
  }

  openPaletteFromMenu() {
    this.profileOpen.set(false);
    this.palette.open();
  }

  navigationItems(): NavigationItem[] {
    const role = this.auth.role();
    return role ? [...NAVIGATION[role]] : [];
  }

  logout() {
    this.profileOpen.set(false);
    this.auth.logout().subscribe(() => this.router.navigate(['/login']));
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
      case 'STUDENT': return 'Student';
      case 'TEACHER': return 'Teacher';
      case 'ADMIN': return 'Admin';
    }
  }

  canCustomizeProfile(role: Role): boolean {
    return role === 'STUDENT' || role === 'TEACHER';
  }
}
