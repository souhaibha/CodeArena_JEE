import { Injectable, signal } from '@angular/core';

const PENDING_PREFIX = 'codearena.onboarding.pending.v1.';
const DONE_PREFIX = 'codearena.onboarding.done.v1.';

@Injectable({ providedIn: 'root' })
export class StudentOnboardingService {
  readonly active = signal<boolean>(false);
  readonly stepIndex = signal<number>(0);

  queueForNewStudent(username: string) {
    const key = this.normalize(username);
    if (!key) return;
    try {
      window.localStorage.setItem(PENDING_PREFIX + key, '1');
      window.localStorage.removeItem(DONE_PREFIX + key);
    } catch {
      // Ignore storage restrictions
    }
  }

  maybeLaunchForStudent(username: string) {
    const key = this.normalize(username);
    if (!key) return;
    try {
      const pending = window.localStorage.getItem(PENDING_PREFIX + key) === '1';
      const done = window.localStorage.getItem(DONE_PREFIX + key) === '1';
      if (pending && !done) {
        window.localStorage.removeItem(PENDING_PREFIX + key);
        window.setTimeout(() => {
          this.stepIndex.set(0);
          this.active.set(true);
        }, 380);
      }
    } catch {
      // Ignore storage restrictions
    }
  }

  startManualTour() {
    this.stepIndex.set(0);
    this.active.set(true);
  }

  goToStep(index: number) {
    this.stepIndex.set(index);
  }

  completeOrSkip(username: string | null | undefined) {
    this.active.set(false);
    this.stepIndex.set(0);
    const key = this.normalize(username ?? '');
    if (!key) return;
    try {
      window.localStorage.removeItem(PENDING_PREFIX + key);
      window.localStorage.setItem(DONE_PREFIX + key, '1');
    } catch {
      // Ignore storage restrictions
    }
  }

  private normalize(username: string): string {
    return username.trim().toLowerCase();
  }
}
