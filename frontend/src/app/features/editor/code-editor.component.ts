import { Component, EventEmitter, Input, OnChanges, OnDestroy, Output, SimpleChanges, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { LanguageDto, RunResultDto, SubmissionDetail, TestResultDto } from '../../core/models';
import { VerdictBadgeComponent } from '../../shared/verdict-badge.component';
import { Subscription, timer, switchMap, takeWhile } from 'rxjs';

const STARTER_TEMPLATES: Record<string, string> = {
  java: `import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        // Écrivez votre solution ici (lecture sur System.in, affichage sur System.out)
        
    }
}
`,
  python: `import sys

def solve():
    data = sys.stdin.read().strip().split()
    # Écrivez votre solution ici

if __name__ == "__main__":
    solve()
`
};

/**
 * Editor slot component (<app-code-editor>) inside Person B's Problem Detail page (Section 4.1 & 11.3).
 * Ready for Person A's CodeMirror 6 upgrade while providing full Run & async Submit polling against B7/B8 APIs.
 */
@Component({
  selector: 'app-code-editor',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, VerdictBadgeComponent],
  template: `
    <div class="flex flex-col h-full rounded-xl border border-zinc-800/90 bg-zinc-900/60 overflow-hidden">
      <!-- Toolbar -->
      <div class="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800 bg-zinc-900 px-4 py-2.5">
        <div class="flex items-center gap-2">
          <label class="text-xs text-zinc-400">Langage :</label>
          <select
            [(ngModel)]="selectedLanguage"
            (ngModelChange)="onLanguageChange($event)"
            class="rounded-md border border-zinc-700 bg-zinc-950 px-2.5 py-1 text-xs font-medium text-zinc-200 focus:border-emerald-500 focus:outline-none"
          >
            @for (lang of availableLanguages; track lang.code) {
              <option [value]="lang.code">{{ lang.name }} ({{ lang.fileName }})</option>
            }
          </select>
        </div>

        <div class="flex items-center gap-2">
          <button
            type="button"
            (click)="resetTemplate()"
            class="rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-xs text-zinc-400 hover:text-zinc-200 transition"
          >
            Réinitialiser
          </button>
          <button
            type="button"
            (click)="runSamples()"
            [disabled]="busy"
            class="rounded-lg border border-zinc-700 bg-zinc-800 px-3.5 py-1.5 text-xs font-medium text-zinc-100 hover:bg-zinc-700 disabled:opacity-50 transition"
          >
            {{ running ? 'Run en cours...' : '▶ Run (Exemples)' }}
          </button>
          <button
            type="button"
            (click)="submitCode()"
            [disabled]="busy"
            class="rounded-lg bg-emerald-500 px-4 py-1.5 text-xs font-semibold text-zinc-950 hover:bg-emerald-400 disabled:opacity-50 transition"
          >
            {{ submitting ? 'Évaluation...' : 'Soumettre' }}
          </button>
        </div>
      </div>

      <!-- Code editor textarea -->
      <div class="relative flex-1 min-h-[300px]">
        <textarea
          [(ngModel)]="sourceCode"
          spellcheck="false"
          class="code-font w-full h-full min-h-[300px] resize-y bg-zinc-950 p-4 text-sm text-zinc-100 leading-relaxed focus:outline-none"
          placeholder="Écrivez votre code ici..."
        ></textarea>
      </div>

      <!-- Console / Result output panel -->
      @if (errorBanner || runResult || activeSubmission) {
        <div class="border-t border-zinc-800 bg-zinc-900/95 p-4 max-h-80 overflow-y-auto">
          @if (errorBanner) {
            <div class="rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-300">
              {{ errorBanner }}
            </div>
          }

          @if (runResult) {
            <div>
              <div class="flex items-center justify-between mb-3">
                <div class="flex items-center gap-2.5">
                  <span class="text-xs font-semibold uppercase tracking-wider text-zinc-400">Résultat Run (exemples visibles)</span>
                  <app-verdict-badge [verdict]="runResult.verdict" status="DONE" />
                </div>
                <span class="text-xs font-mono text-zinc-400">
                  {{ runResult.passedCount }}/{{ runResult.totalCount }} réussis · {{ runResult.runtimeMs }} ms
                </span>
              </div>

              @if (runResult.compileOutput) {
                <pre class="rounded-lg bg-zinc-950 border border-zinc-800 p-3 text-xs text-orange-300 overflow-x-auto mb-3">{{ runResult.compileOutput }}</pre>
              }

              <div class="space-y-2">
                @for (t of runResult.tests; track t.testNumber) {
                  <div class="rounded-lg border border-zinc-800 bg-zinc-950 p-3 text-xs">
                    <div class="flex items-center justify-between mb-1.5">
                      <span class="font-medium text-zinc-200">Exemple #{{ t.testNumber }}</span>
                      <div class="flex items-center gap-2">
                        @if (t.runtimeMs != null) {
                          <span class="font-mono text-zinc-500">{{ t.runtimeMs }} ms</span>
                        }
                        <app-verdict-badge [verdict]="t.verdict" status="DONE" />
                      </div>
                    </div>
                    @if (t.verdict !== 'AC') {
                      <div class="grid gap-2 sm:grid-cols-3 mt-2 font-mono text-[11px]">
                        <div>
                          <div class="text-zinc-500 mb-0.5">Entrée</div>
                          <pre class="rounded bg-zinc-900 p-1.5 text-zinc-300 overflow-x-auto">{{ t.input }}</pre>
                        </div>
                        <div>
                          <div class="text-zinc-500 mb-0.5">Attendu</div>
                          <pre class="rounded bg-zinc-900 p-1.5 text-emerald-300 overflow-x-auto">{{ t.expectedOutput }}</pre>
                        </div>
                        <div>
                          <div class="text-zinc-500 mb-0.5">Obtenu</div>
                          <pre class="rounded bg-zinc-900 p-1.5 text-rose-300 overflow-x-auto">{{ t.actualOutput || '(vide)' }}</pre>
                        </div>
                      </div>
                    }
                  </div>
                }
              </div>
            </div>
          }

          @if (activeSubmission; as sub) {
            <div>
              <div class="flex items-center justify-between mb-3">
                <div class="flex items-center gap-2.5">
                  <span class="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                    Soumission #{{ sub.id }}
                  </span>
                  <app-verdict-badge [verdict]="sub.verdict" [status]="sub.status" />
                </div>
                <div class="flex items-center gap-3 text-xs">
                  @if (sub.status === 'DONE') {
                    <span class="font-mono text-zinc-400">
                      {{ sub.passedCount }}/{{ sub.totalCount }} tests · {{ sub.runtimeMs ?? 0 }} ms
                    </span>
                  }
                  <a
                    [routerLink]="['/submissions', sub.id]"
                    class="text-emerald-400 hover:underline font-medium"
                  >
                    Détails →
                  </a>
                </div>
              </div>

              @if (sub.compileOutput) {
                <pre class="rounded-lg bg-zinc-950 border border-zinc-800 p-3 text-xs text-orange-300 overflow-x-auto mb-3">{{ sub.compileOutput }}</pre>
              }

              @if (sub.status === 'DONE' && sub.testResults.length > 0) {
                <div class="grid gap-2 sm:grid-cols-2">
                  @for (tr of sub.testResults; track tr.testNumber) {
                    <div class="flex items-center justify-between rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs">
                      <span class="text-zinc-300">
                        {{ tr.visible ? 'Exemple #' + tr.testNumber : 'Test caché #' + tr.testNumber }}
                      </span>
                      <div class="flex items-center gap-2">
                        @if (tr.runtimeMs != null) {
                          <span class="font-mono text-zinc-500">{{ tr.runtimeMs }} ms</span>
                        }
                        <app-verdict-badge [verdict]="tr.verdict" status="DONE" />
                      </div>
                    </div>
                  }
                </div>
              }
            </div>
          }
        </div>
      }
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
      this.errorBanner = 'Veuillez saisir du code source avant de lancer Run.';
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
        this.errorBanner = err?.error?.message || 'Erreur lors de l’exécution des tests visibles.';
      }
    });
  }

  submitCode() {
    if (!this.sourceCode.trim()) {
      this.errorBanner = 'Veuillez saisir du code source avant de soumettre.';
      return;
    }
    this.stopPolling();
    this.submitting = true;
    this.errorBanner = '';
    this.runResult = null;
    this.activeSubmission = null;

    this.api.submitSolution(this.problemId, this.selectedLanguage, this.sourceCode).subscribe({
      next: (created) => {
        // Poll GET /api/submissions/{id} every 1 second until status === 'DONE' (Section 3.2)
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
              this.errorBanner = err?.error?.message || 'Erreur lors de la récupération du verdict.';
            }
          });
      },
      error: (err) => {
        this.submitting = false;
        this.errorBanner = err?.error?.message || 'La soumission a échoué.';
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
