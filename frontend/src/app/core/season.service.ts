import { Injectable, computed, inject, signal } from '@angular/core';
import { I18nService } from './i18n.service';

export type Season = 'winter' | 'spring' | 'summer' | 'autumn';

const AMBIENCE_STORAGE_KEY = 'codearena.seasonAmbienceEnabled.v1';

@Injectable({ providedIn: 'root' })
export class SeasonService {
  private readonly i18n = inject(I18nService);
  readonly now = signal<Date>(new Date());
  readonly ambienceEnabled = signal<boolean>(this.readInitialAmbienceEnabled());
  readonly justEnabled = signal<boolean>(false);
  readonly togglePulse = signal<boolean>(false);
  private burstTimer: number | null = null;
  private pulseTimer: number | null = null;

  /**
   * Local calendar day index (increments automatically at local midnight 00:00:00).
   */
  readonly calendarDayIndex = computed<number>(() => {
    const d = this.now();
    return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86_400_000);
  });

  /**
   * Automatic season detection from the live calendar date:
   * - Winter: Dec 1 – Feb 28/29
   * - Spring: Mar 1 – May 31
   * - Summer: Jun 1 – Aug 31
   * - Autumn: Sep 1 – Nov 30
   */
  readonly activeSeason = computed<Season>(() => {
    const month = this.now().getMonth(); // 0 = Jan .. 11 = Dec
    if (month === 11 || month === 0 || month === 1) return 'winter';
    if (month >= 2 && month <= 4) return 'spring';
    if (month >= 5 && month <= 7) return 'summer';
    return 'autumn';
  });

  readonly shortDate = computed(() => {
    const d = this.now();
    const loc = this.i18n.locale();
    try {
      return new Intl.DateTimeFormat(loc, {
        day: '2-digit',
        month: 'short',
        year: 'numeric'
      }).format(d);
    } catch {
      return d.toISOString().slice(0, 10);
    }
  });

  readonly formattedTime = computed(() => {
    const d = this.now();
    const loc = this.i18n.locale();
    try {
      return new Intl.DateTimeFormat(loc, {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false
      }).format(d);
    } catch {
      return d.toTimeString().slice(0, 8);
    }
  });

  readonly isoDateTime = computed(() => this.now().toISOString());

  readonly fullDateTime = computed(() => {
    const d = this.now();
    const loc = this.i18n.locale();
    try {
      return new Intl.DateTimeFormat(loc, {
        weekday: 'short',
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false
      }).format(d);
    } catch {
      return `${this.shortDate()} ${this.formattedTime()}`;
    }
  });

  constructor() {
    if (typeof window !== 'undefined') {
      window.setInterval(() => {
        this.now.set(new Date());
      }, 1000);
    }
  }

  toggleAmbience() {
    this.setAmbienceEnabled(!this.ambienceEnabled());
  }

  setAmbienceEnabled(enabled: boolean) {
    const prev = this.ambienceEnabled();
    this.ambienceEnabled.set(enabled);
    if (typeof window !== 'undefined' && prev !== enabled) {
      if (this.pulseTimer !== null) window.clearTimeout(this.pulseTimer);
      this.togglePulse.set(true);
      this.pulseTimer = window.setTimeout(() => this.togglePulse.set(false), 480);

      if (this.burstTimer !== null) window.clearTimeout(this.burstTimer);
      if (enabled) {
        this.justEnabled.set(true);
        this.burstTimer = window.setTimeout(() => this.justEnabled.set(false), 720);
      } else {
        this.justEnabled.set(false);
      }
    }
    try {
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(AMBIENCE_STORAGE_KEY, enabled ? '1' : '0');
      }
    } catch {
      // Ignore storage errors
    }
  }

  private readInitialAmbienceEnabled(): boolean {
    try {
      if (typeof window !== 'undefined') {
        const stored = window.localStorage.getItem(AMBIENCE_STORAGE_KEY);
        if (stored === '0') return false;
        if (stored === '1') return true;
      }
    } catch {
      // Ignore storage errors
    }
    return true;
  }

  seasonLabel(season: Season): string {
    switch (season) {
      case 'winter': return this.i18n.pick('Hiver', 'Winter');
      case 'spring': return this.i18n.pick('Printemps', 'Spring');
      case 'summer': return this.i18n.pick('Été', 'Summer');
      case 'autumn': return this.i18n.pick('Automne', 'Autumn');
    }
  }
}
