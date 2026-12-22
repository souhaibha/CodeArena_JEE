import { Injectable, computed, signal } from '@angular/core';

export type AppLang = 'fr' | 'en';

const LANG_STORAGE_KEY = 'codearena.lang.v1';

@Injectable({ providedIn: 'root' })
export class I18nService {
  readonly lang = signal<AppLang>(this.readInitialLang());
  readonly isFr = computed(() => this.lang() === 'fr');
  readonly isEn = computed(() => this.lang() === 'en');
  readonly locale = computed(() => (this.lang() === 'fr' ? 'fr-FR' : 'en-GB'));

  constructor() {
    this.syncDocument(this.lang());
  }

  /**
   * Returns the French or English string matching the active language signal.
   * Reactive inside Angular templates and computed() signals.
   */
  pick(fr: string, en: string): string {
    return this.lang() === 'fr' ? fr : en;
  }

  setLang(next: AppLang): void {
    if (this.lang() === next) return;
    this.lang.set(next);
    this.syncDocument(next);
    try {
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(LANG_STORAGE_KEY, next);
      }
    } catch {
      // Ignore storage quota / privacy mode errors
    }
  }

  toggle(): void {
    this.setLang(this.lang() === 'fr' ? 'en' : 'fr');
  }

  private readInitialLang(): AppLang {
    try {
      if (typeof window !== 'undefined') {
        const stored = window.localStorage.getItem(LANG_STORAGE_KEY);
        if (stored === 'fr' || stored === 'en') {
          return stored;
        }
      }
    } catch {
      // Ignore storage errors
    }
    // French default for ENSIASD academic workspace; users can switch to EN anytime
    return 'fr';
  }

  private syncDocument(lang: AppLang): void {
    if (typeof document === 'undefined') return;
    document.documentElement.lang = lang;
    document.title =
      lang === 'fr'
        ? 'CodeArena — Plateforme Académique de Programmation'
        : 'CodeArena — Academic Online Judge';
  }
}
