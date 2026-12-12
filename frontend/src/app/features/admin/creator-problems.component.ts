import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { CreatorStats, ProblemStatus, ProblemSummary } from '../../core/models';
import { DifficultyBadgeComponent } from '../../shared/difficulty-badge.component';

@Component({
  selector: 'app-creator-problems',
  standalone: true,
  imports: [CommonModule, RouterLink, DifficultyBadgeComponent],
  template: `
    <main class="w-full max-w-[1360px] mx-auto px-page-x py-2xl flex flex-col gap-xl">
      <!-- Page Header -->
      <div class="flex flex-wrap items-center justify-between gap-lg">
        <h1 class="font-title text-page-title text-on-surface">My problems</h1>
        <a
          routerLink="/creator/problems/new"
          class="inline-flex items-center justify-center px-lg py-sm rounded bg-primary text-on-primary hover:bg-primary-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary transition-colors duration-state-change font-label text-label-md"
        >
          New problem
        </a>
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
        <section aria-label="Problem statistics" class="grid grid-cols-1 sm:grid-cols-3 gap-lg">
          <div class="min-h-24 rounded border border-outline bg-surface px-xl py-lg flex flex-col justify-center gap-xs">
            <span class="font-body text-body-sm text-on-surface-muted">Total submissions</span>
            <span class="font-code text-page-title text-on-surface tabular-nums">{{ stats.totalSubmissions }}</span>
          </div>
          @if (stats.averageAcceptance != null) {
            <div class="min-h-24 rounded border border-outline bg-surface px-xl py-lg flex flex-col justify-center gap-xs">
              <span class="font-body text-body-sm text-on-surface-muted">Average acceptance</span>
              <span class="font-code text-page-title text-on-surface tabular-nums">{{ stats.averageAcceptance | number:'1.0-1' }}%</span>
            </div>
          }
          <div class="min-h-24 rounded border border-verdict-wa bg-surface px-xl py-lg flex flex-col justify-center gap-xs">
            <div class="flex items-center justify-between gap-sm">
              <span class="font-body text-body-sm text-on-surface-muted">Needs changes</span>
              <button type="button" (click)="activeFilter = 'DRAFT'" class="font-label text-label-sm text-on-verdict-wa-bg hover:underline">View</button>
            </div>
            <span class="font-code text-page-title text-on-verdict-wa-bg tabular-nums">{{ stats.changesRequested }}</span>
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
            {{ tab.label }}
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
            {{ activeFilter === 'ALL' ? 'No problems yet' : 'No problems in this category' }}
          </h2>
          <p class="font-body text-body-sm text-on-surface-muted">Create a problem draft to get started.</p>
          <a
            routerLink="/creator/problems/new"
            class="inline-flex items-center justify-center px-lg py-sm rounded bg-primary text-on-primary hover:bg-primary-hover font-label text-label-md"
          >
            Create a problem
          </a>
        </div>
      } @else {
        <!-- Problems Table -->
        <div class="w-full overflow-x-auto rounded-md border border-outline bg-surface">
          <table class="w-full text-left border-collapse">
            <thead>
              <tr class="bg-surface-subtle border-b border-outline">
                <th scope="col" class="px-lg py-md font-label text-label-sm text-on-surface-muted">Title</th>
                <th scope="col" class="px-lg py-md w-28 font-label text-label-sm text-on-surface-muted">Difficulty</th>
                <th scope="col" class="px-lg py-md w-36 font-label text-label-sm text-on-surface-muted">Status</th>
                <th scope="col" class="px-lg py-md w-40 font-label text-label-sm text-on-surface-muted hidden md:table-cell">Limits</th>
                <th scope="col" class="px-lg py-md w-32 text-right font-label text-label-sm text-on-surface-muted">Submissions</th>
                <th scope="col" class="px-lg py-md w-32 text-right font-label text-label-sm text-on-surface-muted">Acceptance</th>
                <th scope="col" class="px-lg py-md w-36 text-right font-label text-label-sm text-on-surface-muted hidden sm:table-cell">Created</th>
                <th scope="col" class="px-lg py-md w-48 text-right font-label text-label-sm text-on-surface-muted">Actions</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-outline">
              @for (p of filteredProblems; track p.id) {
                <tr class="hover:bg-surface-subtle transition-colors duration-state-change">
                  <td class="px-lg py-md">
                    <a [routerLink]="['/creator/problems', p.id, 'edit']" class="font-label text-label-md text-primary hover:underline">
                      {{ p.title }}
                    </a>
                    @if (p.status === 'CHANGES_REQUESTED' && p.reviewComment) {
                      <details class="mt-xs max-w-sm font-body text-body-sm text-on-surface-muted">
                        <summary class="cursor-pointer font-label text-label-sm text-primary">Admin feedback</summary>
                        <p class="mt-xs whitespace-pre-line">{{ p.reviewComment }}</p>
                      </details>
                    }
                  </td>
                  <td class="px-lg py-md">
                    <app-difficulty-badge [difficulty]="p.difficulty" />
                  </td>
                  <td class="px-lg py-md">
                    <div class="flex flex-wrap items-center gap-xs">
                      <span
                        class="inline-flex items-center px-sm py-xs rounded-sm border font-label text-label-sm"
                        [ngClass]="statusClass(p.status)"
                      >
                        {{ statusLabel(p.status) }}
                      </span>
                      @if (p.status === 'CHANGES_REQUESTED') {
                        <span class="inline-flex items-center px-sm py-xs rounded-sm border border-verdict-wa bg-verdict-wa-bg font-label text-label-sm text-on-verdict-wa-bg">
                          Changes requested
                        </span>
                      }
                    </div>
                  </td>
                  <td class="px-lg py-md font-code text-code-sm text-on-surface-muted tabular-nums hidden md:table-cell">
                    {{ p.timeLimitMs }} ms | {{ p.memoryLimitMb }} MB
                  </td>
                  <td class="px-lg py-md text-right font-code text-code-sm text-on-surface-muted tabular-nums">
                    @if (p.status === 'PUBLISHED' && p.submissionCount != null) {
                      {{ p.submissionCount }}
                    } @else {
                      —
                    }
                  </td>
                  <td class="px-lg py-md text-right font-code text-code-sm text-on-surface-muted tabular-nums">
                    @if (p.status === 'PUBLISHED' && p.acceptanceRate != null) {
                      {{ p.acceptanceRate | number:'1.0-1' }}%
                    } @else {
                      —
                    }
                  </td>
                  <td class="px-lg py-md text-right font-body text-body-sm text-on-surface-muted hidden sm:table-cell">
                    {{ p.createdAt | date:'dd MMM yyyy' }}
                  </td>
                  <td class="px-lg py-md text-right">
                    <div class="inline-flex items-center gap-sm">
                      <a
                        [routerLink]="['/creator/problems', p.id, 'edit']"
                        class="inline-flex items-center justify-center px-md py-xs rounded border border-outline bg-surface text-on-surface hover:bg-surface-subtle font-label text-label-sm"
                      >
                        Edit
                      </a>
                      @if (p.status === 'DRAFT' || p.status === 'CHANGES_REQUESTED' || p.status === 'RETIRED') {
                        <button
                          type="button"
                          (click)="submitForReview(p)"
                          class="inline-flex items-center justify-center px-md py-xs rounded bg-primary text-on-primary hover:bg-primary-hover font-label text-label-sm"
                        >
                          Submit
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
    </main>
  `
})
export class CreatorProblemsComponent implements OnInit {
  private readonly api = inject(ApiService);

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

  readonly tabs: { label: string; value: 'ALL' | ProblemStatus }[] = [
    { label: 'All', value: 'ALL' },
    { label: 'Draft', value: 'DRAFT' },
    { label: 'Pending review', value: 'PENDING' },
    { label: 'Published', value: 'PUBLISHED' },
    { label: 'Retired', value: 'RETIRED' }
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

  loadProblems() {
    this.loading = true;
    this.errorMessage = '';
    this.loadErrorMessage = '';
    this.api.getCreatorProblems().subscribe({
      next: (list) => {
        this.problems = list;
        this.loading = false;
      },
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
        this.feedbackMessage = `Problem "${p.title}" submitted for admin review.`;
        this.loadProblems();
      },
      error: (err) => {
        this.errorMessage = err?.error?.message || 'Failed to submit problem for review.';
      }
    });
  }

  statusLabel(status: ProblemStatus): string {
    switch (status) {
      case 'DRAFT': return 'Draft';
      case 'CHANGES_REQUESTED': return 'Draft';
      case 'PENDING': return 'Pending review';
      case 'PUBLISHED': return 'Published';
      case 'RETIRED': return 'Retired';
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
