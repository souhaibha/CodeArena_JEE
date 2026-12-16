import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { map } from 'rxjs';
import { AuthService } from './auth.service';
import { Role } from './models';

export const authGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  return auth.ensureSessionLoaded().pipe(
    map((user) => (user ? true : router.createUrlTree(['/login'])))
  );
};

export function roleGuard(allowedRoles: Role[]): CanActivateFn {
  return () => {
    const auth = inject(AuthService);
    const router = inject(Router);
    return auth.ensureSessionLoaded().pipe(
      map((user) => {
        if (!user) {
          return router.createUrlTree(['/login']);
        }
        return auth.hasAnyRole(allowedRoles) ? true : router.createUrlTree(['/forbidden']);
      })
    );
  };
}

export const studentPageGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  return auth.ensureSessionLoaded().pipe(map(user => {
    if (!user) return router.createUrlTree(['/login']);
    return user.role === 'STUDENT' ? true : router.createUrlTree([auth.landingPath() ?? '/']);
  }));
};
