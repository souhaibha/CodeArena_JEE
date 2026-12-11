import { Component, EventEmitter, Input, OnChanges, OnDestroy, Output, SimpleChanges, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { LanguageDto, RunResultDto, SubmissionDetail } from '../../core/models';
import { VerdictBadgeComponent } from '../../shared/verdict-badge.component';
import { Subscription, timer, switchMap, takeWhile } from 'rxjs';

const STARTER_TEMPLATES: Record<string, string> = {
  java: `import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        // Write your solution here
        
    }
}
`,
  python: `import sys

def solve():
    data = sys.stdin.read().strip().split()
    # Write your solution here

if __name__ == "__main__":
    solve()
`
};

@Component({
  selector: 'app-code-editor',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, VerdictBadgeComponent],
  template: `
    <div class="flex flex-col flex-1 h-full bg-surface">
      <!-- Editor Toolbar -->
      <div class="px-lg py-sm border-b border-outline bg-surface-subtle flex items-center justify-between">
        <div class="flex items-center gap-sm">
          <label for="language-select" class="sr-only">Language</label>
          <select
            id="language-select"
            [(ngModel)]="selectedLanguage"
            (ngModelChange)="onLanguageChange($event)"
            class="px-md py-xs rounded border border-outline bg-surface font-code text-code-sm text-on-surface focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
          >
            @for (lang of availableLanguages; track lang.code) {
              <option [value]="lang.code">{{ lang.name }} ({{ lang.fileName }})</option>
            }
          </select>
        </div>

        <button
          type="button"
          (click)="resetTemplate()"
          aria-label="Reset code to template"
          title="Reset code"
          class="inline-flex items-center gap-xs px-sm py-xs rounded text-on-surface-muted hover:bg-surface hover:text-on-surface border border-transparent hover:border-outline focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary transition-colors duration-state-change ease-state-change"
        >
          <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/>
            <path d="M3 3v5h5"/>
          </svg>
          <span class="font-label text-label-sm">Reset</span>
        </button>
      </div>

      <!-- Light-Theme Code Editor with Line Numbers -->
      <div class="flex-1 flex bg-surface border-b border-outline overflow-auto min-h-[320px]">
        <div
          aria-hidden="true"
          class="py-lg px-md bg-surface-subtle border-r border-outline text-right select-none font-code text-code-md text-on-surface-muted tabular-nums leading-[20px]"
        >
          @for (line of lineNumbers; track line) {
            <div>{{ line }}</div>
          }
        </div>
        <textarea
          [(ngModel)]="sourceCode"
          spellcheck="false"
          aria-label="Source code editor"
          placeholder="Write your solution here..."
          class="code-font flex-1 p-lg font-code text-code-md text-on-surface bg-surface leading-[20px] resize-none focus:outline-none min-h-[320px]"
        ></textarea>
      </div>

      <!-- Bottom Console Panel -->
      @if (errorBanner || runResult || activeSubmission) {
        <div class="flex flex-col border-b border-outline bg-surface max-h-80 overflow-y-auto">
          <div class="px-lg py-sm border-b border-outline bg-surface-subtle flex items-center justify-between">
            <span class="font-label text-label-md text-primary">Test results</span>
            @if (activeSubmission) {
              <a
                [routerLink]="['/submissions', activeSubmission.id]"
                class="font-label text-label-sm text-primary hover:underline"
              >
                Submission #{{ activeSubmission.id }} →
              </a>
            }
          </div>

          <div class="p-lg flex flex-col gap-md">
            @if (errorBanner) {
              <div role="alert" class="rounded border border-verdict-wa bg-verdict-wa-bg px-md py-sm font-body text-body-sm text-on-verdict-wa-bg">
                {{ errorBanner }}
              </div>
            }

            @if (runResult; as rr) {
              <div class="flex items-center justify-between">
                <div class="flex items-center gap-md">
                  <app-verdict-badge [verdict]="rr.verdict" />
                  <span class="font-code text-code-sm text-on-surface tabular-nums">
                    {{ rr.passedCount }}/{{ rr.totalCount }} sample tests passed
                  </span>
                </div>
                <span class="font-code text-code-sm text-on-surface-muted tabular-nums">{{ rr.runtimeMs }} ms</span>
              </div>

              @if (rr.compileOutput) {
                <pre class="p-md rounded border border-outline bg-surface-subtle font-code text-code-sm text-on-surface overflow-x-auto">{{ rr.compileOutput }}</pre>
              }

              @for (t of rr.tests; track t.testNumber) {
                <div class="p-md rounded border border-outline bg-surface flex flex-col gap-sm">
                  <div class="flex items-center justify-between">
                    <div class="flex items-center gap-md">
                      <span class="font-label text-label-md text-on-surface">Sample {{ t.testNumber }}</span>
                      <app-verdict-badge [verdict]="t.verdict" />
                    </div>
                    <span class="font-code text-code-sm text-on-surface-muted tabular-nums">
                      {{ t.runtimeMs != null ? t.runtimeMs + ' ms' : '' }}
                    </span>
                  </div>

                  @if (t.verdict !== 'AC' && (t.expectedOutput || t.actualOutput)) {
                    <div class="grid grid-cols-1 md:grid-cols-2 gap-md">
                      <div class="flex flex-col gap-xs">
                        <span class="font-label text-label-sm text-on-surface-muted">Expected</span>
                        <pre class="px-md py-sm rounded border border-outline bg-surface-subtle font-code text-code-sm text-on-surface overflow-x-auto">{{ t.expectedOutput }}</pre>
                      </div>
                      <div class="flex flex-col gap-xs">
                        <span class="font-label text-label-sm text-on-surface-muted">Your output</span>
                        <pre class="px-md py-sm rounded border border-verdict-wa bg-verdict-wa-bg font-code text-code-sm text-on-verdict-wa-bg overflow-x-auto">{{ t.actualOutput }}</pre>
                      </div>
                    </div>
                  }
                </div>
              }
            }

            @if (activeSubmission; as sub) {
              <div class="flex items-center justify-between">
                <div class="flex items-center gap-md">
                  <app-verdict-badge [verdict]="sub.verdict" [status]="sub.status" />
                  @if (sub.status === 'DONE') {
                    <span class="font-code text-code-sm text-on-surface tabular-nums">
                      {{ sub.passedCount }}/{{ sub.totalCount }} tests passed
                    </span>
                  } @else {
                    <span class="font-body text-body-sm text-on-surface-muted">
                      Running in isolated sandbox...
                    </span>
                  }
                </div>
                @if (sub.runtimeMs != null) {
                  <span class="font-code text-code-sm text-on-surface-muted tabular-nums">{{ sub.runtimeMs }} ms</span>
                }
              </div>

              @if (sub.compileOutput) {
                <pre class="p-md rounded border border-outline bg-surface-subtle font-code text-code-sm text-on-surface overflow-x-auto">{{ sub.compileOutput }}</pre>
              }
            }
          </div>
        </div>
      }

      <!-- Bottom Action Bar -->
      <div class="px-lg py-md bg-surface-subtle flex flex-wrap items-center justify-between gap-md shrink-0">
        <span class="font-body text-body-sm text-on-surface-muted">Submit runs all tests, including hidden ones.</span>
        <div class="flex items-center gap-md">
          <button
            type="button"
            (click)="runSamples()"
            [disabled]="busy"
            class="inline-flex items-center justify-center px-lg py-sm rounded bg-surface text-on-surface border border-outline hover:bg-surface-subtle hover:border-outline-strong disabled:opacity-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary transition-colors duration-state-change ease-state-change font-label text-label-md"
          >
            {{ running ? 'Running...' : 'Run (sample tests)' }}
          </button>
          <button
            type="button"
            (click)="submitCode()"
            [disabled]="busy"
            class="inline-flex items-center justify-center px-lg py-sm rounded bg-primary text-on-primary hover:bg-primary-hover disabled:opacity-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary transition-colors duration-state-change ease-state-change font-label text-label-md"
          >
            {{ submitting ? 'Submitting...' : 'Submit' }}
          </button>
        </div>
      </div>
    </div>
  `
})
export class CodeEditorComponent implements OnChanges, OnDestroy {
  private readonly api = inject(ApiService);

  @Input({ required: true }) problemId!: number;
  @Input() languages: LanguageDto[] = [];
  @Output() solvedChange = new EventEmitter<void>();

  selectedLanguage = 'java';
  sourceCode = STARTER_TEMPLATES['java'];

  running = false;
  submitting = false;
  errorBanner = '';

  runResult: RunResultDto | null = null;
  activeSubmission: SubmissionDetail | null = null;

  private pollSub?: Subscription;

  get lineNumbers(): number[] {
    const count = Math.max(12, this.sourceCode.split('\n').length);
    return Array.from({ length: count }, (_, i) => i + 1);
  }

  get availableLanguages(): LanguageDto[] {
    return this.languages.length > 0
      ? this.languages
      : [
          { id: 1, code: 'java', name: 'Java 21', fileName: 'Main.java' },
          { id: 2, code: 'python', name: 'Python 3', fileName: 'solution.py' }
        ];
  }

  get busy(): boolean {
    return this.running || this.submitting;
  }

  ngOnChanges(changes: SimpleChanges) {
    if (changes['problemId'] && !changes['problemId'].firstChange) {
      this.stopPolling();
      this.runResult = null;
      this.activeSubmission = null;
      this.errorBanner = '';
    }
  }

  onLanguageChange(code: string) {
    this.sourceCode = STARTER_TEMPLATES[code] ?? '';
  }

  resetTemplate() {
    this.sourceCode = STARTER_TEMPLATES[this.selectedLanguage] ?? '';
  }

  runSamples() {
    if (!this.sourceCode.trim()) {
      this.errorBanner = 'Please enter source code before running.';
      return;
    }
    this.stopPolling();
    this.running = true;
    this.errorBanner = '';
    this.runResult = null;
    this.activeSubmission = null;

    this.api.runSampleTests(this.problemId, this.selectedLanguage, this.sourceCode).subscribe({
      next: (res) => {
        this.running = false;
        this.runResult = res;
      },
      error: (err) => {
        this.running = false;
        this.errorBanner = err?.error?.message || 'Error running sample tests.';
      }
    });
  }

  submitCode() {
    if (!this.sourceCode.trim()) {
      this.errorBanner = 'Please enter source code before submitting.';
      return;
    }
    this.stopPolling();
    this.submitting = true;
    this.errorBanner = '';
    this.runResult = null;
    this.activeSubmission = null;

    this.api.submitSolution(this.problemId, this.selectedLanguage, this.sourceCode).subscribe({
      next: (created) => {
        this.pollSub = timer(0, 1000)
          .pipe(
            switchMap(() => this.api.getSubmission(created.id)),
            takeWhile((sub) => sub.status !== 'DONE', true)
          )
          .subscribe({
            next: (sub) => {
              this.activeSubmission = sub;
              if (sub.status === 'DONE') {
                this.submitting = false;
                if (sub.verdict === 'AC') {
                  this.solvedChange.emit();
                }
              }
            },
            error: (err) => {
              this.submitting = false;
              this.errorBanner = err?.error?.message || 'Error retrieving verdict.';
            }
          });
      },
      error: (err) => {
        this.submitting = false;
        this.errorBanner = err?.error?.message || 'Submission failed.';
      }
    });
  }

  private stopPolling() {
    this.pollSub?.unsubscribe();
    this.pollSub = undefined;
  }

  ngOnDestroy() {
    this.stopPolling();
  }
}
