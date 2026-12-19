import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { CommandPaletteService } from './command-palette.service';
import { BrandLogoComponent } from './brand-logo.component';
import { ThemeToggleComponent } from './theme-toggle.component';
import { Role } from '../core/models';

interface NavigationItem {
  label: string;
  path: string;
}

const NAVIGATION: Record<'STUDENT' | 'TEACHER' | 'ADMIN', readonly NavigationItem[]> = {
  STUDENT: [
    { label: 'Problems', path: '/problems' }, { label: 'Submissions', path: '/submissions' },
    { label: 'Ranking', path: '/ranking' }, { label: 'My classes', path: '/classes' }
  ],
  TEACHER: [
    { label: 'Dashboard', path: '/dashboard' }, { label: 'My classes', path: '/classes' },
    { label: 'My problems', path: '/creator/problems' }
  ],
  ADMIN: [
    { label: 'Dashboard', path: '/dashboard' }, { label: 'Review queue', path: '/admin/problems' },
    { label: 'Classes', path: '/admin/classes' }, { label: 'Users', path: '/admin/users' }
  ]
};

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive, BrandLogoComponent, ThemeToggleComponent],
  template: `
    <header class="sticky top-0 z-40 w-full bg-surface/90 backdrop-blur-md border-b border-outline ca-vt-header">
      <nav aria-label="Primary navigation" class="max-w-[1440px] mx-auto px-page-x h-16 flex items-center justify-between gap-lg">
        <div class="flex items-center gap-2xl min-w-0">
          <a routerLink="/" class="flex shrink-0 items-center text-on-surface">
            <app-brand-logo />
          </a>

          @if (auth.isLoggedIn()) {
            <div class="hidden lg:flex items-center gap-xs">
              @for (item of navigationItems(); track item.path) {
                <a
                  [routerLink]="item.path"
                  routerLinkActive="bg-primary-tint text-on-surface font-semibold"
                  [routerLinkActiveOptions]="{ exact: false }"
                  ariaCurrentWhenActive="page"
                  class="inline-flex items-center px-md py-1.5 rounded whitespace-nowrap font-label text-label-md text-on-surface-muted hover:text-on-surface hover:bg-primary-tint/70 transition-colors"
                >
                  {{ item.label }}
                </a>
              }
            </div>
          }
        </div>

        <div class="flex shrink-0 items-center gap-sm">
          <!-- Command Palette Trigger -->
          <button
            type="button"
            (click)="palette.open()"
            aria-label="Open command palette"
            title="Command palette (Ctrl+K)"
            class="inline-flex items-center gap-2 h-9 px-2.5 sm:px-3 rounded border border-outline bg-surface-subtle text-on-surface-muted hover:text-on-surface hover:border-on-surface transition-colors"
          >
            <svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <circle cx="11" cy="11" r="8"/>
              <path d="m21 21-4.3-4.3"/>
            </svg>
            <span class="hidden md:inline font-body text-[12.5px]">Jump to…</span>
            <kbd class="hidden sm:inline-flex ca-kbd">{{ shortcutHint }}</kbd>
          </button>

          <!-- Animated Sun/Moon Monochrome Theme Switch -->
          <app-theme-toggle [compactLabelOnMobile]="true" />

          @if (auth.user(); as u) {
            <div class="flex items-center gap-sm pl-xs pr-sm py-xs rounded border border-outline bg-surface-subtle">
              <span class="inline-flex items-center justify-center w-6 h-6 rounded-sm ca-brand-icon font-code text-[10px] font-semibold uppercase">
                {{ initials(u.username) }}
              </span>
              <span class="font-code text-code-sm text-on-surface hidden xl:inline">{{ u.username }}</span>
              <span
                role="status"
                class="inline-flex items-center px-1.5 py-0.5 rounded-sm bg-surface border border-outline font-code text-[10px] uppercase tracking-wider text-on-surface-muted"
              >
                {{ displayRole(u.role) }}
              </span>
            </div>
            <button
              type="button"
              (click)="logout()"
              aria-label="Log out"
              title="Log out"
              class="inline-flex items-center justify-center w-9 h-9 rounded border border-outline bg-surface text-on-surface-muted hover:text-on-surface hover:border-on-surface transition-colors"
            >
              <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
                <polyline points="16 17 21 12 16 7"/>
                <line x1="21" y1="12" x2="9" y2="12"/>
              </svg>
            </button>
          } @else {
            <a
              routerLink="/login"
              class="inline-flex items-center justify-center h-9 px-4 rounded ca-btn-secondary font-label text-label-md"
            >
              Sign in
            </a>
            <a
              routerLink="/register"
              class="inline-flex items-center justify-center h-9 px-4 rounded ca-btn-primary font-label text-label-md"
            >
              Get started ↗
            </a>
          }
        </div>
      </nav>

      @if (auth.isLoggedIn()) {
        <div class="lg:hidden border-t border-outline bg-surface px-page-x py-xs flex items-center gap-xs overflow-x-auto">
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
  readonly palette = inject(CommandPaletteService);
  private readonly router = inject(Router);

  readonly shortcutHint =
    typeof navigator !== 'undefined' && /Mac|iPhone|iPad/i.test(navigator.platform || navigator.userAgent)
      ? '⌘K'
      : 'Ctrl K';

  navigationItems(): NavigationItem[] {
    const role = this.auth.role();
    return role ? [...NAVIGATION[role]] : [];
  }

  logout() {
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
}
