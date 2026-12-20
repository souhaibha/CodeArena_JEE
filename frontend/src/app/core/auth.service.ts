import { Injectable, signal, computed } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Role, UserSummary } from './models';
import { Observable, catchError, finalize, forkJoin, of, shareReplay, tap, timer } from 'rxjs';

export type LogoutTransitionState = 'idle' | 'closing' | 'done' | 'fading';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly currentUserSig = signal<UserSummary | null>(null);
  private sessionLoaded = false;
  private inFlightSession$: Observable<UserSummary | null> | null = null;

  readonly user = computed(() => this.currentUserSig());
  readonly isLoggedIn = computed(() => this.currentUserSig() !== null);
  readonly role = computed<Role | null>(() => this.currentUserSig()?.role ?? null);
  readonly logoutState = signal<LogoutTransitionState>('idle');
  readonly logoutUsername = signal<string>('');

  constructor(private http: HttpClient) {}

  initCsrf() {
    this.http.get('/api/auth/csrf').pipe(catchError(() => of(null))).subscribe();
  }

  ensureSessionLoaded(): Observable<UserSummary | null> {
    if (this.sessionLoaded) {
      return of(this.currentUserSig());
    }
    return this.refreshSession();
  }

  refreshSession(): Observable<UserSummary | null> {
    if (this.inFlightSession$) {
      return this.inFlightSession$;
    }
    this.inFlightSession$ = this.http.get<UserSummary>('/api/auth/me').pipe(
      tap((user) => {
        this.sessionLoaded = true;
        if (user && user.username) {
          this.currentUserSig.set(user);
        } else {
          this.currentUserSig.set(null);
        }
      }),
      catchError(() => {
        this.sessionLoaded = true;
        this.currentUserSig.set(null);
        return of(null);
      }),
      finalize(() => {
        this.inFlightSession$ = null;
      }),
      shareReplay(1)
    );
    return this.inFlightSession$;
  }

  logout() {
    return this.http.post('/api/auth/logout', {}).pipe(
      tap(() => {
        this.sessionLoaded = true;
        this.currentUserSig.set(null);
        this.initCsrf();
      }),
      catchError(() => {
        this.sessionLoaded = true;
        this.currentUserSig.set(null);
        this.initCsrf();
        return of(null);
      })
    );
  }

  logoutWithAnimation(username: string, onNavigate: () => void) {
    if (this.logoutState() !== 'idle') return;
    this.logoutUsername.set(username);
    this.logoutState.set('closing');

    const logoutReq$ = this.http.post('/api/auth/logout', {}).pipe(catchError(() => of(null)));

    forkJoin([logoutReq$, timer(780)]).subscribe(() => {
      this.logoutState.set('done');
      window.setTimeout(() => {
        this.sessionLoaded = true;
        this.currentUserSig.set(null);
        this.initCsrf();
        onNavigate();
        this.logoutState.set('fading');
        window.setTimeout(() => {
          this.logoutState.set('idle');
          this.logoutUsername.set('');
        }, 340);
      }, 540);
    });
  }

  updateCurrentUser(user: UserSummary) {
    this.sessionLoaded = true;
    this.currentUserSig.set(user);
  }

  hasAnyRole(roles: Role[]): boolean {
    const r = this.role();
    return r !== null && roles.includes(r);
  }

  landingPath(): string | null {
    switch (this.role()) {
      case 'STUDENT':
        return '/problems';
      case 'TEACHER':
        return '/dashboard';
      case 'ADMIN':
        return '/dashboard';
      default:
        return null;
    }
  }
}
