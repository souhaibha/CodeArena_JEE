import { Component, OnDestroy, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Subscription, switchMap, takeWhile, timer } from 'rxjs';
import { ApiService } from '../../core/api.service';
import { SubmissionDetail } from '../../core/models';
import { VerdictBadgeComponent } from '../../shared/verdict-badge.component';

@Component({
  selector: 'app-submission-detail',
  standalone: true,
  imports: [CommonModule, RouterLink, VerdictBadgeComponent],
  template: `
    <main class="w-full max-w-[1360px] mx-auto px-page-x py-2xl flex flex-col gap-xl min-h-[calc(100vh-7rem)] ca-animate-in">
      @if (loading) {
        <div aria-busy="true" class="min-h-40 rounded-md border border-outline bg-surface flex items-center justify-center px-xl text-center font-body text-body-sm text-on-surface-muted">
          Loading submission...
        </div>
      } @else if (errorMessage) {
        <div role="alert" class="min-h-40 rounded-md border border-verdict-wa bg-verdict-wa-bg px-lg py-md flex items-center font-body text-body-sm text-on-verdict-wa-bg">
          {{ errorMessage }}
        </div>
      } @else {
        @if (submission; as sub) {
        <!-- Header -->
        <div class="flex flex-wrap items-center justify-between gap-lg">
          <div class="flex flex-col gap-xs">
            <h1 class="font-code text-page-title text-on-surface">Submission #{{ sub.id }}</h1>
            <div class="flex flex-wrap items-center gap-sm font-body text-body-sm text-on-surface-muted">
              <a [routerLink]="['/problems', sub.problemId]" class="font-label text-label-md text-primary hover:underline">
                {{ sub.problemId }}. {{ sub.problemTitle }}
              </a>
              <span aria-hidden="true">|</span>
              <span class="font-code text-code-sm text-on-surface">{{ sub.languageName }}</span>
              <span aria-hidden="true">|</span>
              <span>{{ sub.createdAt | date:'dd/MM/yyyy HH:mm:ss' }}</span>
            </div>
          </div>

          <div class="flex items-center gap-md">
            <a
              [routerLink]="['/problems', sub.problemId]"
              class="inline-flex items-center justify-center px-lg py-sm rounded ca-btn-secondary font-label text-label-md"
            >
              Back to problem
            </a>
            <a
              [routerLink]="['/problems', sub.problemId]"
              class="inline-flex items-center justify-center px-lg py-sm rounded ca-btn-primary font-label text-label-md"
            >
              Try another solution
            </a>
          </div>
        </div>

        <!-- Elevated Verdict Banner -->
        <section
          aria-label="Verdict summary"
          class="ca-card border-l-4 p-xl flex flex-col gap-sm"
          [ngClass]="verdictBorderClass(sub)"
        >
          <div class="flex flex-wrap items-baseline justify-between gap-md">
            <div class="flex items-center gap-md">
              <app-verdict-badge [verdict]="sub.verdict" [status]="sub.status" />
              @if (sub.status === 'DONE') {
                <span class="font-code text-code-sm text-on-surface tabular-nums">
                  {{ sub.passedCount }} / {{ sub.totalCount }} tests passed
                </span>
              }
            </div>
            @if (sub.runtimeMs != null) {
              <span class="font-code text-code-sm text-on-surface-muted tabular-nums">
                Runtime {{ sub.runtimeMs }} ms
              </span>
            }
          </div>

          @if (sub.status !== 'DONE') {
            <p class="font-body text-body-sm text-on-surface-muted">
              Evaluating in isolated sandbox. This page updates automatically.
            </p>
          } @else if (sub.verdict === 'AC') {
            <p class="font-body text-body-sm text-on-surface-muted">
              All sample and hidden test cases passed within the configured limits.
            </p>
          } @else if (sub.verdict === 'CE') {
            <p class="font-body text-body-sm text-on-surface-muted">
              Source code failed to compile. Review compiler diagnostics below.
            </p>
          }
        </section>

        <!-- Compiler Output -->
        @if (sub.compileOutput) {
          <section aria-labelledby="compiler-heading" class="flex flex-col gap-md">
            <h2 id="compiler-heading" class="font-section text-section-heading text-on-surface">Compiler output</h2>
            <pre class="p-lg rounded-lg border border-[#1E293B] bg-[#0B1120] font-code text-code-sm text-rose-200 overflow-x-auto shadow-card">{{ sub.compileOutput }}</pre>
          </section>
        }

        <!-- Per-test Table -->
        @if (sub.testResults && sub.testResults.length > 0) {
          <section aria-labelledby="test-cases-heading" class="flex flex-col gap-md">
            <h2 id="test-cases-heading" class="font-section text-section-heading text-on-surface">Test cases</h2>

            <div class="w-full overflow-x-auto ca-card overflow-hidden">
              <table class="w-full text-left border-collapse">
                <thead>
                  <tr class="bg-surface-subtle border-b border-outline">
                    <th scope="col" class="px-lg py-md w-16 font-label text-label-sm text-on-surface-muted">#</th>
                    <th scope="col" class="px-lg py-md w-32 font-label text-label-sm text-on-surface-muted">Type</th>
                    <th scope="col" class="px-lg py-md font-label text-label-sm text-on-surface-muted">Verdict</th>
                    <th scope="col" class="px-lg py-md w-32 text-right font-label text-label-sm text-on-surface-muted">Runtime</th>
                    <th scope="col" class="px-lg py-md w-24 text-right font-label text-label-sm text-on-surface-muted">Details</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-outline">
                  @for (t of sub.testResults; track t.testNumber) {
                    <tr class="bg-surface">
                      <td class="px-lg py-md font-code text-code-sm text-on-surface-muted tabular-nums">{{ t.testNumber }}</td>
                      <td class="px-lg py-md font-body text-body-sm" [ngClass]="t.visible ? 'text-on-surface' : 'text-on-surface-muted'">
                        {{ t.visible ? 'Sample' : 'Hidden' }}
                      </td>
                      <td class="px-lg py-md">
                        <app-verdict-badge [verdict]="t.verdict" />
                      </td>
                      <td class="px-lg py-md text-right font-code text-code-sm text-on-surface tabular-nums">
                        {{ t.runtimeMs != null ? t.runtimeMs + ' ms' : '—' }}
                      </td>
                      <td class="px-lg py-md text-right">
                        @if (t.visible && (t.input || t.expectedOutput || t.actualOutput)) {
                          <button
                            type="button"
                            (click)="toggleDetail(t.testNumber)"
                            class="font-label text-label-sm text-primary hover:underline"
                          >
                            {{ expandedTests.has(t.testNumber) ? 'Hide' : 'Show' }}
                          </button>
                        } @else {
                          <span class="font-code text-code-sm text-on-surface-muted">—</span>
                        }
                      </td>
                    </tr>
                    @if (t.visible && expandedTests.has(t.testNumber)) {
                      <tr class="bg-surface-subtle">
                        <td colspan="5" class="px-lg py-md">
                          <div class="grid grid-cols-1 md:grid-cols-3 gap-md">
                            <div class="flex flex-col gap-xs">
                              <span class="font-label text-label-sm text-on-surface-muted">Input</span>
                              <pre class="p-sm rounded border border-outline bg-surface font-code text-code-sm text-on-surface overflow-x-auto"><code>{{ t.input || '(empty)' }}</code></pre>
                            </div>
                            <div class="flex flex-col gap-xs">
                              <span class="font-label text-label-sm text-on-surface-muted">Expected output</span>
                              <pre class="p-sm rounded border border-outline bg-surface font-code text-code-sm text-on-surface overflow-x-auto"><code>{{ t.expectedOutput || '(empty)' }}</code></pre>
                            </div>
                            <div class="flex flex-col gap-xs">
                              <span class="font-label text-label-sm text-on-surface-muted">Your output</span>
                              <pre class="p-sm rounded border border-outline bg-surface font-code text-code-sm text-on-surface overflow-x-auto"><code>{{ t.actualOutput || '(empty)' }}</code></pre>
                            </div>
                          </div>
                        </td>
                      </tr>
                    }
                  }
                </tbody>
              </table>
            </div>
          </section>
        }

        <!-- Source Code (Dark IDE Viewer) -->
        <section aria-labelledby="source-heading" class="flex flex-col gap-md">
          <h2 id="source-heading" class="font-section text-section-heading text-on-surface">Submitted source code</h2>
          <div class="rounded-lg overflow-hidden border border-[#1E293B] bg-[#0B1120] shadow-card">
            <div class="px-lg py-sm bg-[#111827] border-b border-[#1E293B] flex items-center justify-between">
              <div class="flex items-center gap-1.5" aria-hidden="true">
                <span class="w-2.5 h-2.5 rounded-full bg-rose-500/80"></span>
                <span class="w-2.5 h-2.5 rounded-full bg-amber-400/80"></span>
                <span class="w-2.5 h-2.5 rounded-full bg-emerald-500/80"></span>
              </div>
              <span class="font-code text-code-sm text-slate-400">{{ sub.languageName }}</span>
            </div>
            <pre class="p-xl font-code text-code-md leading-[22px] text-slate-200 overflow-x-auto"><code>{{ sub.sourceCode }}</code></pre>
          </div>
        </section>
        }
      }
    </main>
  `
})
export class SubmissionDetailComponent implements OnInit, OnDestroy {
  private readonly route = inject(ActivatedRoute);
  private readonly api = inject(ApiService);

  submission: SubmissionDetail | null = null;
  loading = true;
  errorMessage = '';
  expandedTests = new Set<number>([1]);
  private pollSub?: Subscription;

  ngOnInit() {
    this.route.paramMap.subscribe((params) => {
      const id = Number(params.get('id'));
      if (!id || Number.isNaN(id)) {
        this.errorMessage = 'Invalid submission ID.';
        this.loading = false;
        return;
      }
      this.startPolling(id);
    });
  }

  private startPolling(id: number) {
    this.pollSub?.unsubscribe();
    this.submission = null;
    this.expandedTests = new Set([1]);
    this.loading = true;
    this.errorMessage = '';

    this.pollSub = timer(0, 1000)
      .pipe(
        switchMap(() => this.api.getSubmission(id)),
        takeWhile((sub) => sub.status !== 'DONE', true)
      )
      .subscribe({
        next: (sub) => {
          this.submission = sub;
          this.loading = false;
        },
        error: (err) => {
          this.loading = false;
          this.errorMessage = err?.error?.message || 'Submission not found.';
        }
      });
  }

  toggleDetail(testNumber: number) {
    if (this.expandedTests.has(testNumber)) {
      this.expandedTests.delete(testNumber);
    } else {
      this.expandedTests.add(testNumber);
    }
  }

  verdictBorderClass(sub: SubmissionDetail): string {
    if (sub.status !== 'DONE') return 'border-l-outline-strong';
    switch (sub.verdict) {
      case 'AC': return 'border-l-verdict-accepted';
      case 'WA': return 'border-l-verdict-wa';
      case 'TLE':
      case 'MLE': return 'border-l-verdict-tle';
      default: return 'border-l-outline-strong';
    }
  }

  ngOnDestroy() {
    this.pollSub?.unsubscribe();
  }
}
