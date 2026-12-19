import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { NavbarComponent } from './shared/navbar.component';
import { CommandPaletteComponent } from './shared/command-palette.component';
import { BrandLogoComponent } from './shared/brand-logo.component';
import { SeasonalAmbienceComponent } from './shared/seasonal-ambience.component';
import { AuthService } from './core/auth.service';
import { ThemeService } from './core/theme.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, RouterOutlet, NavbarComponent, CommandPaletteComponent, BrandLogoComponent, SeasonalAmbienceComponent],
  template: `
    @if (isAuthPage) {
      <router-outlet />
    } @else {
      <div class="min-h-screen flex flex-col bg-surface-subtle text-on-surface font-body">
        <app-navbar />
        <div class="flex-1 min-h-0">
          <router-outlet />
        </div>
        <footer class="w-full border-t border-outline bg-surface">
          <div class="max-w-[1440px] mx-auto px-page-x py-lg flex flex-wrap items-center justify-between gap-md">
            <app-brand-logo size="sm" />
            <span class="font-body text-body-sm text-on-surface-muted">
              © 2026 CodeArena · ENSIASD Taroudant
            </span>
          </div>
        </footer>
      </div>
    }
    <app-seasonal-ambience />
    <app-command-palette />
  `
})
export class AppComponent implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  // Instantiate ThemeService eagerly on boot so saved Light/Dark preference applies immediately
  readonly theme = inject(ThemeService);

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
