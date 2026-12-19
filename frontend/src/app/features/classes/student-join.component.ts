import { CommonModule } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { ClassDto } from '../../core/models';
import { RoleIconComponent } from '../../shared/role-icon.component';

@Component({
  selector: 'app-student-join',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, RoleIconComponent],
  template: `
    <main class="w-full max-w-4xl mx-auto px-page-x py-2xl flex flex-col gap-2xl min-h-[calc(100vh-7rem)] ca-animate-in">
      <!-- Join Class Card -->
      <section class="mx-auto w-full max-w-xl ca-card p-xl sm:p-2xl flex flex-col gap-lg">
        <div class="flex flex-col gap-xs">
          <div class="flex items-center gap-2 font-code text-[11px] uppercase tracking-[0.14em] text-on-surface-muted">
            <app-role-icon role="STUDENT" size="sm" [framed]="false" />
            <span>Student · Enrollment</span>
          </div>
          <h1 class="font-title font-semibold text-[30px] sm:text-[34px] leading-[1.1] tracking-[-0.03em] text-on-surface">
            Join a <span class="font-editorial font-normal text-[36px] sm:text-[40px]">Class.</span>
          </h1>
          <p class="font-body text-body-sm text-on-surface-muted">Enter the join code shared by your instructor to access course exercises and rankings.</p>
        </div>

        <form (ngSubmit)="join()" class="flex flex-col sm:flex-row items-stretch sm:items-end gap-md">
          <label for="join-code" class="flex-1 flex flex-col gap-xs">
            <span class="font-label text-label-sm text-on-surface-muted">Class code</span>
            <input
              id="join-code"
              name="code"
              [(ngModel)]="code"
              (ngModelChange)="uppercase()"
              autocomplete="off"
              placeholder="e.g. JEE2026"
              class="w-full rounded border border-outline bg-surface-subtle px-md py-2.5 font-code text-card-title tracking-widest uppercase text-on-surface focus:bg-surface focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-all"
            />
          </label>
          <button
            type="submit"
            class="px-xl py-2.5 rounded ca-btn-primary font-label text-label-md disabled:opacity-50 shrink-0"
            [disabled]="joining()"
          >
            {{ joining() ? 'Joining…' : 'Join class' }}
          </button>
        </form>

        @if (error()) {
          <p role="alert" class="rounded border border-verdict-wa bg-verdict-wa-bg px-md py-sm font-body text-body-sm text-on-verdict-wa-bg">
            {{ error() }}
          </p>
        }
      </section>

      <!-- Joined Classes List -->
      <section class="flex flex-col gap-md">
        <div class="flex items-center justify-between">
          <h2 class="font-section text-section-heading text-on-surface">My classes</h2>
          <span class="font-code text-code-sm text-on-surface-muted">{{ classes().length }} enrolled</span>
        </div>

        @if (loading()) {
          <div aria-busy="true" class="grid grid-cols-1 md:grid-cols-2 gap-lg">
            <span class="sr-only">Loading your classes…</span>
            <div class="h-32 ca-card p-xl"><div class="h-5 w-40 rounded ca-skeleton"></div></div>
            <div class="h-32 ca-card p-xl"><div class="h-5 w-40 rounded ca-skeleton"></div></div>
          </div>
        } @else if (classes().length === 0) {
          <div class="ca-card p-2xl text-center font-body text-body-md text-on-surface-muted">
            You have not joined any classes yet.
          </div>
        } @else {
          <div class="grid grid-cols-1 md:grid-cols-2 gap-lg ca-stagger">
            @for (c of classes(); track c.id) {
              <article class="ca-card ca-card-interactive p-xl flex flex-col justify-between gap-lg">
                <div class="flex items-start justify-between gap-md">
                  <div class="flex flex-col gap-xs">
                    <h3 class="font-title font-bold text-[17px] text-on-surface">{{ c.name }}</h3>
                    <p class="font-body text-body-sm text-on-surface-muted">{{ c.subjectName }} · {{ c.teacherUsername }}</p>
                  </div>
                  <span class="px-2.5 py-0.5 rounded-full bg-primary-tint text-on-primary-tint font-code text-code-sm font-bold shrink-0">
                    Rank {{ ranks()[c.id] ?? '—' }}
                  </span>
                </div>
                <div class="flex items-center gap-sm pt-sm border-t border-outline">
                  <a [routerLink]="['/problems']" [queryParams]="{classId:c.id}" class="flex-1 inline-flex items-center justify-center px-md py-sm rounded ca-btn-primary font-label text-label-sm">
                    View problems
                  </a>
                  <a [routerLink]="['/ranking']" [queryParams]="{classId:c.id}" class="flex-1 inline-flex items-center justify-center px-md py-sm rounded ca-btn-secondary font-label text-label-sm">
                    Leaderboard
                  </a>
                </div>
              </article>
            }
          </div>
        }
      </section>
    </main>
  `
})
export class StudentJoinComponent implements OnInit {
  private api = inject(ApiService);
  code = '';
  loading = signal(true);
  joining = signal(false);
  error = signal('');
  classes = signal<ClassDto[]>([]);
  ranks = signal<Record<number, number | null>>({});

  ngOnInit() {
    this.load();
  }

  uppercase() {
    this.code = this.code.toUpperCase();
  }

  load() {
    this.loading.set(true);
    this.api.getMyClasses().subscribe({
      next: (list) => {
        this.classes.set(list);
        this.loading.set(false);
        this.api.getStudentDashboard().subscribe({
          next: (d) => this.ranks.set(Object.fromEntries(d.classes.map((c) => [c.classId, c.myRank]))),
          error: () => this.ranks.set({})
        });
      },
      error: () => this.loading.set(false)
    });
  }

  join() {
    this.error.set('');
    this.joining.set(true);
    this.api.joinClass(this.code.trim()).subscribe({
      next: () => {
        this.joining.set(false);
        this.code = '';
        this.load();
      },
      error: (e) => {
        this.joining.set(false);
        this.error.set(e.status === 429 ? 'Too many attempts. Try again in a few minutes.' : 'Invalid or unavailable code');
      }
    });
  }
}
