import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { I18nService } from '../../core/i18n.service';
import { ToastService } from '../../core/toast.service';
import { ClassDto, CreatorStats, ProblemStatus, ProblemSummary } from '../../core/models';
import { DifficultyBadgeComponent } from '../../shared/difficulty-badge.component';
import { RoleIconComponent } from '../../shared/role-icon.component';
import { forkJoin, Observable } from 'rxjs';

@Component({
  selector: 'app-creator-problems',
  standalone: true,
  imports: [CommonModule, RouterLink, DifficultyBadgeComponent, RoleIconComponent],
  template: `
    <main class="w-full max-w-[1360px] mx-auto px-page-x py-2xl flex flex-col gap-xl ca-animate-in">
      <!-- Editorial Header -->
      <div class="flex flex-wrap items-end justify-between gap-lg pb-lg border-b border-outline">
        <div class="flex flex-col gap-xs">
          <div class="flex items-center gap-2 font-code text-[11px] uppercase tracking-[0.14em] text-on-surface-muted">
            <app-role-icon role="TEACHER" size="sm" [framed]="false" />
            <span>{{ i18n.pick('Enseignant · Rédaction', 'Instructor · Authoring') }}</span>
          </div>
          <h1 class="font-title font-semibold text-[32px] sm:text-[38px] leading-[1.08] tracking-[-0.035em] text-on-surface">
            {{ i18n.pick('Mes', 'My') }} <span class="font-editorial font-normal text-[38px] sm:text-[44px]">{{ i18n.pick('Exercices.', 'Problems.') }}</span>
          </h1>
          <p class="font-body text-body-sm text-on-surface-muted">{{ i18n.pick('Rédigez des exercices, gérez les jeux de tests et suivez leur statut de publication.', 'Author exercises, manage test suites, and track publication status.') }}</p>
        </div>
        <div class="flex flex-wrap items-center gap-2">
          <a routerLink="/creator/progress" class="ca-action-btn !h-10 !px-4">
            <svg class="w-4 h-4 text-on-surface-muted" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M3 3v18h18"/><path d="m19 9-5 5-4-4-3 3"/>
            </svg>
            <span>{{ i18n.pick('Progression chapitres', 'Chapter progress') }}</span>
          </a>
          <a
            routerLink="/creator/problems/new"
            class="inline-flex items-center justify-center h-10 px-xl rounded ca-btn-primary font-label text-label-md"
          >
            {{ i18n.pick('+ Nouvel exercice', '+ New problem') }}
          </a>
        </div>
      </div>

      @if (statsLoading) {
        <section aria-label="Problem statistics" aria-busy="true" class="grid grid-cols-1 sm:grid-cols-3 gap-lg">
          @for (card of statCards; track card) {
            <div class="min-h-24 rounded border border-outline bg-surface px-xl py-lg flex flex-col justify-center gap-sm">
              <span class="block h-4 w-32 rounded-sm bg-surface-subtle" aria-hidden="true"></span>
              <span class="block h-8 w-20 rounded-sm bg-surface-subtle" aria-hidden="true"></span>
            </div>
          }
          <span class="sr-only">Loading problem statistics</span>
        </section>
      } @else if (stats) {
        <section aria-label="Problem statistics" class="grid grid-cols-1 sm:grid-cols-3 gap-lg ca-stagger">
          <div class="min-h-24 ca-card ca-card-interactive px-xl py-lg flex flex-col justify-center gap-xs">
            <span class="font-label text-label-sm text-on-surface-muted">{{ i18n.pick('Total soumissions', 'Total submissions') }}</span>
            <span class="font-title font-extrabold text-[30px] text-on-surface tabular-nums">{{ stats.totalSubmissions }}</span>
          </div>
          @if (stats.averageAcceptance != null) {
            <div class="min-h-24 ca-card ca-card-interactive px-xl py-lg flex flex-col justify-center gap-xs">
              <span class="font-label text-label-sm text-on-surface-muted">{{ i18n.pick('Acceptation moyenne', 'Average acceptance') }}</span>
              <span class="font-title font-extrabold text-[30px] text-on-verdict-accepted-bg tabular-nums">{{ stats.averageAcceptance | number:'1.0-1' }}%</span>
            </div>
          }
          <div class="min-h-24 ca-card ca-card-interactive border-l-4 border-l-rose-400 px-xl py-lg flex flex-col justify-center gap-xs">
            <div class="flex items-center justify-between gap-sm">
              <span class="font-label text-label-sm text-on-surface-muted">{{ i18n.pick('Modifications demandées', 'Needs changes') }}</span>
              <button type="button" (click)="activeFilter = 'DRAFT'" class="ca-action-btn !h-7 !px-2.5">{{ i18n.pick('Voir ↗', 'View ↗') }}</button>
            </div>
            <span class="font-title font-extrabold text-[30px] text-on-verdict-wa-bg tabular-nums">{{ stats.changesRequested }}</span>
          </div>
        </section>
      } @else if (statsError) {
        <div role="alert" class="rounded-md border border-verdict-wa bg-verdict-wa-bg px-lg py-md font-body text-body-sm text-on-verdict-wa-bg">
          {{ statsError }}
        </div>
      }

      <!-- Status Tabs with Counts -->
      <div role="tablist" aria-label="Problem status filter" class="border-b border-outline flex flex-wrap items-center gap-xl">
        @for (tab of tabs; track tab.value) {
          <button
            type="button"
            role="tab"
            (click)="activeFilter = tab.value"
            [attr.aria-selected]="activeFilter === tab.value"
            [ngClass]="activeFilter === tab.value ? 'border-primary text-primary' : 'border-transparent text-on-surface-muted hover:text-on-surface'"
            class="pb-md border-b-2 font-label text-label-md transition-colors duration-state-change"
          >
            {{ i18n.pick(tab.labelFr, tab.labelEn) }}
            @if (loading) {
              <span class="inline-block h-3 w-6 rounded-sm bg-surface-subtle ml-xs" aria-hidden="true"></span>
            } @else {
              <span class="font-code text-code-sm text-on-surface-muted ml-xs tabular-nums">({{ countByStatus(tab.value) }})</span>
            }
          </button>
        }
      </div>

      @if (feedbackMessage) {
        <div role="status" class="rounded-md border border-verdict-accepted bg-verdict-accepted-bg px-lg py-md font-body text-body-sm text-on-verdict-accepted-bg">
          {{ feedbackMessage }}
        </div>
      }
      @if (errorMessage) {
        <div role="alert" class="rounded-md border border-verdict-wa bg-verdict-wa-bg px-lg py-md font-body text-body-sm text-on-verdict-wa-bg">
          {{ errorMessage }}
        </div>
      }

      @if (loading) {
        <div aria-busy="true" class="w-full overflow-x-auto rounded-md border border-outline bg-surface">
          <span class="sr-only">Loading problems...</span>
          <table class="w-full text-left border-collapse">
            <thead>
              <tr class="bg-surface-subtle border-b border-outline">
                <th scope="col" class="px-lg py-md">Title</th>
                <th scope="col" class="px-lg py-md w-28">Difficulty</th>
                <th scope="col" class="px-lg py-md w-36">Status</th>
                <th scope="col" class="px-lg py-md w-40 hidden md:table-cell">Limits</th>
                <th scope="col" class="px-lg py-md w-32 text-right">Submissions</th>
                <th scope="col" class="px-lg py-md w-32 text-right">Acceptance</th>
                <th scope="col" class="px-lg py-md w-36 hidden sm:table-cell">Created</th>
                <th scope="col" class="px-lg py-md w-48">Actions</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-outline">
              @for (row of skeletonRows; track row) {
                <tr class="h-12">
                  @for (cell of skeletonCells; track cell) {
                    <td [ngClass]="skeletonColumnClass(cell)" class="px-lg py-md">
                      <span class="block h-4 rounded-sm bg-surface-subtle" [class.w-24]="cell === 0" [class.w-16]="cell !== 0"></span>
                    </td>
                  }
                </tr>
              }
            </tbody>
          </table>
        </div>
      } @else if (loadErrorMessage) {
        <div role="alert" class="min-h-40 rounded-md border border-verdict-wa bg-verdict-wa-bg px-lg py-md flex items-center font-body text-body-sm text-on-verdict-wa-bg">
          {{ loadErrorMessage }}
        </div>
      } @else if (filteredProblems.length === 0) {
        <div class="min-h-64 rounded-md border border-outline bg-surface py-section px-xl sm:px-2xl flex flex-col items-center justify-center text-center gap-md">
          <h2 class="font-title text-section-heading text-on-surface">
            {{ activeFilter === 'ALL' ? i18n.pick('Aucun exercice pour le moment', 'No problems yet') : i18n.pick('Aucun exercice dans cette catégorie', 'No problems in this category') }}
          </h2>
          <p class="font-body text-body-sm text-on-surface-muted">{{ i18n.pick('Créez un premier brouillon pour commencer.', 'Create a problem draft to get started.') }}</p>
          <a
            routerLink="/creator/problems/new"
            class="inline-flex items-center justify-center px-lg py-sm rounded bg-primary text-on-primary hover:bg-primary-hover font-label text-label-md"
          >
            {{ i18n.pick('Créer un exercice', 'Create a problem') }}
          </a>
        </div>
      } @else {
        <!-- Problems Table -->
        <div class="w-full overflow-x-auto ca-card overflow-hidden">
          <table class="w-full text-left border-collapse">
            <thead>
              <tr class="bg-surface-subtle border-b border-outline">
                <th scope="col" class="px-lg py-3.5 min-w-[240px] font-code text-[11px] uppercase tracking-[0.08em] text-on-surface-muted">{{ i18n.pick('Exercice', 'Problem') }}</th>
                <th scope="col" class="px-md py-3.5 whitespace-nowrap font-code text-[11px] uppercase tracking-[0.08em] text-on-surface-muted">{{ i18n.pick('Difficulté', 'Difficulty') }}</th>
                <th scope="col" class="px-md py-3.5 whitespace-nowrap font-code text-[11px] uppercase tracking-[0.08em] text-on-surface-muted">{{ i18n.pick('Statut', 'Status') }}</th>
                <th scope="col" class="px-md py-3.5 whitespace-nowrap font-code text-[11px] uppercase tracking-[0.08em] text-on-surface-muted hidden md:table-cell">{{ i18n.pick('Limites', 'Limits') }}</th>
                <th scope="col" class="px-md py-3.5 whitespace-nowrap text-right font-code text-[11px] uppercase tracking-[0.08em] text-on-surface-muted hidden sm:table-cell">{{ i18n.pick('Activité', 'Activity') }}</th>
                <th scope="col" class="px-md py-3.5 whitespace-nowrap font-code text-[11px] uppercase tracking-[0.08em] text-on-surface-muted">{{ i18n.pick('Assigné à', 'Assigned to') }}</th>
                <th scope="col" class="px-lg py-3.5 whitespace-nowrap text-right font-code text-[11px] uppercase tracking-[0.08em] text-on-surface-muted">{{ i18n.pick('Actions', 'Actions') }}</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-outline/80">
              @for (p of filteredProblems; track p.id) {
                <tr class="ca-row-hover transition-colors duration-state-change">
                  <!-- Problem Title + Created Date -->
                  <td class="px-lg py-4 min-w-[240px]">
                    <div class="flex flex-col gap-1">
                      <a [routerLink]="['/creator/problems', p.id, 'edit']" class="font-title font-semibold text-[14.5px] leading-snug text-on-surface hover:underline">
                        {{ p.title }}
                      </a>
                      <span class="font-code text-[11px] text-on-surface-muted tabular-nums">
                        {{ p.createdAt | date:'dd MMM yyyy' }}
                      </span>
                    </div>
                    @if (p.status === 'CHANGES_REQUESTED' && p.reviewComment) {
                      <details class="mt-xs max-w-sm font-body text-body-sm text-on-surface-muted">
                        <summary class="cursor-pointer font-label text-label-sm text-primary">Admin feedback</summary>
                        <p class="mt-xs whitespace-pre-line">{{ p.reviewComment }}</p>
                      </details>
                    }
                  </td>

                  <!-- Difficulty -->
                  <td class="px-md py-4 whitespace-nowrap">
                    <app-difficulty-badge [difficulty]="p.difficulty" />
                  </td>

                  <!-- Status -->
                  <td class="px-md py-4 whitespace-nowrap">
                    <div class="flex flex-wrap items-center gap-xs">
                      <span
                        class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border font-code text-[11px] whitespace-nowrap"
                        [ngClass]="statusClass(p.status)"
                      >
                        <span
                          class="w-1.5 h-1.5 rounded-full"
                          [ngClass]="p.status === 'PUBLISHED' ? 'bg-emerald-500' : p.status === 'PENDING' ? 'bg-amber-500' : p.status === 'CHANGES_REQUESTED' ? 'bg-rose-500' : 'bg-on-surface-muted'"
                          aria-hidden="true"
                        ></span>
                        <span>{{ statusLabel(p.status) }}</span>
                      </span>
                      @if (p.status === 'CHANGES_REQUESTED') {
                        <span class="inline-flex items-center px-2 py-0.5 rounded-full border border-verdict-wa bg-verdict-wa-bg font-code text-[10.5px] text-on-verdict-wa-bg whitespace-nowrap">
                          Changes requested
                        </span>
                      }
                    </div>
                  </td>

                  <!-- Crisp Non-Wrapping Stacked Limits -->
                  <td class="px-md py-4 whitespace-nowrap hidden md:table-cell">
                    <div class="inline-flex flex-col gap-0.5 font-code text-[11.5px] tabular-nums">
                      <span class="text-on-surface">{{ p.timeLimitMs }} ms</span>
                      <span class="text-on-surface-muted">{{ p.memoryLimitMb }} MB</span>
                    </div>
                  </td>

                  <!-- Merged Submissions + Acceptance -->
                  <td class="px-md py-4 text-right whitespace-nowrap hidden sm:table-cell">
                    @if (p.status === 'PUBLISHED' && p.submissionCount != null) {
                      <div class="inline-flex flex-col items-end gap-0.5 font-code text-[11.5px] tabular-nums">
                        <span class="text-on-surface font-medium">{{ p.submissionCount }} run{{ p.submissionCount === 1 ? '' : 's' }}</span>
                        <span class="text-on-surface-muted">
                          {{ p.acceptanceRate != null ? (p.acceptanceRate | number:'1.0-1') + '% AC' : '—' }}
                        </span>
                      </div>
                    } @else {
                      <span class="font-code text-code-sm text-on-surface-muted">—</span>
                    }
                  </td>

                  <!-- Assigned Classes -->
                  <td class="px-md py-4">
                    @if (p.classes?.length) {
                      <div class="flex flex-wrap gap-1.5 max-w-[200px]">
                        @for (c of p.classes ?? []; track c.classId) {
                          <span class="inline-flex items-center px-2.5 py-0.5 rounded-full border border-outline bg-surface-subtle font-code text-[11px] text-on-surface whitespace-nowrap">
                            {{ c.className }}
                          </span>
                        }
                      </div>
                    } @else if (p.status === 'PUBLISHED') {
                      <span class="inline-flex items-center px-2.5 py-0.5 rounded-full border border-verdict-tle bg-verdict-tle-bg font-code text-[11px] text-on-verdict-tle-bg whitespace-nowrap">
                        {{ i18n.pick('Non assigné', 'Not assigned') }}
                      </span>
                    } @else {
                      <span class="font-code text-code-sm text-on-surface-muted">—</span>
                    }
                  </td>

                  <!-- Actions -->
                  <td class="px-lg py-4 text-right whitespace-nowrap">
                    <div class="inline-flex items-center justify-end gap-1.5 whitespace-nowrap">
                      <a [routerLink]="['/creator/problems', p.id, 'edit']" class="ca-action-btn !h-8 !px-2.5">
                        <svg class="w-3.5 h-3.5 text-on-surface-muted" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                          <path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/>
                        </svg>
                        <span>{{ i18n.pick('Modifier', 'Edit') }}</span>
                      </a>
                      @if (p.status === 'PUBLISHED') {
                        <a [routerLink]="['/creator/problems', p.id, 'preview']" class="ca-action-btn !h-8 !px-2.5">
                          <svg class="w-3.5 h-3.5 text-on-surface-muted" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                            <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>
                          </svg>
                          <span>{{ i18n.pick('Aperçu', 'Preview') }}</span>
                        </a>
                        <a [routerLink]="['/creator/problems', p.id, 'flags']" class="ca-action-btn !h-8 !px-2.5" [title]="i18n.pick('Consulter les alertes d’intégrité', 'Review integrity signals and flagged attempts')">
                          <svg class="w-3.5 h-3.5 text-amber-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                            <path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><line x1="4" y1="22" x2="4" y2="15"/>
                          </svg>
                          <span>{{ i18n.pick('Alertes', 'Flags') }}</span>
                        </a>
                        <button type="button" (click)="openAssignment(p)" class="ca-action-btn-primary !h-8 !px-3">
                          <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                            <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/>
                          </svg>
                          <span>{{ i18n.pick('Assigner', 'Assign') }}</span>
                        </button>
                      }
                      @if (p.status === 'DRAFT' || p.status === 'CHANGES_REQUESTED' || p.status === 'RETIRED') {
                        <button type="button" (click)="submitForReview(p)" class="ca-action-btn-primary !h-8 !px-3">
                          <span>{{ i18n.pick('Soumettre', 'Submit') }}</span>
                          <span aria-hidden="true">↗</span>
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
      @if (assignmentProblem; as ap) {
        <div class="fixed inset-0 z-50 flex items-center justify-center bg-scrim backdrop-blur-sm p-lg" (click)="assignmentProblem = null">
          <section role="dialog" aria-modal="true" aria-labelledby="assign-problem-title" (click)="$event.stopPropagation()" class="w-full max-w-lg rounded-md border border-outline-strong bg-surface shadow-2xl overflow-hidden ca-animate-scale">
            <div class="px-xl py-lg border-b border-outline flex items-center justify-between gap-md">
              <div class="flex flex-col gap-0.5 min-w-0">
                <span class="font-code text-[10.5px] uppercase tracking-[0.14em] text-on-surface-muted">{{ i18n.pick('Affectation aux classes', 'Class Assignment') }}</span>
                <h2 id="assign-problem-title" class="font-title font-semibold text-[18px] text-on-surface truncate">{{ i18n.pick('Assigner', 'Assign') }} {{ ap.title }}</h2>
              </div>
              <button type="button" (click)="assignmentProblem = null" aria-label="Close" class="ca-action-btn !px-2.5">✕</button>
            </div>
            <div class="p-xl">
              @if (classesLoading) {
                <div aria-busy="true" class="flex flex-col gap-sm">
                  <span class="block h-10 w-full rounded ca-skeleton"></span>
                  <span class="block h-10 w-full rounded ca-skeleton"></span>
                </div>
              } @else if (teacherClasses.length === 0) {
                <p class="font-body text-body-sm text-on-surface-muted">You have no active classes to assign this problem to.</p>
              } @else {
                <fieldset class="flex flex-col gap-sm max-h-72 overflow-y-auto">
                  <legend class="sr-only">Choose classes</legend>
                  @for (c of teacherClasses; track c.id) {
                    <label
                      class="flex items-center justify-between gap-md px-md py-sm rounded border cursor-pointer transition-colors"
                      [ngClass]="selectedClassIds.has(c.id) ? 'border-on-surface bg-surface-subtle' : 'border-outline bg-surface hover:border-outline-strong'"
                    >
                      <span class="flex items-center gap-3">
                        <input type="checkbox" [checked]="selectedClassIds.has(c.id)" (change)="toggleClass(c.id, $any($event.target).checked)" class="w-4 h-4 accent-current rounded" />
                        <span class="font-title font-medium text-[14px] text-on-surface">{{ c.name }}</span>
                      </span>
                      <span class="font-code text-[11px] text-on-surface-muted">{{ c.subjectName }}</span>
                    </label>
                  }
                </fieldset>
              }
              @if (assignmentError) {
                <p role="alert" class="mt-md font-body text-body-sm text-on-verdict-wa-bg">{{ assignmentError }}</p>
              }
            </div>
            <div class="px-xl py-md border-t border-outline bg-surface-subtle flex justify-end gap-sm">
              <button type="button" (click)="assignmentProblem = null" class="px-lg py-sm rounded ca-btn-secondary font-label text-label-md">{{ i18n.pick('Annuler', 'Cancel') }}</button>
              <button type="button" (click)="saveAssignments()" [disabled]="classesLoading" class="px-lg py-sm rounded ca-btn-primary disabled:opacity-50 font-label text-label-md">{{ i18n.pick('Enregistrer', 'Save assignments') }}</button>
            </div>
          </section>
        </div>
      }
    </main>
  `
})
export class CreatorProblemsComponent implements OnInit {
  private readonly api = inject(ApiService);
  readonly i18n = inject(I18nService);
  private readonly toast = inject(ToastService);

  problems: ProblemSummary[] = [];
  stats: CreatorStats | null = null;
  statsLoading = true;
  statsError = '';
  readonly statCards = [0, 1, 2];
  readonly skeletonRows = Array.from({ length: 8 }, (_, index) => index);
  readonly skeletonCells = Array.from({ length: 8 }, (_, index) => index);
  loading = true;
  activeFilter: 'ALL' | ProblemStatus = 'ALL';
  feedbackMessage = '';
  errorMessage = '';
  loadErrorMessage = '';
  teacherClasses: ClassDto[] = [];
  classesLoading = false;
  assignmentProblem: ProblemSummary | null = null;
  selectedClassIds = new Set<number>();
  assignmentError = '';

  readonly tabs: { labelFr: string; labelEn: string; value: 'ALL' | ProblemStatus }[] = [
    { labelFr: 'Tous', labelEn: 'All', value: 'ALL' },
    { labelFr: 'Brouillons', labelEn: 'Draft', value: 'DRAFT' },
    { labelFr: 'En validation', labelEn: 'Pending review', value: 'PENDING' },
    { labelFr: 'Publiés', labelEn: 'Published', value: 'PUBLISHED' },
    { labelFr: 'Retirés', labelEn: 'Retired', value: 'RETIRED' }
  ];

  get filteredProblems(): ProblemSummary[] {
    if (this.activeFilter === 'ALL') return this.problems;
    if (this.activeFilter === 'DRAFT') {
      return this.problems.filter((p) => p.status === 'DRAFT' || p.status === 'CHANGES_REQUESTED');
    }
    return this.problems.filter((p) => p.status === this.activeFilter);
  }

  ngOnInit() {
    this.loadProblems();
    this.api.getCreatorStats().subscribe({
      next: (stats) => {
        this.stats = stats;
        this.statsLoading = false;
      },
      error: (err) => {
        this.statsLoading = false;
        this.statsError = err?.error?.message || 'Unable to load problem statistics.';
      }
    });
  }

  assignedNames(problem: ProblemSummary): string { return (problem.classes ?? []).map(c => c.className).join(', '); }

  openAssignment(problem: ProblemSummary) {
    this.assignmentProblem = problem;
    this.selectedClassIds = new Set((problem.classes ?? []).map(c => c.classId));
    this.assignmentError = '';
    this.classesLoading = true;
    this.api.getClasses().subscribe({next: classes => { this.teacherClasses=classes.filter(c=>!c.archived); this.classesLoading=false; },error:()=>{this.classesLoading=false;this.assignmentError='Unable to load your classes.';}});
  }

  toggleClass(classId:number,checked:boolean){const ids=new Set(this.selectedClassIds);checked?ids.add(classId):ids.delete(classId);this.selectedClassIds=ids;}

  saveAssignments(){
    const problem=this.assignmentProblem;if(!problem)return;
    const oldIds=new Set((problem.classes??[]).map(c=>c.classId));
    const calls: Observable<unknown>[]=[...this.selectedClassIds].filter(id=>!oldIds.has(id)).map(id=>this.api.assignClassProblem(id,problem.id));
    calls.push(...[...oldIds].filter(id=>!this.selectedClassIds.has(id)).map(id=>this.api.unassignClassProblem(id,problem.id)));
    if(!calls.length){this.assignmentProblem=null;return;}
    forkJoin(calls).subscribe({
      next: () => {
        const title = problem.title;
        this.assignmentProblem = null;
        this.toast.success(
          this.i18n.pick('Affectations enregistrées', 'Assignments saved'),
          this.i18n.pick(`Les classes de « ${title} » ont été mises à jour.`, `Class assignments updated for "${title}".`)
        );
        this.loadProblems();
      },
      error: (err) => {
        const msg = this.toast.extractApiError(err, 'Certaines affectations n’ont pas pu être enregistrées.', 'Some class assignments could not be saved.');
        this.assignmentError = msg;
        this.toast.error(this.i18n.pick('Erreur d’affectation', 'Assignment failed'), msg);
      }
    });
  }

  loadProblems() {
    this.loading = true;
    this.errorMessage = '';
    this.loadErrorMessage = '';
    this.api.getCreatorProblems().subscribe({
      next: (list) => this.api.getClasses().subscribe({
        next: (classes) => {
          if (classes.length === 0) {
            this.problems = list.map((problem) => ({ ...problem, classes: [] }));
            this.loading = false;
            return;
          }
          forkJoin(classes.map((c) => this.api.getClassProblems(c.id))).subscribe({
            next: (assigned) => {
              const byProblem = new Map<number, { classId: number; className: string }[]>();
              assigned.forEach((rows, index) =>
                rows.forEach((row) =>
                  byProblem.set(row.problemId, [
                    ...(byProblem.get(row.problemId) ?? []),
                    { classId: classes[index].id, className: classes[index].name }
                  ])
                )
              );
              this.problems = list.map((problem) => ({ ...problem, classes: byProblem.get(problem.id) ?? [] }));
              this.loading = false;
            },
            error: () => {
              this.problems = list;
              this.loading = false;
            }
          });
        },
        error: () => {
          this.problems = list;
          this.loading = false;
        }
      }),
      error: (err) => {
        this.loading = false;
        this.loadErrorMessage = err?.error?.message || 'Unable to load your problems.';
      }
    });
  }

  skeletonColumnClass(column: number): string {
    if (column === 3) return 'hidden md:table-cell';
    if (column === 6) return 'hidden sm:table-cell';
    return '';
  }

  countByStatus(status: 'ALL' | ProblemStatus): number {
    if (status === 'ALL') return this.problems.length;
    if (status === 'DRAFT') {
      return this.problems.filter((p) => p.status === 'DRAFT' || p.status === 'CHANGES_REQUESTED').length;
    }
    return this.problems.filter((p) => p.status === status).length;
  }

  submitForReview(p: ProblemSummary) {
    this.feedbackMessage = '';
    this.errorMessage = '';
    this.api.submitForValidation(p.id).subscribe({
      next: () => {
        const msg = this.i18n.pick(
          `L’exercice « ${p.title} » a été soumis pour validation admin.`,
          `Problem "${p.title}" submitted for admin review.`
        );
        this.feedbackMessage = msg;
        this.toast.success(
          this.i18n.pick('Soumis pour validation !', 'Submitted for review!'),
          msg
        );
        this.loadProblems();
      },
      error: (err) => {
        const msg = this.toast.extractApiError(err, 'Impossible de soumettre cet exercice pour validation.', 'Failed to submit problem for review.');
        this.errorMessage = msg;
        this.toast.error(this.i18n.pick('Échec de la soumission', 'Submission failed'), msg);
      }
    });
  }

  statusLabel(status: ProblemStatus): string {
    switch (status) {
      case 'DRAFT': return this.i18n.pick('Brouillon', 'Draft');
      case 'CHANGES_REQUESTED': return this.i18n.pick('À corriger', 'Draft');
      case 'PENDING': return this.i18n.pick('En validation', 'Pending review');
      case 'PUBLISHED': return this.i18n.pick('Publié', 'Published');
      case 'RETIRED': return this.i18n.pick('Retiré', 'Retired');
    }
  }

  statusClass(status: ProblemStatus): string {
    switch (status) {
      case 'PUBLISHED':
        return 'border-verdict-accepted bg-verdict-accepted-bg text-on-verdict-accepted-bg';
      case 'PENDING':
        return 'border-verdict-tle bg-surface text-on-verdict-tle-bg';
      case 'RETIRED':
        return 'border-outline-strong bg-verdict-neutral-bg text-on-verdict-neutral-bg';
      case 'DRAFT':
      case 'CHANGES_REQUESTED':
      default:
        return 'border-outline-strong bg-surface text-on-surface-muted';
    }
  }
}
