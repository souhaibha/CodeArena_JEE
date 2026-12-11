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
    <div class="w-full max-w-7xl mx-auto px-page-x py-2xl flex flex-col gap-xl">
      <!-- Page Title + Count -->
      <div class="flex items-baseline gap-md">
        <h1 class="font-title text-page-title text-on-surface">Problems</h1>
        <span class="font-body text-body-sm text-on-surface-muted tabular-nums">
          {{ totalElements }} problem{{ totalElements !== 1 ? 's' : '' }}
        </span>
      </div>

      <!-- Content + 280px Right Sidebar -->
      <div class="flex flex-col lg:flex-row items-start gap-2xl">
        <!-- Left Main Column -->
        <div class="flex-1 min-w-0 w-full flex flex-col gap-lg">
          <!-- Single-Line Filter Bar -->
          <div class="flex flex-wrap lg:flex-nowrap items-center gap-md">
            <div class="relative flex-1 min-w-0 flex items-center">
              <span class="absolute left-md text-on-surface-muted pointer-events-none" aria-hidden="true">
                <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
                  <circle cx="11" cy="11" r="8"/>
                  <line x1="21" y1="21" x2="16.65" y2="16.65"/>
                </svg>
              </span>
              <input
                type="search"
                [(ngModel)]="searchQuery"
                (keyup.enter)="applyFilters()"
                aria-label="Search by title"
                placeholder="Search by title"
                class="w-full pl-2xl pr-md py-sm rounded border border-outline bg-surface text-body-sm text-on-surface placeholder:text-on-surface-muted focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none transition-colors duration-state-change ease-state-change"
              />
            </div>

            <select
              [(ngModel)]="selectedDifficulty"
              (change)="applyFilters()"
              aria-label="Difficulty"
              class="px-md py-sm rounded border border-outline bg-surface text-body-sm text-on-surface focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none transition-colors duration-state-change ease-state-change"
            >
              <option value="">Difficulty: All</option>
              <option value="EASY">Easy</option>
              <option value="MEDIUM">Medium</option>
              <option value="HARD">Hard</option>
            </select>

            <select
              [(ngModel)]="selectedTag"
              (change)="applyFilters()"
              aria-label="Tags"
              class="px-md py-sm rounded border border-outline bg-surface text-body-sm text-on-surface focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none transition-colors duration-state-change ease-state-change"
            >
              <option value="">Tags: All</option>
              @for (t of tags; track t.id) {
                <option [value]="t.name">{{ t.name }}</option>
              }
            </select>

            <select
              [(ngModel)]="selectedStatus"
              aria-label="Status"
              class="px-md py-sm rounded border border-outline bg-surface text-body-sm text-on-surface focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none transition-colors duration-state-change ease-state-change"
            >
              <option value="all">Status: All</option>
              <option value="solved">Solved</option>
              <option value="unsolved">Not attempted</option>
            </select>
          </div>

          @if (selectedDifficulty || selectedTag || searchQuery || selectedStatus !== 'all') {
            <div class="flex items-center justify-between text-body-sm text-on-surface-muted">
              <span>Filters applied</span>
              <button type="button" (click)="resetFilters()" class="font-label text-label-md text-primary hover:underline">
                Reset filters
              </button>
            </div>
          }

          @if (errorMessage) {
            <div role="alert" class="rounded border border-verdict-wa bg-verdict-wa-bg px-lg py-md font-body text-body-sm text-on-verdict-wa-bg">
              {{ errorMessage }}
            </div>
          }

          @if (loading) {
            <div class="rounded border border-outline bg-surface py-section px-2xl text-center font-body text-body-sm text-on-surface-muted">
              Loading problems...
            </div>
          } @else if (filteredProblems.length === 0) {
            <div class="rounded border border-outline bg-surface py-section px-2xl flex flex-col items-center text-center gap-md">
              <p class="font-body text-body-sm text-on-surface-muted">No published problems match your criteria.</p>
              <button
                type="button"
                (click)="resetFilters()"
                class="inline-flex items-center justify-center px-lg py-sm rounded bg-surface text-on-surface border border-outline hover:bg-surface-subtle font-label text-label-md transition-colors duration-state-change"
              >
                Show all problems
              </button>
            </div>
          } @else {
            <!-- Main Table -->
            <div class="w-full overflow-x-auto rounded border border-outline bg-surface">
              <table class="w-full text-left border-collapse">
                <thead>
                  <tr class="bg-surface-subtle border-b border-outline">
                    <th scope="col" class="pl-lg pr-sm py-md w-10 text-on-surface-muted">
                      <span class="sr-only">Status</span>
                    </th>
                    <th scope="col" class="px-md py-md w-14 font-label text-label-sm text-on-surface-muted">#</th>
                    <th scope="col" class="px-md py-md font-label text-label-sm text-on-surface-muted">Title</th>
                    <th scope="col" class="px-md py-md font-label text-label-sm text-on-surface-muted">Tags</th>
                    <th scope="col" class="px-md py-md w-28 font-label text-label-sm text-on-surface-muted">Difficulty</th>
                    <th scope="col" class="px-md py-md w-20 text-right font-label text-label-sm text-on-surface-muted">Points</th>
                    <th scope="col" class="pl-md pr-lg py-md w-36 text-right font-label text-label-sm text-on-surface-muted hidden md:table-cell">Limits</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-outline">
                  @for (p of filteredProblems; track p.id) {
                    <tr class="hover:bg-surface-subtle transition-colors duration-state-change ease-state-change">
                      <td class="pl-lg pr-sm py-md">
                        @if (p.solved) {
                          <span title="Solved" aria-label="Solved" class="inline-flex items-center justify-center text-verdict-accepted">
                            <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                              <polyline points="20 6 9 17 4 12"/>
                            </svg>
                          </span>
                        } @else {
                          <span title="Not attempted" aria-label="Not attempted" class="inline-flex items-center justify-center text-outline-strong">
                            <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                              <circle cx="12" cy="12" r="9"/>
                            </svg>
                          </span>
                        }
                      </td>
                      <td class="px-md py-md">
                        <span class="font-code text-code-sm text-on-surface-muted tabular-nums">{{ p.id | number:'2.0-0' }}</span>
                      </td>
                      <td class="px-md py-md">
                        <a [routerLink]="['/problems', p.id]" class="font-label text-label-md text-primary hover:underline">
                          {{ p.title }}
                        </a>
                      </td>
                      <td class="px-md py-md">
                        <div class="flex flex-wrap items-center gap-xs">
                          @for (tag of p.tags; track tag) {
                            <button
                              type="button"
                              (click)="filterByTag(tag)"
                              class="inline-flex items-center px-sm py-xs rounded-sm border border-outline bg-surface font-label text-label-sm text-on-surface-muted hover:text-on-surface hover:bg-surface-subtle transition-colors"
                            >
                              {{ tag }}
                            </button>
                          }
                        </div>
                      </td>
                      <td class="px-md py-md">
                        <app-difficulty-badge [difficulty]="p.difficulty" />
                      </td>
                      <td class="px-md py-md text-right">
                        <span class="font-code text-code-sm text-on-surface tabular-nums">{{ p.points }}</span>
                      </td>
                      <td class="pl-md pr-lg py-md text-right hidden md:table-cell">
                        <span class="font-code text-code-sm text-on-surface-muted tabular-nums">{{ p.timeLimitMs }} ms</span>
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

        <!-- Narrow Right Sidebar (280px) -->
        <aside class="w-full lg:w-[280px] lg:shrink-0">
          <div class="rounded border border-outline bg-surface p-xl flex flex-col gap-md">
            <h2 class="font-title text-card-title text-on-surface">Your progress</h2>
            <p class="font-body text-body-sm text-on-surface tabular-nums">
              {{ solvedCount }} solved out of {{ problems.length }}
            </p>
            <div
              role="progressbar"
              [attr.aria-valuenow]="solvedCount"
              aria-valuemin="0"
              [attr.aria-valuemax]="problems.length || 1"
              aria-label="Solved problems progress"
              class="w-full h-2 rounded-sm bg-surface-subtle border border-outline overflow-hidden"
            >
              <div class="h-full bg-primary transition-all duration-state-change" [style.width.%]="progressPercent"></div>
            </div>
            <p class="font-body text-body-sm text-on-surface-muted tabular-nums">
              Easy {{ solvedEasy }} · Medium {{ solvedMedium }} · Hard {{ solvedHard }}
            </p>
          </div>
        </aside>
      </div>
    </div>
  `
})
export class ProblemListComponent implements OnInit {
  private readonly api = inject(ApiService);

  problems: ProblemSummary[] = [];
  tags: TagDto[] = [];

  selectedDifficulty: Difficulty | '' = '';
  selectedTag = '';
  selectedStatus: 'all' | 'solved' | 'unsolved' = 'all';
  searchQuery = '';

  page = 0;
  size = 10;
  totalElements = 0;
  totalPages = 0;

  loading = true;
  errorMessage = '';

  get filteredProblems(): ProblemSummary[] {
    if (this.selectedStatus === 'solved') {
      return this.problems.filter((p) => p.solved);
    }
    if (this.selectedStatus === 'unsolved') {
      return this.problems.filter((p) => !p.solved);
    }
    return this.problems;
  }

  get solvedCount(): number {
    return this.problems.filter((p) => p.solved).length;
  }

  get solvedEasy(): number {
    return this.problems.filter((p) => p.solved && p.difficulty === 'EASY').length;
  }

  get solvedMedium(): number {
    return this.problems.filter((p) => p.solved && p.difficulty === 'MEDIUM').length;
  }

  get solvedHard(): number {
    return this.problems.filter((p) => p.solved && p.difficulty === 'HARD').length;
  }

  get progressPercent(): number {
    if (!this.problems.length) return 0;
    return Math.round((this.solvedCount / this.problems.length) * 100);
  }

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
          this.errorMessage = err?.error?.message || 'Unable to load problem catalog.';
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
    this.selectedStatus = 'all';
    this.searchQuery = '';
    this.page = 0;
    this.loadProblems();
  }

  onPageChange(nextPage: number) {
    this.page = nextPage;
    this.loadProblems();
  }
}
