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
import { DifficultyBadgeComponent } from '../../shared/difficulty-badge.component';

@Component({
  selector: 'app-problem-form',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, DifficultyBadgeComponent],
  template: `
    <div class="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
        <div>
          <h1 class="text-2xl font-bold tracking-tight text-zinc-50">
            {{ editId ? 'Modifier le problème #' + editId : 'Espace Enseignant · Nouveau problème' }}
          </h1>
          <p class="mt-1 text-sm text-zinc-400">
            Rédigez un énoncé aligné sur votre cours, définissez les cas de test visibles et cachés, puis envoyez-le en validation.
          </p>
        </div>
        @if (editId) {
          <a
            routerLink="/creator/problems/new"
            class="rounded-lg border border-zinc-700 bg-zinc-900 px-3.5 py-2 text-xs font-medium text-zinc-200 hover:bg-zinc-800 transition"
          >
            + Créer un nouveau problème
          </a>
        }
      </div>

      <div class="grid gap-8 lg:grid-cols-12">
        <!-- Left sidebar: Teacher's problems -->
        <div class="lg:col-span-4 space-y-4">
          <div class="rounded-xl border border-zinc-800/90 bg-zinc-900/50 p-5">
            <h2 class="text-sm font-semibold text-zinc-100 mb-3">Mes problèmes ({{ myProblems.length }})</h2>

            @if (myProblems.length === 0) {
              <p class="text-xs text-zinc-500">Aucun problème créé pour le moment.</p>
            } @else {
              <div class="space-y-2.5 max-h-[540px] overflow-y-auto pr-1">
                @for (p of myProblems; track p.id) {
                  <div
                    class="rounded-lg border p-3 transition"
                    [ngClass]="editId === p.id ? 'border-emerald-500/50 bg-emerald-500/5' : 'border-zinc-800 bg-zinc-950/80 hover:border-zinc-700'"
                  >
                    <div class="flex items-start justify-between gap-2">
                      <a
                        [routerLink]="['/creator/problems', p.id, 'edit']"
                        class="text-sm font-medium text-zinc-100 hover:text-emerald-400 transition"
                      >
                        {{ p.title }}
                      </a>
                      <span
                        class="shrink-0 rounded px-2 py-0.5 text-[10px] font-semibold uppercase border"
                        [ngClass]="statusClass(p.status)"
                      >
                        {{ p.status }}
                      </span>
                    </div>
                    <div class="mt-2 flex items-center justify-between text-xs text-zinc-500">
                      <app-difficulty-badge [difficulty]="p.difficulty" />
                      <a
                        [routerLink]="['/creator/problems', p.id, 'edit']"
                        class="text-emerald-400 hover:underline"
                      >
                        Éditer →
                      </a>
                    </div>
                  </div>
                }
              </div>
            }
          </div>
        </div>

        <!-- Right form: Problem & Test Cases -->
        <div class="lg:col-span-8">
          <div class="rounded-xl border border-zinc-800/90 bg-zinc-900/50 p-6 space-y-6">
            @if (successMessage) {
              <div class="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3.5 text-xs text-emerald-300">
                {{ successMessage }}
              </div>
            }
            @if (errorMessage) {
              <div class="rounded-lg border border-rose-500/30 bg-rose-500/10 p-3.5 text-xs text-rose-300">
                {{ errorMessage }}
              </div>
            }

            @if (currentStatus) {
              <div class="flex items-center justify-between rounded-lg border border-zinc-800 bg-zinc-950 px-4 py-2.5 text-xs">
                <div class="flex items-center gap-2">
                  <span class="text-zinc-400">Statut actuel :</span>
                  <span class="rounded px-2 py-0.5 font-semibold border" [ngClass]="statusClass(currentStatus)">
                    {{ currentStatus }}
                  </span>
                </div>
                @if (hasSubmissions) {
                  <span class="text-amber-300">Des soumissions existent (suppression désactivée, retrait uniquement)</span>
                }
              </div>
            }

            <div class="grid gap-4 sm:grid-cols-2">
              <div class="sm:col-span-2">
                <label class="block text-xs font-medium text-zinc-300 mb-1.5">Titre du problème *</label>
                <input
                  type="text"
                  [(ngModel)]="title"
                  placeholder="Ex: Tri fusion d'une liste d'entiers"
                  class="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3.5 py-2 text-sm text-zinc-100 focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <div>
                <label class="block text-xs font-medium text-zinc-300 mb-1.5">Difficulté *</label>
                <select
                  [(ngModel)]="difficulty"
                  class="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 focus:border-emerald-500 focus:outline-none"
                >
                  <option value="EASY">Easy (1 point)</option>
                  <option value="MEDIUM">Medium (2 points)</option>
                  <option value="HARD">Hard (3 points)</option>
                </select>
              </div>

              <div>
                <label class="block text-xs font-medium text-zinc-300 mb-1.5">Chapitres / Tags (séparés par des virgules)</label>
                <input
                  type="text"
                  [(ngModel)]="tagsInput"
                  placeholder="Chapitre 3 : Tableaux & Chaînes, Tri"
                  class="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3.5 py-2 text-sm text-zinc-100 focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <div>
                <label class="block text-xs font-medium text-zinc-300 mb-1.5">Limite de temps par test (ms)</label>
                <input
                  type="number"
                  [(ngModel)]="timeLimitMs"
                  min="250"
                  max="15000"
                  class="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3.5 py-2 text-sm text-zinc-100 focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <div>
                <label class="block text-xs font-medium text-zinc-300 mb-1.5">Limite mémoire (MB, max 256)</label>
                <input
                  type="number"
                  [(ngModel)]="memoryLimitMb"
                  min="32"
                  max="256"
                  class="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3.5 py-2 text-sm text-zinc-100 focus:border-emerald-500 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label class="block text-xs font-medium text-zinc-300 mb-1.5">
                Énoncé complet (précisez toujours le format exact d'entrée stdin et de sortie stdout) *
              </label>
              <textarea
                [(ngModel)]="statement"
                rows="8"
                placeholder="### Énoncé&#10;Décrivez le problème...&#10;&#10;### Format d'entrée&#10;...&#10;&#10;### Format de sortie&#10;..."
                class="w-full rounded-lg border border-zinc-800 bg-zinc-950 p-3.5 text-sm text-zinc-100 focus:border-emerald-500 focus:outline-none"
              ></textarea>
            </div>

            <!-- Test cases editor (Section 9.1) -->
            <div class="border-t border-zinc-800 pt-6">
              <div class="flex flex-wrap items-center justify-between gap-2 mb-2">
                <div>
                  <h3 class="text-sm font-semibold text-zinc-100">
                    Cas de test ({{ testCases.length }})
                  </h3>
                  <p class="text-xs text-zinc-400 mt-0.5">
                    Conseil : ajoutez le cas minimal/vide, les valeurs négatives et la borne maximale. Au moins <strong>1 visible</strong> et <strong>1 caché</strong> sont requis pour la validation.
                  </p>
                </div>
                <button
                  type="button"
                  (click)="addTestCaseRow()"
                  class="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-1.5 text-xs font-medium text-emerald-300 hover:bg-emerald-500/20 transition"
                >
                  + Ajouter un test
                </button>
              </div>

              <div class="space-y-3 mt-4">
                @for (tc of testCases; track $index; let idx = $index) {
                  <div class="rounded-lg border border-zinc-800 bg-zinc-950 p-4">
                    <div class="flex items-center justify-between mb-3">
                      <span class="text-xs font-mono font-semibold text-zinc-300">Test #{{ idx + 1 }}</span>
                      <div class="flex items-center gap-4">
                        <label class="inline-flex items-center gap-2 text-xs cursor-pointer">
                          <input
                            type="checkbox"
                            [(ngModel)]="tc.visible"
                            class="rounded border-zinc-700 bg-zinc-900 text-emerald-500 focus:ring-0"
                          />
                          <span [ngClass]="tc.visible ? 'text-emerald-300 font-medium' : 'text-zinc-400'">
                            {{ tc.visible ? 'Exemple visible (Run + Submit)' : 'Test caché (Submit uniquement)' }}
                          </span>
                        </label>
                        @if (testCases.length > 1) {
                          <button
                            type="button"
                            (click)="removeTestCaseRow(idx)"
                            class="text-xs text-rose-400 hover:underline"
                          >
                            Supprimer
                          </button>
                        }
                      </div>
                    </div>

                    <div class="grid gap-3 sm:grid-cols-2">
                      <div>
                        <label class="block text-[11px] text-zinc-500 mb-1">Entrée standard (stdin)</label>
                        <textarea
                          [(ngModel)]="tc.input"
                          rows="3"
                          class="code-font w-full rounded border border-zinc-800 bg-zinc-900 p-2 text-xs text-zinc-100 focus:border-emerald-500 focus:outline-none"
                        ></textarea>
                      </div>
                      <div>
                        <label class="block text-[11px] text-zinc-500 mb-1">Sortie attendue exacte (stdout)</label>
                        <textarea
                          [(ngModel)]="tc.expectedOutput"
                          rows="3"
                          class="code-font w-full rounded border border-zinc-800 bg-zinc-900 p-2 text-xs text-emerald-300 focus:border-emerald-500 focus:outline-none"
                        ></textarea>
                      </div>
                    </div>
                  </div>
                }
              </div>
            </div>

            <!-- Action buttons -->
            <div class="flex flex-wrap items-center justify-between gap-3 border-t border-zinc-800 pt-5">
              <div>
                @if (editId && !hasSubmissions) {
                  <button
                    type="button"
                    (click)="deleteDraft()"
                    [disabled]="saving"
                    class="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3.5 py-2 text-xs font-medium text-rose-300 hover:bg-rose-500/20 disabled:opacity-50 transition"
                  >
                    Supprimer ce brouillon
                  </button>
                }
              </div>

              <div class="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  (click)="saveProblem(false)"
                  [disabled]="saving"
                  class="rounded-lg border border-zinc-700 bg-zinc-800 px-4 py-2 text-xs font-semibold text-zinc-100 hover:bg-zinc-700 disabled:opacity-50 transition"
                >
                  {{ saving ? 'Enregistrement...' : 'Enregistrer' }}
                </button>

                @if (!currentStatus || currentStatus === 'DRAFT' || currentStatus === 'RETIRED') {
                  <button
                    type="button"
                    (click)="saveProblem(true)"
                    [disabled]="saving"
                    class="rounded-lg bg-emerald-500 px-4 py-2 text-xs font-semibold text-zinc-950 hover:bg-emerald-400 disabled:opacity-50 transition"
                  >
                    Enregistrer & Envoyer en validation →
                  </button>
                }
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  `
})
export class ProblemFormComponent implements OnInit {
  private readonly api = inject(ApiService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  myProblems: ProblemSummary[] = [];
  editId: number | null = null;
  currentStatus: ProblemStatus | null = null;
  hasSubmissions = false;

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
        this.loadProblemForEdit(this.editId);
      } else {
        this.resetForm();
      }
    });
  }

  loadMyProblems() {
    this.api.getCreatorProblems().subscribe({
      next: (list) => (this.myProblems = list),
      error: () => {}
    });
  }

  loadProblemForEdit(id: number) {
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
      },
      error: (err) => {
        this.errorMessage = err?.error?.message || 'Impossible de charger ce problème.';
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
      this.errorMessage = 'Le titre doit contenir au moins 3 caractères.';
      return;
    }
    if (!this.statement.trim() || this.statement.trim().length < 10) {
      this.errorMessage = 'L’énoncé doit contenir au moins 10 caractères.';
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
              this.successMessage = 'Problème enregistré et envoyé en attente de validation Admin (PENDING) !';
              if (!this.editId) {
                this.router.navigate(['/creator/problems', submitted.id, 'edit']);
              }
            },
            error: (err) => {
              this.saving = false;
              this.loadMyProblems();
              this.errorMessage =
                err?.error?.message || 'Enregistré en brouillon, mais l’envoi en validation a été refusé.';
              if (!this.editId) {
                this.router.navigate(['/creator/problems', saved.id, 'edit']);
              }
            }
          });
        } else {
          this.saving = false;
          this.currentStatus = saved.status;
          this.loadMyProblems();
          this.successMessage = 'Problème enregistré avec succès.';
          if (!this.editId) {
            this.router.navigate(['/creator/problems', saved.id, 'edit']);
          }
        }
      },
      error: (err) => {
        this.saving = false;
        this.errorMessage = err?.error?.message || 'Erreur lors de l’enregistrement du problème.';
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
        this.errorMessage = err?.error?.message || 'Impossible de supprimer ce problème.';
      }
    });
  }

  statusClass(status: ProblemStatus): string {
    switch (status) {
      case 'PUBLISHED':
        return 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30';
      case 'PENDING':
        return 'bg-amber-500/15 text-amber-300 border-amber-500/30';
      case 'RETIRED':
        return 'bg-rose-500/15 text-rose-300 border-rose-500/30';
      case 'DRAFT':
      default:
        return 'bg-zinc-800 text-zinc-300 border-zinc-700';
    }
  }
}
