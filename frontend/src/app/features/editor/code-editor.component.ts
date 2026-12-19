import {
  AfterViewInit,
  Component,
  ElementRef,
  EventEmitter,
  Input,
  OnChanges,
  OnDestroy,
  Output,
  SimpleChanges,
  ViewChild,
  inject
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { basicSetup } from 'codemirror';
import { EditorState, Compartment } from '@codemirror/state';
import { EditorView, keymap } from '@codemirror/view';
import { indentWithTab } from '@codemirror/commands';
import { indentUnit, HighlightStyle, syntaxHighlighting } from '@codemirror/language';
import { tags as t } from '@lezer/highlight';
import { java } from '@codemirror/lang-java';
import { python } from '@codemirror/lang-python';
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

const ACADEMIC_LIGHT_THEME = EditorView.theme({
  '&': {
    backgroundColor: '#0B1120',
    color: '#E2E8F0',
    fontFamily: 'var(--font-code)',
    fontSize: '13.5px',
    height: '100%'
  },
  '.cm-scroller': {
    overflow: 'auto',
    fontFamily: 'var(--font-code)',
    lineHeight: '22px'
  },
  '.cm-content': {
    padding: '18px 0',
    caretColor: '#60A5FA'
  },
  '.cm-line': {
    padding: '0 20px'
  },
  '.cm-gutters': {
    backgroundColor: '#0F172A',
    color: '#64748B',
    borderRight: '1px solid #1E293B',
    minWidth: '48px'
  },
  '.cm-activeLineGutter': {
    backgroundColor: '#1E293B',
    color: '#93C5FD'
  },
  '.cm-activeLine': {
    backgroundColor: 'rgba(30, 41, 59, 0.45)'
  },
  '&.cm-focused': {
    outline: 'none'
  },
  '.cm-cursor, .cm-dropCursor': {
    borderLeftColor: '#60A5FA'
  },
  '.cm-selectionBackground, ::selection': {
    backgroundColor: 'rgba(37, 99, 235, 0.35) !important'
  }
}, { dark: true });

const DARK_SYNTAX_HIGHLIGHT = HighlightStyle.define([
  { tag: [t.keyword, t.modifier, t.controlKeyword], color: '#C4B5FD' },
  { tag: [t.typeName, t.className, t.namespace], color: '#93C5FD' },
  { tag: [t.function(t.variableName), t.function(t.propertyName)], color: '#60A5FA' },
  { tag: [t.string, t.special(t.string)], color: '#6EE7B7' },
  { tag: [t.number, t.bool, t.null], color: '#FCD34D' },
  { tag: [t.comment, t.lineComment, t.blockComment], color: '#64748B', fontStyle: 'italic' },
  { tag: [t.operator, t.punctuation], color: '#94A3B8' },
  { tag: [t.variableName, t.propertyName], color: '#E2E8F0' }
]);

@Component({
  selector: 'app-code-editor',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, VerdictBadgeComponent],
  template: `
    <div class="flex flex-col flex-1 h-full bg-[#0B1120] text-slate-200">
      <!-- Dark IDE Toolbar (Synced with Figma Screen 03) -->
      <div class="px-lg py-sm border-b border-[#1E293B] bg-[#111827] flex items-center justify-between gap-md">
        <div class="flex items-center gap-md">
          <div class="hidden sm:flex items-center gap-1.5" aria-hidden="true">
            <span class="w-2.5 h-2.5 rounded-full bg-rose-500/80"></span>
            <span class="w-2.5 h-2.5 rounded-full bg-amber-400/80"></span>
            <span class="w-2.5 h-2.5 rounded-full bg-emerald-500/80"></span>
          </div>
          <label for="language-select" class="sr-only">Language</label>
          <select
            id="language-select"
            [(ngModel)]="selectedLanguage"
            (ngModelChange)="onLanguageChange($event)"
            class="px-md py-1.5 rounded border border-[#334155] bg-[#1E293B] font-code text-code-sm text-slate-100 focus:border-blue-400 focus:ring-2 focus:ring-blue-500/30 focus:outline-none"
          >
            @for (lang of availableLanguages; track lang.code) {
              <option [value]="lang.code" class="bg-[#0F172A] text-slate-100">{{ lang.name }} ({{ lang.fileName }})</option>
            }
          </select>
        </div>

        <button
          type="button"
          (click)="resetTemplate()"
          aria-label="Reset code to template"
          title="Reset code"
          class="inline-flex items-center gap-xs px-md py-1.5 rounded text-slate-400 hover:bg-[#1E293B] hover:text-slate-100 border border-transparent hover:border-[#334155] focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-400 transition-colors duration-state-change ease-state-change"
        >
          <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/>
            <path d="M3 3v5h5"/>
          </svg>
          <span class="font-label text-label-sm">Reset template</span>
        </button>
      </div>

      <!-- CodeMirror 6 Dark Editor -->
      <div
        #editorHost
        class="flex-1 min-h-[380px] max-h-[62vh] overflow-hidden border-b border-[#1E293B] bg-[#0B1120]"
      ></div>

      <!-- Bottom Dark Console Drawer -->
      @if (errorBanner || runResult || activeSubmission) {
        <div class="flex flex-col border-b border-[#1E293B] bg-[#111827] max-h-80 overflow-y-auto">
          <div class="px-lg py-sm border-b border-[#1E293B] bg-[#0F172A] flex items-center justify-between">
            <span class="font-code text-code-sm font-semibold text-blue-300 uppercase tracking-wider">Test Results</span>
            @if (activeSubmission) {
              <a
                [routerLink]="['/submissions', activeSubmission.id]"
                class="font-label text-label-sm text-blue-300 hover:text-blue-200 hover:underline"
              >
                Open submission #{{ activeSubmission.id }} →
              </a>
            }
          </div>

          <div class="p-lg flex flex-col gap-md">
            @if (errorBanner) {
              <div role="alert" class="rounded border border-rose-500/40 bg-rose-950/60 px-md py-sm font-body text-body-sm text-rose-200">
                {{ errorBanner }}
              </div>
            }

            @if (runResult; as rr) {
              <div class="flex items-center justify-between">
                <div class="flex items-center gap-md">
                  <app-verdict-badge [verdict]="rr.verdict" />
                  <span class="font-code text-code-sm text-slate-200 tabular-nums">
                    {{ rr.passedCount }}/{{ rr.totalCount }} sample tests passed
                  </span>
                </div>
                <span class="font-code text-code-sm text-slate-400 tabular-nums">{{ rr.runtimeMs }} ms</span>
              </div>

              @if (rr.compileOutput) {
                <pre class="p-md rounded border border-[#1E293B] bg-[#0B1120] font-code text-code-sm text-rose-200 overflow-x-auto">{{ rr.compileOutput }}</pre>
              }

              @for (t of rr.tests; track t.testNumber) {
                <div class="p-md rounded border border-[#1E293B] bg-[#0B1120] flex flex-col gap-sm">
                  <div class="flex items-center justify-between">
                    <div class="flex items-center gap-md">
                      <span class="font-label text-label-md text-slate-100">Sample {{ t.testNumber }}</span>
                      <app-verdict-badge [verdict]="t.verdict" />
                    </div>
                    <span class="font-code text-code-sm text-slate-400 tabular-nums">
                      {{ t.runtimeMs != null ? t.runtimeMs + ' ms' : '' }}
                    </span>
                  </div>

                  @if (t.verdict !== 'AC' && (t.expectedOutput || t.actualOutput)) {
                    <div class="grid grid-cols-1 md:grid-cols-2 gap-md">
                      <div class="flex flex-col gap-xs">
                        <span class="font-label text-label-sm text-slate-400">Expected</span>
                        <pre class="px-md py-sm rounded border border-[#1E293B] bg-[#111827] font-code text-code-sm text-slate-200 overflow-x-auto">{{ t.expectedOutput }}</pre>
                      </div>
                      <div class="flex flex-col gap-xs">
                        <span class="font-label text-label-sm text-slate-400">Your output</span>
                        <pre class="px-md py-sm rounded border border-rose-500/40 bg-rose-950/50 font-code text-code-sm text-rose-200 overflow-x-auto">{{ t.actualOutput }}</pre>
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
                    <span class="font-code text-code-sm text-slate-200 tabular-nums">
                      {{ sub.passedCount }}/{{ sub.totalCount }} tests passed
                    </span>
                  } @else {
                    <span class="font-body text-body-sm text-slate-400">
                      Running in isolated Docker sandbox...
                    </span>
                  }
                </div>
                @if (sub.runtimeMs != null) {
                  <span class="font-code text-code-sm text-slate-400 tabular-nums">{{ sub.runtimeMs }} ms</span>
                }
              </div>

              @if (sub.compileOutput) {
                <pre class="p-md rounded border border-[#1E293B] bg-[#0B1120] font-code text-code-sm text-rose-200 overflow-x-auto">{{ sub.compileOutput }}</pre>
              }
            }
          </div>
        </div>
      }

      <!-- Bottom Dark Action Bar -->
      <div class="px-lg py-md bg-[#111827] flex flex-wrap items-center justify-between gap-md shrink-0">
        <span class="font-body text-label-sm text-slate-400">{{previewMode ? 'Preview mode · only sample tests can be run.' : 'Tab inserts indentation · Submit runs all visible + hidden tests.'}}</span>
        <div class="flex items-center gap-md">
          <button
            type="button"
            (click)="runSamples()"
            [disabled]="busy"
            class="inline-flex items-center justify-center px-lg py-sm rounded bg-[#1E293B] text-slate-100 border border-[#334155] hover:bg-[#334155] disabled:opacity-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-400 transition-colors duration-state-change ease-state-change font-label text-label-md"
          >
            {{ running ? 'Running...' : 'Run Samples' }}
          </button>
          @if(!previewMode){<button
            type="button"
            (click)="submitCode()"
            [disabled]="busy"
            class="inline-flex items-center justify-center px-xl py-sm rounded ca-btn-primary disabled:opacity-50 font-label text-label-md"
          >
            {{ submitting ? 'Submitting...' : 'Submit Solution' }}
          </button>}
        </div>
      </div>
    </div>
  `
})
export class CodeEditorComponent implements AfterViewInit, OnChanges, OnDestroy {
  private readonly api = inject(ApiService);

  @ViewChild('editorHost') editorHost!: ElementRef<HTMLDivElement>;

  @Input({ required: true }) problemId!: number;
  @Input() previewMode = false;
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
  private editorView?: EditorView;
  private readonly languageCompartment = new Compartment();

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

  ngAfterViewInit() {
    const startState = EditorState.create({
      doc: this.sourceCode,
      extensions: [
        basicSetup,
        ACADEMIC_LIGHT_THEME,
        syntaxHighlighting(DARK_SYNTAX_HIGHLIGHT),
        indentUnit.of('    '),
        keymap.of([indentWithTab]),
        this.languageCompartment.of(this.languageExtension(this.selectedLanguage)),
        EditorView.updateListener.of((update) => {
          if (update.docChanged) {
            this.sourceCode = update.state.doc.toString();
          }
        })
      ]
    });

    this.editorView = new EditorView({
      state: startState,
      parent: this.editorHost.nativeElement
    });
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
    const template = STARTER_TEMPLATES[code] ?? '';
    this.setEditorContent(template, code);
  }

  resetTemplate() {
    const template = STARTER_TEMPLATES[this.selectedLanguage] ?? '';
    this.setEditorContent(template, this.selectedLanguage);
  }

  private setEditorContent(doc: string, languageCode: string) {
    this.sourceCode = doc;
    if (!this.editorView) return;
    this.editorView.dispatch({
      changes: { from: 0, to: this.editorView.state.doc.length, insert: doc },
      effects: this.languageCompartment.reconfigure(this.languageExtension(languageCode))
    });
  }

  private languageExtension(code: string) {
    return code === 'python' ? python() : java();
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
    this.editorView?.destroy();
  }
}
