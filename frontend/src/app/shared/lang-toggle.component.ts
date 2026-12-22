import { Component, Input, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { I18nService } from '../core/i18n.service';

@Component({
  selector: 'app-lang-toggle',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div
      role="group"
      [attr.aria-label]="i18n.pick('Langue de l’interface', 'Interface language')"
      class="relative inline-grid grid-cols-2 items-center h-9 p-1 rounded-full border border-outline bg-surface-subtle select-none shrink-0"
      [class.h-8]="compact"
    >
      <span
        aria-hidden="true"
        class="ca-seg-thumb pointer-events-none absolute top-1 bottom-1 left-1 w-[calc((100%-8px)/2)] rounded-full border border-outline-strong bg-surface shadow-sm"
        [style.transform]="i18n.isFr() ? 'translateX(0%)' : 'translateX(100%)'"
      ></span>
      <button
        type="button"
        (click)="i18n.setLang('fr')"
        [attr.aria-pressed]="i18n.isFr()"
        title="Français"
        class="relative z-10 px-2.5 h-full inline-flex items-center justify-center rounded-full font-code text-[11px] font-semibold tracking-[0.04em] transition-colors duration-200"
        [ngClass]="i18n.isFr() ? 'text-on-surface' : 'text-on-surface-muted hover:text-on-surface'"
      >
        FR
      </button>
      <button
        type="button"
        (click)="i18n.setLang('en')"
        [attr.aria-pressed]="i18n.isEn()"
        title="English"
        class="relative z-10 px-2.5 h-full inline-flex items-center justify-center rounded-full font-code text-[11px] font-semibold tracking-[0.04em] transition-colors duration-200"
        [ngClass]="i18n.isEn() ? 'text-on-surface' : 'text-on-surface-muted hover:text-on-surface'"
      >
        EN
      </button>
    </div>
  `
})
export class LangToggleComponent {
  readonly i18n = inject(I18nService);
  @Input() compact = false;
}
