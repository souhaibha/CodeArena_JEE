import { Routes } from '@angular/router';
import { LandingComponent } from './features/landing/landing.component';
import { ProblemListComponent } from './features/problems/problem-list.component';
import { ProblemDetailComponent } from './features/problems/problem-detail.component';
import { SubmissionHistoryComponent } from './features/submissions/history.component';
import { ProblemFormComponent } from './features/admin/problem-form.component';
import { AdminProblemValidationComponent } from './features/admin/validation.component';
import { ForbiddenComponent } from './features/errors/forbidden.component';
import { NotFoundComponent } from './features/errors/not-found.component';
import { PersonARouteSlotComponent, SubmissionSlotViewerComponent } from './core/route-placeholders.component';
import { authGuard, roleGuard } from './core/guards';

// Routes strictly aligned with Section 4.1 (Table of Frontend pages and routes, page 8)
export const routes: Routes = [
  { path: '', component: LandingComponent },
  { path: 'login', component: PersonARouteSlotComponent },
  { path: 'register', component: PersonARouteSlotComponent },
  { path: 'problems', component: ProblemListComponent, canActivate: [authGuard] },
  { path: 'problems/:id', component: ProblemDetailComponent, canActivate: [authGuard] },
  { path: 'submissions', component: SubmissionHistoryComponent, canActivate: [authGuard] },
  { path: 'submissions/:id', component: SubmissionSlotViewerComponent, canActivate: [authGuard] },
  { path: 'ranking', component: PersonARouteSlotComponent, canActivate: [authGuard] },
  {
    path: 'creator/problems/new',
    component: ProblemFormComponent,
    canActivate: [roleGuard(['CREATOR', 'ADMIN'])]
  },
  {
    path: 'creator/problems/:id/edit',
    component: ProblemFormComponent,
    canActivate: [roleGuard(['CREATOR', 'ADMIN'])]
  },
  {
    path: 'admin/problems',
    component: AdminProblemValidationComponent,
    canActivate: [roleGuard(['ADMIN'])]
  },
  {
    path: 'admin/users',
    component: PersonARouteSlotComponent,
    canActivate: [roleGuard(['ADMIN'])]
  },
  { path: 'forbidden', component: ForbiddenComponent },
  { path: '**', component: NotFoundComponent }
];
