import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../core/api.service';
import { I18nService } from '../../core/i18n.service';
import { ToastService } from '../../core/toast.service';
import { AdminStats, CreatorProblemDetail, ProblemStatus, ProblemSummary } from '../../core/models';
import { DifficultyBadgeComponent } from '../../shared/difficulty-badge.component';
import { MarkdownViewComponent } from '../../shared/markdown-view.component';
import { RoleIconComponent } from '../../shared/role-icon.component';

@Component({
  selector: 'app-admin-problem-validation',
  standalone: true,
  imports: [CommonModule, FormsModule, DifficultyBadgeComponent, MarkdownViewComponent, RoleIconComponent],
  template: `
    <main class="w-full max-w-[1360px] mx-auto px-page-x py-2xl flex flex-col gap-xl ca-animate-in">
      <!-- Editorial Header -->
      <div class="flex flex-wrap items-end justify-between gap-md pb-lg border-b border-outline">
        <div class="flex flex-col gap-xs">
          <div class="flex items-center gap-2 font-code text-[11px] uppercase tracking-[0.14em] text-on-surface-muted">
            <app-role-icon role="ADMIN" size="sm" [framed]="false" />
            <span>{{ i18n.pick('Administration · Contrôle qualité', 'Administration · Quality Gate') }}</span>
          </div>
          <h1 class="font-title font-semibold text-[32px] sm:text-[38px] leading-[1.08] tracking-[-0.035em] text-on-surface">
            {{ i18n.pick('File de', 'Review') }} <span class="font-editorial font-normal text-[38px] sm:text-[44px]">{{ i18n.pick('Validation.', 'Queue.') }}</span>
          </h1>
        </div>
        <span class="font-body text-body-sm text-on-surface-muted">
          {{ i18n.pick('Les exercices ne sont jamais supprimés définitivement : un exercice publié peut uniquement être retiré.', 'Problems are never deleted. Published problems can only be retired.') }}
        </span>
      </div>

      @if (statsLoading) {
        <section aria-label="Platform overview" aria-busy="true" class="grid grid-cols-1 sm:grid-cols-3 gap-lg">
          @for (card of statCards; track card) {
            <div class="min-h-24 rounded border border-outline bg-surface px-xl py-lg flex flex-col justify-center gap-sm">
              <span class="block h-4 w-32 rounded-sm bg-surface-subtle" aria-hidden="true"></span>
              <span class="block h-8 w-20 rounded-sm bg-surface-subtle" aria-hidden="true"></span>
            </div>
          }
          <span class="sr-only">Loading platform statistics</span>
        </section>
      } @else if (stats) {
        <section aria-label="Platform overview" class="grid grid-cols-1 sm:grid-cols-3 gap-lg ca-stagger">
          <div class="group ca-card ca-kpi-card p-xl flex flex-col justify-between gap-sm">
            <div class="flex items-center justify-between gap-sm">
              <span class="font-body text-[13px] font-medium text-on-surface-muted">{{ i18n.pick('En attente', 'Pending review') }}</span>
              <span class="inline-flex items-center justify-center w-8 h-8 rounded-md border border-verdict-tle bg-verdict-tle-bg text-on-verdict-tle-bg transition-transform group-hover:scale-105" aria-hidden="true">
                <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                  <circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15 14"/>
                </svg>
              </span>
            </div>
            <span class="font-title font-semibold text-[34px] leading-none text-on-surface tabular-nums">{{ stats.pending }}</span>
          </div>

          <div class="group ca-card ca-kpi-card p-xl flex flex-col justify-between gap-sm">
            <div class="flex items-center justify-between gap-sm">
              <span class="font-body text-[13px] font-medium text-on-surface-muted">{{ i18n.pick('Utilisateurs', 'Users') }}</span>
              <span class="inline-flex items-center justify-center w-8 h-8 rounded-md border border-outline bg-surface-subtle text-on-surface group-hover:bg-primary group-hover:text-on-primary transition-colors" aria-hidden="true">
                <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/>
                  <path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>
                </svg>
              </span>
            </div>
            <div class="flex items-baseline justify-between gap-sm">
              <span class="font-title font-semibold text-[34px] leading-none text-on-surface tabular-nums">{{ stats.users }}</span>
              <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border border-outline bg-surface-subtle font-body text-[11.5px] text-on-surface-muted tabular-nums">
                {{ stats.bannedUsers }} {{ i18n.pick('bannis', 'banned') }}
              </span>
            </div>
          </div>

          <div class="group ca-card ca-kpi-card p-xl flex flex-col justify-between gap-sm">
            <div class="flex items-center justify-between gap-sm">
              <span class="font-body text-[13px] font-medium text-on-surface-muted">{{ i18n.pick('Soumissions (24h)', 'Submissions (24h)') }}</span>
              <span class="inline-flex items-center justify-center w-8 h-8 rounded-md border border-outline bg-surface-subtle text-on-surface group-hover:bg-primary group-hover:text-on-primary transition-colors" aria-hidden="true">
                <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                  <polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>
                </svg>
              </span>
            </div>
            <div class="flex items-baseline justify-between gap-sm">
              <span class="font-title font-semibold text-[34px] leading-none text-on-surface tabular-nums">{{ stats.submissionsLast24h }}</span>
              <span class="inline-flex items-center gap-1.5 font-body text-[11.5px] text-on-surface-muted">
                <span class="w-1.5 h-1.5 rounded-full bg-emerald-500 ca-breathe-dot" aria-hidden="true"></span>
                {{ i18n.pick('Direct', 'Live') }}
              </span>
            </div>
          </div>
        </section>
      } @else if (statsError) {
        <div role="alert" class="rounded-md border border-verdict-wa bg-verdict-wa-bg px-lg py-md font-body text-body-sm text-on-verdict-wa-bg">
          {{ statsError }}
        </div>
      }

      <!-- Segmented Status Tabs: Pending review | Published | Retired -->
      <div role="tablist" aria-label="Review queue status" class="inline-flex items-center p-1 rounded-md border border-outline bg-surface-subtle w-fit gap-1">
        @for (tab of tabs; track tab.value) {
          <button
            type="button"
            role="tab"
            (click)="selectTab(tab.value)"
            [attr.aria-selected]="activeStatus === tab.value"
            [ngClass]="activeStatus === tab.value
              ? 'bg-primary text-on-primary shadow-sm'
              : 'text-on-surface-muted hover:text-on-surface hover:bg-surface/60'"
            class="px-4 py-1.5 rounded font-body text-[13px] font-medium transition-all duration-150"
          >
            {{ i18n.pick(tab.labelFr, tab.labelEn) }}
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

      <div class="grid grid-cols-1 lg:grid-cols-12 gap-2xl items-start">
        <!-- Left List -->
        <div class="lg:col-span-6 w-full overflow-x-auto ca-card overflow-hidden">
          @if (loading) {
            <div aria-busy="true">
              <span class="sr-only">Loading review queue...</span>
              <table class="w-full text-left border-collapse">
                <thead>
                  <tr class="bg-surface-subtle border-b border-outline">
                    <th scope="col" class="px-lg py-md">Title</th>
                    <th scope="col" class="px-lg py-md">Author</th>
                    @if (activeStatus === 'PENDING') {
                      <th scope="col" class="px-lg py-md">Submitted</th>
                    }
                    <th scope="col" class="px-lg py-md">Action</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-outline">
                  @for (row of skeletonRows; track row) {
                    <tr class="h-16">
                      @for (cell of skeletonCells; track cell) {
                        @if (cell !== 2 || activeStatus === 'PENDING') {
                        <td class="px-lg py-md">
                          <span class="block h-4 rounded-sm bg-surface-subtle" [class.w-28]="cell === 0" [class.w-16]="cell !== 0"></span>
                        </td>
                        }
                      }
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          } @else if (listErrorMessage) {
            <p role="alert" class="min-h-40 p-xl flex items-center font-body text-body-sm text-on-verdict-wa-bg">{{ listErrorMessage }}</p>
          } @else if (problems.length === 0) {
            <p class="p-xl text-center font-body text-body-sm text-on-surface-muted">
              {{ i18n.pick('Aucun exercice dans l’onglet « ' + statusLabel(activeStatus) + ' ».', 'No ' + statusLabel(activeStatus).toLowerCase() + ' problems.') }}
            </p>
          } @else {
            <table class="w-full text-left border-collapse">
              <thead>
                <tr class="bg-surface-subtle border-b border-outline">
                  <th scope="col" class="px-lg py-md font-label text-label-sm text-on-surface-muted">{{ i18n.pick('Titre', 'Title') }}</th>
                  <th scope="col" class="px-lg py-md font-label text-label-sm text-on-surface-muted">{{ i18n.pick('Auteur', 'Author') }}</th>
                  @if (activeStatus === 'PENDING') {
                    <th scope="col" class="px-lg py-md font-label text-label-sm text-on-surface-muted">{{ i18n.pick('Soumis le', 'Submitted') }}</th>
                  }
                  <th scope="col" class="px-lg py-md text-right font-label text-label-sm text-on-surface-muted">Action</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-outline/70 ca-list-stagger">
                @for (p of problems; track p.id) {
                  <tr
                    class="transition-colors duration-state-change"
                    [ngClass]="selectedProblem?.id === p.id ? 'bg-primary-tint' : 'hover:bg-surface-subtle'"
                  >
                    <td class="px-lg py-md">
                      <div class="flex flex-col gap-xs">
                        <span class="font-title font-medium text-[15px] text-on-surface">{{ p.title }}</span>
                        <app-difficulty-badge [difficulty]="p.difficulty" />
                      </div>
                    </td>
                    <td class="px-lg py-md font-body text-[13px] text-on-surface-muted">{{ p.authorUsername }}</td>
                    @if (activeStatus === 'PENDING') {
                      <td class="px-lg py-md font-body text-body-sm text-on-surface-muted whitespace-nowrap">
                        @if (p.submittedAt) {
                          <div class="flex flex-col gap-xs">
                            <span>{{ p.submittedAt | date:'dd MMM yyyy' }}</span>
                            @if (waitingDays(p); as days) {
                              <span class="inline-flex items-center self-start px-sm py-xs rounded-sm border border-verdict-tle bg-verdict-tle-bg font-label text-label-sm text-on-verdict-tle-bg">
                                {{ i18n.isFr() ? 'En attente depuis ' + days + ' j' : 'Waiting ' + days + ' days' }}
                              </span>
                            }
                          </div>
                        } @else {
                          <span>—</span>
                        }
                      </td>
                    }
                    <td class="px-lg py-md text-right">
                      <button
                        type="button"
                        (click)="inspectProblem(p.id)"
                        [ngClass]="selectedProblem?.id === p.id ? 'ca-action-btn-primary' : 'ca-action-btn'"
                      >
                        <span>{{ i18n.pick('Examiner', 'Review') }}</span>
                        <span aria-hidden="true">→</span>
                      </button>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          }
        </div>

        <!-- Right Inspection Panel -->
        <div class="lg:col-span-6">
          @if (detailLoading) {
            <div aria-busy="true" class="min-h-40 rounded-md border border-outline bg-surface flex items-center justify-center px-xl text-center font-body text-body-sm text-on-surface-muted">
              Loading problem details...
            </div>
          } @else if (!selectedProblem) {
            <div class="min-h-40 rounded-md border border-outline bg-surface flex items-center justify-center px-xl text-center font-body text-body-sm text-on-surface-muted">
              {{ i18n.pick('Sélectionnez un exercice à gauche pour inspecter son énoncé et ses jeux de tests.', 'Select a problem on the left to inspect its statement and test cases.') }}
            </div>
          } @else {
            @for (sp of [selectedProblem]; track sp.id) {
            <div class="ca-card p-xl flex flex-col gap-lg ca-specimen-enter">
              <div class="flex flex-wrap items-start justify-between gap-md pb-md border-b border-outline">
                <div class="flex flex-col gap-xs">
                  <div class="flex flex-wrap items-center gap-sm">
                    <h2 class="font-title text-section-heading text-on-surface">{{ selectedProblem.title }}</h2>
                    <span class="inline-flex items-center px-sm py-xs rounded-sm border font-label text-label-sm" [ngClass]="statusClass(selectedProblem.status)">
                      {{ statusLabel(selectedProblem.status) }}
                    </span>
                  </div>
                  <div class="flex flex-wrap items-center gap-sm font-body text-body-sm text-on-surface-muted">
                    <app-difficulty-badge [difficulty]="selectedProblem.difficulty" [showPoints]="true" [points]="selectedProblem.points" />
                    <span>{{ i18n.pick('Auteur :', 'Author:') }} <code class="font-code text-code-sm text-on-surface">{{ selectedProblem.authorUsername }}</code></span>
                    <span aria-hidden="true">|</span>
                    <span class="font-code text-code-sm">{{ selectedProblem.timeLimitMs }} ms | {{ selectedProblem.memoryLimitMb }} MB</span>
                  </div>
                </div>

                <div class="flex flex-wrap items-center gap-sm">
                  @if (selectedProblem.status === 'PENDING') {
                    <button
                      type="button"
                      (click)="reject()"
                      [disabled]="acting"
                      class="inline-flex items-center justify-center px-lg py-sm rounded border border-verdict-wa bg-surface text-on-verdict-wa-bg hover:bg-verdict-wa-bg disabled:opacity-50 font-label text-label-md transition-colors"
                    >
                      {{ i18n.pick('Refuser', 'Reject') }}
                    </button>
                    <button
                      type="button"
                      (click)="publish(selectedProblem.id)"
                      [disabled]="acting"
                      class="inline-flex items-center justify-center px-lg py-sm rounded ca-btn-primary disabled:opacity-50 font-label text-label-md"
                    >
                      {{ i18n.pick('Publier', 'Publish') }}
                    </button>
                  } @else if (selectedProblem.status === 'PUBLISHED') {
                    <button
                      type="button"
                      (click)="retire(selectedProblem.id)"
                      [disabled]="acting"
                      class="inline-flex items-center justify-center px-lg py-sm rounded border border-outline bg-surface text-on-surface hover:bg-surface-subtle disabled:opacity-50 font-label text-label-md transition-colors"
                    >
                      {{ i18n.pick('Retirer', 'Retire') }}
                    </button>
                  }
                </div>
              </div>

              @if (selectedProblem.reviewComment) {
                <div class="rounded border border-verdict-wa bg-verdict-wa-bg px-lg py-md font-body text-body-sm text-on-verdict-wa-bg">
                  <strong class="font-label">{{ i18n.pick('Commentaire de révision précédent :', 'Previous review feedback:') }}</strong>
                  <p class="mt-xs whitespace-pre-line">{{ selectedProblem.reviewComment }}</p>
                </div>
              }

              @if (rejecting) {
                <form (ngSubmit)="confirmReject(selectedProblem.id)" class="rounded border border-outline bg-surface-subtle p-lg flex flex-col gap-md">
                  <label for="review-reason" class="font-label text-label-md text-on-surface">{{ i18n.pick('Motif des modifications demandées', 'Reason for requested changes') }}</label>
                  <textarea
                    id="review-reason"
                    name="reviewReason"
                    [(ngModel)]="rejectReason"
                    required
                    maxlength="500"
                    rows="3"
                    aria-describedby="review-reason-count"
                    class="w-full px-md py-sm rounded border border-outline bg-surface text-body-sm text-on-surface placeholder:text-on-surface-muted focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                  ></textarea>
                  <div class="flex flex-wrap items-center justify-between gap-md">
                    <span id="review-reason-count" class="font-body text-body-sm text-on-surface-muted tabular-nums">
                      {{ rejectReason.length }}/500
                    </span>
                    <div class="flex items-center gap-sm">
                      <button
                        type="button"
                        (click)="cancelReject()"
                        [disabled]="acting"
                        class="px-md py-xs rounded border border-outline bg-surface text-on-surface hover:bg-surface-subtle disabled:opacity-50 font-label text-label-sm"
                      >
                        {{ i18n.pick('Annuler', 'Cancel') }}
                      </button>
                      <button
                        type="submit"
                        [disabled]="acting || !rejectReason.trim()"
                        class="px-md py-xs rounded bg-primary text-on-primary hover:bg-primary-hover disabled:opacity-50 font-label text-label-sm"
                      >
                        {{ i18n.pick('Demander des corrections', 'Request changes') }}
                      </button>
                    </div>
                  </div>
                </form>
              }

              <app-markdown-view [content]="selectedProblem.statement" />

              <!-- Test Cases Table -->
              <div class="flex flex-col gap-md">
                <h3 class="font-title text-card-title text-on-surface">
                  {{ i18n.pick('Cas de test', 'Test cases') }} ({{ selectedProblem.testCases.length }})
                </h3>
                <div class="w-full overflow-x-auto rounded-md border border-outline bg-surface">
                  <table class="w-full text-left border-collapse table-fixed">
                    <thead>
                      <tr class="bg-surface-subtle border-b border-outline">
                        <th scope="col" class="px-md py-sm w-12 font-label text-label-sm text-on-surface-muted">#</th>
                        <th scope="col" class="px-md py-sm w-24 font-label text-label-sm text-on-surface-muted">Type</th>
                        <th scope="col" class="px-md py-sm font-label text-label-sm text-on-surface-muted">{{ i18n.pick('Entrée', 'Input') }}</th>
                        <th scope="col" class="px-md py-sm font-label text-label-sm text-on-surface-muted">{{ i18n.pick('Attendu', 'Expected') }}</th>
                      </tr>
                    </thead>
                    <tbody class="divide-y divide-outline">
                      @for (tc of selectedProblem.testCases; track $index) {
                        <tr>
                          <td class="px-md py-sm font-code text-code-sm text-on-surface-muted tabular-nums">{{ $index + 1 }}</td>
                          <td class="px-md py-sm">
                            @if (tc.visible) {
                              <span class="inline-flex items-center px-xs py-xs rounded-sm border border-primary bg-primary-tint text-on-primary-tint font-label text-label-sm">{{ i18n.pick('Exemple', 'Sample') }}</span>
                            } @else {
                              <span class="inline-flex items-center px-xs py-xs rounded-sm border border-outline bg-surface-subtle text-on-surface-muted font-label text-label-sm">{{ i18n.pick('Caché', 'Hidden') }}</span>
                            }
                          </td>
                          <td class="px-md py-sm font-code text-code-sm text-on-surface truncate">{{ tc.input || i18n.pick('(vide)', '(empty)') }}</td>
                          <td class="px-md py-sm font-code text-code-sm text-on-surface truncate">{{ tc.expectedOutput }}</td>
                        </tr>
                      }
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
            }
          }
        </div>

        @if (verdictEntries.length > 0) {
          <aside class="lg:col-span-6 rounded-md border border-outline bg-surface overflow-hidden">
            <div class="px-lg py-md bg-surface-subtle border-b border-outline">
              <h2 class="font-title text-card-title text-on-surface">{{ i18n.pick('Verdicts, dernières 24 h', 'Verdicts, last 24 h') }}</h2>
            </div>
            <ul class="divide-y divide-outline">
              @for (entry of verdictEntries; track entry.verdict) {
                <li class="px-lg py-sm flex items-center justify-between gap-sm">
                  <span class="font-body text-body-sm text-on-surface">{{ entry.label }}</span>
                  <span class="font-code text-code-sm text-on-surface tabular-nums">{{ entry.count }}</span>
                </li>
              }
            </ul>
          </aside>
        }
      </div>
    </main>
  `
})
export class AdminProblemValidationComponent implements OnInit {
  private readonly api = inject(ApiService);
  readonly i18n = inject(I18nService);
  private readonly toast = inject(ToastService);

  readonly tabs: { labelFr: string; labelEn: string; value: ProblemStatus }[] = [
    { labelFr: 'En attente', labelEn: 'Pending review', value: 'PENDING' },
    { labelFr: 'Publiés', labelEn: 'Published', value: 'PUBLISHED' },
    { labelFr: 'Retirés', labelEn: 'Retired', value: 'RETIRED' }
  ];

  activeStatus: ProblemStatus = 'PENDING';
  stats: AdminStats | null = null;
  statsLoading = true;
  statsError = '';
  readonly statCards = [0, 1, 2];
  problems: ProblemSummary[] = [];
  readonly skeletonRows = Array.from({ length: 5 }, (_, index) => index);
  readonly skeletonCells = Array.from({ length: 4 }, (_, index) => index);
  selectedProblem: CreatorProblemDetail | null = null;
  rejecting = false;
  rejectReason = '';

  loading = true;
  detailLoading = false;
  acting = false;
  feedbackMessage = '';
  errorMessage = '';
  listErrorMessage = '';

  ngOnInit() {
    this.loadList();
    this.api.getAdminStats().subscribe({
      next: (stats) => {
        this.stats = stats;
        this.statsLoading = false;
      },
      error: (err) => {
        this.statsLoading = false;
        this.statsError = err?.error?.message || 'Unable to load platform statistics.';
      }
    });
  }

  get verdictEntries(): { verdict: string; label: string; count: number }[] {
    const counts = this.stats?.verdictCountsLast24h;
    if (!counts) return [];
    const order = ['AC', 'WA', 'TLE', 'RE', 'CE', 'MLE', 'IE'];
    return order
      .filter((verdict) => counts[verdict] != null)
      .map((verdict) => ({
        verdict,
        label: this.verdictLabel(verdict),
        count: counts[verdict]
      }));
  }

  private verdictLabel(verdict: string): string {
    switch (verdict) {
      case 'AC': return this.i18n.pick('Accepté', 'Accepted');
      case 'WA': return this.i18n.pick('Mauvaise réponse', 'Wrong answer');
      case 'TLE': return this.i18n.pick('Temps dépassé', 'Time limit exceeded');
      case 'RE': return this.i18n.pick('Erreur d’exécution', 'Runtime error');
      case 'CE': return this.i18n.pick('Erreur de compilation', 'Compilation error');
      case 'MLE': return this.i18n.pick('Mémoire dépassée', 'Memory limit exceeded');
      case 'IE': return this.i18n.pick('Juge indisponible', 'Judge unavailable');
      default: return verdict;
    }
  }

  waitingDays(problem: ProblemSummary): number | null {
    if (problem.status !== 'PENDING' || !problem.submittedAt) return null;
    const submittedAt = new Date(problem.submittedAt).getTime();
    if (!Number.isFinite(submittedAt)) return null;
    const days = Math.floor((Date.now() - submittedAt) / 86_400_000);
    return days > 3 ? days : null;
  }

  selectTab(status: ProblemStatus) {
    this.activeStatus = status;
    this.selectedProblem = null;
    this.detailLoading = false;
    this.feedbackMessage = '';
    this.errorMessage = '';
    this.rejecting = false;
    this.rejectReason = '';
    this.loadList();
  }

  loadList() {
    this.loading = true;
    this.listErrorMessage = '';
    this.api.getAdminProblems(this.activeStatus).subscribe({
      next: (list) => {
        this.problems = list;
        this.loading = false;
        if (list.length > 0 && !this.selectedProblem) {
          this.inspectProblem(list[0].id);
        }
      },
      error: (err) => {
        this.loading = false;
        this.listErrorMessage = err?.error?.message || 'Unable to load problems.';
      }
    });
  }

  inspectProblem(id: number) {
    this.selectedProblem = null;
    this.detailLoading = true;
    this.errorMessage = '';
    this.rejecting = false;
    this.rejectReason = '';
    this.api.getAdminProblemDetail(id).subscribe({
      next: (detail) => {
        this.selectedProblem = detail;
        this.detailLoading = false;
      },
      error: (err) => {
        this.detailLoading = false;
        this.errorMessage = err?.error?.message || 'Unable to load problem detail.';
      }
    });
  }

  publish(id: number) {
    this.acting = true;
    this.rejecting = false;
    this.rejectReason = '';
    this.feedbackMessage = '';
    this.errorMessage = '';
    this.api.publishProblem(id).subscribe({
      next: (updated) => {
        this.acting = false;
        this.selectedProblem = updated;
        const msg = this.i18n.pick(
          `L’exercice « ${updated.title} » est désormais publié dans le catalogue.`,
          `Problem "${updated.title}" is now published.`
        );
        this.feedbackMessage = msg;
        this.toast.success(
          this.i18n.pick('Exercice publié !', 'Problem published!'),
          msg
        );
        this.loadList();
      },
      error: (err) => {
        this.acting = false;
        const msg = this.toast.extractApiError(err, 'Échec de la publication de l’exercice.', 'Failed to publish problem.');
        this.errorMessage = msg;
        this.toast.error(this.i18n.pick('Publication impossible', 'Publish failed'), msg);
      }
    });
  }

  reject() {
    this.rejecting = true;
    this.rejectReason = '';
    this.feedbackMessage = '';
    this.errorMessage = '';
  }

  cancelReject() {
    this.rejecting = false;
    this.rejectReason = '';
  }

  confirmReject(id: number) {
    const reason = this.rejectReason.trim();
    if (!reason || reason.length > 500) return;
    this.acting = true;
    this.feedbackMessage = '';
    this.errorMessage = '';
    this.api.rejectProblem(id, reason).subscribe({
      next: (updated) => {
        this.acting = false;
        this.rejecting = false;
        this.rejectReason = '';
        this.selectedProblem = updated;
        const msg = this.i18n.pick(
          `« ${updated.title} » renvoyé à l’auteur avec demande de modifications.`,
          `Problem "${updated.title}" returned with changes requested.`
        );
        this.feedbackMessage = msg;
        this.toast.warning(
          this.i18n.pick('Modifications demandées', 'Changes requested'),
          msg
        );
        this.loadList();
      },
      error: (err) => {
        this.acting = false;
        const msg = this.toast.extractApiError(err, 'Impossible de refuser cet exercice.', 'Failed to reject problem.');
        this.errorMessage = msg;
        this.toast.error(this.i18n.pick('Erreur', 'Reject failed'), msg);
      }
    });
  }

  retire(id: number) {
    this.acting = true;
    this.feedbackMessage = '';
    this.errorMessage = '';
    this.api.retireProblem(id).subscribe({
      next: (updated) => {
        this.acting = false;
        this.selectedProblem = updated;
        const msg = this.i18n.pick(
          `L’exercice « ${updated.title} » a été retiré du catalogue.`,
          `Problem "${updated.title}" retired from catalog.`
        );
        this.feedbackMessage = msg;
        this.toast.info(
          this.i18n.pick('Exercice retiré', 'Problem retired'),
          msg
        );
        this.loadList();
      },
      error: (err) => {
        this.acting = false;
        const msg = this.toast.extractApiError(err, 'Impossible de retirer cet exercice.', 'Failed to retire problem.');
        this.errorMessage = msg;
        this.toast.error(this.i18n.pick('Erreur', 'Retire failed'), msg);
      }
    });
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

  statusLabel(status: ProblemStatus): string {
    switch (status) {
      case 'PENDING': return this.i18n.pick('En attente', 'Pending review');
      case 'PUBLISHED': return this.i18n.pick('Publié', 'Published');
      case 'RETIRED': return this.i18n.pick('Retiré', 'Retired');
      case 'DRAFT': return this.i18n.pick('Brouillon', 'Draft');
      case 'CHANGES_REQUESTED': return this.i18n.pick('Modifications demandées', 'Changes requested');
    }
  }
}
