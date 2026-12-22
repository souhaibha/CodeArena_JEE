import { Component, Input, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ThemeService } from '../core/theme.service';
import { I18nService } from '../core/i18n.service';

@Component({
  selector: 'app-theme-toggle',
  standalone: true,
  imports: [CommonModule],
  template: `
    <button
      type="button"
      (click)="theme.toggle()"
      [attr.aria-label]="theme.isDark() ? i18n.pick('Passer en mode clair', 'Switch to light mode') : i18n.pick('Passer en mode sombre', 'Switch to dark mode')"
      [attr.aria-pressed]="theme.isDark()"
      [title]="theme.isDark() ? i18n.pick('Mode clair', 'Switch to Light Mode') : i18n.pick('Mode sombre', 'Switch to Dark Mode')"
      class="ca-theme-toggle group inline-flex items-center gap-2 h-9 px-3.5 rounded-full border border-outline bg-surface text-on-surface hover:border-on-surface transition-colors font-body text-[13px] font-medium tracking-[-0.01em]"
      [class.is-dark]="theme.isDark()"
    >
      <!-- Morphing Sun <-> Moon SVG Icon -->
      <svg
        class="ca-sun-moon w-4 h-4 shrink-0 overflow-visible"
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden="true"
      >
        <mask [attr.id]="maskId">
          <rect x="0" y="0" width="24" height="24" fill="white" />
          <circle class="ca-moon-cutout" cx="24" cy="10" r="6" fill="black" />
        </mask>

        <circle
          class="ca-sun-core"
          cx="12"
          cy="12"
          r="5.5"
          fill="currentColor"
          [attr.mask]="'url(#' + maskId + ')'"
        />

        <g class="ca-sun-rays" stroke="currentColor" stroke-width="1.8" stroke-linecap="round">
          <line x1="12" y1="1.75" x2="12" y2="3.75" />
          <line x1="12" y1="20.25" x2="12" y2="22.25" />
          <line x1="4.75" y1="4.75" x2="6.17" y2="6.17" />
          <line x1="17.83" y1="17.83" x2="19.25" y2="19.25" />
          <line x1="1.75" y1="12" x2="3.75" y2="12" />
          <line x1="20.25" y1="12" x2="22.25" y2="12" />
          <line x1="4.75" y1="19.25" x2="6.17" y2="17.83" />
          <line x1="17.83" y1="6.17" x2="19.25" y2="4.75" />
        </g>
      </svg>

      @if (showLabel) {
        <span class="ca-theme-label-clip relative overflow-hidden h-[18px] leading-[18px]" [class.hidden]="compactLabelOnMobile" [class.sm:inline-block]="compactLabelOnMobile">
          <span class="ca-theme-label-track flex flex-col">
            <span class="h-[18px] leading-[18px]">{{ i18n.pick('Sombre', 'Dark') }}</span>
            <span class="h-[18px] leading-[18px]">{{ i18n.pick('Clair', 'Light') }}</span>
          </span>
        </span>
      }
    </button>
  `
})
export class ThemeToggleComponent {
  private static nextId = 0;

  readonly theme = inject(ThemeService);
  readonly i18n = inject(I18nService);
  readonly maskId = `ca-theme-mask-${++ThemeToggleComponent.nextId}`;

  @Input() showLabel = true;
  @Input() compactLabelOnMobile = false;
}
