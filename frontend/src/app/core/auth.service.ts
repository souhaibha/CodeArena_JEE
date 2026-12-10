import { Injectable, signal, computed } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Role, UserSummary } from './models';
import { catchError, of, tap } from 'rxjs';

const DEV_ROLE_KEY = 'codearena_dev_role';

const STUB_USERS: Record<Role, UserSummary> = {
  CANDIDATE: { username: 'student', email: 'student@codearena.edu', role: 'CANDIDATE', active: true },
  CREATOR: { username: 'teacher', email: 'teacher@codearena.edu', role: 'CREATOR', active: true },
  ADMIN: { username: 'admin', email: 'admin@codearena.edu', role: 'ADMIN', active: true }
};

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly currentUserSig = signal<UserSummary | null>(null);
  private readonly usingDevStubSig = signal<boolean>(true);

  readonly user = computed(() => this.currentUserSig());
  readonly isUsingDevStub = computed(() => this.usingDevStubSig());
  readonly isLoggedIn = computed(() => this.currentUserSig() !== null);
  readonly role = computed<Role | null>(() => this.currentUserSig()?.role ?? null);

  constructor(private http: HttpClient) {
    const savedRole = (localStorage.getItem(DEV_ROLE_KEY) as Role) || 'CANDIDATE';
    this.currentUserSig.set(STUB_USERS[savedRole] ?? STUB_USERS.CANDIDATE);
  }

  /**
   * Probes Person A's GET /api/auth/me endpoint when available;
   * falls back cleanly to B2 dev role switcher until A8 is merged.
   */
  refreshSession() {
    return this.http.get<UserSummary>('/api/auth/me').pipe(
      tap((user) => {
        if (user && user.username) {
          this.usingDevStubSig.set(false);
          this.currentUserSig.set(user);
        }
      }),
      catchError(() => {
        this.usingDevStubSig.set(true);
        const savedRole = (localStorage.getItem(DEV_ROLE_KEY) as Role) || 'CANDIDATE';
        this.currentUserSig.set(STUB_USERS[savedRole] ?? STUB_USERS.CANDIDATE);
        return of(this.currentUserSig());
      })
    );
  }

  setDevRole(role: Role) {
    localStorage.setItem(DEV_ROLE_KEY, role);
    this.usingDevStubSig.set(true);
    this.currentUserSig.set(STUB_USERS[role]);
  }

  getDevRoleHeader(): Role | null {
    return this.usingDevStubSig() ? (this.currentUserSig()?.role ?? 'CANDIDATE') : null;
  }

  hasAnyRole(roles: Role[]): boolean {
    const r = this.role();
    return r !== null && roles.includes(r);
  }
}
