import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ApiService } from '../../core/api.service';
import { CreatorProblemDetail, ProblemStatus, ProblemSummary } from '../../core/models';
import { DifficultyBadgeComponent } from '../../shared/difficulty-badge.component';

@Component({
  selector: 'app-admin-problem-validation',
  standalone: true,
  imports: [CommonModule, DifficultyBadgeComponent],
  template: `
    <div class="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div class="mb-8">
        <h1 class="text-2xl font-bold tracking-tight text-zinc-50">Validation & Modération des problèmes</h1>
        <p class="mt-1 text-sm text-zinc-400">
          Contrôlez l'énoncé et l'exactitude des cas de test cachés avant publication dans le catalogue étudiant.
        </p>
      </div>

      <!-- Status tabs -->
      <div class="flex flex-wrap gap-2 mb-6">
        @for (tab of tabs; track tab.value) {
          <button
            type="button"
            (click)="selectTab(tab.value)"
            class="rounded-lg px-3.5 py-1.5 text-xs font-semibold border transition"
            [ngClass]="activeStatus === tab.value
              ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
              : 'bg-zinc-900 text-zinc-400 border-zinc-800 hover:text-zinc-200'"
          >
            {{ tab.label }}
          </button>
        }
      </div>

      @if (feedbackMessage) {
        <div class="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3.5 text-xs text-emerald-300 mb-6">
          {{ feedbackMessage }}
        </div>
      }
      @if (errorMessage) {
        <div class="rounded-lg border border-rose-500/30 bg-rose-500/10 p-3.5 text-xs text-rose-300 mb-6">
          {{ errorMessage }}
        </div>
      }

      <div class="grid gap-6 lg:grid-cols-12">
        <!-- Left list -->
        <div class="lg:col-span-5">
          <div class="rounded-xl border border-zinc-800/90 bg-zinc-900/50 p-4">
            @if (loading) {
              <p class="p-6 text-center text-xs text-zinc-400">Chargement...</p>
            } @else if (problems.length === 0) {
              <p class="p-6 text-center text-xs text-zinc-500">
                Aucun problème avec le statut {{ activeStatus }}.
              </p>
            } @else {
              <div class="space-y-2.5">
                @for (p of problems; track p.id) {
                  <button
                    type="button"
                    (click)="inspectProblem(p.id)"
                    class="w-full text-left rounded-lg border p-3.5 transition"
                    [ngClass]="selectedProblem?.id === p.id
                      ? 'border-emerald-500/50 bg-emerald-500/5'
                      : 'border-zinc-800 bg-zinc-950/80 hover:border-zinc-700'"
                  >
                    <div class="flex items-start justify-between gap-2">
                      <span class="font-medium text-sm text-zinc-100">{{ p.title }}</span>
                      <span class="rounded px-2 py-0.5 text-[10px] font-semibold border" [ngClass]="statusClass(p.status)">
                        {{ p.status }}
                      </span>
                    </div>
                    <div class="mt-2 flex items-center justify-between text-xs text-zinc-400">
                      <span>par <strong class="text-zinc-300">{{ p.authorUsername }}</strong></span>
                      <app-difficulty-badge [difficulty]="p.difficulty" [showPoints]="true" />
                    </div>
                  </button>
                }
              </div>
            }
          </div>
        </div>

        <!-- Right inspection panel (shows BOTH visible and hidden test cases to Admin) -->
        <div class="lg:col-span-7">
          @if (!selectedProblem) {
            <div class="rounded-xl border border-zinc-800/80 bg-zinc-900/30 p-12 text-center text-sm text-zinc-500">
              Sélectionnez un problème à gauche pour inspecter son énoncé et ses cas de test (visibles et cachés).
            </div>
          } @else {
            <div class="rounded-xl border border-zinc-800/90 bg-zinc-900/50 p-6 space-y-5">
              <div class="flex flex-wrap items-start justify-between gap-4 border-b border-zinc-800 pb-4">
                <div>
                  <div class="flex items-center gap-2 mb-2">
                    <app-difficulty-badge [difficulty]="selectedProblem.difficulty" [showPoints]="true" />
                    <span class="rounded px-2 py-0.5 text-xs font-semibold border" [ngClass]="statusClass(selectedProblem.status)">
                      {{ selectedProblem.status }}
                    </span>
                    <span class="text-xs font-mono text-zinc-500">
                      {{ selectedProblem.timeLimitMs }} ms · {{ selectedProblem.memoryLimitMb }} MB
                    </span>
                  </div>
                  <h2 class="text-xl font-bold text-zinc-50">{{ selectedProblem.title }}</h2>
                  <p class="text-xs text-zinc-400 mt-1">
                    Auteur : <span class="text-zinc-200">{{ selectedProblem.authorUsername }}</span>
                  </p>
                </div>

                <div class="flex flex-wrap gap-2">
                  @if (selectedProblem.status !== 'PUBLISHED') {
                    <button
                      type="button"
                      (click)="publish(selectedProblem.id)"
                      [disabled]="acting"
                      class="rounded-lg bg-emerald-500 px-3.5 py-1.5 text-xs font-semibold text-zinc-950 hover:bg-emerald-400 disabled:opacity-50 transition"
                    >
                      ✓ Publier
                    </button>
                  }
                  @if (selectedProblem.status === 'PENDING') {
                    <button
                      type="button"
                      (click)="reject(selectedProblem.id)"
                      [disabled]="acting"
                      class="rounded-lg border border-amber-500/40 bg-amber-500/10 px-3.5 py-1.5 text-xs font-semibold text-amber-300 hover:bg-amber-500/20 disabled:opacity-50 transition"
                    >
                      ↩ Rejeter (Brouillon)
                    </button>
                  }
                  @if (selectedProblem.status === 'PUBLISHED' || selectedProblem.status === 'PENDING') {
                    <button
                      type="button"
                      (click)="retire(selectedProblem.id)"
                      [disabled]="acting"
                      class="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3.5 py-1.5 text-xs font-semibold text-rose-300 hover:bg-rose-500/20 disabled:opacity-50 transition"
                    >
                      Retirer (RETIRED)
                    </button>
                  }
                </div>
              </div>

              <div>
                <h3 class="text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-2">Énoncé</h3>
                <div class="rounded-lg border border-zinc-800 bg-zinc-950 p-4 text-sm text-zinc-200 whitespace-pre-line">
                  {{ selectedProblem.statement }}
                </div>
              </div>

              <div>
                <h3 class="text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-2">
                  Revue qualité des cas de test ({{ selectedProblem.testCases.length }})
                </h3>
                <div class="space-y-3">
                  @for (tc of selectedProblem.testCases; track tc.id ?? $index) {
                    <div class="rounded-lg border border-zinc-800 bg-zinc-950 p-3.5 text-xs">
                      <div class="flex items-center justify-between mb-2">
                        <span class="font-mono font-semibold text-zinc-300">Test #{{ tc.position }}</span>
                        <span
                          class="rounded px-2 py-0.5 text-[10px] font-semibold border"
                          [ngClass]="tc.visible
                            ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/25'
                            : 'bg-zinc-800 text-zinc-300 border-zinc-700'"
                        >
                          {{ tc.visible ? 'VISIBLE (Sample)' : 'CACHÉ (Évaluation)' }}
                        </span>
                      </div>
                      <div class="grid gap-2 sm:grid-cols-2 font-mono">
                        <div>
                          <div class="text-[11px] text-zinc-500 mb-0.5">Entrée</div>
                          <pre class="rounded bg-zinc-900 p-2 text-zinc-200 overflow-x-auto">{{ tc.input || '(vide)' }}</pre>
                        </div>
                        <div>
                          <div class="text-[11px] text-zinc-500 mb-0.5">Sortie attendue</div>
                          <pre class="rounded bg-zinc-900 p-2 text-emerald-300 overflow-x-auto">{{ tc.expectedOutput }}</pre>
                        </div>
                      </div>
                    </div>
                  }
                </div>
              </div>
            </div>
          }
        </div>
      </div>
    </div>
  `
})
export class AdminProblemValidationComponent implements OnInit {
  private readonly api = inject(ApiService);

  readonly tabs = [
    { label: 'En attente (PENDING)', value: 'PENDING' },
    { label: 'Publiés (PUBLISHED)', value: 'PUBLISHED' },
    { label: 'Brouillons (DRAFT)', value: 'DRAFT' },
    { label: 'Retirés (RETIRED)', value: 'RETIRED' },
    { label: 'Tous', value: 'ALL' }
  ];

  activeStatus = 'PENDING';
  problems: ProblemSummary[] = [];
  selectedProblem: CreatorProblemDetail | null = null;

  loading = true;
  acting = false;
  feedbackMessage = '';
  errorMessage = '';

  ngOnInit() {
    this.loadList();
  }

  selectTab(status: string) {
    this.activeStatus = status;
    this.selectedProblem = null;
    this.feedbackMessage = '';
    this.errorMessage = '';
    this.loadList();
  }

  loadList() {
    this.loading = true;
    this.api.getAdminProblems(this.activeStatus).subscribe({
      next: (list) => {
        this.problems = list;
        this.loading = false;
        if (list.length > 0 && !this.selectedProblem) {
          this.inspectProblem(list[0].id);
        }
      },
      error: (err) => {
        this.loading = false;
        this.errorMessage = err?.error?.message || 'Erreur de chargement des problèmes.';
      }
    });
  }

  inspectProblem(id: number) {
    this.api.getAdminProblemDetail(id).subscribe({
      next: (detail) => (this.selectedProblem = detail),
      error: (err) => (this.errorMessage = err?.error?.message || 'Impossible de charger les détails.')
    });
  }

  publish(id: number) {
    this.acting = true;
    this.feedbackMessage = '';
    this.errorMessage = '';
    this.api.publishProblem(id).subscribe({
      next: (updated) => {
        this.acting = false;
        this.selectedProblem = updated;
        this.feedbackMessage = `Le problème « ${updated.title} » est maintenant PUBLIÉ dans le catalogue !`;
        this.loadList();
      },
      error: (err) => {
        this.acting = false;
        this.errorMessage = err?.error?.message || 'La publication a échoué.';
      }
    });
  }

  reject(id: number) {
    this.acting = true;
    this.feedbackMessage = '';
    this.errorMessage = '';
    this.api.rejectProblem(id).subscribe({
      next: (updated) => {
        this.acting = false;
        this.selectedProblem = updated;
        this.feedbackMessage = `Le problème « ${updated.title} » a été renvoyé en brouillon (DRAFT).`;
        this.loadList();
      },
      error: (err) => {
        this.acting = false;
        this.errorMessage = err?.error?.message || 'Le rejet a échoué.';
      }
    });
  }

  retire(id: number) {
    this.acting = true;
    this.feedbackMessage = '';
    this.errorMessage = '';
    this.api.retireProblem(id).subscribe({
      next: (updated) => {
        this.acting = false;
        this.selectedProblem = updated;
        this.feedbackMessage = `Le problème « ${updated.title} » a été retiré du catalogue (soumissions conservées).`;
        this.loadList();
      },
      error: (err) => {
        this.acting = false;
        this.errorMessage = err?.error?.message || 'Le retrait a échoué.';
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
