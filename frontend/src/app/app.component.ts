import { Component, OnInit, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { NavbarComponent } from './shared/navbar.component';
import { AuthService } from './core/auth.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, NavbarComponent],
  template: `
    <div class="min-h-screen flex flex-col bg-zinc-950 text-zinc-100">
      <app-navbar />
      <main class="flex-1">
        <router-outlet />
      </main>
      <footer class="border-t border-zinc-900 py-5 text-center text-xs text-zinc-600">
        CodeArena · Jakarta EE, WildFly, PostgreSQL, Docker & Angular
      </footer>
    </div>
  `
})
export class AppComponent implements OnInit {
  private readonly auth = inject(AuthService);

  ngOnInit() {
    this.auth.refreshSession().subscribe();
  }
}
