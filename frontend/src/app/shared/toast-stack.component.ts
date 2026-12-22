import {
  AfterViewInit,
  Component,
  ElementRef,
  ViewChild,
  effect,
  inject
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { ToastItem, ToastService } from '../core/toast.service';
import { I18nService } from '../core/i18n.service';

@Component({
  selector: 'app-toast-stack',
  standalone: true,
  imports: [CommonModule],
  template: `
    <!-- Pre-populated screen-reader fallback live regions (when ariaNotify is unavailable) -->
    <p class="sr-only">{{ i18n.pick('Notifications système', 'System notifications') }}</p>
    <div class="sr-only" aria-live="polite" aria-atomic="true">{{ toast.politeAnnouncement() }}</div>
    <div class="sr-only" aria-live="assertive" aria-atomic="true">{{ toast.assertiveAnnouncement() }}</div>

    <!-- Top-layer manual Popover container with graceful fixed-overlay fallback -->
    <div
      #toastPopover
      popover="manual"
      role="region"
      [attr.aria-label]="i18n.pick('Notifications', 'Notifications')"
      class="ca-toast-layer"
      [class.has-toasts]="toast.toasts().length > 0"
    >
      <div class="ca-toast-stack">
        @for (item of toast.toasts(); track item.id) {
          <article
            class="ca-toast-card"
            [class.is-leaving]="item.leaving"
            [class.is-paused]="item.paused"
            [attr.data-variant]="item.variant"
            [attr.data-toast-id]="item.id"
            (mouseenter)="toast.pause(item.id)"
            (mouseleave)="toast.resume(item.id)"
            (focusin)="toast.pause(item.id)"
            (focusout)="onToastFocusOut($event, item.id)"
          >
            <!-- Semantic Accent Rail -->
            <span class="ca-toast-rail" aria-hidden="true"></span>

            <!-- Status Icon -->
            <span class="ca-toast-icon" aria-hidden="true">
              @switch (item.variant) {
                @case ('success') {
                  <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/>
                    <polyline points="22 4 12 14.01 9 11.01"/>
                  </svg>
                }
                @case ('error') {
                  <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                    <circle cx="12" cy="12" r="10"/>
                    <line x1="12" y1="8" x2="12" y2="12"/>
                    <line x1="12" y1="16" x2="12.01" y2="16"/>
                  </svg>
                }
                @case ('warning') {
                  <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/>
                    <line x1="12" y1="9" x2="12" y2="13"/>
                    <line x1="12" y1="17" x2="12.01" y2="17"/>
                  </svg>
                }
                @default {
                  <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                    <circle cx="12" cy="12" r="10"/>
                    <line x1="12" y1="16" x2="12" y2="12"/>
                    <line x1="12" y1="8" x2="12.01" y2="8"/>
                  </svg>
                }
              }
            </span>

            <!-- Copy -->
            <div class="flex-1 min-w-0 flex flex-col gap-0.5 py-0.5">
              <p class="font-title font-semibold text-[13.5px] leading-snug text-on-surface break-words">
                {{ item.title }}
              </p>
              @if (item.message) {
                <p class="font-body text-[12.5px] leading-relaxed text-on-surface-muted break-words">
                  {{ item.message }}
                </p>
              }
            </div>

            <!-- Keyboard-focusable explicit Close Button -->
            <button
              type="button"
              (click)="dismissWithFocus(item)"
              [attr.aria-label]="i18n.pick('Fermer la notification', 'Close notification')"
              class="ca-toast-close"
            >
              <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <line x1="18" y1="6" x2="6" y2="18"/>
                <line x1="6" y1="6" x2="18" y2="18"/>
              </svg>
            </button>

            <!-- Auto-dismiss progress hairline -->
            @if (item.durationMs > 0) {
              <div class="ca-toast-progress" aria-hidden="true">
                <div
                  class="ca-toast-progress-bar"
                  [style.animation-duration.ms]="item.durationMs"
                ></div>
              </div>
            }
          </article>
        }
      </div>
    </div>
  `
})
export class ToastStackComponent implements AfterViewInit {
  readonly toast = inject(ToastService);
  readonly i18n = inject(I18nService);

  @ViewChild('toastPopover') private popoverRef?: ElementRef<HTMLElement>;

  private readonly supportsPopover =
    typeof HTMLElement !== 'undefined' && 'popover' in HTMLElement.prototype;
  private viewReady = false;

  constructor() {
    effect(() => {
      const count = this.toast.toasts().length;
      if (!this.viewReady) return;
      this.syncPopoverVisibility(count > 0);
    });
  }

  ngAfterViewInit(): void {
    this.viewReady = true;
    this.syncPopoverVisibility(this.toast.toasts().length > 0);
  }

  onToastFocusOut(event: FocusEvent, id: number): void {
    const current = event.currentTarget as HTMLElement | null;
    const next = event.relatedTarget as Node | null;
    if (current && next && current.contains(next)) return;
    this.toast.resume(id);
  }

  dismissWithFocus(item: ToastItem): void {
    const container = this.popoverRef?.nativeElement;
    const wasFocusedInside =
      container &&
      document.activeElement &&
      container.contains(document.activeElement);

    const remaining = this.toast.toasts().filter((t) => t.id !== item.id && !t.leaving);
    this.toast.dismiss(item.id);

    if (!wasFocusedInside) return;

    queueMicrotask(() => {
      if (remaining.length > 0 && container) {
        const nextBtn = container.querySelector<HTMLButtonElement>(
          `[data-toast-id="${remaining[0].id}"] .ca-toast-close`
        );
        nextBtn?.focus();
      } else if (item.triggerElement && item.triggerElement.isConnected) {
        item.triggerElement.focus();
      }
    });
  }

  private syncPopoverVisibility(open: boolean): void {
    const el = this.popoverRef?.nativeElement as (HTMLElement & {
      showPopover?: () => void;
      hidePopover?: () => void;
    }) | undefined;
    if (!el || !this.supportsPopover) return;

    try {
      const isCurrentlyOpen = el.matches(':popover-open');
      if (open && !isCurrentlyOpen) {
        el.showPopover?.();
      } else if (!open && isCurrentlyOpen) {
        el.hidePopover?.();
      }
    } catch {
      // Safe fallback: CSS positioning handles visibility if Popover API throws
    }
  }
}
