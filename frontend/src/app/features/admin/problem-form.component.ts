import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import {
  CreatorProblemDetail,
  Difficulty,
  ProblemStatus,
  ProblemSummary,
  TestCaseDto
} from '../../core/models';

@Component({
  selector: 'app-problem-form',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <main class="w-full max-w-[1360px] mx-auto px-page-x py-2xl flex flex-col gap-xl">
      <!-- Breadcrumb + Status Badge -->
      <div class="flex flex-wrap items-center justify-between gap-md pb-lg border-b border-outline">
        <div class="flex items-center gap-md">
          <nav aria-label="Breadcrumb" class="flex items-center gap-sm font-body text-body-md text-on-surface-muted">
            <a routerLink="/creator/problems" class="ca-action-btn !h-7">
              <span aria-hidden="true">←</span>
              <span>My problems</span>
            </a>
            <span aria-hidden="true">/</span>
            <span class="font-title text-section-heading text-on-surface">
              {{ editId ? 'Edit: ' + (title || 'Problem #' + editId) : 'New problem' }}
            </span>
          </nav>
          @if (currentStatus) {
            <span
              class="inline-flex items-center px-sm py-xs rounded-sm border font-label text-label-sm"
              [ngClass]="statusClass(currentStatus)"
            >
              {{ statusLabel(currentStatus) }}
            </span>
          }
        </div>

        @if (editId) {
          <a
            routerLink="/creator/problems/new"
            class="inline-flex items-center justify-center px-md py-xs rounded border border-outline bg-surface text-on-surface hover:bg-surface-subtle font-label text-label-sm"
          >
            + New problem
          </a>
        }
      </div>

      @if (successMessage) {
        <div class="rounded border border-verdict-accepted bg-verdict-accepted-bg px-lg py-md font-body text-body-sm text-on-verdict-accepted-bg">
          {{ successMessage }}
        </div>
      }
      @if (errorMessage) {
        <div role="alert" class="rounded-md border border-verdict-wa bg-verdict-wa-bg px-lg py-md font-body text-body-sm text-on-verdict-wa-bg">
          {{ errorMessage }}
        </div>
      }

      <!-- Two-Column Layout -->
      @if (problemLoading) {
        <div aria-busy="true" class="min-h-96 rounded-md border border-outline bg-surface flex items-center justify-center px-xl text-center font-body text-body-sm text-on-surface-muted">
          Loading problem draft...
        </div>
      } @else if (!problemLoadFailed) {
      <div class="flex flex-col lg:flex-row items-start gap-2xl">
        <!-- Left (Wide) Form Sections -->
        <div class="flex-1 min-w-0 w-full flex flex-col gap-2xl">
          <!-- 1 General -->
          <section aria-labelledby="section-general" class="flex flex-col gap-lg">
            <h2 id="section-general" class="font-title text-card-title text-on-surface pb-sm border-b border-outline">
              General
            </h2>

            <label class="flex flex-col gap-xs">
              <span class="font-label text-label-md text-on-surface">Title</span>
              <input
                type="text"
                [(ngModel)]="title"
                placeholder="e.g. Matrix Transpose"
                class="w-full px-md py-sm rounded border border-outline bg-surface text-body-md text-on-surface placeholder:text-on-surface-muted focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
              />
            </label>

            <div class="flex flex-col gap-xs">
              <span class="font-label text-label-md text-on-surface">Difficulty</span>
              <div class="flex flex-wrap items-center gap-md">
                <div role="radiogroup" aria-label="Difficulty" class="inline-flex rounded border border-outline bg-surface-subtle p-xs gap-xs">
                  <button
                    type="button"
                    (click)="difficulty = 'EASY'"
                    [ngClass]="difficulty === 'EASY' ? 'border border-outline bg-surface text-on-surface' : 'text-on-surface-muted hover:text-on-surface'"
                    class="px-md py-xs rounded-sm font-label text-label-sm transition-colors"
                  >
                    Easy
                  </button>
                  <button
                    type="button"
                    (click)="difficulty = 'MEDIUM'"
                    [ngClass]="difficulty === 'MEDIUM' ? 'border border-outline bg-surface text-on-surface' : 'text-on-surface-muted hover:text-on-surface'"
                    class="px-md py-xs rounded-sm font-label text-label-sm transition-colors"
                  >
                    Medium
                  </button>
                  <button
                    type="button"
                    (click)="difficulty = 'HARD'"
                    [ngClass]="difficulty === 'HARD' ? 'border border-outline bg-surface text-on-surface' : 'text-on-surface-muted hover:text-on-surface'"
                    class="px-md py-xs rounded-sm font-label text-label-sm transition-colors"
                  >
                    Hard
                  </button>
                </div>
                <span class="font-code text-code-sm text-on-surface-muted tabular-nums">
                  {{ difficulty === 'EASY' ? '1 point' : difficulty === 'MEDIUM' ? '2 points' : '3 points' }}
                </span>
              </div>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-3 gap-md">
              <label class="flex flex-col gap-xs">
                <span class="font-label text-label-md text-on-surface">Tags (comma-separated)</span>
                <input
                  type="text"
                  [(ngModel)]="tagsInput"
                  placeholder="Arrays, Math"
                  class="w-full px-md py-sm rounded border border-outline bg-surface text-body-sm text-on-surface placeholder:text-on-surface-muted focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                />
              </label>
              <label class="flex flex-col gap-xs">
                <span class="font-label text-label-md text-on-surface">Time limit (ms)</span>
                <input
                  type="number"
                  [(ngModel)]="timeLimitMs"
                  min="100"
                  max="10000"
                  class="w-full px-md py-sm rounded border border-outline bg-surface font-code text-code-sm text-on-surface focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                />
              </label>
              <label class="flex flex-col gap-xs">
                <span class="font-label text-label-md text-on-surface">Memory limit (MB)</span>
                <input
                  type="number"
                  [(ngModel)]="memoryLimitMb"
                  min="16"
                  max="1024"
                  class="w-full px-md py-sm rounded border border-outline bg-surface font-code text-code-sm text-on-surface focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                />
              </label>
            </div>
          </section>

          <!-- 2 Statement -->
          <section aria-labelledby="section-statement" class="flex flex-col gap-lg">
            <h2 id="section-statement" class="font-title text-card-title text-on-surface pb-sm border-b border-outline">
              Problem statement
            </h2>

            <div class="rounded-md border border-outline bg-surface overflow-hidden">
              <div class="px-md py-sm border-b border-outline bg-surface-subtle flex items-center justify-between">
                <div role="tablist" aria-label="Statement editor mode" class="inline-flex rounded border border-outline bg-surface p-xs gap-xs">
                  <button
                    type="button"
                    (click)="statementMode = 'write'"
                    [ngClass]="statementMode === 'write' ? 'bg-primary-tint text-primary' : 'text-on-surface-muted hover:text-on-surface'"
                    class="px-md py-xs rounded-sm font-label text-label-sm"
                  >
                    Write
                  </button>
                  <button
                    type="button"
                    (click)="statementMode = 'preview'"
                    [ngClass]="statementMode === 'preview' ? 'bg-primary-tint text-primary' : 'text-on-surface-muted hover:text-on-surface'"
                    class="px-md py-xs rounded-sm font-label text-label-sm"
                  >
                    Preview
                  </button>
                </div>
              </div>

              @if (statementMode === 'write') {
                <textarea
                  [(ngModel)]="statement"
                  aria-label="Problem statement"
                  rows="10"
                  placeholder="Describe the problem statement, input format, output format, and constraints..."
                  class="w-full p-lg border-0 bg-surface font-code text-code-sm text-on-surface focus:ring-0 focus:outline-none"
                ></textarea>
              } @else {
                <div class="p-lg font-body text-body-md text-on-surface whitespace-pre-line min-h-[220px]">
                  {{ statement || 'Nothing to preview yet.' }}
                </div>
              }
            </div>
          </section>

          <!-- 3 Test Cases -->
          <section aria-labelledby="section-tests" class="flex flex-col gap-lg">
            <div class="flex items-center justify-between pb-sm border-b border-outline">
              <h2 id="section-tests" class="font-title text-card-title text-on-surface">
                Test cases ({{ testCases.length }})
              </h2>
              <button
                type="button"
                (click)="addTestCaseRow()"
                class="inline-flex items-center justify-center px-md py-xs rounded border border-outline bg-surface text-on-surface hover:bg-surface-subtle font-label text-label-sm"
              >
                + Add test case
              </button>
            </div>

            <div class="flex flex-col gap-md">
              @for (tc of testCases; track $index) {
                <div class="rounded-md border border-outline bg-surface p-lg flex flex-col gap-md">
                  <div class="flex items-center justify-between">
                    <div class="flex items-center gap-md">
                      <span class="font-code text-code-sm text-on-surface-muted tabular-nums">#{{ $index + 1 }}</span>
                      <label class="inline-flex items-center gap-xs cursor-pointer">
                        <input
                          type="checkbox"
                          [(ngModel)]="tc.visible"
                          class="rounded-sm border-outline-strong text-primary focus:ring-primary"
                        />
                        <span class="font-label text-label-sm text-on-surface">
                          {{ tc.visible ? 'Visible sample' : 'Hidden test' }}
                        </span>
                      </label>
                    </div>

                    @if (testCases.length > 1) {
                      <button
                        type="button"
                        (click)="removeTestCaseRow($index)"
                        class="ca-action-btn-danger !h-7"
                      >
                        Remove
                      </button>
                    }
                  </div>

                  <div class="grid grid-cols-1 md:grid-cols-2 gap-md">
                    <label class="flex flex-col gap-xs">
                      <span class="font-label text-label-sm text-on-surface-muted">Input (stdin)</span>
                      <textarea
                        [(ngModel)]="tc.input"
                        rows="3"
                        class="w-full p-sm rounded border border-outline bg-surface-subtle font-code text-code-sm text-on-surface focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                      ></textarea>
                    </label>
                    <label class="flex flex-col gap-xs">
                      <span class="font-label text-label-sm text-on-surface-muted">Expected output (stdout)</span>
                      <textarea
                        [(ngModel)]="tc.expectedOutput"
                        rows="3"
                        class="w-full p-sm rounded border border-outline bg-surface-subtle font-code text-code-sm text-on-surface focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                      ></textarea>
                    </label>
                  </div>
                </div>
              }
            </div>
          </section>

          <!-- Action Bar -->
          <div class="flex flex-wrap items-center justify-between gap-md pt-lg border-t border-outline">
            <div>
              @if (editId && !hasSubmissions) {
                <button
                  type="button"
                  (click)="deleteDraft()"
                  [disabled]="saving"
                  class="inline-flex items-center justify-center px-lg py-sm rounded border border-verdict-wa bg-surface text-on-verdict-wa-bg hover:bg-verdict-wa-bg disabled:opacity-50 font-label text-label-md transition-colors"
                >
                  Delete draft
                </button>
              }
            </div>

            <div class="flex flex-wrap items-center gap-md">
              <button
                type="button"
                (click)="saveProblem(false)"
                [disabled]="saving"
                class="inline-flex items-center justify-center px-lg py-sm rounded border border-outline bg-surface text-on-surface hover:bg-surface-subtle hover:border-outline-strong disabled:opacity-50 font-label text-label-md transition-colors"
              >
                {{ saving ? 'Saving...' : 'Save draft' }}
              </button>

              @if (!currentStatus || currentStatus === 'DRAFT' || currentStatus === 'CHANGES_REQUESTED' || currentStatus === 'RETIRED') {
                <button
                  type="button"
                  (click)="saveProblem(true)"
                  [disabled]="saving"
                  class="inline-flex items-center justify-center px-lg py-sm rounded bg-primary text-on-primary hover:bg-primary-hover disabled:opacity-50 font-label text-label-md transition-colors"
                >
                  Save & submit for review
                </button>
              }
            </div>
          </div>
        </div>

        <!-- Right Sidebar: My Problems quick list -->
        <aside class="w-full lg:w-[280px] lg:shrink-0">
          <div class="min-h-40 rounded-md border border-outline bg-surface p-xl flex flex-col gap-md">
            <h2 class="font-title text-card-title text-on-surface">
              My problems
              @if (!myProblemsLoading && !myProblemsError) {
                <span class="font-code text-code-sm text-on-surface-muted">({{ myProblems.length }})</span>
              }
            </h2>
            @if (myProblemsLoading) {
              <p aria-live="polite" class="font-body text-body-sm text-on-surface-muted">Loading your problems...</p>
            } @else if (myProblemsError) {
              <p role="alert" class="font-body text-body-sm text-on-verdict-wa-bg">{{ myProblemsError }}</p>
            } @else if (myProblems.length === 0) {
              <p class="font-body text-body-sm text-on-surface-muted">No problems created yet.</p>
            } @else {
              <div class="flex flex-col divide-y divide-outline max-h-[480px] overflow-y-auto">
                @for (p of myProblems; track p.id) {
                  <a
                    [routerLink]="['/creator/problems', p.id, 'edit']"
                    [ngClass]="editId === p.id ? 'text-primary font-semibold' : 'text-on-surface hover:text-primary'"
                    class="py-sm flex items-center justify-between gap-sm font-body text-body-sm transition-colors"
                  >
                    <span class="truncate">{{ p.title }}</span>
                    <span class="font-label text-label-sm text-on-surface-muted shrink-0">{{ statusLabel(p.status) }}</span>
                  </a>
                }
              </div>
            }
          </div>
        </aside>
      </div>
      }
    </main>
  `
})
export class ProblemFormComponent implements OnInit {
  private readonly api = inject(ApiService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  myProblems: ProblemSummary[] = [];
  myProblemsLoading = true;
  myProblemsError = '';
  editId: number | null = null;
  problemLoading = false;
  problemLoadFailed = false;
  currentStatus: ProblemStatus | null = null;
  hasSubmissions = false;
  statementMode: 'write' | 'preview' = 'write';

  title = '';
  difficulty: Difficulty = 'EASY';
  timeLimitMs = 2000;
  memoryLimitMb = 256;
  tagsInput = '';
  statement = '';
  testCases: TestCaseDto[] = [
    { input: '', expectedOutput: '', visible: true },
    { input: '', expectedOutput: '', visible: false }
  ];

  saving = false;
  successMessage = '';
  errorMessage = '';

  ngOnInit() {
    this.loadMyProblems();
    this.route.paramMap.subscribe((params) => {
      const idParam = params.get('id');
      this.successMessage = '';
      this.errorMessage = '';
      if (idParam && !Number.isNaN(Number(idParam))) {
        this.editId = Number(idParam);
        this.currentStatus = null;
        this.problemLoading = true;
        this.problemLoadFailed = false;
        this.loadProblemForEdit(this.editId);
      } else {
        this.problemLoading = false;
        this.problemLoadFailed = false;
        this.resetForm();
      }
    });
  }

  loadMyProblems() {
    this.myProblemsLoading = true;
    this.myProblemsError = '';
    this.api.getCreatorProblems().subscribe({
      next: (list) => {
        this.myProblems = list;
        this.myProblemsLoading = false;
      },
      error: (err) => {
        this.myProblemsLoading = false;
        this.myProblemsError = err?.error?.message || 'Unable to load your problems.';
      }
    });
  }

  loadProblemForEdit(id: number) {
    this.problemLoading = true;
    this.problemLoadFailed = false;
    this.api.getCreatorProblem(id).subscribe({
      next: (detail: CreatorProblemDetail) => {
        this.title = detail.title;
        this.difficulty = detail.difficulty;
        this.timeLimitMs = detail.timeLimitMs;
        this.memoryLimitMb = detail.memoryLimitMb;
        this.tagsInput = detail.tags.join(', ');
        this.statement = detail.statement;
        this.currentStatus = detail.status;
        this.hasSubmissions = detail.hasSubmissions;
        this.testCases =
          detail.testCases.length > 0
            ? detail.testCases.map((tc) => ({ ...tc }))
            : [
                { input: '', expectedOutput: '', visible: true },
                { input: '', expectedOutput: '', visible: false }
              ];
        this.problemLoading = false;
      },
      error: (err) => {
        this.problemLoading = false;
        this.problemLoadFailed = true;
        this.errorMessage = err?.error?.message || 'Unable to load problem.';
      }
    });
  }

  resetForm() {
    this.editId = null;
    this.currentStatus = null;
    this.hasSubmissions = false;
    this.title = '';
    this.difficulty = 'EASY';
    this.timeLimitMs = 2000;
    this.memoryLimitMb = 256;
    this.tagsInput = '';
    this.statement = '';
    this.testCases = [
      { input: '', expectedOutput: '', visible: true },
      { input: '', expectedOutput: '', visible: false }
    ];
  }

  addTestCaseRow() {
    this.testCases.push({ input: '', expectedOutput: '', visible: false });
  }

  removeTestCaseRow(idx: number) {
    this.testCases.splice(idx, 1);
  }

  saveProblem(submitForValidationAfter: boolean) {
    this.errorMessage = '';
    this.successMessage = '';

    if (!this.title.trim() || this.title.trim().length < 3) {
      this.errorMessage = 'Title must be at least 3 characters.';
      return;
    }
    if (!this.statement.trim() || this.statement.trim().length < 10) {
      this.errorMessage = 'Statement must be at least 10 characters.';
      return;
    }

    const tags = this.tagsInput
      .split(',')
      .map((t) => t.trim())
      .filter((t) => t.length > 0);

    const payload = {
      title: this.title.trim(),
      statement: this.statement.trim(),
      difficulty: this.difficulty,
      timeLimitMs: this.timeLimitMs,
      memoryLimitMb: this.memoryLimitMb,
      tags,
      testCases: this.testCases.map((tc, index) => ({
        input: tc.input ?? '',
        expectedOutput: tc.expectedOutput ?? '',
        visible: tc.visible,
        position: index + 1
      }))
    };

    this.saving = true;
    const req$ = this.editId
      ? this.api.updateProblem(this.editId, payload)
      : this.api.createProblem(payload);

    req$.subscribe({
      next: (saved) => {
        if (submitForValidationAfter) {
          this.api.submitForValidation(saved.id).subscribe({
            next: (submitted) => {
              this.saving = false;
              this.currentStatus = submitted.status;
              this.loadMyProblems();
              this.successMessage = 'Problem saved and submitted for admin review.';
              if (!this.editId) {
                this.router.navigate(['/creator/problems', submitted.id, 'edit']);
              }
            },
            error: (err) => {
              this.saving = false;
              this.loadMyProblems();
              this.errorMessage =
                err?.error?.message || 'Saved as draft, but submission for review failed.';
              if (!this.editId) {
                this.router.navigate(['/creator/problems', saved.id, 'edit']);
              }
            }
          });
        } else {
          this.saving = false;
          this.currentStatus = saved.status;
          this.loadMyProblems();
          this.successMessage = 'Problem saved successfully.';
          if (!this.editId) {
            this.router.navigate(['/creator/problems', saved.id, 'edit']);
          }
        }
      },
      error: (err) => {
        this.saving = false;
        this.errorMessage = err?.error?.message || 'Error saving problem.';
      }
    });
  }

  deleteDraft() {
    if (!this.editId) return;
    this.saving = true;
    this.api.deleteDraftProblem(this.editId).subscribe({
      next: () => {
        this.saving = false;
        this.loadMyProblems();
        this.router.navigate(['/creator/problems/new']);
      },
      error: (err) => {
        this.saving = false;
        this.errorMessage = err?.error?.message || 'Unable to delete draft.';
      }
    });
  }

  statusLabel(status: ProblemStatus): string {
    switch (status) {
      case 'DRAFT': return 'Draft';
      case 'CHANGES_REQUESTED': return 'Changes requested';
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
      case 'CHANGES_REQUESTED':
        return 'border-verdict-wa bg-verdict-wa-bg text-on-verdict-wa-bg';
      case 'RETIRED':
        return 'border-outline-strong bg-verdict-neutral-bg text-on-verdict-neutral-bg';
      case 'DRAFT':
      default:
        return 'border-outline-strong bg-surface text-on-surface-muted';
    }
  }
}
