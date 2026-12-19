import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-role-icon',
  standalone: true,
  imports: [CommonModule],
  template: `
    <span
      class="inline-flex items-center justify-center shrink-0 transition-transform duration-200"
      [ngClass]="containerClass"
      [attr.title]="roleLabel"
      aria-hidden="true"
    >
      @switch (normalizedRole) {
        @case ('ADMIN') {
          <!-- Admin: Precision Shield + Crown Star -->
          <svg [ngClass]="svgClass" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
            <path d="M12 2.5L4.5 5.8v5.7c0 4.9 3.2 9.2 7.5 10.5 4.3-1.3 7.5-5.6 7.5-10.5V5.8L12 2.5Z"/>
            <path d="M9 12l2 2 4-4"/>
          </svg>
        }
        @case ('TEACHER') {
          <!-- Teacher: Academic Board & Book -->
          <svg [ngClass]="svgClass" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
            <path d="M2 5.5A2.5 2.5 0 0 1 4.5 3H10a2.5 2.5 0 0 1 2 1 2.5 2.5 0 0 1 2-1h5.5A2.5 2.5 0 0 1 22 5.5v12a2.5 2.5 0 0 1-2.5 2.5H14a2 2 0 0 0-2 2 2 2 0 0 0-2-2H4.5A2.5 2.5 0 0 1 2 17.5v-12Z"/>
            <line x1="12" y1="4" x2="12" y2="20"/>
          </svg>
        }
        @default {
          <!-- Student: Graduation Cap -->
          <svg [ngClass]="svgClass" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
            <path d="M22 10L12 5 2 10l10 5 10-5Z"/>
            <path d="M6 12v5c2.2 1.8 4.4 2.5 6 2.5s3.8-.7 6-2.5v-5"/>
            <path d="M22 10v5.5"/>
          </svg>
        }
      }
    </span>
  `
})
export class RoleIconComponent {
  @Input({ required: true }) role: string | null | undefined = 'STUDENT';
  @Input() size: 'xs' | 'sm' | 'md' | 'lg' = 'md';
  @Input() framed = true;

  get normalizedRole(): 'ADMIN' | 'TEACHER' | 'STUDENT' {
    const r = (this.role ?? 'STUDENT').toUpperCase();
    if (r === 'ADMIN') return 'ADMIN';
    if (r === 'TEACHER') return 'TEACHER';
    return 'STUDENT';
  }

  get roleLabel(): string {
    switch (this.normalizedRole) {
      case 'ADMIN': return 'Administrator';
      case 'TEACHER': return 'Teacher';
      case 'STUDENT': return 'Student';
    }
  }

  get svgClass(): string {
    switch (this.size) {
      case 'xs': return 'w-3 h-3';
      case 'sm': return 'w-3.5 h-3.5';
      case 'lg': return 'w-5 h-5';
      default: return 'w-4 h-4';
    }
  }

  get containerClass(): string {
    if (!this.framed) {
      return 'text-on-surface-muted';
    }

    const box =
      this.size === 'xs'
        ? 'w-5 h-5 rounded-full'
        : this.size === 'sm'
          ? 'w-6 h-6 rounded-full'
          : this.size === 'lg'
            ? 'w-9 h-9 rounded-full'
            : 'w-8 h-8 rounded-full';

    switch (this.normalizedRole) {
      case 'ADMIN':
        return `${box} ca-brand-icon border border-transparent`;
      case 'TEACHER':
        return `${box} bg-surface-subtle text-on-surface border border-outline-strong`;
      case 'STUDENT':
        return `${box} bg-surface-subtle text-on-surface-muted border border-outline`;
    }
  }
}
