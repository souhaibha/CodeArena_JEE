import { Injectable, signal, computed } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Role, UserSummary } from './models';
import { catchError, of, tap } from 'rxjs';

const DEV_ROLE_KEY = 'codearena_dev_role';

const STUB_USERS: Record<Role, UserSummary> = {
  STUDENT: { username: 'student', email: 'student@codearena.edu', role: 'STUDENT', active: true },
  TEACHER: { username: 'teacher', email: 'teacher@codearena.edu', role: 'TEACHER', active: true },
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
    const savedRole = (localStorage.getItem(DEV_ROLE_KEY) as Role) || 'STUDENT';
    this.currentUserSig.set(STUB_USERS[savedRole] ?? STUB_USERS.STUDENT);
  }

  initCsrf() {
    this.http.get('/api/auth/csrf').pipe(catchError(() => of(null))).subscribe();
  }

  refreshSession() {
    return this.http.get<UserSummary>('/api/auth/me').pipe(
      tap((user) => {
        if (user && user.username) {
          this.usingDevStubSig.set(false);
          this.currentUserSig.set(user);
        }
      }),
      catchError((err) => {
        if (err?.status === 401) {
          this.usingDevStubSig.set(false);
          this.currentUserSig.set(null);
          return of(null);
        }
        this.usingDevStubSig.set(true);
        const savedRole = (localStorage.getItem(DEV_ROLE_KEY) as Role) || 'STUDENT';
        this.currentUserSig.set(STUB_USERS[savedRole] ?? STUB_USERS.STUDENT);
        return of(this.currentUserSig());
      })
    );
  }

  logout() {
    return this.http.post('/api/auth/logout', {}).pipe(
      tap(() => {
        this.usingDevStubSig.set(false);
        this.currentUserSig.set(null);
        this.initCsrf();
      }),
      catchError(() => {
        this.currentUserSig.set(null);
        this.initCsrf();
        return of(null);
      })
    );
  }

  setDevRole(role: Role) {
    localStorage.setItem(DEV_ROLE_KEY, role);
    this.usingDevStubSig.set(true);
    this.currentUserSig.set(STUB_USERS[role]);
  }

  getDevRoleHeader(): Role | null {
    return this.usingDevStubSig() ? (this.currentUserSig()?.role ?? 'STUDENT') : null;
  }

  hasAnyRole(roles: Role[]): boolean {
    const r = this.role();
    return r !== null && roles.includes(r);
  }
}
