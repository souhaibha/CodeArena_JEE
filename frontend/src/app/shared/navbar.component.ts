import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { Role } from '../core/models';

interface NavigationItem {
  label: string;
  path: string;
}

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive],
  template: `
    <header class="w-full bg-surface border-b border-outline">
      <nav aria-label="Primary navigation" class="max-w-[1360px] mx-auto px-page-x min-h-14 flex items-center justify-between gap-lg">
        <div class="flex items-center gap-xl h-14 min-w-0">
          <a routerLink="/" class="flex shrink-0 items-center gap-sm text-on-surface rounded-sm">
            <span class="font-code text-code-md text-primary px-xs py-xs rounded-sm bg-surface-subtle border border-outline">{{ '{ }' }}</span>
            <span class="font-code text-card-title text-on-surface">CodeArena</span>
          </a>

          @if (auth.isLoggedIn()) {
            <div class="hidden lg:flex items-center gap-lg h-full">
              @for (item of navigationItems(); track item.path) {
                <a
                  [routerLink]="item.path"
                  routerLinkActive="border-primary text-primary"
                  [routerLinkActiveOptions]="{ exact: false }"
                  ariaCurrentWhenActive="page"
                  class="inline-flex items-center h-full whitespace-nowrap border-b-2 border-transparent font-label text-label-md text-on-surface-muted hover:text-on-surface transition-colors duration-state-change ease-state-change"
                >
                  {{ item.label }}
                </a>
              }
            </div>
          }
        </div>

        <div class="flex shrink-0 items-center gap-md">
          @if (auth.user(); as u) {
            <span class="font-code text-code-sm text-on-surface hidden xl:inline">{{ u.username }}</span>
            <span
              role="status"
              class="inline-flex items-center px-sm py-xs rounded-sm border border-outline bg-surface-subtle font-label text-label-sm text-on-surface-muted"
            >
              {{ displayRole(u.role) }}
            </span>
            <button
              type="button"
              (click)="logout()"
              aria-label="Log out"
              title="Log out"
              class="inline-flex items-center justify-center w-8 h-8 rounded text-on-surface-muted hover:bg-surface-subtle hover:text-on-surface focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary transition-colors duration-state-change ease-state-change"
            >
              <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
                <polyline points="16 17 21 12 16 7"/>
                <line x1="21" y1="12" x2="9" y2="12"/>
              </svg>
            </button>
          } @else {
            <a routerLink="/login" class="font-label text-label-md text-primary hover:underline">Log in</a>
            <a
              routerLink="/register"
              class="inline-flex items-center justify-center px-lg py-sm rounded bg-primary text-on-primary hover:bg-primary-hover font-label text-label-md transition-colors duration-state-change ease-state-change"
            >
              Create account
            </a>
          }
        </div>
      </nav>
    </header>
  `
})
export class NavbarComponent {
  readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  navigationItems(): NavigationItem[] {
    switch (this.auth.role()) {
      case 'STUDENT':
        return [
          { label: 'Problems', path: '/problems' },
          { label: 'Submissions', path: '/submissions' },
          { label: 'Ranking', path: '/ranking' },
          { label: 'Join a class', path: '/join' }
        ];
      case 'TEACHER':
        return [
          { label: 'Problems', path: '/problems' },
          { label: 'Submissions', path: '/submissions' },
          { label: 'Ranking', path: '/ranking' },
          { label: 'My problems', path: '/creator/problems' },
          { label: 'My classes', path: '/classes' }
        ];
      case 'ADMIN':
        return [
          { label: 'Problems', path: '/problems' },
          { label: 'Review queue', path: '/admin/problems' },
          { label: 'Users', path: '/admin/users' },
          { label: 'Ranking', path: '/ranking' },
          { label: 'Submissions', path: '/submissions' },
          { label: 'Classes', path: '/admin/classes' }
        ];
      default:
        return [];
    }
  }

  logout() {
    this.auth.logout().subscribe(() => this.router.navigate(['/login']));
  }

  displayRole(role: Role): string {
    switch (role) {
      case 'STUDENT': return 'Student';
      case 'TEACHER': return 'Teacher';
      case 'ADMIN': return 'Admin';
    }
  }
}
