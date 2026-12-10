import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { AuthService } from './auth.service';

export const apiInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const devRole = authService.getDevRoleHeader();

  let headers = req.headers;
  if (devRole && !req.url.includes('/api/auth/me')) {
    headers = headers.set('X-Dev-Role', devRole);
  }

  const cloned = req.clone({
    withCredentials: true,
    headers
  });

  return next(cloned);
};
