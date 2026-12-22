import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { AuthService } from './auth.service';

export const apiInterceptor: HttpInterceptorFn = (req, next) => {
  const router = inject(Router);
  const auth = inject(AuthService);
  const cloned = req.clone({
    withCredentials: true
  });
  return next(cloned).pipe(catchError((error) => {
    if (auth.logoutState() !== 'idle') {
      return throwError(() => error);
    }
    const authEntry = /\/api\/auth\/(?:login|register|csrf|logout)$/.test(req.url);
    const sessionCheck = /\/api\/auth\/me$/.test(req.url);
    if (error.status === 401 && !authEntry && !sessionCheck) {
      const isBanned = error?.error?.error === 'ACCOUNT_BANNED';
      void router.navigate(['/login'], isBanned ? { queryParams: { banned: '1' } } : undefined);
    } else if (error.status === 403 && !authEntry) {
      void router.navigate(['/forbidden']);
    }
    return throwError(() => error);
  }));
};
