import {
  AfterViewInit,
  Component,
  ElementRef,
  EventEmitter,
  HostListener,
  Input,
  OnChanges,
  OnDestroy,
  OnInit,
  Output,
  SimpleChanges,
  ViewChild,
  effect,
  inject
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { basicSetup } from 'codemirror';
import { EditorState, Compartment, Prec } from '@codemirror/state';
import { EditorView, keymap } from '@codemirror/view';
import { indentWithTab } from '@codemirror/commands';
import { indentUnit, HighlightStyle, syntaxHighlighting } from '@codemirror/language';
import { tags as t } from '@lezer/highlight';
import { java } from '@codemirror/lang-java';
import { python } from '@codemirror/lang-python';
import { ApiService } from '../../core/api.service';
import { AuthService } from '../../core/auth.service';
import { ThemeService } from '../../core/theme.service';
import { I18nService } from '../../core/i18n.service';
import { ToastService } from '../../core/toast.service';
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

const EDITOR_LIGHT_THEME = [
  EditorView.theme({
    '&': { backgroundColor: '#FFFFFF', color: '#1F2328', fontFamily: 'var(--font-code)', fontSize: '13.5px', height: '100%' },
    '.cm-scroller': { overflow: 'auto', fontFamily: 'var(--font-code)', lineHeight: '22px' },
    '.cm-content': { padding: '18px 0', caretColor: '#0A0A0A' },
    '.cm-line': { padding: '0 20px' },
    '.cm-gutters': { backgroundColor: '#F7F7F5', color: '#8E8E93', borderRight: '1px solid #E5E5E3', minWidth: '48px' },
    '.cm-activeLineGutter': { backgroundColor: '#EFEFED', color: '#0A0A0A', fontWeight: '600' },
    '.cm-activeLine': { backgroundColor: 'rgba(10, 10, 10, 0.03)' },
    '&.cm-focused': { outline: 'none' },
    '.cm-matchingBracket': { backgroundColor: 'rgba(9, 105, 218, 0.14)', outline: '1px solid rgba(9, 105, 218, 0.45)', borderRadius: '2px' },
    '.cm-selectionBackground, ::selection': { backgroundColor: 'rgba(9, 105, 218, 0.16) !important' }
  }),
  syntaxHighlighting(HighlightStyle.define([
    { tag: [t.keyword, t.modifier, t.controlKeyword, t.moduleKeyword, t.definitionKeyword], color: '#CF222E', fontWeight: '600' },
    { tag: [t.typeName, t.className, t.namespace, t.standard(t.typeName)], color: '#953800', fontWeight: '600' },
    { tag: [t.function(t.variableName), t.function(t.propertyName), t.function(t.definition(t.variableName))], color: '#8250DF', fontWeight: '500' },
    { tag: [t.string, t.special(t.string), t.character], color: '#116329' },
    { tag: [t.number, t.integer, t.float, t.bool, t.null, t.atom], color: '#0550AE' },
    { tag: [t.comment, t.lineComment, t.blockComment, t.docComment], color: '#6E7781', fontStyle: 'italic' },
    { tag: [t.operator, t.operatorKeyword, t.arithmeticOperator, t.logicOperator, t.compareOperator], color: '#CF222E' },
    { tag: [t.punctuation, t.bracket, t.paren, t.brace, t.squareBracket], color: '#57606A' },
    { tag: [t.propertyName, t.attributeName], color: '#0550AE' },
    { tag: [t.variableName, t.self], color: '#1F2328' },
    { tag: [t.annotation, t.meta], color: '#8250DF' }
  ]))
];

const EDITOR_DARK_THEME = [
  EditorView.theme({
    '&': { backgroundColor: '#1A1E26', color: '#D5DBE5', fontFamily: 'var(--font-code)', fontSize: '13.5px', height: '100%' },
    '.cm-scroller': { overflow: 'auto', fontFamily: 'var(--font-code)', lineHeight: '22px' },
    '.cm-content': { padding: '18px 0', caretColor: '#B8C3D4' },
    '.cm-line': { padding: '0 20px' },
    '.cm-gutters': { backgroundColor: '#15181F', color: '#697386', borderRight: '1px solid #2C3240', minWidth: '48px' },
    '.cm-activeLineGutter': { backgroundColor: '#232834', color: '#D5DBE5', fontWeight: '600' },
    '.cm-activeLine': { backgroundColor: 'rgba(213, 219, 229, 0.045)' },
    '&.cm-focused': { outline: 'none' },
    '.cm-cursor, .cm-dropCursor': { borderLeftColor: '#B8C3D4' },
    '.cm-matchingBracket': { backgroundColor: 'rgba(138, 188, 235, 0.16)', outline: '1px solid rgba(138, 188, 235, 0.38)', borderRadius: '2px' },
    '.cm-selectionBackground, ::selection': { backgroundColor: 'rgba(147, 168, 200, 0.26) !important' }
  }, { dark: true }),
  syntaxHighlighting(HighlightStyle.define([
    { tag: [t.keyword, t.modifier, t.controlKeyword, t.moduleKeyword, t.definitionKeyword], color: '#E48D88', fontWeight: '600' },
    { tag: [t.typeName, t.className, t.namespace, t.standard(t.typeName)], color: '#E3B279', fontWeight: '600' },
    { tag: [t.function(t.variableName), t.function(t.propertyName), t.function(t.definition(t.variableName))], color: '#C2A3E8', fontWeight: '500' },
    { tag: [t.string, t.special(t.string), t.character], color: '#8FD09B' },
    { tag: [t.number, t.integer, t.float, t.bool, t.null, t.atom], color: '#8ABCEB' },
    { tag: [t.comment, t.lineComment, t.blockComment, t.docComment], color: '#7D889D', fontStyle: 'italic' },
    { tag: [t.operator, t.operatorKeyword, t.arithmeticOperator, t.logicOperator, t.compareOperator], color: '#E48D88' },
    { tag: [t.punctuation, t.bracket, t.paren, t.brace, t.squareBracket], color: '#9AA4B4' },
    { tag: [t.propertyName, t.attributeName], color: '#8ABCEB' },
    { tag: [t.variableName, t.self], color: '#D5DBE5' },
    { tag: [t.annotation, t.meta], color: '#C2A3E8' }
  ]))
];

@Component({
  selector: 'app-code-editor',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, VerdictBadgeComponent],
  template: `
    <div class="flex flex-col flex-1 min-h-0 h-full bg-surface text-on-surface">
      <!-- Monochrome Editor Toolbar with Active Language Icon -->
      <div class="px-lg py-sm border-b border-outline bg-surface-subtle flex flex-wrap items-center justify-between gap-md shrink-0">
        <div class="flex items-center gap-sm">
          <!-- Crisp Monochrome Runtime Icon -->
          <span class="inline-flex items-center justify-center w-7 h-7 rounded border border-outline bg-surface text-on-surface" aria-hidden="true">
            @if (selectedLanguage === 'python') {
              <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
                <path d="M12 3H8.5A2.5 2.5 0 0 0 6 5.5V9h6v1.5H5.5A2.5 2.5 0 0 0 3 13v2.5A2.5 2.5 0 0 0 5.5 18H8" />
                <path d="M12 21h3.5a2.5 2.5 0 0 0 2.5-2.5V15h-6v-1.5h6.5A2.5 2.5 0 0 0 21 11V8.5A2.5 2.5 0 0 0 18.5 6H16" />
              </svg>
            } @else {
              <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
                <path d="M9.5 3.5c0 1.4-1.5 1.8-1.5 3.2M13.5 3.5c0 1.4-1.5 1.8-1.5 3.2" />
                <path d="M5 10h10v5a5 5 0 0 1-10 0v-5Z" />
                <path d="M15 11.5h2a2 2 0 0 1 0 4h-2" />
              </svg>
            }
          </span>
          <label for="language-select" class="sr-only">Language</label>
          <select
            id="language-select"
            [(ngModel)]="selectedLanguage"
            (ngModelChange)="onLanguageChange($event)"
            class="px-md py-1.5 rounded border border-outline bg-surface font-code text-code-sm text-on-surface focus:border-on-surface focus:outline-none"
          >
            @for (lang of availableLanguages; track lang.code) {
              <option [value]="lang.code">{{ lang.name }} ({{ lang.fileName }})</option>
            }
          </select>
        </div>

        <div class="flex items-center gap-md">
          <span
            class="hidden md:inline-flex items-center gap-1.5 px-2 py-0.5 rounded border border-outline bg-surface font-code text-[10.5px] text-on-surface-muted"
            title="Active syntax highlighting"
          >
            <span class="inline-flex items-center gap-0.5" aria-hidden="true">
              <span class="w-1.5 h-1.5 rounded-full bg-[#FF7B72]"></span>
              <span class="w-1.5 h-1.5 rounded-full bg-[#FFA657]"></span>
              <span class="w-1.5 h-1.5 rounded-full bg-[#D2A8FF]"></span>
            </span>
            <span>Syntax · {{ selectedLanguage === 'python' ? 'PY' : 'JAVA' }}</span>
          </span>
          @if (!previewMode && saveState !== 'idle') {
            <span
              class="hidden sm:inline-flex items-center gap-1.5 font-code text-[11px] text-on-surface-muted"
              aria-live="polite"
            >
              <span
                class="w-1.5 h-1.5 rounded-full"
                [ngClass]="saveState === 'saving' ? 'bg-amber-500 animate-pulse' : 'bg-emerald-500'"
                aria-hidden="true"
              ></span>
              <span>{{ saveState === 'saving' ? i18n.pick('Enregistrement…', 'Saving…') : i18n.pick('Enregistré', 'Saved') }}</span>
            </span>
          }
          <span class="hidden sm:inline font-code text-[11px] text-on-surface-muted tabular-nums">
            Ln {{ cursorLine }}, Col {{ cursorCol }}
          </span>
          <button
            type="button"
            (click)="resetTemplate()"
            [attr.aria-label]="i18n.pick('Réinitialiser le code au modèle', 'Reset code to template')"
            [title]="i18n.pick('Réinitialiser le code', 'Reset code')"
            class="inline-flex items-center gap-xs px-md py-1.5 rounded text-on-surface-muted hover:bg-surface hover:text-on-surface border border-transparent hover:border-outline transition-colors font-label text-label-sm"
          >
            <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/>
              <path d="M3 3v5h5"/>
            </svg>
            <span>{{ i18n.pick('Réinitialiser', 'Reset') }}</span>
          </button>
        </div>
      </div>

      <!-- Integrity Focus Notice / Strict Lock Banner -->
      @if (!previewMode && (attemptLocked || focusWarningBanner)) {
        <div
          role="status"
          class="px-lg py-2.5 border-b flex flex-wrap items-center justify-between gap-2 font-body text-[12.5px] shrink-0"
          [ngClass]="attemptLocked
            ? 'border-verdict-wa bg-verdict-wa-bg text-on-verdict-wa-bg'
            : 'border-verdict-tle bg-verdict-tle-bg text-on-verdict-tle-bg'"
        >
          <span class="inline-flex items-center gap-2">
            <svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <circle cx="12" cy="12" r="9"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
            </svg>
            <span>
              {{ attemptLocked
                ? 'Supervised lab mode: leaving this page locked submissions for this attempt.'
                : focusWarningBanner }}
            </span>
          </span>
          @if (!attemptLocked) {
            <button type="button" (click)="focusWarningBanner = ''" class="font-code text-[11px] underline opacity-80 hover:opacity-100">
              Dismiss
            </button>
          }
        </div>
      }

      <!-- CodeMirror 6 Dynamic Light/Dark Editor -->
      <div
        #editorHost
        class="flex-1 min-h-[380px] overflow-hidden border-b border-outline bg-surface"
      ></div>

      <!-- Bottom Console Drawer -->
      @if (errorBanner || runResult || activeSubmission) {
        <div class="flex flex-col border-b border-outline bg-surface max-h-80 overflow-y-auto">
          <div class="px-lg py-sm border-b border-outline bg-surface-subtle flex items-center justify-between">
            <span class="font-code text-[11px] font-semibold text-on-surface-muted uppercase tracking-wider">{{ i18n.pick('Résultats des tests', 'Test Results') }}</span>
            @if (activeSubmission) {
              <a
                [routerLink]="['/submissions', activeSubmission.id]"
                class="ca-action-btn !h-7"
              >
                <span>{{ i18n.pick('Soumission', 'Submission') }} #{{ activeSubmission.id }}</span>
                <span aria-hidden="true">↗</span>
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
                    {{ rr.passedCount }}/{{ rr.totalCount }} {{ i18n.pick('exemples réussis', 'sample tests passed') }}
                  </span>
                </div>
                <span class="font-code text-code-sm text-on-surface-muted tabular-nums">{{ rr.runtimeMs }} ms</span>
              </div>

              @if (rr.compileOutput) {
                <pre class="p-md rounded border border-outline bg-surface-subtle font-code text-code-sm text-on-verdict-wa-bg overflow-x-auto">{{ rr.compileOutput }}</pre>
              }

              @for (t of rr.tests; track t.testNumber) {
                <div class="p-md rounded border border-outline bg-surface-subtle flex flex-col gap-sm">
                  <div class="flex items-center justify-between">
                    <div class="flex items-center gap-md">
                      <span class="font-label text-label-md text-on-surface">{{ i18n.pick('Exemple', 'Sample') }} {{ t.testNumber }}</span>
                      <app-verdict-badge [verdict]="t.verdict" />
                    </div>
                    <span class="font-code text-code-sm text-on-surface-muted tabular-nums">
                      {{ t.runtimeMs != null ? t.runtimeMs + ' ms' : '' }}
                    </span>
                  </div>

                  @if (t.verdict !== 'AC' && (t.expectedOutput || t.actualOutput)) {
                    <div class="grid grid-cols-1 md:grid-cols-2 gap-md">
                      <div class="flex flex-col gap-xs">
                        <span class="font-label text-label-sm text-on-surface-muted">{{ i18n.pick('Attendu', 'Expected') }}</span>
                        <pre class="px-md py-sm rounded border border-outline bg-surface font-code text-code-sm text-on-surface overflow-x-auto">{{ t.expectedOutput }}</pre>
                      </div>
                      <div class="flex flex-col gap-xs">
                        <span class="font-label text-label-sm text-on-surface-muted">{{ i18n.pick('Votre sortie', 'Your output') }}</span>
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
                      {{ sub.passedCount }}/{{ sub.totalCount }} {{ i18n.pick('tests réussis', 'tests passed') }}
                    </span>
                  } @else {
                    <span class="font-body text-body-sm text-on-surface-muted">
                      {{ i18n.pick('Exécution dans le conteneur Docker isolé…', 'Running in isolated Docker sandbox...') }}
                    </span>
                  }
                </div>
                @if (sub.runtimeMs != null) {
                  <span class="font-code text-code-sm text-on-surface-muted tabular-nums">{{ sub.runtimeMs }} ms</span>
                }
              </div>

              @if (sub.compileOutput) {
                <pre class="p-md rounded border border-outline bg-surface-subtle font-code text-code-sm text-on-verdict-wa-bg overflow-x-auto">{{ sub.compileOutput }}</pre>
              }
            }
          </div>
        </div>
      }

      <!-- Bottom Action Bar -->
      <div class="px-lg py-md bg-surface-subtle flex flex-wrap items-center justify-between gap-md shrink-0">
        <span class="font-body text-label-sm text-on-surface-muted">
          {{ previewMode ? i18n.pick('Mode aperçu · seuls les tests d’exemple peuvent être exécutés.', 'Preview mode · only sample tests can be run.') : i18n.pick('Tab indente · Soumettre évalue tous les tests visibles et cachés.', 'Tab indents · Submit evaluates all visible & hidden tests.') }}
        </span>
        <div class="flex items-center gap-md">
          <button
            type="button"
            (click)="runSamples()"
            [disabled]="busy"
            [title]="i18n.pick('Tester les exemples (Ctrl+Entrée)', 'Run sample tests (Ctrl+Enter)')"
            class="inline-flex items-center justify-center gap-2 px-lg py-sm rounded ca-btn-secondary disabled:opacity-50 font-label text-label-md"
          >
            <span>{{ running ? i18n.pick('Exécution…', 'Running...') : i18n.pick('Tester les exemples', 'Run Samples') }}</span>
            @if (!running) {
              <kbd class="hidden sm:inline-flex ca-kbd">{{ modKey }}↵</kbd>
            }
          </button>
          @if(!previewMode){<button
            type="button"
            (click)="submitCode()"
            [disabled]="busy || attemptLocked"
            [title]="i18n.pick('Soumettre la solution (Ctrl+Maj+Entrée)', 'Submit solution (Ctrl+Shift+Enter)')"
            class="inline-flex items-center justify-center gap-2 px-xl py-sm rounded ca-btn-primary disabled:opacity-50 font-label text-label-md"
          >
            <span>{{ submitting ? i18n.pick('Évaluation…', 'Submitting...') : i18n.pick('Soumettre', 'Submit Solution') }}</span>
            @if (!submitting) {
              <span class="hidden sm:inline-flex items-center px-1.5 py-0.5 rounded-sm border border-current/25 font-code text-[10px] opacity-80">⇧{{ modKey }}↵</span>
            }
          </button>}
        </div>
      </div>
    </div>
  `
})
export class CodeEditorComponent implements OnInit, AfterViewInit, OnChanges, OnDestroy {
  private readonly api = inject(ApiService);
  private readonly auth = inject(AuthService);
  private readonly themeService = inject(ThemeService);
  readonly i18n = inject(I18nService);
  private readonly toast = inject(ToastService);

  @ViewChild('editorHost') editorHost!: ElementRef<HTMLDivElement>;

  @Input({ required: true }) problemId!: number;
  @Input() previewMode = false;
  @Input() languages: LanguageDto[] = [];
  @Input() starterCode: string | null = null;
  @Input() focusThresholdSeconds = 60;
  @Input() strictLockMode = false;
  @Output() solvedChange = new EventEmitter<void>();

  selectedLanguage = 'java';
  sourceCode = STARTER_TEMPLATES['java'];
  saveState: 'idle' | 'saving' | 'saved' = 'idle';
  cursorLine = 1;
  cursorCol = 1;
  readonly modKey =
    typeof navigator !== 'undefined' && /Mac|iPhone|iPad/i.test(navigator.platform || navigator.userAgent)
      ? '⌘'
      : 'Ctrl ';

  running = false;
  submitting = false;
  errorBanner = '';
  focusWarningBanner = '';
  attemptLocked = false;

  runResult: RunResultDto | null = null;
  activeSubmission: SubmissionDetail | null = null;

  private activeLanguage = 'java';
  private pollSub?: Subscription;
  private restoreSub?: Subscription;
  private saveTimerId?: number;
  private suppressDraftSave = false;
  private userEdited = false;
  private hasPendingDraftWrite = false;
  private hiddenSinceMs: number | null = null;
  private pendingTypedChars = 0;
  private pendingPastedChars = 0;
  private editorView?: EditorView;
  private readonly languageCompartment = new Compartment();
  private readonly themeCompartment = new Compartment();

  constructor() {
    effect(() => {
      const dark = this.themeService.theme() === 'dark';
      if (this.editorView) {
        this.editorView.dispatch({
          effects: this.themeCompartment.reconfigure(dark ? EDITOR_DARK_THEME : EDITOR_LIGHT_THEME)
        });
      }
    });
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

  ngOnInit() {
    this.loadProblemDraft(this.problemId, false);
    this.loadExistingSignalState(this.problemId);
  }

  ngAfterViewInit() {
    const startState = EditorState.create({
      doc: this.sourceCode,
      extensions: [
        basicSetup,
        this.themeCompartment.of(this.themeService.isDark() ? EDITOR_DARK_THEME : EDITOR_LIGHT_THEME),
        indentUnit.of('    '),
        Prec.highest(
          keymap.of([
            {
              key: 'Mod-Shift-Enter',
              run: () => {
                if (!this.previewMode && !this.busy) {
                  this.submitCode();
                }
                return true;
              }
            },
            {
              key: 'Mod-Enter',
              run: () => {
                if (!this.busy) {
                  this.runSamples();
                }
                return true;
              }
            }
          ])
        ),
        keymap.of([indentWithTab]),
        this.languageCompartment.of(this.languageExtension(this.selectedLanguage)),
        EditorView.domEventHandlers({
          paste: (event) => {
            if (!this.previewMode && this.auth.role() === 'STUDENT') {
              const text = event.clipboardData?.getData('text/plain') ?? '';
              if (text.length > 0) {
                this.pendingPastedChars += text.length;
              }
            }
            return false;
          }
        }),
        EditorView.updateListener.of((update) => {
          if (update.docChanged) {
            const prevLen = update.startState.doc.length;
            const nextLen = update.state.doc.length;
            this.sourceCode = update.state.doc.toString();
            if (!this.suppressDraftSave) {
              this.userEdited = true;
              if (!this.previewMode && this.auth.role() === 'STUDENT') {
                const added = nextLen - prevLen;
                if (added > 0 && added <= 12) {
                  this.pendingTypedChars += added;
                }
              }
              this.scheduleDraftSave();
            }
          }
          if (update.selectionSet || update.docChanged) {
            const head = update.state.selection.main.head;
            const line = update.state.doc.lineAt(head);
            this.cursorLine = line.number;
            this.cursorCol = head - line.from + 1;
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
      const prevProblemId = changes['problemId'].previousValue as number | undefined;
      if (prevProblemId != null) {
        this.flushDraftSave(prevProblemId, this.activeLanguage);
      }
      this.stopPolling();
      this.restoreSub?.unsubscribe();
      this.runResult = null;
      this.activeSubmission = null;
      this.errorBanner = '';
      this.focusWarningBanner = '';
      this.attemptLocked = false;
      this.hiddenSinceMs = null;
      this.pendingTypedChars = 0;
      this.pendingPastedChars = 0;
      this.loadProblemDraft(this.problemId, true);
      this.loadExistingSignalState(this.problemId);
    }
  }

  @HostListener('document:visibilitychange')
  onVisibilityChange() {
    if (this.previewMode || this.auth.role() !== 'STUDENT' || !this.problemId) return;
    if (document.hidden) {
      this.hiddenSinceMs = Date.now();
    } else if (this.hiddenSinceMs !== null) {
      const awayMs = Math.max(0, Date.now() - this.hiddenSinceMs);
      this.hiddenSinceMs = null;
      if (awayMs >= 1500) {
        const secs = Math.max(1, Math.round(awayMs / 1000));
        this.focusWarningBanner = `You left the page for ${secs}s — focus events are recorded for your teacher.`;
        this.flushSignals(awayMs, 1, this.strictLockMode);
      }
    }
  }

  @HostListener('window:beforeunload')
  onBeforeUnload() {
    this.flushDraftSave(this.problemId, this.activeLanguage);
  }

  onLanguageChange(code: string) {
    this.flushDraftSave(this.problemId, this.activeLanguage);
    this.activeLanguage = code;
    this.selectedLanguage = code;
    this.writeSavedLanguage(this.problemId, code);

    const saved = this.readDraft(this.problemId, code);
    const nextDoc = saved !== null ? saved : this.defaultTemplateFor(code);
    this.saveState = saved !== null ? 'saved' : 'idle';
    this.setEditorContent(nextDoc, code);
  }

  resetTemplate() {
    this.clearSaveTimer();
    this.hasPendingDraftWrite = false;
    this.userEdited = true;
    this.removeDraft(this.problemId, this.activeLanguage);
    this.saveState = 'idle';
    const template = this.defaultTemplateFor(this.activeLanguage);
    this.setEditorContent(template, this.activeLanguage);
    this.toast.info(
      this.i18n.pick('Code réinitialisé', 'Code reset'),
      this.i18n.pick('Le modèle de départ a été restauré.', 'Starter template restored.'),
      2600
    );
  }

  private defaultTemplateFor(code: string): string {
    if (code === 'java' && this.starterCode && this.starterCode.trim().length > 0) {
      return this.starterCode;
    }
    return STARTER_TEMPLATES[code] ?? '';
  }

  private setEditorContent(doc: string, languageCode: string) {
    this.sourceCode = doc;
    if (!this.editorView) return;
    this.suppressDraftSave = true;
    try {
      this.editorView.dispatch({
        changes: { from: 0, to: this.editorView.state.doc.length, insert: doc },
        effects: this.languageCompartment.reconfigure(this.languageExtension(languageCode))
      });
    } finally {
      this.suppressDraftSave = false;
    }
  }

  private loadProblemDraft(problemId: number, updateView: boolean) {
    this.clearSaveTimer();
    this.restoreSub?.unsubscribe();
    this.userEdited = false;

    const savedLang = this.readSavedLanguage(problemId);
    const preferredLang = this.auth.user()?.preferredLanguage === 'python' ? 'python' : 'java';
    const lang = savedLang ?? preferredLang;

    this.selectedLanguage = lang;
    this.activeLanguage = lang;

    const draft = this.readDraft(problemId, lang);
    if (draft !== null) {
      this.saveState = 'saved';
      if (updateView) {
        this.setEditorContent(draft, lang);
      } else {
        this.sourceCode = draft;
      }
      return;
    }

    const starter = this.defaultTemplateFor(lang);
    this.saveState = 'idle';
    if (updateView) {
      this.setEditorContent(starter, lang);
    } else {
      this.sourceCode = starter;
    }

    // Fallback: if this browser has no local draft yet, restore the student's latest submission for this problem
    if (!this.previewMode && this.auth.isLoggedIn()) {
      this.restoreSub = this.api.getMySubmissions(problemId, 0, 1).subscribe({
        next: (page) => {
          const latest = page.items?.[0];
          if (!latest || this.userEdited || this.problemId !== problemId) return;
          this.restoreSub = this.api.getSubmission(latest.id).subscribe({
            next: (detail) => {
              if (!detail?.sourceCode || this.userEdited || this.problemId !== problemId) return;
              const subLang = detail.languageCode === 'python' ? 'python' : 'java';
              this.selectedLanguage = subLang;
              this.activeLanguage = subLang;
              this.writeSavedLanguage(problemId, subLang);
              this.writeDraft(problemId, subLang, detail.sourceCode);
              this.saveState = 'saved';
              this.setEditorContent(detail.sourceCode, subLang);
            },
            error: () => {}
          });
        },
        error: () => {}
      });
    }
  }

  private scheduleDraftSave() {
    if (this.previewMode || this.problemId == null) return;
    this.hasPendingDraftWrite = true;
    this.saveState = 'saving';
    this.clearSaveTimer();
    const targetProblemId = this.problemId;
    const targetLang = this.activeLanguage;
    this.saveTimerId = window.setTimeout(() => {
      this.saveTimerId = undefined;
      this.hasPendingDraftWrite = false;
      this.writeSavedLanguage(targetProblemId, targetLang);
      this.writeDraft(targetProblemId, targetLang, this.sourceCode);
      this.saveState = 'saved';
    }, 300);
  }

  private flushDraftSave(problemId: number | undefined, languageCode: string) {
    if (this.previewMode || problemId == null) return;
    const needsWrite = this.saveTimerId !== undefined || this.hasPendingDraftWrite;
    this.clearSaveTimer();
    this.hasPendingDraftWrite = false;
    if (needsWrite) {
      this.writeSavedLanguage(problemId, languageCode);
      this.writeDraft(problemId, languageCode, this.sourceCode);
      this.saveState = 'saved';
    }
  }

  private clearSaveTimer() {
    if (this.saveTimerId !== undefined) {
      window.clearTimeout(this.saveTimerId);
      this.saveTimerId = undefined;
    }
  }

  private draftUserKey(): string {
    const id = this.auth.user()?.id;
    return id != null ? String(id) : 'guest';
  }

  private draftCodeKey(problemId: number, languageCode: string): string {
    return `codearena.draft.v1:${this.draftUserKey()}:${problemId}:${languageCode}`;
  }

  private draftLangKey(problemId: number): string {
    return `codearena.draftLang.v1:${this.draftUserKey()}:${problemId}`;
  }

  private readDraft(problemId: number, languageCode: string): string | null {
    if (this.previewMode) return null;
    try {
      return localStorage.getItem(this.draftCodeKey(problemId, languageCode));
    } catch {
      return null;
    }
  }

  private writeDraft(problemId: number, languageCode: string, code: string) {
    if (this.previewMode) return;
    try {
      localStorage.setItem(this.draftCodeKey(problemId, languageCode), code);
    } catch {
      // Ignore storage quota or private-mode errors
    }
  }

  private removeDraft(problemId: number, languageCode: string) {
    if (this.previewMode) return;
    try {
      localStorage.removeItem(this.draftCodeKey(problemId, languageCode));
    } catch {
      // Ignore storage errors
    }
  }

  private readSavedLanguage(problemId: number): 'java' | 'python' | null {
    if (this.previewMode) return null;
    try {
      const value = localStorage.getItem(this.draftLangKey(problemId));
      return value === 'java' || value === 'python' ? value : null;
    } catch {
      return null;
    }
  }

  private writeSavedLanguage(problemId: number, languageCode: string) {
    if (this.previewMode) return;
    try {
      localStorage.setItem(this.draftLangKey(problemId), languageCode);
    } catch {
      // Ignore storage errors
    }
  }

  private languageExtension(code: string) {
    return code === 'python' ? python() : java();
  }

  runSamples() {
    if (!this.sourceCode.trim()) {
      const msg = this.i18n.pick('Veuillez saisir du code source avant d’exécuter.', 'Please enter source code before running.');
      this.errorBanner = msg;
      this.toast.warning(this.i18n.pick('Code vide', 'Empty code'), msg);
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
        if (res.verdict === 'AC') {
          this.toast.success(
            this.i18n.pick('Exemples réussis !', 'Sample tests passed!'),
            `${res.passedCount}/${res.totalCount} · ${res.runtimeMs} ms`
          );
        } else {
          this.toast.warning(
            this.i18n.pick(`Exemples : ${res.verdict}`, `Samples: ${res.verdict}`),
            `${res.passedCount}/${res.totalCount} ${this.i18n.pick('exemples validés.', 'samples passed.')}`
          );
        }
      },
      error: (err) => {
        this.running = false;
        const msg = this.toast.extractApiError(err, 'Erreur lors de l’exécution des exemples.', 'Error running sample tests.');
        this.errorBanner = msg;
        this.toast.error(this.i18n.pick('Échec de l’exécution', 'Execution failed'), msg);
      }
    });
  }

  submitCode() {
    if (this.attemptLocked) {
      const msg = this.i18n.pick('Les soumissions sont verrouillées pour cette séance surveillée.', 'Submissions are locked for this supervised session.');
      this.errorBanner = msg;
      this.toast.error(this.i18n.pick('Soumission verrouillée', 'Submission locked'), msg);
      return;
    }
    if (!this.sourceCode.trim()) {
      const msg = this.i18n.pick('Veuillez saisir du code source avant de soumettre.', 'Please enter source code before submitting.');
      this.errorBanner = msg;
      this.toast.warning(this.i18n.pick('Code vide', 'Empty code'), msg);
      return;
    }
    if (!this.previewMode && this.auth.role() === 'STUDENT') {
      this.flushSignals(0, 0, false);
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
                  this.toast.success(
                    this.i18n.pick('Solution acceptée !', 'Accepted!'),
                    this.i18n.pick(
                      `${sub.passedCount}/${sub.totalCount} tests réussis${sub.runtimeMs != null ? ' (' + sub.runtimeMs + ' ms)' : ''}.`,
                      `${sub.passedCount}/${sub.totalCount} tests passed${sub.runtimeMs != null ? ' (' + sub.runtimeMs + ' ms)' : ''}.`
                    )
                  );
                } else if (sub.verdict === 'TLE' || sub.verdict === 'MLE') {
                  this.toast.warning(
                    sub.verdict === 'TLE' ? this.i18n.pick('Temps dépassé (TLE)', 'Time Limit Exceeded') : this.i18n.pick('Mémoire dépassée (MLE)', 'Memory Limit Exceeded'),
                    `${sub.passedCount}/${sub.totalCount} ${this.i18n.pick('tests réussis.', 'tests passed.')}`
                  );
                } else {
                  this.toast.error(
                    this.i18n.pick(`Verdict : ${sub.verdict || 'Échec'}`, `Verdict: ${sub.verdict || 'Failed'}`),
                    `${sub.passedCount}/${sub.totalCount} ${this.i18n.pick('tests réussis.', 'tests passed.')}`
                  );
                }
              }
            },
            error: (err) => {
              this.submitting = false;
              const msg = this.toast.extractApiError(err, 'Erreur lors de la récupération du verdict.', 'Error retrieving verdict.');
              this.errorBanner = msg;
              this.toast.error(this.i18n.pick('Erreur du juge', 'Judge error'), msg);
            }
          });
      },
      error: (err) => {
        this.submitting = false;
        const msg = this.toast.extractApiError(err, 'La soumission a échoué.', 'Submission failed.');
        this.errorBanner = msg;
        this.toast.error(this.i18n.pick('Soumission échouée', 'Submission failed'), msg);
      }
    });
  }

  private stopPolling() {
    this.pollSub?.unsubscribe();
    this.pollSub = undefined;
  }

  private loadExistingSignalState(problemId: number) {
    if (this.previewMode || this.auth.role() !== 'STUDENT' || !problemId) return;
    this.api.getMyProblemSignals(problemId).subscribe({
      next: (sig) => {
        if (this.problemId === problemId && sig.locked && this.strictLockMode) {
          this.attemptLocked = true;
        }
      },
      error: () => {}
    });
  }

  private flushSignals(awayMsDelta: number, awayCountDelta: number, lockTriggered: boolean) {
    if (this.previewMode || this.auth.role() !== 'STUDENT' || !this.problemId) return;
    const pasted = this.pendingPastedChars;
    const typed = this.pendingTypedChars;
    if (awayMsDelta <= 0 && awayCountDelta <= 0 && pasted <= 0 && typed <= 0 && !lockTriggered) {
      return;
    }
    this.pendingPastedChars = 0;
    this.pendingTypedChars = 0;

    this.api
      .recordProblemSignals(this.problemId, {
        awayMsDelta,
        awayCountDelta,
        pastedCharsDelta: pasted,
        typedCharsDelta: typed,
        locked: lockTriggered
      })
      .subscribe({
        next: (sig) => {
          if (sig.locked && this.strictLockMode) {
            this.attemptLocked = true;
          }
        },
        error: () => {}
      });
  }

  ngOnDestroy() {
    this.flushSignals(0, 0, false);
    this.flushDraftSave(this.problemId, this.activeLanguage);
    this.clearSaveTimer();
    this.restoreSub?.unsubscribe();
    this.stopPolling();
    this.editorView?.destroy();
  }
}
