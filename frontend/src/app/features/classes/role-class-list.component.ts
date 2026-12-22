import { Component, inject } from '@angular/core';
import { AuthService } from '../../core/auth.service';
import { StudentJoinComponent } from './student-join.component';
import { TeacherClassesComponent } from './teacher-classes.component';

@Component({
  selector: 'app-role-class-list',
  standalone: true,
  imports: [StudentJoinComponent, TeacherClassesComponent],
  template: `
    @if (auth.role() === 'STUDENT') {
      <app-student-join />
    } @else if (auth.role() === 'TEACHER' || auth.role() === 'ADMIN') {
      <app-teacher-classes />
    }
  `
})
export class RoleClassListComponent { readonly auth = inject(AuthService); }
