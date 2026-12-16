import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { LanguageDto, ProblemDetail, SubmissionHistoryItem } from '../../core/models';
import { DifficultyBadgeComponent } from '../../shared/difficulty-badge.component';
import { VerdictBadgeComponent } from '../../shared/verdict-badge.component';
import { CodeEditorComponent } from '../editor/code-editor.component';

@Component({
  selector: 'app-problem-detail',
  standalone: true,
  imports: [CommonModule, RouterLink, DifficultyBadgeComponent, VerdictBadgeComponent, CodeEditorComponent],
  template: `
    @if (loading) {
      <div class="max-w-[1360px] mx-auto px-page-x py-section min-h-[calc(100vh-7rem)]">
        <div class="min-h-40 rounded-md border border-outline bg-surface flex items-center justify-center px-xl text-center font-body text-body-sm text-on-surface-muted">
          Loading problem...
        </div>
      </div>
    } @else if (errorMessage) {
      <div class="max-w-[1360px] mx-auto px-page-x py-section min-h-[calc(100vh-7rem)]">
        <div role="alert" class="rounded-md border border-verdict-wa bg-verdict-wa-bg px-lg py-md font-body text-body-sm text-on-verdict-wa-bg">
          {{ errorMessage }}
        </div>
      </div>
    } @else {
      @if (problem; as p) {
      <div class="w-full flex flex-col lg:flex-row min-h-[calc(100vh-7rem)] border-b border-outline">
        <!-- LEFT PANE (45%): Problem Statement & Submissions -->
        <section aria-label="Problem description" class="w-full lg:w-[45%] flex flex-col border-b lg:border-b-0 lg:border-r border-outline bg-surface">
          <!-- Problem Header -->
          <div class="px-xl pt-xl pb-lg border-b border-outline flex flex-col gap-md">
            @if(previewMode){<p role="status" class="rounded border border-outline-strong bg-surface-subtle p-md">Preview, submissions are disabled</p>}
            <nav aria-label="Breadcrumb" class="flex items-center gap-xs font-body text-body-sm text-on-surface-muted">
              <a [routerLink]="previewMode ? '/creator/problems' : '/problems'" class="text-primary hover:underline">{{previewMode ? 'My problems' : 'Problems'}}</a>
              <span aria-hidden="true">/</span>
              <span class="text-on-surface">{{ p.id }}. {{ p.title }}</span>
            </nav>

            <div class="flex flex-wrap items-center justify-between gap-sm">
              <h1 class="font-title text-page-title text-on-surface">{{ p.id }}. {{ p.title }}</h1>
              @if (p.solved) {
                <span role="status" class="inline-flex items-center gap-xs px-sm py-xs rounded-sm border border-verdict-accepted bg-verdict-accepted-bg text-on-verdict-accepted-bg font-label text-label-sm">
                  <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <polyline points="20 6 9 17 4 12"/>
                  </svg>
                  Solved
                </span>
              }
            </div>

            <!-- Metadata Row -->
            <div class="flex flex-wrap items-center gap-sm">
              <app-difficulty-badge [difficulty]="p.difficulty" />
              <span class="font-body text-body-sm text-on-surface tabular-nums">
                {{ p.points }} point{{ p.points > 1 ? 's' : '' }}
              </span>
              @if (p.tags.length > 0) {
                <span class="text-outline-strong" aria-hidden="true">·</span>
                @for (tag of p.tags; track tag) {
                  <span class="inline-flex items-center px-sm py-xs rounded-sm border border-outline bg-surface font-label text-label-sm text-on-surface-muted">
                    {{ tag }}
                  </span>
                }
              }
            </div>

            <p class="font-code text-code-sm text-on-surface-muted tabular-nums">
              Time limit {{ p.timeLimitMs }} ms | Memory {{ p.memoryLimitMb }} MB
            </p>
          </div>

          <!-- Left Pane Tabs: Statement | Submissions -->
          <div role="tablist" aria-label="Problem sections" class="px-xl border-b border-outline bg-surface-subtle flex items-center gap-xl">
            <button
              type="button"
              role="tab"
              (click)="activeTab = 'statement'"
              [attr.aria-selected]="activeTab === 'statement'"
              [ngClass]="activeTab === 'statement' ? 'border-primary text-primary' : 'border-transparent text-on-surface-muted hover:text-on-surface'"
              class="py-md border-b-2 font-label text-label-md transition-colors duration-state-change"
            >
              Statement
            </button>
            @if(!previewMode){<button
              type="button"
              role="tab"
              (click)="openSubmissionsTab()"
              [attr.aria-selected]="activeTab === 'submissions'"
              [ngClass]="activeTab === 'submissions' ? 'border-primary text-primary' : 'border-transparent text-on-surface-muted hover:text-on-surface'"
              class="py-md border-b-2 font-label text-label-md transition-colors duration-state-change"
            >
              Submissions
            </button>}
          </div>

          @if (activeTab === 'statement') {
            <div class="p-xl flex flex-col gap-xl overflow-y-auto">
              <div class="font-body text-body-md text-on-surface max-w-prose whitespace-pre-line">
                {{ p.statement }}
              </div>

              <!-- Sample Tests -->
              @for (sample of p.sampleTests; track sample.id) {
                <div class="grid grid-cols-1 md:grid-cols-2 gap-md">
                  <div class="flex flex-col gap-xs">
                    <div class="flex items-center justify-between">
                      <span class="font-label text-label-sm text-on-surface-muted">Sample input {{ sample.position }}</span>
                      <button
                        type="button"
                        (click)="copyText(sample.input)"
                        [attr.aria-label]="'Copy sample input ' + sample.position"
                        title="Copy"
                        class="inline-flex items-center justify-center w-6 h-6 rounded-sm text-on-surface-muted hover:bg-surface-subtle hover:text-on-surface"
                      >
                        <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                          <rect x="9" y="9" width="13" height="13" rx="2" ry="2"/>
                          <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
                        </svg>
                      </button>
                    </div>
                    <pre class="p-md rounded border border-outline bg-surface-subtle font-code text-code-sm text-on-surface overflow-x-auto"><code>{{ sample.input || '(empty)' }}</code></pre>
                  </div>

                  <div class="flex flex-col gap-xs">
                    <div class="flex items-center justify-between">
                      <span class="font-label text-label-sm text-on-surface-muted">Sample output {{ sample.position }}</span>
                      <button
                        type="button"
                        (click)="copyText(sample.expectedOutput)"
                        [attr.aria-label]="'Copy sample output ' + sample.position"
                        title="Copy"
                        class="inline-flex items-center justify-center w-6 h-6 rounded-sm text-on-surface-muted hover:bg-surface-subtle hover:text-on-surface"
                      >
                        <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                          <rect x="9" y="9" width="13" height="13" rx="2" ry="2"/>
                          <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
                        </svg>
                      </button>
                    </div>
                    <pre class="p-md rounded border border-outline bg-surface-subtle font-code text-code-sm text-on-surface overflow-x-auto"><code>{{ sample.expectedOutput }}</code></pre>
                  </div>
                </div>
              }

              <p class="font-body text-body-sm text-on-surface-muted">
                {{ p.totalTestsCount }} total test case{{ p.totalTestsCount !== 1 ? 's' : '' }} ({{ p.sampleTests.length }} sample, {{ p.totalTestsCount - p.sampleTests.length }} hidden).
              </p>
            </div>
          } @else {
            <div class="p-xl flex flex-col gap-md">
              @if (loadingSubmissions) {
                <p class="font-body text-body-sm text-on-surface-muted">Loading submissions...</p>
              } @else if (submissionErrorMessage) {
                <p role="alert" class="font-body text-body-sm text-on-verdict-wa-bg">{{ submissionErrorMessage }}</p>
              } @else if (problemSubmissions.length === 0) {
                <p class="font-body text-body-sm text-on-surface-muted">No submissions for this problem yet.</p>
              } @else {
                <div class="w-full overflow-x-auto rounded border border-outline bg-surface">
                  <table class="w-full text-left border-collapse">
                    <thead>
                      <tr class="bg-surface-subtle border-b border-outline">
                        <th scope="col" class="px-md py-sm font-label text-label-sm text-on-surface-muted">ID</th>
                        <th scope="col" class="px-md py-sm font-label text-label-sm text-on-surface-muted">Verdict</th>
                        <th scope="col" class="px-md py-sm font-label text-label-sm text-on-surface-muted">Language</th>
                        <th scope="col" class="px-md py-sm font-label text-label-sm text-on-surface-muted text-right">Runtime</th>
                      </tr>
                    </thead>
                    <tbody class="divide-y divide-outline">
                      @for (sub of problemSubmissions; track sub.id) {
                        <tr class="hover:bg-surface-subtle transition-colors">
                          <td class="px-md py-sm">
                            <a [routerLink]="['/submissions', sub.id]" class="font-code text-code-sm text-primary hover:underline">
                              #{{ sub.id }}
                            </a>
                          </td>
                          <td class="px-md py-sm">
                            <app-verdict-badge [verdict]="sub.verdict" [status]="sub.status" />
                          </td>
                          <td class="px-md py-sm font-code text-code-sm text-on-surface-muted">{{ sub.languageName }}</td>
                          <td class="px-md py-sm font-code text-code-sm text-on-surface text-right tabular-nums">
                            {{ sub.runtimeMs != null ? sub.runtimeMs + ' ms' : '—' }}
                          </td>
                        </tr>
                      }
                    </tbody>
                  </table>
                </div>
              }
            </div>
          }
        </section>

        <!-- RIGHT PANE (55%): Code Editor + Console + Action Bar -->
        <section aria-label="Code editor and test console" class="w-full lg:w-[55%] flex flex-col bg-surface">
          <app-code-editor
            class="flex-1 flex flex-col"
            [problemId]="p.id"
            [previewMode]="previewMode"
            [languages]="languages"
            (solvedChange)="reloadProblem()"
          />
        </section>
      </div>
      }
    }
  `
})
export class ProblemDetailComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly api = inject(ApiService);

  problem: ProblemDetail | null = null;
  previewMode = this.route.snapshot.url.some(segment => segment.path === 'preview');
  languages: LanguageDto[] = [];
  loading = true;
  errorMessage = '';

  activeTab: 'statement' | 'submissions' = 'statement';
  loadingSubmissions = false;
  submissionErrorMessage = '';
  problemSubmissions: SubmissionHistoryItem[] = [];

  ngOnInit() {
    this.api.getLanguages().subscribe({
      next: (langs) => (this.languages = langs),
      error: () => {}
    });

    this.route.paramMap.subscribe((params) => {
      const id = Number(params.get('id'));
      if (!id || Number.isNaN(id)) {
        this.errorMessage = 'Invalid problem ID.';
        this.loading = false;
        return;
      }
      this.fetchProblem(id);
    });
  }

  fetchProblem(id: number) {
    this.loading = true;
    this.errorMessage = '';
    this.api.getProblem(id).subscribe({
      next: (detail) => {
        this.problem = detail;
        this.loading = false;
      },
      error: (err) => {
        this.loading = false;
        this.errorMessage = err?.error?.message || 'Problem not found.';
      }
    });
  }

  openSubmissionsTab() {
    if (this.previewMode) return;
    this.activeTab = 'submissions';
    if (!this.problem) return;
    this.loadingSubmissions = true;
    this.submissionErrorMessage = '';
    this.api.getMySubmissions(this.problem.id, 0, 20).subscribe({
      next: (res) => {
        this.problemSubmissions = res.items;
        this.loadingSubmissions = false;
      },
      error: (err) => {
        this.loadingSubmissions = false;
        this.submissionErrorMessage = err?.error?.message || 'Unable to load submissions.';
      }
    });
  }

  copyText(text: string) {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(text).catch(() => {});
    }
  }

  reloadProblem() {
    if (this.problem) {
      this.fetchProblem(this.problem.id);
    }
  }
}
