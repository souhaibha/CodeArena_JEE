import { Injectable, computed, signal } from '@angular/core';

export type Season = 'winter' | 'spring' | 'summer' | 'autumn';
export type SeasonMode = 'auto' | Season | 'off';

const STORAGE_KEY = 'codearena.season.mode';

@Injectable({ providedIn: 'root' })
export class SeasonService {
  readonly now = signal<Date>(new Date());
  readonly mode = signal<SeasonMode>(this.loadSavedMode());

  /** Meteorological season based on the live calendar date (Dec-Feb = Winter, Mar-May = Spring, Jun-Aug = Summer, Sep-Nov = Autumn). */
  readonly detectedSeason = computed<Season>(() => {
    const month = this.now().getMonth(); // 0 = Jan .. 11 = Dec
    if (month === 11 || month === 0 || month === 1) return 'winter';
    if (month >= 2 && month <= 4) return 'spring';
    if (month >= 5 && month <= 7) return 'summer';
    return 'autumn';
  });

  readonly activeSeason = computed<Season | null>(() => {
    const m = this.mode();
    if (m === 'off') return null;
    if (m === 'auto') return this.detectedSeason();
    return m;
  });

  readonly shortDate = computed(() => {
    const d = this.now();
    try {
      return new Intl.DateTimeFormat('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric'
      }).format(d);
    } catch {
      return d.toISOString().slice(0, 10);
    }
  });

  readonly fullDate = computed(() => {
    const d = this.now();
    try {
      return new Intl.DateTimeFormat('en-GB', {
        weekday: 'short',
        day: '2-digit',
        month: 'short',
        year: 'numeric'
      }).format(d);
    } catch {
      return this.shortDate();
    }
  });

  constructor() {
    if (typeof window !== 'undefined') {
      window.setInterval(() => {
        this.now.set(new Date());
      }, 60_000);
    }
  }

  setMode(next: SeasonMode) {
    this.mode.set(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Ignore storage errors
    }
  }

  seasonLabel(season: Season | null): string {
    switch (season) {
      case 'winter': return 'Winter';
      case 'spring': return 'Spring';
      case 'summer': return 'Summer';
      case 'autumn': return 'Autumn';
      default: return 'Off';
    }
  }

  private loadSavedMode(): SeasonMode {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw === 'auto' || raw === 'winter' || raw === 'spring' || raw === 'summer' || raw === 'autumn' || raw === 'off') {
        return raw;
      }
    } catch {
      // Ignore storage errors
    }
    return 'auto';
  }
}
