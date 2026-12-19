import { Injectable, computed, signal } from '@angular/core';

export type Season = 'winter' | 'spring' | 'summer' | 'autumn';

@Injectable({ providedIn: 'root' })
export class SeasonService {
  readonly now = signal<Date>(new Date());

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

  readonly formattedTime = computed(() => {
    const d = this.now();
    try {
      return new Intl.DateTimeFormat('en-GB', {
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
    try {
      return new Intl.DateTimeFormat('en-GB', {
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

  seasonLabel(season: Season): string {
    switch (season) {
      case 'winter': return 'Winter';
      case 'spring': return 'Spring';
      case 'summer': return 'Summer';
      case 'autumn': return 'Autumn';
    }
  }
}
