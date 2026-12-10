import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { LanguageDto, ProblemDetail } from '../../core/models';
import { DifficultyBadgeComponent } from '../../shared/difficulty-badge.component';
import { CodeEditorComponent } from '../editor/code-editor.component';

@Component({
  selector: 'app-problem-detail',
  standalone: true,
  imports: [CommonModule, RouterLink, DifficultyBadgeComponent, CodeEditorComponent],
  template: `
    <div class="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      <div class="mb-4 flex items-center justify-between">
        <a routerLink="/problems" class="text-xs text-zinc-400 hover:text-zinc-200 transition">
          ← Retour au catalogue
        </a>
        @if (problem) {
          <a
            routerLink="/submissions"
            [queryParams]="{ problemId: problem.id }"
            class="text-xs text-emerald-400 hover:underline"
          >
            Mes soumissions sur ce problème →
          </a>
        }
      </div>

      @if (loading) {
        <div class="rounded-xl border border-zinc-800 bg-zinc-900/40 p-12 text-center text-sm text-zinc-400">
          Chargement de l'énoncé...
        </div>
      } @else if (errorMessage) {
        <div class="rounded-xl border border-rose-500/30 bg-rose-500/10 p-6 text-sm text-rose-300">
          {{ errorMessage }}
        </div>
      } @else {
        @if (problem; as p) {
        <div class="grid gap-6 lg:grid-cols-12">
          <!-- Left column: Statement & visible sample tests -->
          <div class="lg:col-span-5 space-y-5">
            <div class="rounded-xl border border-zinc-800/90 bg-zinc-900/50 p-6">
              <div class="flex flex-wrap items-center gap-2.5 mb-3">
                <app-difficulty-badge [difficulty]="p.difficulty" [showPoints]="true" />
                @if (p.solved) {
                  <span class="rounded-md bg-emerald-500/15 border border-emerald-500/30 px-2 py-0.5 text-xs font-medium text-emerald-300">
                    ✓ Résolu
                  </span>
                }
                <span class="text-xs font-mono text-zinc-500">
                  {{ p.timeLimitMs }} ms · {{ p.memoryLimitMb }} MB
                </span>
              </div>

              <h1 class="text-xl font-bold text-zinc-50">{{ p.title }}</h1>

              <div class="mt-3 flex flex-wrap gap-1.5">
                @for (tag of p.tags; track tag) {
                  <span class="rounded bg-zinc-800 px-2 py-0.5 text-[11px] text-zinc-300 border border-zinc-700/70">
                    {{ tag }}
                  </span>
                }
              </div>

              <div class="mt-6 border-t border-zinc-800/80 pt-5 text-sm text-zinc-300 leading-relaxed whitespace-pre-line">
                {{ p.statement }}
              </div>
            </div>

            <!-- Sample visible test cases -->
            <div class="rounded-xl border border-zinc-800/90 bg-zinc-900/50 p-6">
              <div class="flex items-center justify-between mb-4">
                <h2 class="text-sm font-semibold text-zinc-100">
                  Exemples visibles ({{ p.sampleTests.length }})
                </h2>
                <span class="text-xs text-zinc-500">
                  + {{ p.totalTestsCount - p.sampleTests.length }} test(s) caché(s) à la soumission
                </span>
              </div>

              <div class="space-y-4">
                @for (sample of p.sampleTests; track sample.id) {
                  <div class="rounded-lg border border-zinc-800 bg-zinc-950 p-3.5 text-xs">
                    <div class="font-medium text-zinc-400 mb-2">Exemple #{{ sample.position }}</div>
                    <div class="grid gap-3 sm:grid-cols-2 font-mono">
                      <div>
                        <div class="text-[11px] text-zinc-500 mb-1">Entrée (stdin)</div>
                        <pre class="rounded bg-zinc-900 p-2 text-zinc-200 overflow-x-auto">{{ sample.input || '(vide)' }}</pre>
                      </div>
                      <div>
                        <div class="text-[11px] text-zinc-500 mb-1">Sortie attendue (stdout)</div>
                        <pre class="rounded bg-zinc-900 p-2 text-emerald-300 overflow-x-auto">{{ sample.expectedOutput }}</pre>
                      </div>
                    </div>
                  </div>
                }
              </div>
            </div>
          </div>

          <!-- Right column: Code editor slot (<app-code-editor>) -->
          <div class="lg:col-span-7">
            <app-code-editor
              [problemId]="p.id"
              [languages]="languages"
              (solvedChange)="reloadProblem()"
            />
          </div>
        </div>
        }
      }
    </div>
  `
})
export class ProblemDetailComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly api = inject(ApiService);

  problem: ProblemDetail | null = null;
  languages: LanguageDto[] = [];
  loading = true;
  errorMessage = '';

  ngOnInit() {
    this.api.getLanguages().subscribe({
      next: (langs) => (this.languages = langs),
      error: () => {}
    });

    this.route.paramMap.subscribe((params) => {
      const id = Number(params.get('id'));
      if (!id || Number.isNaN(id)) {
        this.errorMessage = 'Identifiant de problème invalide.';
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
        this.errorMessage = err?.error?.message || 'Problème introuvable.';
      }
    });
  }

  reloadProblem() {
    if (this.problem) {
      this.fetchProblem(this.problem.id);
    }
  }
}
