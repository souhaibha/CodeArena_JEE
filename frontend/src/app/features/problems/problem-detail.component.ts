import { Component, ElementRef, OnInit, ViewChild, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { I18nService } from '../../core/i18n.service';
import { ToastService } from '../../core/toast.service';
import { LanguageDto, ProblemDetail, SubmissionHistoryItem } from '../../core/models';
import { DifficultyBadgeComponent } from '../../shared/difficulty-badge.component';
import { VerdictBadgeComponent } from '../../shared/verdict-badge.component';
import { MarkdownViewComponent } from '../../shared/markdown-view.component';
import { CodeEditorComponent } from '../editor/code-editor.component';

@Component({
  selector: 'app-problem-detail',
  standalone: true,
  imports: [CommonModule, RouterLink, DifficultyBadgeComponent, VerdictBadgeComponent, MarkdownViewComponent, CodeEditorComponent],
  template: `
    @if (loading) {
      <div class="max-w-[1360px] mx-auto px-page-x py-section min-h-[calc(100vh-7rem)]">
        <div class="min-h-40 rounded-md border border-outline bg-surface flex items-center justify-center px-xl text-center font-body text-body-sm text-on-surface-muted">
          {{ i18n.pick('Chargement de l’exercice…', 'Loading problem...') }}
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
      <div
        #splitContainer
        class="w-full flex flex-col lg:flex-row lg:h-[calc(100vh-4rem)] min-h-[calc(100vh-4rem)] border-b border-outline bg-surface"
        [style.--ca-split-left]="splitPercent() + '%'"
      >
        <!-- LEFT PANE (Resizable on Desktop, 45% default): Problem Statement & Submissions -->
        <section aria-label="Problem description" class="ca-split-left flex flex-col border-b lg:border-b-0 bg-surface lg:h-full lg:overflow-hidden">
          <!-- Problem Header -->
          <div class="px-xl pt-xl pb-lg border-b border-outline flex flex-col gap-md">
            @if(previewMode){<p role="status" class="rounded border border-outline-strong bg-surface-subtle p-md">{{ i18n.pick('Mode aperçu — les soumissions sont désactivées.', 'Preview, submissions are disabled') }}</p>}
            <nav aria-label="Breadcrumb" class="flex items-center gap-sm font-body text-body-sm text-on-surface-muted">
              <a [routerLink]="previewMode ? '/creator/problems' : '/problems'" class="ca-action-btn !h-7">
                <span aria-hidden="true">←</span>
                <span>{{ previewMode ? i18n.pick('Mes exercices', 'My problems') : i18n.pick('Exercices', 'Problems') }}</span>
              </a>
              <span aria-hidden="true">/</span>
              <span class="text-on-surface truncate">{{ p.id }}. {{ p.title }}</span>
            </nav>

            <div class="flex flex-wrap items-center justify-between gap-sm">
              <h1 class="font-title text-page-title text-on-surface">{{ p.id }}. {{ p.title }}</h1>
              @if (p.solved) {
                <span role="status" class="inline-flex items-center gap-xs px-sm py-xs rounded-sm border border-verdict-accepted bg-verdict-accepted-bg text-on-verdict-accepted-bg font-label text-label-sm">
                  <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <polyline points="20 6 9 17 4 12"/>
                  </svg>
                  {{ i18n.pick('Résolu', 'Solved') }}
                </span>
              }
            </div>

            <!-- Refined Metadata & Topics Strip -->
            <div class="flex flex-wrap items-center gap-2 pt-xs">
              <app-difficulty-badge [difficulty]="p.difficulty" [showPoints]="true" [points]="p.points" />

              <span class="inline-flex items-center gap-1.5 h-6 px-2.5 rounded-md border border-outline bg-surface-subtle font-code text-[11px] text-on-surface-muted tabular-nums" title="CPU time limit per test">
                <svg class="w-3 h-3 shrink-0 opacity-75" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15 14"/>
                </svg>
                <span>{{ p.timeLimitMs }} ms</span>
              </span>

              <span class="inline-flex items-center gap-1.5 h-6 px-2.5 rounded-md border border-outline bg-surface-subtle font-code text-[11px] text-on-surface-muted tabular-nums" title="Memory limit">
                <svg class="w-3 h-3 shrink-0 opacity-75" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <rect x="4" y="4" width="16" height="16" rx="2"/><rect x="9" y="9" width="6" height="6"/>
                  <line x1="9" y1="1" x2="9" y2="4"/><line x1="15" y1="1" x2="15" y2="4"/>
                  <line x1="9" y1="20" x2="9" y2="23"/><line x1="15" y1="20" x2="15" y2="23"/>
                </svg>
                <span>{{ p.memoryLimitMb }} MB</span>
              </span>

              @if (p.tags.length > 0) {
                <span class="h-4 w-px bg-outline mx-0.5 hidden sm:inline-block" aria-hidden="true"></span>
                @for (tag of p.tags; track tag) {
                  <span class="inline-flex items-center gap-1 h-6 px-2.5 rounded-md border border-outline bg-surface font-code text-[11px] text-on-surface-muted hover:text-on-surface hover:border-outline-strong transition-colors">
                    @if (tag.startsWith('Chapitre')) {
                      <svg class="w-3 h-3 shrink-0 opacity-70" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                        <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/>
                      </svg>
                    } @else {
                      <span class="opacity-55" aria-hidden="true">#</span>
                    }
                    <span>{{ tag }}</span>
                  </span>
                }
              }
            </div>
          </div>

          <!-- Left Pane Pill Tabs: Statement | Submissions -->
          <div role="tablist" aria-label="Problem sections" class="px-xl py-sm border-b border-outline bg-surface-subtle/60 flex items-center gap-sm">
            <button
              type="button"
              role="tab"
              (click)="activeTab = 'statement'"
              [attr.aria-selected]="activeTab === 'statement'"
              [ngClass]="activeTab === 'statement' ? 'bg-primary-tint text-on-primary-tint shadow-sm' : 'text-on-surface-muted hover:text-on-surface hover:bg-surface'"
              class="px-md py-1.5 rounded font-label text-label-md transition-all duration-state-change"
            >
              {{ i18n.pick('Énoncé', 'Statement') }}
            </button>
            @if(!previewMode){<button
              type="button"
              role="tab"
              (click)="openSubmissionsTab()"
              [attr.aria-selected]="activeTab === 'submissions'"
              [ngClass]="activeTab === 'submissions' ? 'bg-primary-tint text-on-primary-tint shadow-sm' : 'text-on-surface-muted hover:text-on-surface hover:bg-surface'"
              class="px-md py-1.5 rounded font-label text-label-md transition-all duration-state-change"
            >
              {{ i18n.pick('Soumissions', 'Submissions') }}
            </button>}
          </div>

          @if (activeTab === 'statement') {
            <div class="p-xl flex-1 min-h-0 flex flex-col gap-xl overflow-y-auto ca-animate-in">
              <!-- Rendered Markdown Statement -->
              <app-markdown-view [content]="p.statement" />

              <!-- Sample Tests -->
              @if (p.sampleTests.length > 0) {
                <div class="flex flex-col gap-md pt-sm border-t border-outline">
                  <h3 class="font-title font-bold text-[15px] text-on-surface flex items-center gap-2">
                    <span class="w-1 h-4 rounded-full bg-on-surface" aria-hidden="true"></span>
                    {{ i18n.pick('Exemples', 'Examples') }}
                  </h3>
                  @for (sample of p.sampleTests; track sample.id) {
                    <div class="rounded-lg border border-outline bg-surface-subtle/70 p-md flex flex-col gap-md">
                      <span class="font-code text-[11px] font-bold uppercase tracking-wider text-on-surface-muted">{{ i18n.pick('Exemple', 'Example') }} {{ sample.position }}</span>
                      <div class="grid grid-cols-1 md:grid-cols-2 gap-md">
                        <div class="flex flex-col gap-xs">
                          <div class="flex items-center justify-between">
                            <span class="font-label text-label-sm text-on-surface-muted">{{ i18n.pick('Entrée', 'Input') }}</span>
                            <button
                              type="button"
                              (click)="copyText(sample.input, 'in-' + sample.position)"
                              [attr.aria-label]="i18n.pick('Copier l’entrée ', 'Copy sample input ') + sample.position"
                              class="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-label transition-colors"
                              [ngClass]="copiedKey === 'in-' + sample.position ? 'bg-verdict-accepted-bg text-on-verdict-accepted-bg' : 'text-on-surface-muted hover:bg-surface hover:text-on-surface'"
                            >
                              @if (copiedKey === 'in-' + sample.position) {
                                <span>{{ i18n.pick('✓ Copié', '✓ Copied') }}</span>
                              } @else {
                                <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                                  <rect x="9" y="9" width="13" height="13" rx="2" ry="2"/>
                                  <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
                                </svg>
                                <span>{{ i18n.pick('Copier', 'Copy') }}</span>
                              }
                            </button>
                          </div>
                          <pre class="p-md rounded-md border border-outline bg-surface font-code text-code-sm text-on-surface overflow-x-auto"><code>{{ sample.input || i18n.pick('(vide)', '(empty)') }}</code></pre>
                        </div>

                        <div class="flex flex-col gap-xs">
                          <div class="flex items-center justify-between">
                            <span class="font-label text-label-sm text-on-surface-muted">{{ i18n.pick('Sortie attendue', 'Expected output') }}</span>
                            <button
                              type="button"
                              (click)="copyText(sample.expectedOutput, 'out-' + sample.position)"
                              [attr.aria-label]="i18n.pick('Copier la sortie ', 'Copy sample output ') + sample.position"
                              class="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-label transition-colors"
                              [ngClass]="copiedKey === 'out-' + sample.position ? 'bg-verdict-accepted-bg text-on-verdict-accepted-bg' : 'text-on-surface-muted hover:bg-surface hover:text-on-surface'"
                            >
                              @if (copiedKey === 'out-' + sample.position) {
                                <span>{{ i18n.pick('✓ Copié', '✓ Copied') }}</span>
                              } @else {
                                <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                                  <rect x="9" y="9" width="13" height="13" rx="2" ry="2"/>
                                  <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
                                </svg>
                                <span>{{ i18n.pick('Copier', 'Copy') }}</span>
                              }
                            </button>
                          </div>
                          <pre class="p-md rounded-md border border-outline bg-surface font-code text-code-sm text-on-surface overflow-x-auto"><code>{{ sample.expectedOutput }}</code></pre>
                        </div>
                      </div>
                    </div>
                  }
                </div>
              }

              <div class="flex items-center gap-sm px-md py-sm rounded border border-outline bg-surface-subtle text-on-surface-muted font-body text-body-sm">
                <svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
                </svg>
                <span>
                  @if (i18n.isFr()) {
                    <strong>{{ p.totalTestsCount }}</strong> cas de test configurés ({{ p.sampleTests.length }} exemple(s) visible(s), {{ p.totalTestsCount - p.sampleTests.length }} test(s) caché(s) Docker).
                  } @else {
                    <strong>{{ p.totalTestsCount }}</strong> total test case{{ p.totalTestsCount !== 1 ? 's' : '' }} configured ({{ p.sampleTests.length }} visible sample{{ p.sampleTests.length !== 1 ? 's' : '' }}, {{ p.totalTestsCount - p.sampleTests.length }} hidden Docker test{{ (p.totalTestsCount - p.sampleTests.length) !== 1 ? 's' : '' }}).
                  }
                </span>
              </div>
            </div>
          } @else {
            <div class="p-xl flex-1 min-h-0 overflow-y-auto flex flex-col gap-md">
              @if (loadingSubmissions) {
                <p class="font-body text-body-sm text-on-surface-muted">{{ i18n.pick('Chargement des soumissions…', 'Loading submissions...') }}</p>
              } @else if (submissionErrorMessage) {
                <p role="alert" class="font-body text-body-sm text-on-verdict-wa-bg">{{ submissionErrorMessage }}</p>
              } @else if (problemSubmissions.length === 0) {
                <p class="font-body text-body-sm text-on-surface-muted">{{ i18n.pick('Aucune soumission pour cet exercice.', 'No submissions for this problem yet.') }}</p>
              } @else {
                <div class="w-full overflow-x-auto rounded border border-outline bg-surface">
                  <table class="w-full text-left border-collapse">
                    <thead>
                      <tr class="bg-surface-subtle border-b border-outline">
                        <th scope="col" class="px-md py-sm font-label text-label-sm text-on-surface-muted">ID</th>
                        <th scope="col" class="px-md py-sm font-label text-label-sm text-on-surface-muted">{{ i18n.pick('Verdict', 'Verdict') }}</th>
                        <th scope="col" class="px-md py-sm font-label text-label-sm text-on-surface-muted">{{ i18n.pick('Langage', 'Language') }}</th>
                        <th scope="col" class="px-md py-sm font-label text-label-sm text-on-surface-muted text-right">{{ i18n.pick('Temps', 'Runtime') }}</th>
                      </tr>
                    </thead>
                    <tbody class="divide-y divide-outline">
                      @for (sub of problemSubmissions; track sub.id) {
                        <tr class="hover:bg-surface-subtle transition-colors">
                          <td class="px-md py-sm">
                            <a [routerLink]="['/submissions', sub.id]" class="ca-action-btn !h-7 font-code">
                              <span>#{{ sub.id }}</span>
                              <span aria-hidden="true">↗</span>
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

        <!-- ARCHITECTURAL RESIZABLE SPLIT DIVIDER (Desktop) -->
        <div
          role="separator"
          tabindex="0"
          aria-orientation="vertical"
          aria-label="Resize statement and editor panels. Double-click or press Home to reset."
          [attr.aria-valuenow]="splitPercent()"
          aria-valuemin="30"
          aria-valuemax="65"
          title="Drag to resize · Double-click to reset"
          class="hidden lg:block ca-split-handle"
          [class.is-dragging]="draggingSplit()"
          (pointerdown)="onSplitPointerDown($event)"
          (pointermove)="onSplitPointerMove($event)"
          (pointerup)="onSplitPointerUp($event)"
          (pointercancel)="onSplitPointerUp($event)"
          (dblclick)="resetSplit()"
          (keydown)="onSplitKeydown($event)"
        ></div>

        <!-- RIGHT PANE (Flexible remaining width): Code Editor + Console + Action Bar -->
        <section aria-label="Code editor and test console" class="ca-split-right flex flex-col bg-surface lg:h-full lg:overflow-hidden">
          <app-code-editor
            class="flex-1 min-h-0 flex flex-col"
            [problemId]="p.id"
            [previewMode]="previewMode"
            [languages]="languages"
            [starterCode]="p.starterCode ?? null"
            [focusThresholdSeconds]="p.focusThresholdSeconds ?? 60"
            [strictLockMode]="p.strictLockMode ?? false"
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
  readonly i18n = inject(I18nService);
  private readonly toast = inject(ToastService);
  private readonly splitStorageKey = 'codearena-split-pct';

  @ViewChild('splitContainer') splitContainer?: ElementRef<HTMLDivElement>;

  splitPercent = signal<number>(this.readSavedSplit());
  draggingSplit = signal<boolean>(false);

  problem: ProblemDetail | null = null;
  previewMode = this.route.snapshot.url.some(segment => segment.path === 'preview');
  languages: LanguageDto[] = [];
  loading = true;
  errorMessage = '';

  activeTab: 'statement' | 'submissions' = 'statement';
  loadingSubmissions = false;
  submissionErrorMessage = '';
  problemSubmissions: SubmissionHistoryItem[] = [];
  copiedKey = '';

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

  copyText(text: string, key = '') {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(text).then(() => {
        this.toast.info(this.i18n.pick('Exemple copié', 'Sample copied'), undefined, 2200);
        if (key) {
          this.copiedKey = key;
          window.setTimeout(() => {
            if (this.copiedKey === key) this.copiedKey = '';
          }, 1600);
        }
      }).catch(() => {});
    }
  }

  reloadProblem() {
    if (!this.problem) return;
    this.problem = { ...this.problem, solved: true };
    this.api.getProblem(this.problem.id).subscribe({
      next: (detail) => {
        this.problem = detail;
      },
      error: () => {}
    });
  }

  onSplitPointerDown(event: PointerEvent) {
    this.draggingSplit.set(true);
    (event.currentTarget as HTMLElement)?.setPointerCapture?.(event.pointerId);
  }

  onSplitPointerMove(event: PointerEvent) {
    if (!this.draggingSplit()) return;
    const container = this.splitContainer?.nativeElement;
    if (!container) return;
    const rect = container.getBoundingClientRect();
    if (rect.width <= 0) return;
    const rawPct = ((event.clientX - rect.left) / rect.width) * 100;
    this.updateSplit(rawPct);
  }

  onSplitPointerUp(event: PointerEvent) {
    if (!this.draggingSplit()) return;
    this.draggingSplit.set(false);
    try {
      (event.currentTarget as HTMLElement)?.releasePointerCapture?.(event.pointerId);
    } catch {
      // Ignore if pointer capture already released
    }
  }

  onSplitKeydown(event: KeyboardEvent) {
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      this.updateSplit(this.splitPercent() - 2);
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      this.updateSplit(this.splitPercent() + 2);
    } else if (event.key === 'Home') {
      event.preventDefault();
      this.resetSplit();
    }
  }

  resetSplit() {
    this.updateSplit(45);
  }

  private updateSplit(pct: number) {
    const clamped = Math.round(Math.min(65, Math.max(30, pct)) * 10) / 10;
    this.splitPercent.set(clamped);
    try {
      localStorage.setItem(this.splitStorageKey, String(clamped));
    } catch {
      // Ignore storage errors
    }
  }

  private readSavedSplit(): number {
    try {
      const saved = Number(localStorage.getItem(this.splitStorageKey));
      if (!Number.isNaN(saved) && saved >= 30 && saved <= 65) {
        return saved;
      }
    } catch {
      // Ignore storage errors
    }
    return 45;
  }
}
