import { CommonModule } from '@angular/common';
import { Component, computed, ElementRef, HostListener, inject, signal, ViewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { I18nService } from '../../core/i18n.service';
import { ToastService } from '../../core/toast.service';
import { ClassCreatePayload, ClassDto, SubjectDto } from '../../core/models';
import { RoleIconComponent } from '../../shared/role-icon.component';

@Component({
  selector: 'app-teacher-classes',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, RoleIconComponent],
  template: `
    <main class="w-full max-w-[1360px] mx-auto px-page-x py-2xl flex flex-col gap-xl min-h-[calc(100vh-7rem)] ca-animate-in">
      <header class="flex flex-wrap items-end justify-between gap-lg pb-lg border-b border-outline">
        <div class="flex flex-col gap-xs">
          <div class="flex items-center gap-2 font-code text-[11px] uppercase tracking-[0.14em] text-on-surface-muted">
            <app-role-icon role="TEACHER" size="sm" [framed]="false" />
            <span>{{ i18n.pick('Enseignant · Classes', 'Instructor · Classes') }}</span>
          </div>
          <h1 class="font-title font-semibold text-[32px] sm:text-[38px] leading-[1.08] tracking-[-0.035em] text-on-surface">
            {{ i18n.pick('Mes', 'My') }} <span class="font-editorial font-normal text-[38px] sm:text-[44px]">{{ i18n.pick('Classes.', 'Classes.') }}</span>
          </h1>
          <p class="font-body text-body-sm text-on-surface-muted">{{ i18n.pick('Gérez vos classes, codes d’accès et inscriptions d’étudiants.', 'Manage your classes, join codes, and student access.') }}</p>
        </div>
        <button #newClassTrigger type="button" (click)="openCreate()"
          class="inline-flex items-center justify-center px-xl py-sm rounded ca-btn-primary font-label text-label-md">
          {{ i18n.pick('+ Nouvelle classe', '+ New class') }}
        </button>
      </header>

      @if (loading()) {
        <section aria-busy="true" aria-label="Loading classes" class="rounded-md border border-outline bg-surface p-xl min-h-56">
          <span class="sr-only">Loading classes…</span>
          <div class="h-5 w-48 bg-surface-subtle rounded-sm"></div>
          <div class="mt-lg h-12 bg-surface-subtle rounded-sm"></div>
          <div class="mt-sm h-12 bg-surface-subtle rounded-sm"></div>
          <div class="mt-sm h-12 bg-surface-subtle rounded-sm"></div>
        </section>
      } @else if (error()) {
        <div role="alert" class="rounded-md border border-verdict-wa bg-verdict-wa-bg p-lg text-on-verdict-wa-bg">{{ error() }}</div>
      } @else if (classes().length === 0) {
        <section class="min-h-56 rounded-md border border-outline bg-surface flex flex-col items-center justify-center gap-md px-xl text-center">
          <h2 class="font-section text-section-heading text-on-surface">{{ i18n.pick('Vous n’avez pas encore de classe', 'You have no classes yet') }}</h2>
          <p class="font-body text-body-sm text-on-surface-muted">{{ i18n.pick('Créez une classe pour obtenir un code d’accès pour vos étudiants.', 'Create a class to get a join code for your students.') }}</p>
          <button type="button" (click)="openCreate()" class="rounded bg-primary px-lg py-sm text-on-primary font-label text-label-md hover:bg-primary-hover">{{ i18n.pick('Nouvelle classe', 'New class') }}</button>
        </section>
      } @else {
        <div class="w-full ca-card overflow-hidden">
          <div class="w-full overflow-x-auto">
          <table class="w-full text-left border-collapse">
            <thead>
              <tr class="bg-surface-subtle border-b border-outline">
                <th scope="col" class="px-md xl:px-lg py-md font-label text-label-sm text-on-surface-muted">{{ i18n.pick('Nom de la classe', 'Class name') }}</th>
                <th scope="col" class="px-md xl:px-lg py-md font-label text-label-sm text-on-surface-muted">{{ i18n.pick('Matière', 'Subject') }}</th>
                <th scope="col" class="px-md xl:px-lg py-md text-right font-label text-label-sm text-on-surface-muted">{{ i18n.pick('Étudiants', 'Students') }}</th>
                <th scope="col" class="px-md xl:px-lg py-md font-label text-label-sm text-on-surface-muted">{{ i18n.pick('Code d’accès', 'Join code') }}</th>
                <th scope="col" class="hidden xl:table-cell px-lg py-md font-label text-label-sm text-on-surface-muted">{{ i18n.pick('Créée le', 'Created') }}</th>
                <th scope="col" class="px-md xl:px-lg py-md text-right font-label text-label-sm text-on-surface-muted">{{ i18n.pick('Actions', 'Actions') }}</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-outline">
              @for (item of sortedClasses(); track item.id) {
                <tr [class.bg-surface-subtle]="item.archived" [class.text-on-surface-muted]="item.archived">
                  <td class="px-md xl:px-lg py-md font-label text-label-md">
                    <span>{{ item.name }}</span>
                    @if (item.archived) {
                      <span class="ml-sm inline-flex rounded-sm border border-outline-strong px-sm py-xs text-label-sm">{{ i18n.pick('Archivée', 'Archived') }}</span>
                    }
                  </td>
                  <td class="px-md xl:px-lg py-md font-body text-body-sm">{{ item.subjectName }}</td>
                  <td class="px-md xl:px-lg py-md text-right font-code text-code-sm tabular-nums">{{ item.studentCount }}</td>
                  <td class="px-md xl:px-lg py-md">
                    <div class="flex items-center gap-sm">
                      <span class="font-code text-code-sm tabular-nums">{{ item.joinCode || '—' }}</span>
                      <button
                        type="button"
                        [disabled]="!item.joinCode"
                        (click)="copyCode(item.joinCode)"
                        [attr.aria-label]="i18n.pick('Copier le code de ', 'Copy join code for ') + item.name"
                        class="ca-action-btn !h-7 !px-2.5"
                      >
                        <svg class="w-3 h-3 text-on-surface-muted" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                          <rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
                        </svg>
                        <span>{{ i18n.pick('Copier', 'Copy') }}</span>
                      </button>
                    </div>
                  </td>
                  <td class="hidden xl:table-cell px-lg py-md font-body text-body-sm">{{ item.createdAt | date:'mediumDate' }}</td>
                  <td class="px-md xl:px-lg py-md text-right">
                    <div class="inline-flex items-center justify-end gap-2 whitespace-nowrap">
                      <a [routerLink]="['/classes', item.id]" [queryParams]="{ tab: 'ranking' }" class="ca-action-btn">
                        <svg class="w-3.5 h-3.5 text-on-surface-muted" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                          <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/>
                          <path d="M4 22h16"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/>
                        </svg>
                        <span>{{ i18n.pick('Classement', 'Ranking') }}</span>
                      </a>
                      <a [routerLink]="['/classes', item.id]" [queryParams]="{ tab: 'students' }" class="ca-action-btn-primary">
                        <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                          <path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/>
                        </svg>
                        <span>{{ i18n.pick('Gérer', 'Manage') }}</span>
                      </a>
                    </div>
                  </td>
                </tr>
              }
            </tbody>
          </table>
          </div>
        </div>
      }

      <p class="sr-only" aria-live="polite">{{ copyAnnouncement() }}</p>

      @if (createOpen()) {
        <div class="fixed inset-0 z-50 bg-scrim flex items-center justify-center p-lg" (click)="closeCreate()" (keydown)="trapDialogFocus($event)">
          <section role="dialog" aria-modal="true" aria-labelledby="new-class-title" (click)="$event.stopPropagation()"
            class="w-full max-w-lg ca-card p-xl flex flex-col gap-lg ca-animate-scale">
            <h2 id="new-class-title" class="font-section text-section-heading text-on-surface">{{ i18n.pick('Nouvelle classe', 'New class') }}</h2>
            @if (!createdClass()) {
              <form (ngSubmit)="createClass()" class="flex flex-col gap-lg">
                <div class="flex flex-col gap-xs">
                  <label for="new-class-name" class="font-label text-label-sm text-on-surface">{{ i18n.pick('Nom de la classe', 'Class name') }}</label>
                  <input #dialogFirst id="new-class-name" name="className" [(ngModel)]="newClassName" required maxlength="100"
                    class="min-h-10 rounded border border-outline-strong px-md text-on-surface focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary" />
                  @if (fieldErrors().name) { <p id="class-name-error" class="text-body-sm text-on-verdict-wa-bg">{{ fieldErrors().name }}</p> }
                </div>
                <div class="flex flex-col gap-xs">
                  <label for="new-class-subject" class="font-label text-label-sm text-on-surface">{{ i18n.pick('Matière', 'Subject') }}</label>
                  <select id="new-class-subject" name="subject" [(ngModel)]="selectedSubjectId" required
                    class="min-h-10 rounded border border-outline-strong bg-surface px-md text-on-surface focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary">
                    <option [ngValue]="null" disabled>{{ i18n.pick('Sélectionner une matière', 'Select a subject') }}</option>
                    @for (subject of subjects(); track subject.id) { <option [ngValue]="subject.id">{{ subject.name }}</option> }
                  </select>
                  @if (fieldErrors().subjectId) { <p id="class-subject-error" class="text-body-sm text-on-verdict-wa-bg">{{ fieldErrors().subjectId }}</p> }
                </div>
                @if (dialogError()) { <p role="alert" class="text-body-sm text-on-verdict-wa-bg">{{ dialogError() }}</p> }
                <div class="flex justify-end gap-sm">
                  <button type="button" (click)="closeCreate()" class="rounded border border-outline px-lg py-sm font-label text-label-md">{{ i18n.pick('Annuler', 'Cancel') }}</button>
                  <button type="submit" [disabled]="saving() || !selectedSubjectId || !newClassName.trim()" class="rounded bg-primary px-lg py-sm text-on-primary font-label text-label-md disabled:opacity-50">{{ saving() ? i18n.pick('Création…', 'Creating…') : i18n.pick('Créer la classe', 'Create class') }}</button>
                </div>
              </form>
            } @else {
              <p class="font-body text-body-sm text-on-surface-muted">{{ i18n.pick('Partagez ce code avec vos étudiants.', 'Share this code with your students.') }}</p>
              <div class="flex items-center justify-between gap-md rounded border border-outline bg-surface-subtle px-lg py-md">
                <code class="font-code text-card-title text-on-surface">{{ createdClass()?.joinCode }}</code>
                <button type="button" (click)="copyCode(createdClass()?.joinCode || null)" class="rounded border border-outline px-md py-sm font-label text-label-sm">{{ i18n.pick('Copier', 'Copy') }}</button>
              </div>
              <div class="flex justify-end"><button type="button" (click)="finishCreate()" class="rounded bg-primary px-lg py-sm text-on-primary font-label text-label-md">{{ i18n.pick('Terminé', 'Done') }}</button></div>
            }
          </section>
        </div>
      }
    </main>
  `
})
export class TeacherClassesComponent {
  private readonly api = inject(ApiService);
  readonly i18n = inject(I18nService);
  private readonly toast = inject(ToastService);
  readonly classes = signal<ClassDto[]>([]);
  readonly subjects = signal<SubjectDto[]>([]);
  readonly loading = signal(true);
  readonly error = signal('');
  readonly createOpen = signal(false);
  readonly saving = signal(false);
  readonly dialogError = signal('');
  readonly createdClass = signal<ClassDto | null>(null);
  readonly copyAnnouncement = signal('');
  readonly fieldErrors = signal<{ name?: string; subjectId?: string }>({});
  @ViewChild('newClassTrigger') private trigger?: ElementRef<HTMLButtonElement>;
  @ViewChild('dialogFirst') private dialogFirst?: ElementRef<HTMLInputElement>;
  readonly sortedClasses = computed(() => [...this.classes()].sort((a, b) => Number(a.archived) - Number(b.archived) || a.name.localeCompare(b.name)));
  newClassName = '';
  selectedSubjectId: number | null = null;

  constructor() {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set('');
    this.api.getClasses().subscribe({
      next: (classes) => { this.classes.set(classes); this.loading.set(false); },
      error: () => { this.error.set(this.i18n.pick('Impossible de charger vos classes.', 'Unable to load classes. Try again.')); this.loading.set(false); }
    });
    this.api.getSubjects().subscribe({
      next: (subjects) => this.subjects.set(subjects),
      error: () => this.error.set(this.i18n.pick('Impossible de charger les matières.', 'Unable to load subjects. Try again.'))
    });
  }

  openCreate(): void {
    this.newClassName = '';
    this.selectedSubjectId = null;
    this.dialogError.set('');
    this.createdClass.set(null);
    this.createOpen.set(true);
    queueMicrotask(() => this.dialogFirst?.nativeElement.focus());
    this.api.getSubjects().subscribe({ next: (subjects) => this.subjects.set(subjects) });
  }

  closeCreate(): void {
    if (!this.saving()) {
      this.createOpen.set(false);
      queueMicrotask(() => this.trigger?.nativeElement.focus());
    }
  }

  trapDialogFocus(event: KeyboardEvent): void {
    if (event.key === 'Escape') { event.preventDefault(); this.closeCreate(); return; }
    if (event.key !== 'Tab') return;
    const dialog = (event.currentTarget as HTMLElement).querySelector<HTMLElement>('[role="dialog"]');
    const focusable = dialog ? [...dialog.querySelectorAll<HTMLElement>('button:not([disabled]), input:not([disabled]), select:not([disabled]), a[href]')] : [];
    if (!focusable.length) return;
    const first = focusable[0], last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
  }

  createClass(): void {
    if (!this.newClassName.trim() || !this.selectedSubjectId) return;
    const payload: ClassCreatePayload = { name: this.newClassName.trim(), subjectId: this.selectedSubjectId };
    this.saving.set(true);
    this.dialogError.set('');
    this.fieldErrors.set({});
    this.api.createClass(payload).subscribe({
      next: (created) => {
        this.createdClass.set(created);
        this.saving.set(false);
        this.load();
        this.toast.success(
          this.i18n.pick('Classe créée !', 'Class created!'),
          this.i18n.pick(`« ${created.name} » est prête. Code : ${created.joinCode}`, `“${created.name}” is ready. Code: ${created.joinCode}`)
        );
      },
      error: (error) => {
        const body = error?.error;
        const serverMessage = String(body?.message || body?.detail || '');
        const errors: { name?: string; subjectId?: string } = {};
        if (body?.fieldErrors?.name || body?.errors?.name) errors.name = body.fieldErrors?.name || body.errors.name;
        if (body?.fieldErrors?.subjectId || body?.errors?.subjectId) errors.subjectId = body.fieldErrors?.subjectId || body.errors.subjectId;
        if (!Object.keys(errors).length && /class name|already have a class/i.test(serverMessage)) errors.name = serverMessage;
        if (!Object.keys(errors).length && /subject/i.test(serverMessage)) errors.subjectId = serverMessage;
        this.fieldErrors.set(errors);
        const msg = Object.keys(errors).length
          ? ''
          : this.toast.extractApiError(error, 'Impossible de créer cette classe. Vérifiez les informations.', 'Unable to create this class. Check the details and try again.');
        this.dialogError.set(msg);
        this.toast.error(
          this.i18n.pick('Création échouée', 'Creation failed'),
          msg || Object.values(errors)[0] || serverMessage
        );
        this.saving.set(false);
      }
    });
  }

  finishCreate(): void {
    this.closeCreate();
    this.createdClass.set(null);
  }

  async copyCode(code: string | null): Promise<void> {
    if (!code) return;
    try {
      await navigator.clipboard.writeText(code);
      this.copyAnnouncement.set(this.i18n.pick('Copié', 'Copied'));
      this.toast.info(this.i18n.pick('Code copié', 'Code copied'), code, 2600);
      window.setTimeout(() => this.copyAnnouncement.set(''), 2000);
    } catch {
      this.copyAnnouncement.set(this.i18n.pick('Échec de la copie.', 'Copy failed. Select the code and copy it manually.'));
      this.toast.warning(this.i18n.pick('Copie impossible', 'Copy failed'), this.i18n.pick('Sélectionnez le code manuellement.', 'Select the code and copy it manually.'));
    }
  }
}
