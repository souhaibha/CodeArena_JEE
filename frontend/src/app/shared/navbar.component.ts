import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { Role } from '../core/models';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive],
  template: `
    <header class="w-full bg-surface border-b border-outline">
      <nav aria-label="Primary navigation" class="max-w-7xl mx-auto px-page-x h-14 flex items-center justify-between">
        <div class="flex items-center gap-2xl h-full">
          <a routerLink="/" class="flex items-center gap-sm text-on-surface focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary rounded-sm">
            <span class="font-code text-code-md text-primary px-xs py-xs rounded-sm bg-surface-subtle border border-outline">{{ '{ }' }}</span>
            <span class="font-code text-card-title text-on-surface">CodeArena</span>
          </a>

          @if (auth.isLoggedIn()) {
            <div class="hidden md:flex items-center gap-xl h-full">
              <a
                routerLink="/problems"
                routerLinkActive="border-primary text-primary"
                [routerLinkActiveOptions]="{ exact: false }"
                class="inline-flex items-center h-full border-b-2 border-transparent font-label text-label-md text-on-surface-muted hover:text-on-surface transition-colors duration-state-change ease-state-change"
              >
                Problems
              </a>
              <a
                routerLink="/submissions"
                routerLinkActive="border-primary text-primary"
                class="inline-flex items-center h-full border-b-2 border-transparent font-label text-label-md text-on-surface-muted hover:text-on-surface transition-colors duration-state-change ease-state-change"
              >
                Submissions
              </a>
              <a
                routerLink="/ranking"
                routerLinkActive="border-primary text-primary"
                class="inline-flex items-center h-full border-b-2 border-transparent font-label text-label-md text-on-surface-muted hover:text-on-surface transition-colors duration-state-change ease-state-change"
              >
                Ranking
              </a>

              @if (auth.role() === 'TEACHER' || auth.role() === 'ADMIN') {
                <a
                  routerLink="/creator/problems"
                  routerLinkActive="border-primary text-primary"
                  class="inline-flex items-center h-full border-b-2 border-transparent font-label text-label-md text-on-surface-muted hover:text-on-surface transition-colors duration-state-change ease-state-change"
                >
                  My Problems
                </a>
              }

              @if (auth.role() === 'ADMIN') {
                <a
                  routerLink="/admin/problems"
                  routerLinkActive="border-primary text-primary"
                  class="inline-flex items-center h-full border-b-2 border-transparent font-label text-label-md text-on-surface-muted hover:text-on-surface transition-colors duration-state-change ease-state-change"
                >
                  Review Queue
                </a>
                <a
                  routerLink="/admin/users"
                  routerLinkActive="border-primary text-primary"
                  class="inline-flex items-center h-full border-b-2 border-transparent font-label text-label-md text-on-surface-muted hover:text-on-surface transition-colors duration-state-change ease-state-change"
                >
                  Users
                </a>
              }
            </div>
          }
        </div>

        <div class="flex items-center gap-md">
          @if (auth.isUsingDevStub()) {
            <div class="hidden sm:flex items-center gap-xs rounded border border-outline bg-surface-subtle p-xs">
              <button
                type="button"
                (click)="switchRole('STUDENT')"
                [ngClass]="auth.role() === 'STUDENT' ? 'bg-surface text-primary border-outline' : 'text-on-surface-muted border-transparent hover:text-on-surface'"
                class="rounded-sm px-sm py-xs border font-label text-label-sm transition-colors duration-state-change"
              >
                Student
              </button>
              <button
                type="button"
                (click)="switchRole('TEACHER')"
                [ngClass]="auth.role() === 'TEACHER' ? 'bg-surface text-primary border-outline' : 'text-on-surface-muted border-transparent hover:text-on-surface'"
                class="rounded-sm px-sm py-xs border font-label text-label-sm transition-colors duration-state-change"
              >
                Teacher
              </button>
              <button
                type="button"
                (click)="switchRole('ADMIN')"
                [ngClass]="auth.role() === 'ADMIN' ? 'bg-surface text-primary border-outline' : 'text-on-surface-muted border-transparent hover:text-on-surface'"
                class="rounded-sm px-sm py-xs border font-label text-label-sm transition-colors duration-state-change"
              >
                Admin
              </button>
            </div>
          }

          @if (auth.user(); as u) {
            <span class="font-code text-code-sm text-on-surface hidden sm:inline">{{ u.username }}</span>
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

  switchRole(role: Role) {
    this.auth.setDevRole(role);
    if (role === 'STUDENT' && (this.router.url.startsWith('/admin') || this.router.url.startsWith('/creator'))) {
      this.router.navigate(['/problems']);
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
