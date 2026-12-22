import { Injectable, inject, signal } from '@angular/core';
import { I18nService } from './i18n.service';

export type ToastVariant = 'success' | 'error' | 'warning' | 'info';

export interface ToastItem {
  readonly id: number;
  readonly variant: ToastVariant;
  readonly title: string;
  readonly message?: string;
  readonly durationMs: number;
  readonly paused: boolean;
  readonly leaving: boolean;
  readonly triggerElement?: HTMLElement | null;
}

interface ToastTimerState {
  timeoutId: number | null;
  startedAt: number;
  remainingMs: number;
}

const MAX_VISIBLE_TOASTS = 4;

@Injectable({ providedIn: 'root' })
export class ToastService {
  private readonly i18n = inject(I18nService);
  private nextId = 1;
  private readonly timers = new Map<number, ToastTimerState>();

  readonly toasts = signal<ToastItem[]>([]);
  readonly politeAnnouncement = signal('');
  readonly assertiveAnnouncement = signal('');

  success(title: string, message?: string, durationMs = 6000): number {
    return this.show('success', title, message, durationMs);
  }

  error(title: string, message?: string, durationMs = 9000): number {
    return this.show('error', title, message, durationMs);
  }

  warning(title: string, message?: string, durationMs = 6800): number {
    return this.show('warning', title, message, durationMs);
  }

  info(title: string, message?: string, durationMs = 4600): number {
    return this.show('info', title, message, durationMs);
  }

  show(variant: ToastVariant, title: string, message?: string, durationMs = 5200): number {
    const id = this.nextId++;
    const triggerElement =
      typeof document !== 'undefined' && document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;

    const item: ToastItem = {
      id,
      variant,
      title,
      message: message?.trim() || undefined,
      durationMs,
      paused: false,
      leaving: false,
      triggerElement
    };

    this.toasts.update((list) => {
      const next = [...list, item];
      if (next.length > MAX_VISIBLE_TOASTS) {
        const dropped = next.shift();
        if (dropped) this.clearTimer(dropped.id);
      }
      return next;
    });

    if (durationMs > 0) {
      this.startTimer(id, durationMs);
    }

    const spoken = item.message ? `${item.title}. ${item.message}` : item.title;
    this.announce(spoken, variant === 'error' ? 'high' : 'normal');
    return id;
  }

  pause(id: number): void {
    const timer = this.timers.get(id);
    if (!timer || timer.timeoutId === null) return;
    window.clearTimeout(timer.timeoutId);
    const elapsed = Date.now() - timer.startedAt;
    timer.remainingMs = Math.max(800, timer.remainingMs - elapsed);
    timer.timeoutId = null;
    this.toasts.update((list) => list.map((t) => (t.id === id ? { ...t, paused: true } : t)));
  }

  resume(id: number): void {
    const timer = this.timers.get(id);
    if (!timer || timer.timeoutId !== null) return;
    this.toasts.update((list) => list.map((t) => (t.id === id ? { ...t, paused: false } : t)));
    this.startTimer(id, timer.remainingMs);
  }

  dismiss(id: number): void {
    this.clearTimer(id);
    const exists = this.toasts().some((t) => t.id === id);
    if (!exists) return;

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (reducedMotion || typeof window === 'undefined') {
      this.toasts.update((list) => list.filter((t) => t.id !== id));
      return;
    }

    this.toasts.update((list) => list.map((t) => (t.id === id ? { ...t, leaving: true } : t)));
    window.setTimeout(() => {
      this.toasts.update((list) => list.filter((t) => t.id !== id));
    }, 200);
  }

  /**
   * Formats API & Bean Validation errors into a clear, user-readable detail string.
   */
  extractApiError(err: any, fallbackFr: string, fallbackEn: string): string {
    const body = err?.error;
    if (body && Array.isArray(body.violations) && body.violations.length > 0) {
      const details = body.violations
        .map((v: { field?: string; message?: string }) => (v.message ? v.message.trim() : ''))
        .filter((m: string) => m.length > 0);
      if (details.length > 0) {
        return details.join(' · ');
      }
    }
    if (body?.fieldErrors && typeof body.fieldErrors === 'object') {
      const vals = Object.values(body.fieldErrors).filter((v): v is string => typeof v === 'string' && v.trim().length > 0);
      if (vals.length > 0) {
        return vals.join(' · ');
      }
    }
    const rawMsg =
      (typeof body?.message === 'string' && body.message.trim()) ||
      (typeof body?.error === 'string' && body.error.trim()) ||
      (typeof body?.detail === 'string' && body.detail.trim()) ||
      '';
    if (rawMsg && rawMsg.toLowerCase() !== 'request validation failed') {
      return rawMsg;
    }
    if (err?.status === 0) {
      return this.i18n.pick(
        'Serveur inaccessible. Vérifiez votre connexion et réessayez.',
        'Server unreachable. Check your connection and try again.'
      );
    }
    if (err?.status === 403) {
      return this.i18n.pick(
        'Action non autorisée ou session expirée.',
        'Action not authorized or session expired.'
      );
    }
    if (err?.status === 429) {
      return this.i18n.pick(
        'Trop de requêtes. Patientez quelques instants.',
        'Too many requests. Please wait a moment.'
      );
    }
    return this.i18n.pick(fallbackFr, fallbackEn);
  }

  private startTimer(id: number, ms: number): void {
    if (typeof window === 'undefined') return;
    const timeoutId = window.setTimeout(() => {
      this.timers.delete(id);
      this.dismiss(id);
    }, ms);
    this.timers.set(id, {
      timeoutId,
      startedAt: Date.now(),
      remainingMs: ms
    });
  }

  private clearTimer(id: number): void {
    const timer = this.timers.get(id);
    if (timer?.timeoutId !== null && timer?.timeoutId !== undefined && typeof window !== 'undefined') {
      window.clearTimeout(timer.timeoutId);
    }
    this.timers.delete(id);
  }

  private announce(text: string, priority: 'normal' | 'high'): void {
    if (typeof document === 'undefined') return;
    const docAny = document as Document & {
      ariaNotify?: (message: string, options?: { priority?: 'normal' | 'high' }) => void;
    };
    if (typeof docAny.ariaNotify === 'function') {
      try {
        docAny.ariaNotify(text, { priority });
        return;
      } catch {
        // Fallback to ARIA live region below
      }
    }
    // Pre-populated hidden ARIA live region fallback
    if (priority === 'high') {
      this.assertiveAnnouncement.set('');
      queueMicrotask(() => this.assertiveAnnouncement.set(text));
    } else {
      this.politeAnnouncement.set('');
      queueMicrotask(() => this.politeAnnouncement.set(text));
    }
  }
}
