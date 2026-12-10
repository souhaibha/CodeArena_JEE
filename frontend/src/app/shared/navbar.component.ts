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
    <header class="sticky top-0 z-40 border-b border-zinc-800/80 bg-zinc-950/90 backdrop-blur">
      <div class="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <div class="flex items-center gap-8">
          <a routerLink="/" class="flex items-center gap-2.5 text-zinc-100 font-semibold tracking-tight">
            <span class="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 font-mono text-sm font-bold">
              &lt;/&gt;
            </span>
            <span class="text-lg">Code<span class="text-emerald-400">Arena</span></span>
          </a>

          <nav class="hidden md:flex items-center gap-1 text-sm">
            <a
              routerLink="/problems"
              routerLinkActive="bg-zinc-800/80 text-zinc-100"
              class="rounded-lg px-3 py-1.5 text-zinc-400 hover:text-zinc-100 hover:bg-zinc-900 transition"
            >
              Problèmes
            </a>
            <a
              routerLink="/submissions"
              routerLinkActive="bg-zinc-800/80 text-zinc-100"
              class="rounded-lg px-3 py-1.5 text-zinc-400 hover:text-zinc-100 hover:bg-zinc-900 transition"
            >
              Mes soumissions
            </a>
            <a
              routerLink="/ranking"
              routerLinkActive="bg-zinc-800/80 text-zinc-100"
              class="rounded-lg px-3 py-1.5 text-zinc-400 hover:text-zinc-100 hover:bg-zinc-900 transition"
            >
              Classement
            </a>

            @if (auth.role() === 'CREATOR' || auth.role() === 'ADMIN') {
              <a
                routerLink="/creator/problems/new"
                routerLinkActive="bg-zinc-800/80 text-zinc-100"
                class="rounded-lg px-3 py-1.5 text-zinc-400 hover:text-zinc-100 hover:bg-zinc-900 transition"
              >
                Espace Enseignant
              </a>
            }

            @if (auth.role() === 'ADMIN') {
              <a
                routerLink="/admin/problems"
                routerLinkActive="bg-zinc-800/80 text-zinc-100"
                class="rounded-lg px-3 py-1.5 text-zinc-400 hover:text-zinc-100 hover:bg-zinc-900 transition"
              >
                Validation Admin
              </a>
            }
          </nav>
        </div>

        <div class="flex items-center gap-3">
          @if (auth.isUsingDevStub()) {
            <div class="flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-900/90 px-2.5 py-1 text-xs">
              <span class="text-zinc-500 hidden sm:inline">Rôle actif :</span>
              <button
                type="button"
                (click)="switchRole('CANDIDATE')"
                [ngClass]="auth.role() === 'CANDIDATE' ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30' : 'text-zinc-400 border-transparent hover:text-zinc-200'"
                class="rounded px-2 py-0.5 border font-medium transition"
              >
                Student
              </button>
              <button
                type="button"
                (click)="switchRole('CREATOR')"
                [ngClass]="auth.role() === 'CREATOR' ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30' : 'text-zinc-400 border-transparent hover:text-zinc-200'"
                class="rounded px-2 py-0.5 border font-medium transition"
              >
                Teacher
              </button>
              <button
                type="button"
                (click)="switchRole('ADMIN')"
                [ngClass]="auth.role() === 'ADMIN' ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30' : 'text-zinc-400 border-transparent hover:text-zinc-200'"
                class="rounded px-2 py-0.5 border font-medium transition"
              >
                Admin
              </button>
            </div>
          } @else {
            @if (auth.user(); as u) {
              <div class="flex items-center gap-2 text-xs text-zinc-300 bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-1.5">
                <span class="font-medium">{{ u.username }}</span>
                <span class="text-zinc-500">·</span>
                <span class="text-emerald-400">{{ displayRole(u.role) }}</span>
              </div>
            }
          }
        </div>
      </div>
    </header>
  `
})
export class NavbarComponent {
  readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  switchRole(role: Role) {
    this.auth.setDevRole(role);
    if (role === 'CANDIDATE' && (this.router.url.startsWith('/admin') || this.router.url.startsWith('/creator'))) {
      this.router.navigate(['/problems']);
    }
  }

  displayRole(role: Role): string {
    switch (role) {
      case 'CANDIDATE': return 'Student';
      case 'CREATOR': return 'Teacher';
      case 'ADMIN': return 'Admin';
    }
  }
}
