import { Injectable, computed, effect, signal } from '@angular/core';

export type AppTheme = 'light' | 'dark';

const STORAGE_KEY = 'color-scheme';
const LEGACY_STORAGE_KEY = 'codearena-theme';

type DocumentWithViewTransition = Document & {
  startViewTransition?: (update: () => void) => { finished: Promise<void> };
};

@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly darkMedia =
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-color-scheme: dark)')
      : null;

  private readonly osPrefersDark = signal<boolean>(this.darkMedia?.matches ?? false);
  private readonly storedOverride = signal<AppTheme | null>(this.readStoredScheme());

  readonly theme = computed<AppTheme>(() => {
    const override = this.storedOverride();
    if (override) return override;
    return this.osPrefersDark() ? 'dark' : 'light';
  });

  constructor() {
    effect(() => {
      this.applyToDocument(this.theme(), this.storedOverride());
    });

    this.darkMedia?.addEventListener('change', (event) => {
      this.osPrefersDark.set(event.matches);
    });

    if (typeof window !== 'undefined') {
      window.addEventListener('storage', (event) => {
        if (event.key === STORAGE_KEY || event.key === null) {
          this.storedOverride.set(this.readStoredScheme());
        }
      });
    }
  }

  toggle() {
    const next: AppTheme = this.isDark() ? 'light' : 'dark';
    this.setTheme(next);
  }

  setTheme(next: AppTheme) {
    const osScheme: AppTheme = this.osPrefersDark() ? 'dark' : 'light';
    const nextOverride: AppTheme | null = next === osScheme ? null : next;

    const commit = () => {
      this.persistOverride(nextOverride);
      this.storedOverride.set(nextOverride);
      this.applyToDocument(next, nextOverride);
    };

    const doc = typeof document !== 'undefined' ? (document as DocumentWithViewTransition) : null;
    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (doc?.startViewTransition && !reducedMotion) {
      doc.startViewTransition(() => {
        commit();
      });
    } else {
      commit();
    }
  }

  isDark(): boolean {
    return this.theme() === 'dark';
  }

  private applyToDocument(effective: AppTheme, override: AppTheme | null) {
    if (typeof document === 'undefined') return;
    document.documentElement.setAttribute('data-theme', effective);
    const meta = document.querySelector<HTMLMetaElement>('meta[name="color-scheme"]');
    if (meta) {
      meta.content = override ?? 'light dark';
    }
  }

  private persistOverride(override: AppTheme | null) {
    try {
      localStorage.removeItem(LEGACY_STORAGE_KEY);
      if (override) {
        localStorage.setItem(STORAGE_KEY, override);
      } else {
        localStorage.removeItem(STORAGE_KEY);
      }
    } catch {
      // Ignore storage restrictions
    }
  }

  private readStoredScheme(): AppTheme | null {
    try {
      const current = localStorage.getItem(STORAGE_KEY);
      if (current === 'light' || current === 'dark') {
        return current;
      }
      const legacy = localStorage.getItem(LEGACY_STORAGE_KEY);
      if (legacy === 'light' || legacy === 'dark') {
        localStorage.setItem(STORAGE_KEY, legacy);
        localStorage.removeItem(LEGACY_STORAGE_KEY);
        return legacy;
      }
    } catch {
      // Ignore storage errors
    }
    return null;
  }
}
