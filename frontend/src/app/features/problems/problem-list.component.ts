import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { Difficulty, ProblemSummary, TagDto } from '../../core/models';
import { DifficultyBadgeComponent } from '../../shared/difficulty-badge.component';
import { PaginationComponent } from '../../shared/pagination.component';

@Component({
  selector: 'app-problem-list',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, DifficultyBadgeComponent, PaginationComponent],
  template: `
    <div class="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div class="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-8">
        <div>
          <h1 class="text-2xl font-bold tracking-tight text-zinc-50">Catalogue des problèmes</h1>
          <p class="mt-1 text-sm text-zinc-400">
            Exercices validés et classés par chapitre de cours et niveau de difficulté.
          </p>
        </div>
        <div class="text-xs text-zinc-500">
          {{ totalElements }} problème{{ totalElements > 1 ? 's' : '' }} disponible{{ totalElements > 1 ? 's' : '' }}
        </div>
      </div>

      <!-- Filters bar -->
      <div class="rounded-xl border border-zinc-800/90 bg-zinc-900/60 p-4 mb-6">
        <div class="grid gap-3 sm:grid-cols-12 items-center">
          <div class="sm:col-span-5">
            <input
              type="text"
              [(ngModel)]="searchQuery"
              (keyup.enter)="applyFilters()"
              placeholder="Rechercher un problème par titre..."
              class="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3.5 py-2 text-sm text-zinc-100 placeholder-zinc-500 focus:border-emerald-500/60 focus:outline-none"
            />
          </div>

          <div class="sm:col-span-3">
            <select
              [(ngModel)]="selectedDifficulty"
              (change)="applyFilters()"
              class="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-200 focus:border-emerald-500/60 focus:outline-none"
            >
              <option value="">Toutes les difficultés</option>
              <option value="EASY">Easy (1 pt)</option>
              <option value="MEDIUM">Medium (2 pts)</option>
              <option value="HARD">Hard (3 pts)</option>
            </select>
          </div>

          <div class="sm:col-span-3">
            <select
              [(ngModel)]="selectedTag"
              (change)="applyFilters()"
              class="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-200 focus:border-emerald-500/60 focus:outline-none"
            >
              <option value="">Tous les chapitres / tags</option>
              @for (t of tags; track t.id) {
                <option [value]="t.name">{{ t.name }}</option>
              }
            </select>
          </div>

          <div class="sm:col-span-1 flex gap-2 justify-end">
            <button
              type="button"
              (click)="applyFilters()"
              class="w-full rounded-lg bg-emerald-500 px-3 py-2 text-xs font-semibold text-zinc-950 hover:bg-emerald-400 transition"
            >
              Filtrer
            </button>
          </div>
        </div>

        @if (selectedDifficulty || selectedTag || searchQuery) {
          <div class="mt-3 flex items-center justify-between text-xs text-zinc-400 pt-2 border-t border-zinc-800/70">
            <span>Filtres actifs appliqués</span>
            <button type="button" (click)="resetFilters()" class="text-emerald-400 hover:underline">
              Réinitialiser les filtres
            </button>
          </div>
        }
      </div>

      @if (errorMessage) {
        <div class="rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-300 mb-6">
          {{ errorMessage }}
        </div>
      }

      @if (loading) {
        <div class="rounded-xl border border-zinc-800/80 bg-zinc-900/40 p-12 text-center text-sm text-zinc-400">
          Chargement du catalogue...
        </div>
      } @else if (problems.length === 0) {
        <div class="rounded-xl border border-zinc-800/80 bg-zinc-900/40 p-12 text-center">
          <p class="text-sm text-zinc-400">Aucun problème publié ne correspond à vos critères.</p>
          <button
            type="button"
            (click)="resetFilters()"
            class="mt-4 rounded-lg border border-zinc-700 bg-zinc-800 px-4 py-1.5 text-xs text-zinc-200 hover:bg-zinc-700"
          >
            Afficher tous les problèmes
          </button>
        </div>
      } @else {
        <div class="overflow-hidden rounded-xl border border-zinc-800/90 bg-zinc-900/40">
          <table class="min-w-full divide-y divide-zinc-800/80 text-sm">
            <thead class="bg-zinc-900/90 text-xs uppercase tracking-wider text-zinc-400">
              <tr>
                <th class="w-14 px-4 py-3 text-center">État</th>
                <th class="px-4 py-3 text-left">Problème & Chapitres</th>
                <th class="px-4 py-3 text-left">Difficulté</th>
                <th class="hidden md:table-cell px-4 py-3 text-left">Limites</th>
                <th class="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-zinc-800/60">
              @for (p of problems; track p.id) {
                <tr class="hover:bg-zinc-900/80 transition group">
                  <td class="px-4 py-3.5 text-center">
                    @if (p.solved) {
                      <span
                        title="Résolu (AC)"
                        class="inline-flex h-6 w-6 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-400 text-xs font-bold border border-emerald-500/30"
                      >
                        ✓
                      </span>
                    } @else {
                      <span class="inline-block h-2.5 w-2.5 rounded-full border border-zinc-700"></span>
                    }
                  </td>
                  <td class="px-4 py-3.5">
                    <a
                      [routerLink]="['/problems', p.id]"
                      class="font-medium text-zinc-100 group-hover:text-emerald-400 transition"
                    >
                      {{ p.title }}
                    </a>
                    <div class="mt-1.5 flex flex-wrap gap-1.5">
                      @for (tag of p.tags; track tag) {
                        <button
                          type="button"
                          (click)="filterByTag(tag)"
                          class="rounded bg-zinc-800/90 px-2 py-0.5 text-[11px] text-zinc-400 hover:text-zinc-200 border border-zinc-700/60"
                        >
                          {{ tag }}
                        </button>
                      }
                    </div>
                  </td>
                  <td class="px-4 py-3.5">
                    <app-difficulty-badge [difficulty]="p.difficulty" [showPoints]="true" />
                  </td>
                  <td class="hidden md:table-cell px-4 py-3.5 text-xs text-zinc-400 font-mono">
                    {{ p.timeLimitMs }} ms · {{ p.memoryLimitMb }} MB
                  </td>
                  <td class="px-4 py-3.5 text-right">
                    <a
                      [routerLink]="['/problems', p.id]"
                      class="inline-flex items-center rounded-lg border border-zinc-700/80 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-200 hover:border-emerald-500/50 hover:text-emerald-300 transition"
                    >
                      Résoudre →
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
export class ProblemListComponent implements OnInit {
  private readonly api = inject(ApiService);

  problems: ProblemSummary[] = [];
  tags: TagDto[] = [];

  selectedDifficulty: Difficulty | '' = '';
  selectedTag = '';
  searchQuery = '';

  page = 0;
  size = 10;
  totalElements = 0;
  totalPages = 0;

  loading = true;
  errorMessage = '';

  ngOnInit() {
    this.api.getTags().subscribe({
      next: (tags) => (this.tags = tags),
      error: () => {}
    });
    this.loadProblems();
  }

  loadProblems() {
    this.loading = true;
    this.errorMessage = '';
    this.api
      .getProblems({
        difficulty: this.selectedDifficulty,
        tag: this.selectedTag,
        q: this.searchQuery,
        page: this.page,
        size: this.size
      })
      .subscribe({
        next: (res) => {
          this.problems = res.items;
          this.page = res.page;
          this.totalElements = res.totalElements;
          this.totalPages = res.totalPages;
          this.loading = false;
        },
        error: (err) => {
          this.loading = false;
          this.errorMessage = err?.error?.message || 'Impossible de charger le catalogue des problèmes.';
        }
      });
  }

  applyFilters() {
    this.page = 0;
    this.loadProblems();
  }

  filterByTag(tag: string) {
    this.selectedTag = tag;
    this.applyFilters();
  }

  resetFilters() {
    this.selectedDifficulty = '';
    this.selectedTag = '';
    this.searchQuery = '';
    this.page = 0;
    this.loadProblems();
  }

  onPageChange(nextPage: number) {
    this.page = nextPage;
    this.loadProblems();
  }
}
