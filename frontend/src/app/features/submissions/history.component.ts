import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { SubmissionHistoryItem } from '../../core/models';
import { DifficultyBadgeComponent } from '../../shared/difficulty-badge.component';
import { VerdictBadgeComponent } from '../../shared/verdict-badge.component';
import { PaginationComponent } from '../../shared/pagination.component';

@Component({
  selector: 'app-submission-history',
  standalone: true,
  imports: [CommonModule, RouterLink, DifficultyBadgeComponent, VerdictBadgeComponent, PaginationComponent],
  template: `
    <div class="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div class="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-8">
        <div>
          <h1 class="text-2xl font-bold tracking-tight text-zinc-50">Mes soumissions</h1>
          <p class="mt-1 text-sm text-zinc-400">
            Historique complet de vos tentatives et verdicts d'évaluation.
          </p>
        </div>

        @if (filterProblemId) {
          <button
            type="button"
            (click)="clearProblemFilter()"
            class="self-start sm:self-auto rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-xs text-emerald-400 hover:bg-zinc-800 transition"
          >
            Filtre problème #{{ filterProblemId }} ✕ (Voir tout)
          </button>
        }
      </div>

      @if (errorMessage) {
        <div class="rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-300 mb-6">
          {{ errorMessage }}
        </div>
      }

      @if (loading) {
        <div class="rounded-xl border border-zinc-800 bg-zinc-900/40 p-12 text-center text-sm text-zinc-400">
          Chargement de l'historique...
        </div>
      } @else if (items.length === 0) {
        <div class="rounded-xl border border-zinc-800 bg-zinc-900/40 p-12 text-center">
          <p class="text-sm text-zinc-400">Vous n'avez encore envoyé aucune soumission.</p>
          <a
            routerLink="/problems"
            class="mt-4 inline-block rounded-lg bg-emerald-500 px-4 py-2 text-xs font-semibold text-zinc-950 hover:bg-emerald-400 transition"
          >
            Parcourir les problèmes →
          </a>
        </div>
      } @else {
        <div class="overflow-hidden rounded-xl border border-zinc-800/90 bg-zinc-900/40">
          <table class="min-w-full divide-y divide-zinc-800/80 text-sm">
            <thead class="bg-zinc-900/90 text-xs uppercase tracking-wider text-zinc-400">
              <tr>
                <th class="px-4 py-3 text-left">#</th>
                <th class="px-4 py-3 text-left">Problème</th>
                <th class="px-4 py-3 text-left">Langage</th>
                <th class="px-4 py-3 text-left">Verdict</th>
                <th class="hidden sm:table-cell px-4 py-3 text-left">Tests</th>
                <th class="hidden md:table-cell px-4 py-3 text-left">Temps</th>
                <th class="hidden lg:table-cell px-4 py-3 text-left">Date</th>
                <th class="px-4 py-3 text-right">Détail</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-zinc-800/60">
              @for (s of items; track s.id) {
                <tr class="hover:bg-zinc-900/80 transition">
                  <td class="px-4 py-3.5 font-mono text-xs text-zinc-400">#{{ s.id }}</td>
                  <td class="px-4 py-3.5">
                    <div class="flex items-center gap-2">
                      <a
                        [routerLink]="['/problems', s.problemId]"
                        class="font-medium text-zinc-100 hover:text-emerald-400 transition"
                      >
                        {{ s.problemTitle }}
                      </a>
                      <app-difficulty-badge [difficulty]="s.problemDifficulty" />
                    </div>
                  </td>
                  <td class="px-4 py-3.5 text-xs text-zinc-300 font-mono">{{ s.languageName }}</td>
                  <td class="px-4 py-3.5">
                    <app-verdict-badge [verdict]="s.verdict" [status]="s.status" />
                  </td>
                  <td class="hidden sm:table-cell px-4 py-3.5 font-mono text-xs text-zinc-300">
                    {{ s.passedCount }} / {{ s.totalCount }}
                  </td>
                  <td class="hidden md:table-cell px-4 py-3.5 font-mono text-xs text-zinc-400">
                    {{ s.runtimeMs != null ? s.runtimeMs + ' ms' : '—' }}
                  </td>
                  <td class="hidden lg:table-cell px-4 py-3.5 text-xs text-zinc-400">
                    {{ s.createdAt | date:'dd/MM/yyyy HH:mm:ss' }}
                  </td>
                  <td class="px-4 py-3.5 text-right">
                    <a
                      [routerLink]="['/submissions', s.id]"
                      class="rounded-lg border border-zinc-700/80 bg-zinc-900 px-3 py-1 text-xs text-zinc-200 hover:border-emerald-500/50 hover:text-emerald-300 transition"
                    >
                      Résultat →
                    </a>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>

        <app-pagination
          [page]="page"
          [totalPages]="totalPages"
          [totalElements]="totalElements"
          (pageChange)="onPageChange($event)"
        />
      }
    </div>
  `
})
export class SubmissionHistoryComponent implements OnInit {
  private readonly api = inject(ApiService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  items: SubmissionHistoryItem[] = [];
  filterProblemId: number | null = null;
  page = 0;
  size = 15;
  totalElements = 0;
  totalPages = 0;

  loading = true;
  errorMessage = '';

  ngOnInit() {
    this.route.queryParamMap.subscribe((qp) => {
      const pid = qp.get('problemId');
      this.filterProblemId = pid && !Number.isNaN(Number(pid)) ? Number(pid) : null;
      this.page = 0;
      this.loadHistory();
    });
  }

  loadHistory() {
    this.loading = true;
    this.errorMessage = '';
    this.api.getMySubmissions(this.filterProblemId, this.page, this.size).subscribe({
      next: (res) => {
        this.items = res.items;
        this.page = res.page;
        this.totalElements = res.totalElements;
        this.totalPages = res.totalPages;
        this.loading = false;
      },
      error: (err) => {
        this.loading = false;
        this.errorMessage = err?.error?.message || 'Impossible de récupérer vos soumissions.';
      }
    });
  }

  clearProblemFilter() {
    this.router.navigate(['/submissions']);
  }

  onPageChange(nextPage: number) {
    this.page = nextPage;
    this.loadHistory();
  }
}
