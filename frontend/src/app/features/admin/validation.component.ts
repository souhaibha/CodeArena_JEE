import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../core/api.service';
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
            <span>Administration · Quality Gate</span>
          </div>
          <h1 class="font-title font-semibold text-[32px] sm:text-[38px] leading-[1.08] tracking-[-0.035em] text-on-surface">
            Review <span class="font-editorial font-normal text-[38px] sm:text-[44px]">Queue.</span>
          </h1>
        </div>
        <span class="font-body text-body-sm text-on-surface-muted">
          Problems are never deleted. Published problems can only be retired.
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
          <div class="min-h-24 ca-card ca-card-interactive border-l-4 border-l-amber-400 px-xl py-lg flex flex-col justify-center gap-xs">
            <span class="font-label text-label-sm text-on-surface-muted">Pending review</span>
            <span class="font-title font-extrabold text-[30px] text-on-verdict-tle-bg tabular-nums">{{ stats.pending }}</span>
          </div>
          <div class="min-h-24 ca-card ca-card-interactive border-l-4 border-l-primary px-xl py-lg flex flex-col justify-center gap-xs">
            <span class="font-label text-label-sm text-on-surface-muted">Users</span>
            <span class="font-title font-extrabold text-[30px] text-on-surface tabular-nums">{{ stats.users }}</span>
            <span class="font-body text-label-sm text-on-surface-muted">{{ stats.bannedUsers }} banned</span>
          </div>
          <div class="min-h-24 ca-card ca-card-interactive border-l-4 border-l-indigo-500 px-xl py-lg flex flex-col justify-center gap-xs">
            <span class="font-label text-label-sm text-on-surface-muted">Submissions, last 24 h</span>
            <span class="font-title font-extrabold text-[30px] text-on-surface tabular-nums">{{ stats.submissionsLast24h }}</span>
          </div>
        </section>
      } @else if (statsError) {
        <div role="alert" class="rounded-md border border-verdict-wa bg-verdict-wa-bg px-lg py-md font-body text-body-sm text-on-verdict-wa-bg">
          {{ statsError }}
        </div>
      }

      <!-- Tabs: Pending review | Published | Retired -->
      <div role="tablist" aria-label="Review queue status" class="border-b border-outline flex items-center gap-xl">
        @for (tab of tabs; track tab.value) {
          <button
            type="button"
            role="tab"
            (click)="selectTab(tab.value)"
            [attr.aria-selected]="activeStatus === tab.value"
            [ngClass]="activeStatus === tab.value ? 'border-primary text-primary' : 'border-transparent text-on-surface-muted hover:text-on-surface'"
            class="pb-md border-b-2 font-label text-label-md transition-colors duration-state-change"
          >
            {{ tab.label }}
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
              No {{ statusLabel(activeStatus).toLowerCase() }} problems.
            </p>
          } @else {
            <table class="w-full text-left border-collapse">
              <thead>
                <tr class="bg-surface-subtle border-b border-outline">
                  <th scope="col" class="px-lg py-md font-label text-label-sm text-on-surface-muted">Title</th>
                  <th scope="col" class="px-lg py-md font-label text-label-sm text-on-surface-muted">Author</th>
                  @if (activeStatus === 'PENDING') {
                    <th scope="col" class="px-lg py-md font-label text-label-sm text-on-surface-muted">Submitted</th>
                  }
                  <th scope="col" class="px-lg py-md text-right font-label text-label-sm text-on-surface-muted">Action</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-outline">
                @for (p of problems; track p.id) {
                  <tr
                    class="transition-colors duration-state-change"
                    [ngClass]="selectedProblem?.id === p.id ? 'bg-primary-tint' : 'hover:bg-surface-subtle'"
                  >
                    <td class="px-lg py-md">
                      <div class="flex flex-col gap-xs">
                        <span class="font-label text-label-md text-on-surface">{{ p.title }}</span>
                        <app-difficulty-badge [difficulty]="p.difficulty" />
                      </div>
                    </td>
                    <td class="px-lg py-md font-code text-code-sm text-on-surface-muted">{{ p.authorUsername }}</td>
                    @if (activeStatus === 'PENDING') {
                      <td class="px-lg py-md font-body text-body-sm text-on-surface-muted whitespace-nowrap">
                        @if (p.submittedAt) {
                          <div class="flex flex-col gap-xs">
                            <span>{{ p.submittedAt | date:'dd MMM yyyy' }}</span>
                            @if (waitingDays(p); as days) {
                              <span class="inline-flex items-center self-start px-sm py-xs rounded-sm border border-verdict-tle bg-verdict-tle-bg font-label text-label-sm text-on-verdict-tle-bg">
                                Waiting {{ days }} days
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
                        class="inline-flex items-center justify-center px-md py-xs rounded bg-primary text-on-primary hover:bg-primary-hover font-label text-label-sm transition-colors"
                      >
                        Review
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
              Select a problem on the left to inspect its statement and test cases.
            </div>
          } @else {
            <div class="ca-card p-xl flex flex-col gap-lg ca-animate-scale">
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
                    <span>Author: <code class="font-code text-code-sm text-on-surface">{{ selectedProblem.authorUsername }}</code></span>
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
                      Reject
                    </button>
                    <button
                      type="button"
                      (click)="publish(selectedProblem.id)"
                      [disabled]="acting"
                      class="inline-flex items-center justify-center px-lg py-sm rounded ca-btn-primary disabled:opacity-50 font-label text-label-md"
                    >
                      Publish
                    </button>
                  } @else if (selectedProblem.status === 'PUBLISHED') {
                    <button
                      type="button"
                      (click)="retire(selectedProblem.id)"
                      [disabled]="acting"
                      class="inline-flex items-center justify-center px-lg py-sm rounded border border-outline bg-surface text-on-surface hover:bg-surface-subtle disabled:opacity-50 font-label text-label-md transition-colors"
                    >
                      Retire
                    </button>
                  }
                </div>
              </div>

              @if (selectedProblem.reviewComment) {
                <div class="rounded border border-verdict-wa bg-verdict-wa-bg px-lg py-md font-body text-body-sm text-on-verdict-wa-bg">
                  <strong class="font-label">Previous review feedback:</strong>
                  <p class="mt-xs whitespace-pre-line">{{ selectedProblem.reviewComment }}</p>
                </div>
              }

              @if (rejecting) {
                <form (ngSubmit)="confirmReject(selectedProblem.id)" class="rounded border border-outline bg-surface-subtle p-lg flex flex-col gap-md">
                  <label for="review-reason" class="font-label text-label-md text-on-surface">Reason for requested changes</label>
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
                        Cancel
                      </button>
                      <button
                        type="submit"
                        [disabled]="acting || !rejectReason.trim()"
                        class="px-md py-xs rounded bg-primary text-on-primary hover:bg-primary-hover disabled:opacity-50 font-label text-label-sm"
                      >
                        Request changes
                      </button>
                    </div>
                  </div>
                </form>
              }

              <app-markdown-view [content]="selectedProblem.statement" />

              <!-- Test Cases Table -->
              <div class="flex flex-col gap-md">
                <h3 class="font-title text-card-title text-on-surface">
                  Test cases ({{ selectedProblem.testCases.length }})
                </h3>
                <div class="w-full overflow-x-auto rounded-md border border-outline bg-surface">
                  <table class="w-full text-left border-collapse table-fixed">
                    <thead>
                      <tr class="bg-surface-subtle border-b border-outline">
                        <th scope="col" class="px-md py-sm w-12 font-label text-label-sm text-on-surface-muted">#</th>
                        <th scope="col" class="px-md py-sm w-24 font-label text-label-sm text-on-surface-muted">Type</th>
                        <th scope="col" class="px-md py-sm font-label text-label-sm text-on-surface-muted">Input</th>
                        <th scope="col" class="px-md py-sm font-label text-label-sm text-on-surface-muted">Expected</th>
                      </tr>
                    </thead>
                    <tbody class="divide-y divide-outline">
                      @for (tc of selectedProblem.testCases; track $index) {
                        <tr>
                          <td class="px-md py-sm font-code text-code-sm text-on-surface-muted tabular-nums">{{ $index + 1 }}</td>
                          <td class="px-md py-sm">
                            @if (tc.visible) {
                              <span class="inline-flex items-center px-xs py-xs rounded-sm border border-primary bg-primary-tint text-on-primary-tint font-label text-label-sm">Sample</span>
                            } @else {
                              <span class="inline-flex items-center px-xs py-xs rounded-sm border border-outline bg-surface-subtle text-on-surface-muted font-label text-label-sm">Hidden</span>
                            }
                          </td>
                          <td class="px-md py-sm font-code text-code-sm text-on-surface truncate">{{ tc.input || '(empty)' }}</td>
                          <td class="px-md py-sm font-code text-code-sm text-on-surface truncate">{{ tc.expectedOutput }}</td>
                        </tr>
                      }
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          }
        </div>

        @if (verdictEntries.length > 0) {
          <aside class="lg:col-span-6 rounded-md border border-outline bg-surface overflow-hidden">
            <div class="px-lg py-md bg-surface-subtle border-b border-outline">
              <h2 class="font-title text-card-title text-on-surface">Verdicts, last 24 h</h2>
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

  readonly tabs: { label: string; value: ProblemStatus }[] = [
    { label: 'Pending review', value: 'PENDING' },
    { label: 'Published', value: 'PUBLISHED' },
    { label: 'Retired', value: 'RETIRED' }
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
      case 'AC': return 'Accepted';
      case 'WA': return 'Wrong answer';
      case 'TLE': return 'Time limit exceeded';
      case 'RE': return 'Runtime error';
      case 'CE': return 'Compilation error';
      case 'MLE': return 'Memory limit exceeded';
      case 'IE': return 'Judge unavailable';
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
        this.feedbackMessage = `Problem "${updated.title}" is now published.`;
        this.loadList();
      },
      error: (err) => {
        this.acting = false;
        this.errorMessage = err?.error?.message || 'Failed to publish problem.';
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
        this.feedbackMessage = `Problem "${updated.title}" returned with changes requested.`;
        this.loadList();
      },
      error: (err) => {
        this.acting = false;
        this.errorMessage = err?.error?.message || 'Failed to reject problem.';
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
        this.feedbackMessage = `Problem "${updated.title}" retired from catalog.`;
        this.loadList();
      },
      error: (err) => {
        this.acting = false;
        this.errorMessage = err?.error?.message || 'Failed to retire problem.';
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
      case 'PENDING': return 'Pending review';
      case 'PUBLISHED': return 'Published';
      case 'RETIRED': return 'Retired';
      case 'DRAFT': return 'Draft';
      case 'CHANGES_REQUESTED': return 'Changes requested';
    }
  }
}
