import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { NavbarComponent } from './shared/navbar.component';
import { AuthService } from './core/auth.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, RouterOutlet, NavbarComponent],
  template: `
    @if (isAuthPage) {
      <router-outlet />
    } @else {
      <div
        class="min-h-screen flex flex-col font-body"
        [ngClass]="isLandingPage ? 'ca-obsidian' : 'bg-surface-subtle text-on-surface'"
      >
        <app-navbar [dark]="isLandingPage" />
        <div class="flex-1 min-h-0">
          <router-outlet />
        </div>
        <footer
          class="w-full border-t"
          [ngClass]="isLandingPage ? 'border-white/10 bg-[#06080F]' : 'border-outline bg-surface/80 backdrop-blur-sm'"
        >
          <div class="max-w-[1360px] mx-auto px-page-x py-xl flex flex-wrap items-center justify-between gap-md">
            <div class="flex items-center gap-sm">
              <span
                class="inline-flex items-center justify-center px-1.5 py-0.5 rounded font-code text-[11px] font-bold"
                [ngClass]="isLandingPage ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30' : 'ca-brand-icon'"
              >{{ '{ }' }}</span>
              <span
                class="font-title font-bold text-body-sm"
                [ngClass]="isLandingPage ? 'text-slate-100' : 'text-on-surface'"
              >CodeArena</span>
              <span [ngClass]="isLandingPage ? 'text-slate-700' : 'text-outline-strong'">·</span>
              <p class="font-body text-body-sm" [ngClass]="isLandingPage ? 'text-slate-400' : 'text-on-surface-muted'">
                Jakarta EE 10 Academic Online Judge — ENSIASD Taroudant
              </p>
            </div>
            <span class="font-code text-code-sm" [ngClass]="isLandingPage ? 'text-slate-500' : 'text-on-surface-muted'">
              Java 21 · Python 3 · Docker Sandbox
            </span>
          </div>
        </footer>
      </div>
    }
  `
})
export class AppComponent implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  isAuthPage = false;
  isLandingPage = false;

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
    this.isLandingPage = clean === '/' || clean === '';
  }
}
