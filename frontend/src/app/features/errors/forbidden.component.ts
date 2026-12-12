import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-forbidden',
  standalone: true,
  imports: [RouterLink],
  template: `
    <div class="max-w-[1360px] mx-auto px-page-x py-section">
      <div class="w-full rounded-md border border-outline bg-surface py-section px-xl sm:px-2xl flex flex-col items-center text-center gap-md">
        <h1 class="font-title text-section-heading text-on-surface">403: Access denied</h1>
        <p class="font-body text-body-sm text-on-surface-muted max-w-md">
          You do not have the required role to view this page.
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
export class ForbiddenComponent {}
