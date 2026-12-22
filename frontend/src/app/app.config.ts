import { ApplicationConfig, provideZoneChangeDetection } from '@angular/core';
import { ActivatedRouteSnapshot, ViewTransitionInfo, provideRouter, withViewTransitions } from '@angular/router';
import { provideHttpClient, withInterceptors, withXsrfConfiguration } from '@angular/common/http';
import { routes } from './app.routes';
import { apiInterceptor } from './core/api.interceptor';

const NAV_TAB_ORDER: readonly { prefix: string; index: number }[] = [
  // Student navigation order
  { prefix: '/problems', index: 0 },
  { prefix: '/submissions', index: 1 },
  { prefix: '/ranking', index: 2 },
  // Teacher & Admin start at dashboard (index 0); classes is index 1 for teacher, index 3 for student
  { prefix: '/dashboard', index: 0 },
  { prefix: '/creator/problems', index: 2 },
  { prefix: '/creator/progress', index: 3 },
  { prefix: '/admin/problems', index: 1 },
  { prefix: '/admin/classes', index: 2 },
  { prefix: '/admin/users', index: 3 },
  { prefix: '/classes', index: 3 },
  { prefix: '/profile', index: 4 }
];

function extractPath(snapshot: ActivatedRouteSnapshot): string {
  const segments: string[] = [];
  let cursor: ActivatedRouteSnapshot | null = snapshot;
  while (cursor) {
    for (const seg of cursor.url) {
      if (seg.path) segments.push(seg.path);
    }
    cursor = cursor.firstChild;
  }
  return '/' + segments.join('/');
}

function resolveTabIndex(path: string, peerPath: string): number | null {
  // Teacher flow places /classes right after /dashboard (index 1); student flow places it after /ranking (index 3)
  if (path.startsWith('/classes')) {
    const isTeacherFlow = peerPath.startsWith('/dashboard') || peerPath.startsWith('/creator');
    return isTeacherFlow ? 1 : 3;
  }
  for (const entry of NAV_TAB_ORDER) {
    if (path === entry.prefix || path.startsWith(entry.prefix + '/')) {
      return entry.index;
    }
  }
  return null;
}

function handleViewTransitionCreated(info: ViewTransitionInfo) {
  if (typeof document === 'undefined') return;
  const fromPath = extractPath(info.from);
  const toPath = extractPath(info.to);
  if (fromPath === toPath) {
    info.transition.skipTransition();
    return;
  }

  const fromIdx = resolveTabIndex(fromPath, toPath);
  const toIdx = resolveTabIndex(toPath, fromPath);

  let direction: 'forward' | 'backward' | null = null;
  if (fromIdx !== null && toIdx !== null && fromIdx !== toIdx) {
    direction = toIdx > fromIdx ? 'forward' : 'backward';
  }

  const root = document.documentElement;
  if (direction) {
    root.setAttribute('data-nav-dir', direction);
    const typedTransition = info.transition as ViewTransition & { types?: Set<string> };
    typedTransition.types?.add(direction);
  } else {
    root.removeAttribute('data-nav-dir');
  }

  info.transition.ready.catch(() => {});
  info.transition.updateCallbackDone.catch(() => {});
  info.transition.finished
    .catch(() => {
      // Ignore AbortError when a redirect supersedes an in-flight route transition
    })
    .finally(() => {
      root.removeAttribute('data-nav-dir');
    });
}

export const appConfig: ApplicationConfig = {
  providers: [
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideRouter(
      routes,
      withViewTransitions({
        skipInitialTransition: true,
        onViewTransitionCreated: handleViewTransitionCreated
      })
    ),
    provideHttpClient(
      withInterceptors([apiInterceptor]),
      withXsrfConfiguration({
        cookieName: 'XSRF-TOKEN',
        headerName: 'X-XSRF-TOKEN'
      })
    )
  ]
};
