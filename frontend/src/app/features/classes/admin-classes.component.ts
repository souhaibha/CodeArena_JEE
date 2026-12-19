import { CommonModule } from '@angular/common';
import { Component, HostListener, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { AdminUserDto, ClassDto, SubjectDto } from '../../core/models';
import { RoleIconComponent } from '../../shared/role-icon.component';

@Component({
  selector: 'app-admin-classes',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, RoleIconComponent],
  template: `
    <main class="w-full max-w-[1360px] mx-auto px-page-x py-2xl flex flex-col gap-xl min-h-[calc(100vh-7rem)] ca-animate-in">
      <!-- Editorial Header -->
      <header class="flex flex-wrap items-end justify-between gap-lg pb-lg border-b border-outline">
        <div class="flex flex-col gap-xs">
          <div class="flex items-center gap-2 font-code text-[11px] uppercase tracking-[0.14em] text-on-surface-muted">
            <app-role-icon role="ADMIN" size="sm" [framed]="false" />
            <span>Administration · Curriculum</span>
          </div>
          <h1 class="font-title font-semibold text-[32px] sm:text-[38px] leading-[1.08] tracking-[-0.035em] text-on-surface">
            Manage <span class="font-editorial font-normal text-[38px] sm:text-[44px]">Classes.</span>
          </h1>
          <p class="font-body text-body-sm text-on-surface-muted">
            Create classes, reassign instructors, and manage academic subjects.
          </p>
        </div>

        <button
          type="button"
          (click)="createOpen.set(true)"
          class="inline-flex items-center gap-2 px-xl py-sm rounded ca-btn-primary font-label text-label-md"
        >
          <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
          </svg>
          <span>Create class for teacher</span>
        </button>
      </header>

      @if (loading()) {
        <section aria-busy="true" class="ca-card p-xl flex flex-col gap-md min-h-40">
          <span class="sr-only">Loading classes…</span>
          <span class="block h-5 w-48 rounded ca-skeleton"></span>
          <span class="block h-12 w-full rounded ca-skeleton"></span>
          <span class="block h-12 w-full rounded ca-skeleton"></span>
        </section>
      } @else if (error()) {
        <p role="alert" class="rounded-md border border-verdict-wa bg-verdict-wa-bg p-lg font-body text-body-sm text-on-verdict-wa-bg">{{ error() }}</p>
      } @else {
        <!-- Filter Bar -->
        <section class="ca-card p-md flex flex-wrap items-end justify-between gap-md">
          <div class="flex flex-wrap items-end gap-md">
            <label class="flex flex-col gap-xs min-w-[200px]">
              <span class="font-code text-[11px] uppercase tracking-wider text-on-surface-muted">Teacher</span>
              <select
                [(ngModel)]="teacherFilter"
                class="h-9 rounded border border-outline bg-surface px-md text-body-sm text-on-surface focus:border-on-surface focus:outline-none"
              >
                <option value="">All teachers</option>
                @for (t of teachers(); track t.id) {
                  <option [value]="t.id">{{ t.username }}</option>
                }
              </select>
            </label>

            <label class="flex flex-col gap-xs min-w-[200px]">
              <span class="font-code text-[11px] uppercase tracking-wider text-on-surface-muted">Subject</span>
              <select
                [(ngModel)]="subjectFilter"
                class="h-9 rounded border border-outline bg-surface px-md text-body-sm text-on-surface focus:border-on-surface focus:outline-none"
              >
                <option value="">All subjects</option>
                @for (s of subjects(); track s.id) {
                  <option [value]="s.id">{{ s.name }}</option>
                }
              </select>
            </label>
          </div>

          @if (teacherFilter || subjectFilter) {
            <button
              type="button"
              (click)="teacherFilter = ''; subjectFilter = ''"
              class="ca-action-btn"
            >
              Reset filters
            </button>
          }
        </section>

        @if (filtered().length === 0) {
          <div class="ca-card p-2xl text-center font-body text-body-md text-on-surface-muted">
            No classes match these filters.
          </div>
        } @else {
          <!-- Classes Table with Real Styled Action Buttons -->
          <div class="w-full overflow-x-auto ca-card overflow-hidden">
            <table class="w-full text-left border-collapse">
              <thead>
                <tr class="bg-surface-subtle border-b border-outline">
                  <th scope="col" class="px-lg py-3 font-code text-[11px] uppercase tracking-wider text-on-surface-muted">Class</th>
                  <th scope="col" class="px-md py-3 font-code text-[11px] uppercase tracking-wider text-on-surface-muted">Subject</th>
                  <th scope="col" class="px-md py-3 font-code text-[11px] uppercase tracking-wider text-on-surface-muted">Teacher</th>
                  <th scope="col" class="px-md py-3 text-right font-code text-[11px] uppercase tracking-wider text-on-surface-muted">Students</th>
                  <th scope="col" class="px-md py-3 font-code text-[11px] uppercase tracking-wider text-on-surface-muted">Status</th>
                  <th scope="col" class="px-lg py-3 text-right font-code text-[11px] uppercase tracking-wider text-on-surface-muted">Actions</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-outline/70 ca-stagger">
                @for (c of filtered(); track c.id) {
                  <tr class="ca-row-hover transition-colors">
                    <td class="px-lg py-3.5 font-title font-medium text-[15px] text-on-surface">{{ c.name }}</td>
                    <td class="px-md py-3.5">
                      <span class="inline-flex items-center px-2 py-0.5 rounded-md border border-outline bg-surface-subtle font-code text-[11px] text-on-surface-muted">
                        {{ c.subjectName }}
                      </span>
                    </td>
                    <td class="px-md py-3.5">
                      <span class="inline-flex items-center gap-2 font-body text-[13.5px] font-medium text-on-surface">
                        <app-role-icon role="TEACHER" size="xs" />
                        <span>{{ c.teacherUsername }}</span>
                      </span>
                    </td>
                    <td class="px-md py-3.5 text-right font-code text-code-sm font-semibold text-on-surface tabular-nums">{{ c.studentCount }}</td>
                    <td class="px-md py-3.5">
                      @if (!c.archived) {
                        <span class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border border-verdict-accepted bg-verdict-accepted-bg text-on-verdict-accepted-bg font-code text-[11px]">
                          <span class="w-1.5 h-1.5 rounded-full bg-emerald-500" aria-hidden="true"></span>
                          Active
                        </span>
                      } @else {
                        <span class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border border-outline bg-surface-subtle text-on-surface-muted font-code text-[11px]">
                          Archived
                        </span>
                      }
                    </td>
                    <td class="px-lg py-3.5 text-right">
                      <div class="inline-flex items-center justify-end gap-2 whitespace-nowrap">
                        <a [routerLink]="['/classes', c.id]" class="ca-action-btn-primary">
                          <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                            <path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/>
                          </svg>
                          <span>Manage</span>
                        </a>
                        <button type="button" (click)="startReassign(c)" class="ca-action-btn">
                          <svg class="w-3.5 h-3.5 text-on-surface-muted" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                            <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/>
                            <polyline points="16 11 18 13 22 9"/>
                          </svg>
                          <span>Reassign</span>
                        </button>
                        @if (!c.archived) {
                          <button type="button" (click)="archive(c)" class="ca-action-btn-danger">
                            <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                              <polyline points="21 8 21 21 3 21 3 8"/><rect x="1" y="3" width="22" height="5"/><line x1="10" y1="12" x2="14" y2="12"/>
                            </svg>
                            <span>Archive</span>
                          </button>
                        }
                      </div>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }

        <!-- Subjects Management Card -->
        <section class="ca-card p-xl flex flex-col gap-lg">
          <div class="flex items-center justify-between border-b border-outline pb-md">
            <div class="flex flex-col gap-0.5">
              <span class="font-code text-[10.5px] uppercase tracking-[0.14em] text-on-surface-muted">Academic Catalog</span>
              <h2 class="font-title font-semibold text-[20px] text-on-surface">Subjects</h2>
            </div>
            <span class="font-code text-code-sm text-on-surface-muted tabular-nums">{{ subjects().length }} configured</span>
          </div>

          @if (subjects().length) {
            <ul class="flex flex-wrap gap-2">
              @for (s of subjects(); track s.id) {
                <li class="inline-flex items-center gap-1.5 rounded-md border border-outline bg-surface-subtle px-3 py-1.5 font-code text-[12px] text-on-surface">
                  <span class="w-1.5 h-1.5 rounded-full bg-on-surface-muted" aria-hidden="true"></span>
                  {{ s.name }}
                </li>
              }
            </ul>
          } @else {
            <p class="font-body text-body-sm text-on-surface-muted">No subjects yet.</p>
          }

          <form (ngSubmit)="addSubject()" class="flex flex-wrap items-end gap-sm pt-sm border-t border-outline">
            <label class="flex flex-col gap-xs flex-1 min-w-[220px] max-w-sm">
              <span class="font-code text-[11px] uppercase tracking-wider text-on-surface-muted">Add new subject</span>
              <input
                [(ngModel)]="newSubject"
                name="subject"
                required
                maxlength="100"
                placeholder="e.g. Algorithms & Complexity"
                class="h-9 rounded border border-outline bg-surface-subtle px-md text-body-sm text-on-surface focus:bg-surface focus:border-on-surface focus:outline-none"
              />
            </label>
            <button
              type="submit"
              [disabled]="subjectSaving() || !newSubject.trim()"
              class="h-9 inline-flex items-center gap-1.5 rounded ca-btn-primary px-lg font-label text-label-md disabled:opacity-50"
            >
              <span>{{ subjectSaving() ? 'Adding…' : '+ Add subject' }}</span>
            </button>
          </form>
          @if (subjectError()) {
            <p role="alert" class="font-body text-body-sm text-on-verdict-wa-bg">{{ subjectError() }}</p>
          }
        </section>
      }

      <!-- Reassign Teacher Modal -->
      @if (reassigning(); as target) {
        <div class="fixed inset-0 z-50 bg-scrim backdrop-blur-sm flex items-center justify-center p-lg" (click)="reassigning.set(null)">
          <section role="dialog" aria-modal="true" aria-labelledby="reassign-title" (click)="$event.stopPropagation()" class="w-full max-w-md rounded-md border border-outline-strong bg-surface shadow-2xl overflow-hidden ca-animate-scale">
            <div class="px-xl py-lg border-b border-outline flex items-center justify-between">
              <div class="flex flex-col gap-0.5">
                <span class="font-code text-[10.5px] uppercase tracking-[0.14em] text-on-surface-muted">{{ target.name }}</span>
                <h2 id="reassign-title" class="font-title font-semibold text-[18px] text-on-surface">Reassign teacher</h2>
              </div>
              <button type="button" (click)="reassigning.set(null)" aria-label="Close" class="ca-action-btn !px-2.5">✕</button>
            </div>
            <div class="p-xl flex flex-col gap-md">
              <label class="flex flex-col gap-xs">
                <span class="font-label text-label-sm text-on-surface">Select instructor</span>
                <select [(ngModel)]="teacherId" class="h-10 rounded border border-outline bg-surface px-md text-body-sm text-on-surface focus:border-on-surface focus:outline-none">
                  @for (t of teachers(); track t.id) {
                    <option [ngValue]="t.id">{{ t.username }}</option>
                  }
                </select>
              </label>
              @if (reassignError()) {
                <p role="alert" class="font-body text-body-sm text-on-verdict-wa-bg">{{ reassignError() }}</p>
              }
            </div>
            <div class="px-xl py-md border-t border-outline bg-surface-subtle flex justify-end gap-sm">
              <button type="button" (click)="reassigning.set(null)" class="px-lg py-sm rounded ca-btn-secondary font-label text-label-md">Cancel</button>
              <button type="button" (click)="saveTeacher()" class="px-lg py-sm rounded ca-btn-primary font-label text-label-md">Save</button>
            </div>
          </section>
        </div>
      }

      <!-- Create Class Modal -->
      @if (createOpen()) {
        <div class="fixed inset-0 z-50 bg-scrim backdrop-blur-sm flex items-center justify-center p-lg" (click)="createOpen.set(false)">
          <section role="dialog" aria-modal="true" aria-labelledby="create-class-title" (click)="$event.stopPropagation()" class="w-full max-w-md rounded-md border border-outline-strong bg-surface shadow-2xl overflow-hidden ca-animate-scale">
            <div class="px-xl py-lg border-b border-outline flex items-center justify-between">
              <h2 id="create-class-title" class="font-title font-semibold text-[18px] text-on-surface">Create class for teacher</h2>
              <button type="button" (click)="createOpen.set(false)" aria-label="Close" class="ca-action-btn !px-2.5">✕</button>
            </div>
            <div class="p-xl flex flex-col gap-md">
              <label class="flex flex-col gap-xs">
                <span class="font-label text-label-sm text-on-surface">Class name</span>
                <input [(ngModel)]="newClassName" placeholder="e.g. Algorithms B" class="h-10 rounded border border-outline bg-surface px-md text-body-sm text-on-surface focus:border-on-surface focus:outline-none" />
              </label>
              <label class="flex flex-col gap-xs">
                <span class="font-label text-label-sm text-on-surface">Subject</span>
                <select [(ngModel)]="newClassSubject" class="h-10 rounded border border-outline bg-surface px-md text-body-sm text-on-surface focus:border-on-surface focus:outline-none">
                  <option [ngValue]="null">Choose subject</option>
                  @for (s of subjects(); track s.id) {
                    <option [ngValue]="s.id">{{ s.name }}</option>
                  }
                </select>
              </label>
              <label class="flex flex-col gap-xs">
                <span class="font-label text-label-sm text-on-surface">Teacher</span>
                <select [(ngModel)]="newClassTeacher" class="h-10 rounded border border-outline bg-surface px-md text-body-sm text-on-surface focus:border-on-surface focus:outline-none">
                  <option [ngValue]="null">Choose teacher</option>
                  @for (t of teachers(); track t.id) {
                    <option [ngValue]="t.id">{{ t.username }}</option>
                  }
                </select>
              </label>
              @if (createError()) {
                <p role="alert" class="font-body text-body-sm text-on-verdict-wa-bg">{{ createError() }}</p>
              }
            </div>
            <div class="px-xl py-md border-t border-outline bg-surface-subtle flex justify-end gap-sm">
              <button type="button" (click)="createOpen.set(false)" class="px-lg py-sm rounded ca-btn-secondary font-label text-label-md">Cancel</button>
              <button
                type="button"
                (click)="createClass()"
                [disabled]="!newClassName.trim() || !newClassSubject || !newClassTeacher"
                class="px-lg py-sm rounded ca-btn-primary disabled:opacity-50 font-label text-label-md"
              >
                Create class
              </button>
            </div>
          </section>
        </div>
      }
    </main>
  `
})
export class AdminClassesComponent implements OnInit {
  private api = inject(ApiService);
  classes = signal<ClassDto[]>([]);
  subjects = signal<SubjectDto[]>([]);
  teachers = signal<AdminUserDto[]>([]);
  loading = signal(true);
  error = signal('');
  subjectError = signal('');
  subjectSaving = signal(false);
  reassigning = signal<ClassDto | null>(null);
  reassignError = signal('');
  createOpen = signal(false);
  createError = signal('');
  newClassName = '';
  newClassSubject: number | null = null;
  newClassTeacher: number | null = null;
  newSubject = '';
  teacherFilter = '';
  subjectFilter = '';
  teacherId: number | null = null;

  filtered = computed(() =>
    this.classes().filter(
      (c) =>
        (!this.teacherFilter || c.teacherId === Number(this.teacherFilter)) &&
        (!this.subjectFilter || c.subjectId === Number(this.subjectFilter))
    )
  );

  @HostListener('document:keydown.escape')
  onEscape() {
    if (this.reassigning()) this.reassigning.set(null);
    else if (this.createOpen()) this.createOpen.set(false);
  }

  ngOnInit() {
    let count = 0;
    const finish = () => {
      if (++count === 3) this.loading.set(false);
    };
    this.api.getClasses().subscribe({
      next: (x) => { this.classes.set(x); finish(); },
      error: () => { this.error.set('Unable to load classes.'); finish(); }
    });
    this.api.getSubjects().subscribe({
      next: (x) => { this.subjects.set(x); finish(); },
      error: () => { this.error.set('Unable to load subjects.'); finish(); }
    });
    this.api.getAdminUsers().subscribe({
      next: (x) => { this.teachers.set(x.filter((u) => u.role === 'TEACHER' && u.active)); finish(); },
      error: () => { this.error.set('Unable to load teachers.'); finish(); }
    });
  }

  addSubject() {
    if (!this.newSubject.trim()) return;
    this.subjectError.set('');
    this.subjectSaving.set(true);
    this.api.createSubject(this.newSubject.trim()).subscribe({
      next: (s) => {
        this.subjects.update((x) => [...x, s]);
        this.newSubject = '';
        this.subjectSaving.set(false);
      },
      error: (e) => {
        this.subjectError.set(e.status === 409 ? 'A subject with this name already exists.' : 'Unable to add subject.');
        this.subjectSaving.set(false);
      }
    });
  }

  startReassign(c: ClassDto) {
    this.reassignError.set('');
    this.reassigning.set(c);
    this.teacherId = c.teacherId;
  }

  saveTeacher() {
    const c = this.reassigning();
    if (!c || this.teacherId === null) return;
    this.api.adminReassignTeacher(c.id, { teacherId: this.teacherId }).subscribe({
      next: (x) => {
        this.classes.update((list) => list.map((item) => (item.id === x.id ? x : item)));
        this.reassigning.set(null);
      },
      error: () => this.reassignError.set('Unable to reassign this class.')
    });
  }

  createClass() {
    if (!this.newClassName.trim() || !this.newClassSubject || !this.newClassTeacher) return;
    this.createError.set('');
    this.api.createClass({
      name: this.newClassName.trim(),
      subjectId: this.newClassSubject,
      teacherId: this.newClassTeacher
    }).subscribe({
      next: (c) => {
        this.classes.update((list) => [c, ...list]);
        this.createOpen.set(false);
        this.newClassName = '';
        this.newClassSubject = null;
        this.newClassTeacher = null;
      },
      error: () => this.createError.set('Unable to create this class.')
    });
  }

  archive(c: ClassDto) {
    if (!window.confirm(`Archive ${c.name}?`)) return;
    this.api.updateClass(c.id, { archived: true }).subscribe({
      next: (x) => this.classes.update((list) => list.map((item) => (item.id === x.id ? x : item))),
      error: () => this.error.set('Unable to archive this class.')
    });
  }
}
