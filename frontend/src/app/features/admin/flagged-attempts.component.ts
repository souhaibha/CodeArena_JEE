import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { CreatorProblemDetail, FlaggedAttemptDto } from '../../core/models';
import { VerdictBadgeComponent } from '../../shared/verdict-badge.component';
import { RoleIconComponent } from '../../shared/role-icon.component';
import { SpotlightCardDirective } from '../../shared/spotlight-card.directive';

@Component({
  selector: 'app-flagged-attempts',
  standalone: true,
  imports: [CommonModule, RouterLink, VerdictBadgeComponent, RoleIconComponent, SpotlightCardDirective],
  template: `
    <div class="relative min-h-[calc(100vh-4rem)]">
      <div
        class="pointer-events-none absolute inset-x-0 top-0 h-48 ca-swiss-grid opacity-[0.22] [mask-image:linear-gradient(to_bottom,black,transparent)]"
        aria-hidden="true"
      ></div>

      <main class="relative max-w-[1360px] mx-auto px-page-x py-section flex flex-col gap-xl ca-animate-in">
        <!-- Editorial Header -->
        <header class="relative pb-lg border-b border-outline flex flex-wrap items-end justify-between gap-lg">
          <div class="flex flex-col gap-xs max-w-2xl">
            <div class="flex items-center gap-2 font-code text-[11px] uppercase tracking-[0.15em] text-on-surface-muted">
              <app-role-icon role="TEACHER" size="xs" [framed]="false" />
              <span>Integrity Review · Human-in-the-Loop</span>
            </div>
            <h1 class="font-title font-semibold text-[30px] sm:text-[36px] leading-[1.08] tracking-[-0.03em] text-on-surface">
              Flagged <span class="font-editorial font-normal">Attempts.</span>
            </h1>
            @if (problem(); as p) {
              <p class="font-body text-[14px] text-on-surface-muted">
                Exercise #{{ p.id }} · <strong class="text-on-surface font-medium">{{ p.title }}</strong>
                · Focus threshold: <span class="font-code">{{ p.focusThresholdSeconds ?? 60 }}s</span>
                @if (p.strictLockMode) {
                  · <span class="font-code text-on-verdict-tle-bg">Strict lock enabled</span>
                }
              </p>
            }
          </div>

          <div class="flex flex-wrap items-center gap-2">
            <a routerLink="/creator/problems" class="ca-action-btn !h-9 !px-3.5">
              <span aria-hidden="true">←</span>
              <span>My problems</span>
            </a>
            @if (problemId) {
              <a [routerLink]="['/creator/problems', problemId, 'edit']" class="ca-action-btn !h-9 !px-3.5">
                <span>Edit problem</span>
                <span aria-hidden="true">↗</span>
              </a>
            }
          </div>

          <div class="ca-header-beam-track" aria-hidden="true">
            <span class="ca-header-beam"></span>
          </div>
        </header>

        <!-- Transparent Principles Banner -->
        <div class="ca-card px-lg py-md flex flex-wrap items-center justify-between gap-md bg-surface">
          <p class="font-body text-[13px] text-on-surface-muted">
            Signals inform, the teacher decides. Fast solves are never penalized; invalidating excludes the submission from class rankings.
          </p>
          <div class="flex flex-wrap items-center gap-2 font-code text-[11px]">
            <span class="px-2.5 py-1 rounded-full border border-verdict-tle bg-verdict-tle-bg text-on-verdict-tle-bg tabular-nums">
              Flagged: {{ flaggedCount() }}
            </span>
            <span class="px-2.5 py-1 rounded-full border border-verdict-accepted bg-verdict-accepted-bg text-on-verdict-accepted-bg tabular-nums">
              Cleared: {{ clearedCount() }}
            </span>
            <span class="px-2.5 py-1 rounded-full border border-verdict-wa bg-verdict-wa-bg text-on-verdict-wa-bg tabular-nums">
              Invalidated: {{ invalidatedCount() }}
            </span>
          </div>
        </div>

        @if (feedback()) {
          <div role="status" class="rounded border border-verdict-accepted bg-verdict-accepted-bg px-lg py-md font-body text-body-sm text-on-verdict-accepted-bg">
            {{ feedback() }}
          </div>
        }
        @if (error()) {
          <div role="alert" class="rounded border border-verdict-wa bg-verdict-wa-bg px-lg py-md font-body text-body-sm text-on-verdict-wa-bg">
            {{ error() }}
          </div>
        }

        @if (loading()) {
          <div class="flex flex-col gap-md">
            <div class="h-36 rounded-md ca-skeleton"></div>
            <div class="h-36 rounded-md ca-skeleton"></div>
          </div>
        } @else if (attempts().length === 0) {
          <div class="ca-card py-section px-xl flex flex-col items-center text-center gap-md">
            <span class="inline-flex items-center justify-center w-11 h-11 rounded-full border border-verdict-accepted bg-verdict-accepted-bg text-on-verdict-accepted-bg" aria-hidden="true">
              <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <polyline points="20 6 9 17 4 12"/>
              </svg>
            </span>
            <h2 class="font-title text-[18px] font-semibold text-on-surface">All clear</h2>
            <p class="font-body text-[14px] text-on-surface-muted max-w-md">
              No flagged attempts or focus/paste anomalies have been recorded for this problem yet.
            </p>
          </div>
        } @else {
          <div class="flex flex-col gap-lg ca-stagger">
            @for (item of attempts(); track item.submissionId) {
              <article caSpotlight class="ca-card ca-spotlight p-xl flex flex-col gap-md">
                <div class="flex flex-wrap items-start justify-between gap-md">
                  <div class="flex flex-wrap items-center gap-3">
                    <app-role-icon role="STUDENT" size="md" />
                    <div class="flex flex-col">
                      <div class="flex flex-wrap items-center gap-2">
                        <span class="font-title font-semibold text-[16px] text-on-surface">{{ item.studentUsername }}</span>
                        <span class="font-code text-[11px] text-on-surface-muted">#{{ item.submissionId }}</span>
                        <app-verdict-badge [verdict]="item.verdict" />
                        <span
                          class="inline-flex items-center px-2 py-0.5 rounded-full border font-code text-[10.5px] uppercase tracking-wider"
                          [ngClass]="reviewStatusClass(item.reviewStatus)"
                        >
                          {{ item.reviewStatus }}
                        </span>
                      </div>
                      <span class="font-body text-[12.5px] text-on-surface-muted">
                        {{ item.createdAt | date:'dd MMM yyyy, HH:mm' }} · {{ item.languageCode.toUpperCase() }}
                        · {{ item.passedCount }}/{{ item.totalCount }} tests passed
                        @if (item.runtimeMs != null) { · {{ item.runtimeMs }} ms }
                      </span>
                    </div>
                  </div>

                  <!-- Human Decision Buttons -->
                  <div class="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      (click)="decide(item, 'CLEAR')"
                      [disabled]="busyId() === item.submissionId || item.reviewStatus === 'CLEARED'"
                      class="ca-action-btn !h-9 !px-3.5"
                    >
                      <svg class="w-3.5 h-3.5 text-emerald-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                        <polyline points="20 6 9 17 4 12"/>
                      </svg>
                      <span>Clear (Legitimate)</span>
                    </button>
                    <button
                      type="button"
                      (click)="decide(item, 'INVALIDATE')"
                      [disabled]="busyId() === item.submissionId || item.reviewStatus === 'INVALIDATED'"
                      class="ca-action-btn-danger !h-9 !px-3.5"
                    >
                      <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                        <circle cx="12" cy="12" r="9"/><line x1="5" y1="5" x2="19" y2="19"/>
                      </svg>
                      <span>Invalidate</span>
                    </button>
                  </div>
                </div>

                <!-- Recorded Integrity Signals Strip -->
                <div class="p-md rounded border border-outline bg-surface-subtle flex flex-wrap items-center justify-between gap-md">
                  <div class="flex flex-wrap items-center gap-3 font-code text-[11.5px]">
                    <span class="inline-flex items-center gap-1.5 text-on-surface">
                      <span class="text-on-surface-muted">Time away:</span>
                      <strong>{{ formatSeconds(item.awayMs) }}</strong>
                      <span class="text-on-surface-muted">({{ item.awayCount }} {{ item.awayCount === 1 ? 'absence' : 'absences' }})</span>
                    </span>
                    <span class="text-outline-strong" aria-hidden="true">|</span>
                    <span class="inline-flex items-center gap-1.5 text-on-surface">
                      <span class="text-on-surface-muted">Paste ratio:</span>
                      <strong>{{ item.pasteRatio }}%</strong>
                      <span class="text-on-surface-muted">({{ item.pastedChars }} pasted / {{ item.typedChars }} typed)</span>
                    </span>
                  </div>
                  <span class="font-body text-[12.5px] text-on-surface-muted">{{ item.flagReason }}</span>
                </div>

                <!-- Expandable Submitted Code -->
                <details class="rounded border border-outline bg-surface overflow-hidden">
                  <summary class="px-md py-sm cursor-pointer font-code text-[11.5px] text-on-surface-muted hover:text-on-surface select-none">
                    Inspect submitted source code
                  </summary>
                  <pre class="p-md border-t border-outline bg-surface-subtle font-code text-[12.5px] text-on-surface overflow-x-auto leading-relaxed">{{ item.sourceCode }}</pre>
                </details>
              </article>
            }
          </div>
        }
      </main>
    </div>
  `
})
export class FlaggedAttemptsComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly api = inject(ApiService);

  problemId: number | null = null;
  readonly problem = signal<CreatorProblemDetail | null>(null);
  readonly attempts = signal<FlaggedAttemptDto[]>([]);
  readonly loading = signal(true);
  readonly busyId = signal<number | null>(null);
  readonly feedback = signal('');
  readonly error = signal('');

  readonly flaggedCount = computed(() => this.attempts().filter((a) => a.reviewStatus === 'FLAGGED').length);
  readonly clearedCount = computed(() => this.attempts().filter((a) => a.reviewStatus === 'CLEARED').length);
  readonly invalidatedCount = computed(() => this.attempts().filter((a) => a.reviewStatus === 'INVALIDATED').length);

  ngOnInit() {
    const idParam = Number(this.route.snapshot.paramMap.get('id'));
    if (!Number.isFinite(idParam) || idParam <= 0) {
      this.error.set('Invalid problem ID.');
      this.loading.set(false);
      return;
    }
    this.problemId = idParam;
    this.api.getCreatorProblem(idParam).subscribe({
      next: (p) => this.problem.set(p),
      error: () => {}
    });
    this.loadFlags();
  }

  loadFlags() {
    if (!this.problemId) return;
    this.loading.set(true);
    this.error.set('');
    this.api.getFlaggedAttempts(this.problemId).subscribe({
      next: (list) => {
        this.attempts.set(list);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(err?.error?.message || 'Unable to load flagged attempts.');
        this.loading.set(false);
      }
    });
  }

  decide(item: FlaggedAttemptDto, action: 'CLEAR' | 'INVALIDATE') {
    this.busyId.set(item.submissionId);
    this.feedback.set('');
    this.error.set('');
    this.api.reviewFlaggedSubmission(item.submissionId, action).subscribe({
      next: () => {
        const nextStatus = action === 'CLEAR' ? 'CLEARED' : 'INVALIDATED';
        this.attempts.update((list) =>
          list.map((a) => (a.submissionId === item.submissionId ? { ...a, reviewStatus: nextStatus } : a))
        );
        this.busyId.set(null);
        this.feedback.set(
          action === 'CLEAR'
            ? `Submission #${item.submissionId} by ${item.studentUsername} marked as legitimate.`
            : `Submission #${item.submissionId} by ${item.studentUsername} invalidated and excluded from ranking.`
        );
      },
      error: (err) => {
        this.busyId.set(null);
        this.error.set(err?.error?.message || 'Unable to save review decision.');
      }
    });
  }

  formatSeconds(ms: number): string {
    const secs = Math.round(ms / 1000);
    if (secs < 60) return `${secs}s`;
    const mins = Math.floor(secs / 60);
    const rem = secs % 60;
    return `${mins}m ${rem}s`;
  }

  reviewStatusClass(status: string): string {
    switch (status) {
      case 'FLAGGED':
        return 'border-verdict-tle bg-verdict-tle-bg text-on-verdict-tle-bg';
      case 'CLEARED':
        return 'border-verdict-accepted bg-verdict-accepted-bg text-on-verdict-accepted-bg';
      case 'INVALIDATED':
        return 'border-verdict-wa bg-verdict-wa-bg text-on-verdict-wa-bg';
      default:
        return 'border-outline bg-surface-subtle text-on-surface-muted';
    }
  }
}
