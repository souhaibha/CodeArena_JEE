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
      <div class="min-h-screen flex flex-col bg-surface-subtle text-on-surface font-body">
        <app-navbar />
        <div class="flex-1 min-h-0">
          <router-outlet />
        </div>
        <footer class="w-full border-t border-outline bg-surface/80 backdrop-blur-sm">
          <div class="max-w-[1360px] mx-auto px-page-x py-lg flex flex-wrap items-center justify-between gap-md">
            <div class="flex items-center gap-sm">
              <span class="inline-flex items-center justify-center px-xs py-0.5 rounded-sm ca-brand-icon font-code text-[11px] font-bold">{{ '{ }' }}</span>
              <span class="font-title font-bold text-body-sm text-on-surface">CodeArena</span>
              <span class="text-outline-strong">·</span>
              <p class="font-body text-body-sm text-on-surface-muted">
                Jakarta EE 10 Academic Online Judge — ENSIASD Taroudant
              </p>
            </div>
            <span class="font-code text-code-sm text-on-surface-muted">Java 21 · Python 3 · Docker Sandbox</span>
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
