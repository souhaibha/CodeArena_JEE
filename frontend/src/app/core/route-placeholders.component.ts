import { Component, OnDestroy, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { ApiService } from './api.service';
import { SubmissionDetail } from './models';
import { VerdictBadgeComponent } from '../shared/verdict-badge.component';
import { Subscription, switchMap, takeWhile, timer } from 'rxjs';

/**
 * Non-conflicting route slots for Person A's pages (Section 4.1: /login, /register, /submissions/:id, /ranking, /admin/users).
 * Kept in core/ so Person A's feature folders (features/auth, features/ranking, etc.) have zero merge conflicts.
 */
@Component({
  selector: 'app-submission-slot-viewer',
  standalone: true,
  imports: [CommonModule, RouterLink, VerdictBadgeComponent],
  template: `
    <div class="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
      <div class="mb-4 flex items-center justify-between text-xs">
        <a routerLink="/submissions" class="text-zinc-400 hover:text-zinc-200">← Retour à mes soumissions</a>
        @if (submission) {
          <a [routerLink]="['/problems', submission.problemId]" class="text-emerald-400 hover:underline">
            Retour au problème « {{ submission.problemTitle }} » →
          </a>
        }
      </div>

      @if (errorMessage) {
        <div class="rounded-xl border border-rose-500/30 bg-rose-500/10 p-6 text-sm text-rose-300">
          {{ errorMessage }}
        </div>
      } @else if (!submission) {
        <div class="rounded-xl border border-zinc-800 bg-zinc-900/40 p-12 text-center text-sm text-zinc-400">
          Chargement de la soumission...
        </div>
      } @else {
        <div class="rounded-xl border border-zinc-800/90 bg-zinc-900/50 p-6 space-y-6">
          <div class="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-800 pb-4">
            <div>
              <h1 class="text-xl font-bold text-zinc-50">
                Soumission #{{ submission.id }} · {{ submission.problemTitle }}
              </h1>
              <p class="text-xs text-zinc-400 mt-1">
                Langage : <span class="font-mono text-zinc-200">{{ submission.languageName }}</span> ·
                Envoyée le {{ submission.createdAt | date:'dd/MM/yyyy HH:mm:ss' }}
              </p>
            </div>
            <div class="flex items-center gap-3">
              <app-verdict-badge [verdict]="submission.verdict" [status]="submission.status" />
              @if (submission.status === 'DONE') {
                <span class="text-xs font-mono text-zinc-300">
                  {{ submission.passedCount }}/{{ submission.totalCount }} tests · {{ submission.runtimeMs ?? 0 }} ms
                </span>
              }
            </div>
          </div>

          @if (submission.compileOutput) {
            <div>
              <h2 class="text-xs font-semibold uppercase tracking-wider text-orange-300 mb-2">Sortie compilateur / diagnostic</h2>
              <pre class="rounded-lg border border-zinc-800 bg-zinc-950 p-4 text-xs text-orange-300 overflow-x-auto">{{ submission.compileOutput }}</pre>
            </div>
          }

          @if (submission.testResults.length > 0) {
            <div>
              <h2 class="text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-3">Détail par cas de test</h2>
              <div class="space-y-2.5">
                @for (tr of submission.testResults; track tr.testNumber) {
                  <div class="rounded-lg border border-zinc-800 bg-zinc-950 p-3.5 text-xs">
                    <div class="flex items-center justify-between">
                      <span class="font-medium text-zinc-200">
                        {{ tr.visible ? 'Exemple visible #' + tr.testNumber : 'Test caché #' + tr.testNumber }}
                      </span>
                      <div class="flex items-center gap-2.5">
                        @if (tr.runtimeMs != null) {
                          <span class="font-mono text-zinc-500">{{ tr.runtimeMs }} ms</span>
                        }
                        <app-verdict-badge [verdict]="tr.verdict" status="DONE" />
                      </div>
                    </div>

                    @if (tr.visible && tr.verdict !== 'AC') {
                      <div class="grid gap-2 sm:grid-cols-3 mt-3 font-mono text-[11px]">
                        <div>
                          <div class="text-zinc-500 mb-0.5">Entrée</div>
                          <pre class="rounded bg-zinc-900 p-2 text-zinc-300 overflow-x-auto">{{ tr.input }}</pre>
                        </div>
                        <div>
                          <div class="text-zinc-500 mb-0.5">Attendu</div>
                          <pre class="rounded bg-zinc-900 p-2 text-emerald-300 overflow-x-auto">{{ tr.expectedOutput }}</pre>
                        </div>
                        <div>
                          <div class="text-zinc-500 mb-0.5">Obtenu</div>
                          <pre class="rounded bg-zinc-900 p-2 text-rose-300 overflow-x-auto">{{ tr.actualOutput || '(vide)' }}</pre>
                        </div>
                      </div>
                    }
                  </div>
                }
              </div>
            </div>
          }

          <div>
            <h2 class="text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-2">Code soumis</h2>
            <pre class="rounded-lg border border-zinc-800 bg-zinc-950 p-4 text-xs text-zinc-200 overflow-x-auto">{{ submission.sourceCode }}</pre>
          </div>
        </div>
      }
    </div>
  `
})
export class SubmissionSlotViewerComponent implements OnInit, OnDestroy {
  private readonly route = inject(ActivatedRoute);
  private readonly api = inject(ApiService);
  private pollSub?: Subscription;

  submission: SubmissionDetail | null = null;
  errorMessage = '';

  ngOnInit() {
    this.route.paramMap.subscribe((params) => {
      const id = Number(params.get('id'));
      if (!id || Number.isNaN(id)) {
        this.errorMessage = 'Identifiant de soumission invalide.';
        return;
      }
      this.pollSub?.unsubscribe();
      this.pollSub = timer(0, 1000)
        .pipe(
          switchMap(() => this.api.getSubmission(id)),
          takeWhile((sub) => sub.status !== 'DONE', true)
        )
        .subscribe({
          next: (sub) => (this.submission = sub),
          error: (err) => (this.errorMessage = err?.error?.message || 'Soumission introuvable.')
        });
    });
  }

  ngOnDestroy() {
    this.pollSub?.unsubscribe();
  }
}

@Component({
  selector: 'app-person-a-route-slot',
  standalone: true,
  imports: [RouterLink],
  template: `
    <div class="mx-auto max-w-xl px-4 py-20 text-center">
      <div class="inline-flex items-center rounded-full border border-zinc-700 bg-zinc-900 px-3 py-1 text-xs font-mono text-zinc-400 mb-4">
        Module Person A · En attente d'intégration Git
      </div>
      <h1 class="text-xl font-bold text-zinc-100">Emplacement réservé au module Person A</h1>
      <p class="mt-2 text-sm text-zinc-400">
        Cette route fait partie du périmètre Person A (Authentification, Classement Top 10 ou Gestion utilisateurs).
        Utilisez le sélecteur de rôle dans la barre supérieure pour tester tous les parcours Person B.
      </p>
      <div class="mt-6">
        <a routerLink="/problems" class="rounded-lg bg-emerald-500 px-4 py-2 text-xs font-semibold text-zinc-950 hover:bg-emerald-400 transition">
          Aller au catalogue des problèmes →
        </a>
      </div>
    </div>
  `
})
export class PersonARouteSlotComponent {}
