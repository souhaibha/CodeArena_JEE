import { Routes } from '@angular/router';
import { LandingComponent } from './features/landing/landing.component';
import { LoginComponent } from './features/auth/login.component';
import { RegisterComponent } from './features/auth/register.component';
import { ProblemListComponent } from './features/problems/problem-list.component';
import { ProblemDetailComponent } from './features/problems/problem-detail.component';
import { SubmissionHistoryComponent } from './features/submissions/history.component';
import { SubmissionDetailComponent } from './features/submissions/submission-detail.component';
import { RankingComponent } from './features/ranking/ranking.component';
import { CreatorProblemsComponent } from './features/admin/creator-problems.component';
import { ProblemFormComponent } from './features/admin/problem-form.component';
import { AdminProblemValidationComponent } from './features/admin/validation.component';
import { AdminUsersComponent } from './features/admin/admin-users.component';
import { ForbiddenComponent } from './features/errors/forbidden.component';
import { NotFoundComponent } from './features/errors/not-found.component';
import { TeacherClassesComponent } from './features/classes/teacher-classes.component';
import { ClassDetailComponent } from './features/classes/class-detail.component';
import { ClassPagePlaceholderComponent } from './features/classes/class-page-placeholder.component';
import { StudentJoinComponent } from './features/classes/student-join.component';
import { DashboardComponent } from './features/dashboard/dashboard.component';
import { AdminClassesComponent } from './features/classes/admin-classes.component';
import { RoleClassListComponent } from './features/classes/role-class-list.component';
import { authGuard, roleGuard, studentPageGuard } from './core/guards';

export const routes: Routes = [
  { path: '', component: LandingComponent },
  { path: 'login', component: LoginComponent },
  { path: 'register', component: RegisterComponent },
  { path: 'problems', component: ProblemListComponent, canActivate: [studentPageGuard] },
  { path: 'problems/:id', component: ProblemDetailComponent, canActivate: [studentPageGuard] },
  { path: 'submissions', component: SubmissionHistoryComponent, canActivate: [studentPageGuard] },
  { path: 'submissions/:id', component: SubmissionDetailComponent, canActivate: [studentPageGuard] },
  { path: 'ranking', component: RankingComponent, canActivate: [studentPageGuard] },
  { path: 'dashboard', component: DashboardComponent, canActivate: [roleGuard(['TEACHER', 'ADMIN'])] },
  { path: 'classes', component: RoleClassListComponent, canActivate: [roleGuard(['TEACHER', 'STUDENT'])] },
  { path: 'classes/:id', component: ClassDetailComponent, canActivate: [roleGuard(['TEACHER', 'ADMIN'])] },
  { path: 'join', component: StudentJoinComponent, canActivate: [roleGuard(['STUDENT'])] },
  { path: 'admin/classes', component: AdminClassesComponent, canActivate: [roleGuard(['ADMIN'])] },
  {
    path: 'creator/problems',
    component: CreatorProblemsComponent,
    canActivate: [roleGuard(['TEACHER', 'ADMIN'])]
  },
  {
    path: 'creator/problems/new',
    component: ProblemFormComponent,
    canActivate: [roleGuard(['TEACHER', 'ADMIN'])]
  },
  {
    path: 'creator/problems/:id/edit',
    component: ProblemFormComponent,
    canActivate: [roleGuard(['TEACHER', 'ADMIN'])]
  },
  { path: 'creator/problems/:id/preview', component: ProblemDetailComponent, canActivate: [roleGuard(['TEACHER', 'ADMIN'])] },
  {
    path: 'admin/problems',
    component: AdminProblemValidationComponent,
    canActivate: [roleGuard(['ADMIN'])]
  },
  {
    path: 'admin/users',
    component: AdminUsersComponent,
    canActivate: [roleGuard(['ADMIN'])]
  },
  { path: 'forbidden', component: ForbiddenComponent },
  { path: '**', component: NotFoundComponent }
];
