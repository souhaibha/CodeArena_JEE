import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-brand-logo',
  standalone: true,
  imports: [CommonModule],
  template: `
    <span class="ca-brand-mark group inline-flex items-center gap-2.5 select-none">
      <span
        class="ca-brand-badge inline-flex items-center justify-center rounded-sm ca-brand-icon shrink-0"
        [ngClass]="size === 'sm' ? 'w-6 h-6' : 'w-7 h-7'"
      >
        <svg
          [ngClass]="size === 'sm' ? 'w-3.5 h-3.5' : 'w-4 h-4'"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="square"
          stroke-linejoin="miter"
          aria-hidden="true"
        >
          <!-- Left architectural code bracket -->
          <path class="ca-logo-left" d="M9.5 6.5L4 12L9.5 17.5" />
          <!-- Right architectural code bracket -->
          <path class="ca-logo-right" d="M14.5 6.5L20 12L14.5 17.5" />
          <!-- Precision center arena diamond -->
          <rect class="ca-logo-core" x="10.25" y="10.25" width="3.5" height="3.5" fill="currentColor" stroke="none" />
        </svg>
      </span>
      @if (showWordmark) {
        <span
          class="font-title font-semibold tracking-[-0.03em] text-on-surface"
          [ngClass]="size === 'sm' ? 'text-body-sm' : 'text-[17px]'"
        >
          CodeArena
        </span>
      }
    </span>
  `
})
export class BrandLogoComponent {
  @Input() size: 'sm' | 'md' = 'md';
  @Input() showWordmark = true;
}
