import { Component, Input, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../core/auth.service';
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
  imports: [CommonModule, RouterLink, RouterLinkActive],
  template: `
    <header
      class="sticky top-0 z-30 w-full backdrop-blur-xl border-b transition-colors duration-200"
      [ngClass]="dark ? 'bg-[#06080F]/80 border-white/10' : 'bg-surface/90 border-outline/90'"
    >
      <nav aria-label="Primary navigation" class="max-w-[1360px] mx-auto px-page-x min-h-16 flex items-center justify-between gap-lg">
        <div class="flex items-center gap-2xl min-w-0">
          <a routerLink="/" class="flex shrink-0 items-center gap-2.5 rounded-sm group">
            <span
              class="inline-flex items-center justify-center px-2 py-1 rounded font-code text-code-sm font-bold tracking-tight transition-transform duration-200 group-hover:scale-105"
              [ngClass]="dark ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/35 shadow-[0_0_16px_rgba(16,185,129,0.25)]' : 'ca-brand-icon'"
            >{{ '{ }' }}</span>
            <span
              class="font-title font-bold text-[19px] tracking-[-0.03em]"
              [ngClass]="dark ? 'text-white' : 'text-on-surface'"
            >CodeArena</span>
          </a>

          @if (auth.isLoggedIn()) {
            <div class="hidden lg:flex items-center gap-xs">
              @for (item of navigationItems(); track item.path) {
                <a
                  [routerLink]="item.path"
                  [routerLinkActive]="dark ? 'bg-white/10 text-white' : 'bg-primary-tint text-on-primary-tint'"
                  [routerLinkActiveOptions]="{ exact: false }"
                  ariaCurrentWhenActive="page"
                  class="inline-flex items-center px-md py-sm rounded whitespace-nowrap font-label text-label-md transition-colors duration-state-change ease-state-change"
                  [ngClass]="dark ? 'text-slate-400 hover:text-white hover:bg-white/5' : 'text-on-surface-muted hover:text-on-surface hover:bg-surface-subtle'"
                >
                  {{ item.label }}
                </a>
              }
            </div>
          }
        </div>

        <div class="flex shrink-0 items-center gap-md">
          @if (auth.user(); as u) {
            <div
              class="flex items-center gap-sm pl-xs pr-sm py-xs rounded-full border"
              [ngClass]="dark ? 'border-white/10 bg-white/5' : 'border-outline bg-surface-subtle/80'"
            >
              <span
                class="inline-flex items-center justify-center w-7 h-7 rounded-full font-title text-[11px] font-bold uppercase"
                [ngClass]="dark ? 'bg-emerald-500/20 text-emerald-300' : 'bg-primary-tint text-on-primary-tint'"
              >
                {{ initials(u.username) }}
              </span>
              <span class="font-code text-code-sm font-medium hidden xl:inline" [ngClass]="dark ? 'text-slate-100' : 'text-on-surface'">{{ u.username }}</span>
              <span
                role="status"
                class="inline-flex items-center px-sm py-0.5 rounded-full border font-label text-[11px]"
                [ngClass]="dark ? 'bg-white/5 border-white/10 text-slate-300' : 'bg-surface border-outline text-on-surface-muted'"
              >
                {{ displayRole(u.role) }}
              </span>
            </div>
            <button
              type="button"
              (click)="logout()"
              aria-label="Log out"
              title="Log out"
              class="inline-flex items-center justify-center w-9 h-9 rounded border transition-colors duration-state-change ease-state-change"
              [ngClass]="dark ? 'border-white/15 bg-white/5 text-slate-300 hover:bg-rose-500/15 hover:text-rose-300 hover:border-rose-500/40' : 'border-outline bg-surface text-on-surface-muted hover:bg-verdict-wa-bg hover:text-on-verdict-wa-bg hover:border-verdict-wa'"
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
              class="inline-flex items-center justify-center px-lg py-sm rounded font-label text-label-md"
              [ngClass]="dark ? 'ca-btn-ghost-dark' : 'ca-btn-secondary'"
            >
              Sign in
            </a>
            <a
              routerLink="/register"
              class="inline-flex items-center justify-center px-lg py-sm rounded font-label text-label-md"
              [ngClass]="dark ? 'ca-btn-emerald' : 'ca-btn-primary'"
            >
              Start coding →
            </a>
          }
        </div>
      </nav>

      @if (auth.isLoggedIn()) {
        <div
          class="lg:hidden border-t px-page-x py-xs flex items-center gap-xs overflow-x-auto"
          [ngClass]="dark ? 'border-white/10 bg-[#06080F]' : 'border-outline bg-surface'"
        >
          @for (item of navigationItems(); track item.path) {
            <a
              [routerLink]="item.path"
              [routerLinkActive]="dark ? 'bg-white/10 text-white' : 'bg-primary-tint text-on-primary-tint'"
              [routerLinkActiveOptions]="{ exact: false }"
              class="inline-flex items-center px-md py-xs rounded whitespace-nowrap font-label text-label-sm"
              [ngClass]="dark ? 'text-slate-400 hover:text-white' : 'text-on-surface-muted hover:text-on-surface'"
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
  @Input() dark = false;

  readonly auth = inject(AuthService);
  private readonly router = inject(Router);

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
