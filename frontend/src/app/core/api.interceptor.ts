import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';

export const apiInterceptor: HttpInterceptorFn = (req, next) => {
  const router = inject(Router);
  const cloned = req.clone({
    withCredentials: true
  });
  return next(cloned).pipe(catchError((error) => {
    const authEntry = /\/api\/auth\/(?:login|register|csrf)$/.test(req.url);
    const sessionCheck = /\/api\/auth\/me$/.test(req.url);
    if (error.status === 401 && !authEntry && !sessionCheck) {
      void router.navigate(['/login']);
    } else if (error.status === 403 && !authEntry) {
      void router.navigate(['/forbidden']);
    }
    return throwError(() => error);
  }));
};
