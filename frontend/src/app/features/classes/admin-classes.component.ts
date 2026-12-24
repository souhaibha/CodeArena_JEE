import { CommonModule } from '@angular/common';
import { Component, HostListener, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { I18nService } from '../../core/i18n.service';
import { ToastService } from '../../core/toast.service';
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
            <span>{{ i18n.pick('Administration · Programme', 'Administration · Curriculum') }}</span>
          </div>
          <h1 class="font-title font-semibold text-[32px] sm:text-[38px] leading-[1.08] tracking-[-0.035em] text-on-surface">
            {{ i18n.pick('Gérer les', 'Manage') }} <span class="font-editorial font-normal text-[38px] sm:text-[44px]">{{ i18n.pick('Classes.', 'Classes.') }}</span>
          </h1>
          <p class="font-body text-body-sm text-on-surface-muted">
            {{ i18n.pick('Créez des classes, réassignez les enseignants et gérez les matières académiques.', 'Create classes, reassign instructors, and manage academic subjects.') }}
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
          <span>{{ i18n.pick('Créer une classe', 'Create class for teacher') }}</span>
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
              <span class="font-code text-[11px] uppercase tracking-wider text-on-surface-muted">{{ i18n.pick('Enseignant', 'Teacher') }}</span>
              <select
                [(ngModel)]="teacherFilter"
                class="h-9 rounded border border-outline bg-surface px-md text-body-sm text-on-surface focus:border-on-surface focus:outline-none"
              >
                <option value="">{{ i18n.pick('Tous les enseignants', 'All teachers') }}</option>
                @for (t of teachers(); track t.id) {
                  <option [value]="t.id">{{ t.username }}</option>
                }
              </select>
            </label>

            <label class="flex flex-col gap-xs min-w-[200px]">
              <span class="font-code text-[11px] uppercase tracking-wider text-on-surface-muted">{{ i18n.pick('Matière', 'Subject') }}</span>
              <select
                [(ngModel)]="subjectFilter"
                class="h-9 rounded border border-outline bg-surface px-md text-body-sm text-on-surface focus:border-on-surface focus:outline-none"
              >
                <option value="">{{ i18n.pick('Toutes les matières', 'All subjects') }}</option>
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
              {{ i18n.pick('Réinitialiser', 'Reset filters') }}
            </button>
          }
        </section>

        @if (filtered().length === 0) {
          <div class="ca-card p-2xl text-center font-body text-body-md text-on-surface-muted">
            {{ i18n.pick('Aucune classe ne correspond à ces filtres.', 'No classes match these filters.') }}
          </div>
        } @else {
          <!-- Classes Table with Real Styled Action Buttons -->
          <div class="w-full ca-card overflow-hidden">
            <div class="w-full overflow-x-auto">
            <table class="w-full text-left border-collapse">
              <thead>
                <tr class="bg-surface-subtle border-b border-outline">
                  <th scope="col" class="px-md xl:px-lg py-3 font-code text-[11px] uppercase tracking-wider text-on-surface-muted">{{ i18n.pick('Classe', 'Class') }}</th>
                  <th scope="col" class="px-sm xl:px-md py-3 font-code text-[11px] uppercase tracking-wider text-on-surface-muted">{{ i18n.pick('Matière', 'Subject') }}</th>
                  <th scope="col" class="px-sm xl:px-md py-3 font-code text-[11px] uppercase tracking-wider text-on-surface-muted">{{ i18n.pick('Enseignant', 'Teacher') }}</th>
                  <th scope="col" class="px-sm xl:px-md py-3 text-right font-code text-[11px] uppercase tracking-wider text-on-surface-muted">{{ i18n.pick('Étudiants', 'Students') }}</th>
                  <th scope="col" class="px-sm xl:px-md py-3 font-code text-[11px] uppercase tracking-wider text-on-surface-muted">{{ i18n.pick('Statut', 'Status') }}</th>
                  <th scope="col" class="px-md xl:px-lg py-3 text-right font-code text-[11px] uppercase tracking-wider text-on-surface-muted">{{ i18n.pick('Actions', 'Actions') }}</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-outline/70 ca-stagger">
                @for (c of filtered(); track c.id) {
                  <tr class="ca-row-hover transition-colors">
                    <td class="px-md xl:px-lg py-3.5 font-title font-medium text-[15px] text-on-surface">{{ c.name }}</td>
                    <td class="px-sm xl:px-md py-3.5">
                      <span class="inline-flex items-center px-2 py-0.5 rounded-md border border-outline bg-surface-subtle font-code text-[11px] text-on-surface-muted">
                        {{ c.subjectName }}
                      </span>
                    </td>
                    <td class="px-sm xl:px-md py-3.5">
                      <span class="inline-flex items-center gap-2 font-body text-[13.5px] font-medium text-on-surface">
                        <app-role-icon role="TEACHER" size="xs" />
                        <span>{{ c.teacherUsername }}</span>
                      </span>
                    </td>
                    <td class="px-sm xl:px-md py-3.5 text-right font-code text-code-sm font-semibold text-on-surface tabular-nums">{{ c.studentCount }}</td>
                    <td class="px-sm xl:px-md py-3.5">
                      @if (!c.archived) {
                        <span class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border border-verdict-accepted bg-verdict-accepted-bg text-on-verdict-accepted-bg font-code text-[11px]">
                          <span class="w-1.5 h-1.5 rounded-full bg-emerald-500" aria-hidden="true"></span>
                          {{ i18n.pick('Active', 'Active') }}
                        </span>
                      } @else {
                        <span class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border border-outline bg-surface-subtle text-on-surface-muted font-code text-[11px]">
                          {{ i18n.pick('Archivée', 'Archived') }}
                        </span>
                      }
                    </td>
                    <td class="px-md xl:px-lg py-3.5 text-right">
                      <div class="inline-flex items-center justify-end gap-1.5 whitespace-nowrap">
                        <a [routerLink]="['/classes', c.id]" class="ca-action-btn-primary">
                          <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                            <path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/>
                          </svg>
                          <span>{{ i18n.pick('Gérer', 'Manage') }}</span>
                        </a>
                        <button type="button" (click)="startReassign(c)" class="ca-action-btn">
                          <svg class="w-3.5 h-3.5 text-on-surface-muted" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                            <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/>
                            <polyline points="16 11 18 13 22 9"/>
                          </svg>
                          <span>{{ i18n.pick('Réassigner', 'Reassign') }}</span>
                        </button>
                        @if (!c.archived) {
                          <button type="button" (click)="archive(c)" class="ca-action-btn-danger">
                            <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                              <polyline points="21 8 21 21 3 21 3 8"/><rect x="1" y="3" width="22" height="5"/><line x1="10" y1="12" x2="14" y2="12"/>
                            </svg>
                            <span>{{ i18n.pick('Archiver', 'Archive') }}</span>
                          </button>
                        }
                      </div>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
            </div>
          </div>
        }

        <!-- Subjects Management Card -->
        <section class="ca-card p-xl flex flex-col gap-lg">
          <div class="flex items-center justify-between border-b border-outline pb-md">
            <div class="flex flex-col gap-0.5">
              <span class="font-code text-[10.5px] uppercase tracking-[0.14em] text-on-surface-muted">{{ i18n.pick('Catalogue académique', 'Academic Catalog') }}</span>
              <h2 class="font-title font-semibold text-[20px] text-on-surface">{{ i18n.pick('Matières', 'Subjects') }}</h2>
            </div>
            <span class="font-code text-code-sm text-on-surface-muted tabular-nums">{{ subjects().length }} {{ i18n.pick('configurée(s)', 'configured') }}</span>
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
            <p class="font-body text-body-sm text-on-surface-muted">{{ i18n.pick('Aucune matière pour le moment.', 'No subjects yet.') }}</p>
          }

          <form (ngSubmit)="addSubject()" class="flex flex-wrap items-end gap-sm pt-sm border-t border-outline">
            <label class="flex flex-col gap-xs flex-1 min-w-[220px] max-w-sm">
              <span class="font-code text-[11px] uppercase tracking-wider text-on-surface-muted">{{ i18n.pick('Ajouter une matière', 'Add new subject') }}</span>
              <input
                [(ngModel)]="newSubject"
                name="subject"
                required
                maxlength="100"
                [placeholder]="i18n.pick('ex. Algorithmique & Complexité', 'e.g. Algorithms & Complexity')"
                class="h-9 rounded border border-outline bg-surface-subtle px-md text-body-sm text-on-surface focus:bg-surface focus:border-on-surface focus:outline-none"
              />
            </label>
            <button
              type="submit"
              [disabled]="subjectSaving() || !newSubject.trim()"
              class="h-9 inline-flex items-center gap-1.5 rounded ca-btn-primary px-lg font-label text-label-md disabled:opacity-50"
            >
              <span>{{ subjectSaving() ? i18n.pick('Ajout…', 'Adding…') : i18n.pick('+ Ajouter', '+ Add subject') }}</span>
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
                <h2 id="reassign-title" class="font-title font-semibold text-[18px] text-on-surface">{{ i18n.pick('Réassigner l’enseignant', 'Reassign teacher') }}</h2>
              </div>
              <button type="button" (click)="reassigning.set(null)" [attr.aria-label]="i18n.pick('Fermer', 'Close')" class="ca-action-btn !px-2.5">✕</button>
            </div>
            <div class="p-xl flex flex-col gap-md">
              <label class="flex flex-col gap-xs">
                <span class="font-label text-label-sm text-on-surface">{{ i18n.pick('Choisir un enseignant', 'Select instructor') }}</span>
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
              <button type="button" (click)="reassigning.set(null)" class="px-lg py-sm rounded ca-btn-secondary font-label text-label-md">{{ i18n.pick('Annuler', 'Cancel') }}</button>
              <button type="button" (click)="saveTeacher()" class="px-lg py-sm rounded ca-btn-primary font-label text-label-md">{{ i18n.pick('Enregistrer', 'Save') }}</button>
            </div>
          </section>
        </div>
      }

      <!-- Create Class Modal -->
      @if (createOpen()) {
        <div class="fixed inset-0 z-50 bg-scrim backdrop-blur-sm flex items-center justify-center p-lg" (click)="createOpen.set(false)">
          <section role="dialog" aria-modal="true" aria-labelledby="create-class-title" (click)="$event.stopPropagation()" class="w-full max-w-md rounded-md border border-outline-strong bg-surface shadow-2xl overflow-hidden ca-animate-scale">
            <div class="px-xl py-lg border-b border-outline flex items-center justify-between">
              <h2 id="create-class-title" class="font-title font-semibold text-[18px] text-on-surface">{{ i18n.pick('Créer une classe', 'Create class for teacher') }}</h2>
              <button type="button" (click)="createOpen.set(false)" [attr.aria-label]="i18n.pick('Fermer', 'Close')" class="ca-action-btn !px-2.5">✕</button>
            </div>
            <div class="p-xl flex flex-col gap-md">
              <label class="flex flex-col gap-xs">
                <span class="font-label text-label-sm text-on-surface">{{ i18n.pick('Nom de la classe', 'Class name') }}</span>
                <input [(ngModel)]="newClassName" [placeholder]="i18n.pick('ex. Algorithmique B', 'e.g. Algorithms B')" class="h-10 rounded border border-outline bg-surface px-md text-body-sm text-on-surface focus:border-on-surface focus:outline-none" />
              </label>
              <label class="flex flex-col gap-xs">
                <span class="font-label text-label-sm text-on-surface">{{ i18n.pick('Matière', 'Subject') }}</span>
                <select [(ngModel)]="newClassSubject" class="h-10 rounded border border-outline bg-surface px-md text-body-sm text-on-surface focus:border-on-surface focus:outline-none">
                  <option [ngValue]="null">{{ i18n.pick('Choisir une matière', 'Choose subject') }}</option>
                  @for (s of subjects(); track s.id) {
                    <option [ngValue]="s.id">{{ s.name }}</option>
                  }
                </select>
              </label>
              <label class="flex flex-col gap-xs">
                <span class="font-label text-label-sm text-on-surface">{{ i18n.pick('Enseignant', 'Teacher') }}</span>
                <select [(ngModel)]="newClassTeacher" class="h-10 rounded border border-outline bg-surface px-md text-body-sm text-on-surface focus:border-on-surface focus:outline-none">
                  <option [ngValue]="null">{{ i18n.pick('Choisir un enseignant', 'Choose teacher') }}</option>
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
              <button type="button" (click)="createOpen.set(false)" class="px-lg py-sm rounded ca-btn-secondary font-label text-label-md">{{ i18n.pick('Annuler', 'Cancel') }}</button>
              <button
                type="button"
                (click)="createClass()"
                [disabled]="!newClassName.trim() || !newClassSubject || !newClassTeacher"
                class="px-lg py-sm rounded ca-btn-primary disabled:opacity-50 font-label text-label-md"
              >
                {{ i18n.pick('Créer la classe', 'Create class') }}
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
  readonly i18n = inject(I18nService);
  private toast = inject(ToastService);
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
        this.toast.success(
          this.i18n.pick('Matière ajoutée', 'Subject added'),
          this.i18n.pick(`« ${s.name} » a été ajoutée au catalogue.`, `“${s.name}” has been added to the catalog.`)
        );
      },
      error: (e) => {
        const msg = e.status === 409
          ? this.i18n.pick('Une matière avec ce nom existe déjà.', 'A subject with this name already exists.')
          : this.toast.extractApiError(e, 'Impossible d’ajouter cette matière.', 'Unable to add subject.');
        this.subjectError.set(msg);
        this.toast.error(this.i18n.pick('Ajout échoué', 'Failed to add subject'), msg);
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
        this.toast.success(
          this.i18n.pick('Enseignant réassigné', 'Teacher reassigned'),
          this.i18n.pick(`« ${x.name} » appartient désormais à ${x.teacherUsername}.`, `“${x.name}” is now assigned to ${x.teacherUsername}.`)
        );
      },
      error: (e) => {
        const msg = this.toast.extractApiError(e, 'Impossible de réassigner cette classe.', 'Unable to reassign this class.');
        this.reassignError.set(msg);
        this.toast.error(this.i18n.pick('Réassignation échouée', 'Reassignment failed'), msg);
      }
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
        this.toast.success(
          this.i18n.pick('Classe créée !', 'Class created!'),
          this.i18n.pick(`« ${c.name} » créée pour ${c.teacherUsername}. Code : ${c.joinCode}`, `“${c.name}” created for ${c.teacherUsername}. Code: ${c.joinCode}`)
        );
      },
      error: (e) => {
        const msg = this.toast.extractApiError(e, 'Impossible de créer cette classe.', 'Unable to create this class.');
        this.createError.set(msg);
        this.toast.error(this.i18n.pick('Création échouée', 'Creation failed'), msg);
      }
    });
  }

  archive(c: ClassDto) {
    if (!window.confirm(this.i18n.pick(`Archiver « ${c.name} » ?`, `Archive ${c.name}?`))) return;
    this.api.updateClass(c.id, { archived: true }).subscribe({
      next: (x) => {
        this.classes.update((list) => list.map((item) => (item.id === x.id ? x : item)));
        this.toast.warning(
          this.i18n.pick('Classe archivée', 'Class archived'),
          this.i18n.pick(`« ${x.name} » a été archivée.`, `“${x.name}” has been archived.`)
        );
      },
      error: (e) => {
        const msg = this.toast.extractApiError(e, 'Impossible d’archiver cette classe.', 'Unable to archive this class.');
        this.error.set(msg);
        this.toast.error(this.i18n.pick('Archivage échoué', 'Archive failed'), msg);
      }
    });
  }
}
