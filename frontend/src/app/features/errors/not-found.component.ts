import { Component, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';

@Component({
  selector: 'app-not-found',
  standalone: true,
  imports: [RouterLink],
  template: `
    <div class="max-w-[1360px] mx-auto px-page-x py-section">
      <div class="w-full rounded-md border border-outline bg-surface py-section px-xl sm:px-2xl flex flex-col items-center text-center gap-md">
        <h1 class="font-title text-section-heading text-on-surface">404: Page not found</h1>
        <p class="font-code text-code-sm text-on-surface-muted px-md py-xs rounded-sm border border-outline bg-surface-subtle">
          Path not found: {{ currentUrl }}
        </p>
        <div class="pt-xs">
          <a
            routerLink="/"
            class="inline-flex items-center justify-center px-lg py-sm rounded bg-primary text-on-primary hover:bg-primary-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary transition-colors duration-state-change ease-state-change font-label text-label-md"
          >
            Back to home
          </a>
        </div>
      </div>
    </div>
  `
})
export class NotFoundComponent {
  readonly currentUrl = inject(Router).url;
}
