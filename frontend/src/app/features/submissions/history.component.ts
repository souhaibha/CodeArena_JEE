import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { I18nService } from '../../core/i18n.service';
import { SubmissionHistoryItem } from '../../core/models';
import { VerdictBadgeComponent } from '../../shared/verdict-badge.component';
import { PaginationComponent } from '../../shared/pagination.component';
import { RoleIconComponent } from '../../shared/role-icon.component';

@Component({
  selector: 'app-submission-history',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, VerdictBadgeComponent, PaginationComponent, RoleIconComponent],
  template: `
    <main class="w-full max-w-[1360px] mx-auto px-page-x py-2xl flex flex-col gap-xl ca-animate-in">
      <!-- Editorial Header -->
      <div class="flex flex-wrap items-end justify-between gap-md pb-lg border-b border-outline">
        <div class="flex flex-col gap-xs">
          <div class="flex items-center gap-2 font-code text-[11px] uppercase tracking-[0.14em] text-on-surface-muted">
            <app-role-icon role="STUDENT" size="sm" [framed]="false" />
            <span>{{ i18n.pick('Étudiant · Historique', 'Student · History') }}</span>
          </div>
          <h1 class="font-title font-semibold text-[32px] sm:text-[38px] leading-[1.08] tracking-[-0.035em] text-on-surface">
            {{ i18n.pick('Mes', 'My') }} <span class="font-editorial font-normal text-[38px] sm:text-[44px]">{{ i18n.pick('Soumissions.', 'Submissions.') }}</span>
          </h1>
          @if (loading) {
            <span class="inline-block h-4 w-28 rounded-sm ca-skeleton" aria-hidden="true"></span>
            <span class="sr-only">{{ i18n.pick('Chargement du nombre de soumissions', 'Loading submission count') }}</span>
          } @else {
            <span class="font-body text-body-sm text-on-surface-muted tabular-nums">
              {{ i18n.isFr() ? (totalElements + ' soumission' + (totalElements !== 1 ? 's' : '') + ' enregistrée' + (totalElements !== 1 ? 's' : '')) : (totalElements + ' submission' + (totalElements !== 1 ? 's' : '') + ' recorded') }}
            </span>
          }
        </div>

        @if (filterProblemId) {
          <button
            type="button"
            (click)="clearProblemFilter()"
            class="inline-flex items-center gap-xs px-md py-xs rounded border border-outline bg-surface text-label-sm font-label text-primary hover:bg-surface-subtle transition-colors"
          >
            {{ i18n.pick('Exercice', 'Problem') }} #{{ filterProblemId }} × ({{ i18n.pick('Tout afficher', 'Show all') }})
          </button>
        }
      </div>

      <!-- Filter Bar -->
      <div class="ca-card p-md flex flex-wrap lg:flex-nowrap items-center gap-sm">
        <div class="relative flex-1 min-w-[200px] flex items-center">
          <span class="absolute left-md text-on-surface-muted pointer-events-none" aria-hidden="true">
            <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">
              <circle cx="11" cy="11" r="8"/>
              <line x1="21" y1="21" x2="16.65" y2="16.65"/>
            </svg>
          </span>
          <input
            type="search"
            [(ngModel)]="searchQuery"
            [attr.aria-label]="i18n.pick('Rechercher par exercice', 'Search by problem')"
            [placeholder]="i18n.pick('Rechercher par exercice…', 'Search by problem...')"
            class="w-full pl-2xl pr-md py-2 rounded border border-outline bg-surface-subtle text-body-sm text-on-surface placeholder:text-on-surface-muted focus:bg-surface focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-all duration-state-change ease-state-change"
          />
        </div>

        <select
          [(ngModel)]="selectedVerdict"
          aria-label="Verdict"
          class="px-md py-2 rounded border border-outline bg-surface text-body-sm text-on-surface focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
        >
          <option value="">{{ i18n.pick('Verdict : Tous', 'Verdict: All') }}</option>
          <option value="AC">{{ i18n.pick('Accepté', 'Accepted') }}</option>
          <option value="WA">{{ i18n.pick('Mauvaise réponse', 'Wrong answer') }}</option>
          <option value="TLE">{{ i18n.pick('Temps dépassé', 'Time limit exceeded') }}</option>
          <option value="CE">{{ i18n.pick('Erreur de compilation', 'Compilation error') }}</option>
          <option value="RE">{{ i18n.pick('Erreur d’exécution', 'Runtime error') }}</option>
          <option value="MLE">{{ i18n.pick('Mémoire dépassée', 'Memory limit exceeded') }}</option>
          <option value="IE">{{ i18n.pick('Juge indisponible', 'Judge unavailable') }}</option>
        </select>

        <select
          [(ngModel)]="selectedLanguage"
          [attr.aria-label]="i18n.pick('Langage', 'Language')"
          class="px-md py-2 rounded border border-outline bg-surface text-body-sm text-on-surface focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
        >
          <option value="">{{ i18n.pick('Langage : Tous', 'Language: All') }}</option>
          @for (lang of languageOptions; track lang) {
            <option [value]="lang">{{ lang }}</option>
          }
        </select>
      </div>

      @if (loading) {
        <div aria-busy="true" aria-label="Loading submissions" class="w-full overflow-x-auto rounded border border-outline bg-surface">
          <span class="sr-only">Loading submissions...</span>
          <table class="w-full text-left border-collapse">
            <thead>
              <tr class="bg-surface-subtle border-b border-outline">
                <th scope="col" class="px-lg py-md w-24">ID</th>
                <th scope="col" class="px-lg py-md">Problem</th>
                <th scope="col" class="px-lg py-md w-44">Verdict</th>
                <th scope="col" class="px-lg py-md w-24 hidden sm:table-cell">Tests</th>
                <th scope="col" class="px-lg py-md w-28 hidden md:table-cell">Runtime</th>
                <th scope="col" class="px-lg py-md w-32">Language</th>
                <th scope="col" class="px-lg py-md w-40 hidden lg:table-cell">Submitted</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-outline">
              @for (row of skeletonRows; track row) {
                <tr class="h-12">
                  @for (cell of skeletonCells; track cell) {
                    <td [ngClass]="skeletonColumnClass(cell)" class="px-lg py-md">
                      <span class="block h-4 rounded-sm bg-surface-subtle" [class.w-24]="cell === 1" [class.w-16]="cell !== 1"></span>
                    </td>
                  }
                </tr>
              }
            </tbody>
          </table>
        </div>
        <div class="min-h-10" aria-hidden="true"></div>
      } @else if (errorMessage) {
        <div role="alert" class="min-h-40 rounded-md border border-verdict-wa bg-verdict-wa-bg px-lg py-md flex items-center font-body text-body-sm text-on-verdict-wa-bg">
          {{ errorMessage }}
        </div>
      } @else if (filteredItems.length === 0) {
        <!-- Empty State -->
        <div class="min-h-64 rounded-md border border-outline bg-surface py-section px-xl sm:px-2xl flex flex-col items-center justify-center text-center gap-md">
          <h2 class="font-title text-section-heading text-on-surface">
            {{ hasLocalFilters ? i18n.pick('Aucune soumission ne correspond à ces filtres', 'No submissions match these filters') : filterProblemId ? i18n.pick('Aucune soumission pour cet exercice', 'No submissions for this problem yet') : i18n.pick('Aucune soumission pour le moment', 'No submissions yet') }}
          </h2>
          <p class="font-body text-body-sm text-on-surface-muted max-w-md">
            @if (hasLocalFilters) {
              {{ i18n.pick('Ajustez la recherche ou les filtres pour afficher plus de résultats.', 'Adjust the search or filters to see more results.') }}
            } @else {
              {{ i18n.pick('Vos solutions soumises et leurs verdicts apparaîtront ici.', 'Your submitted solutions and their verdicts will appear here.') }}
            }
          </p>
          <div class="pt-xs">
            <a
              routerLink="/problems"
              class="inline-flex items-center justify-center px-lg py-sm rounded bg-primary text-on-primary hover:bg-primary-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary transition-colors duration-state-change ease-state-change font-label text-label-md"
            >
              {{ i18n.pick('Parcourir les exercices', 'Browse problems') }}
            </a>
          </div>
        </div>
      } @else {
        <!-- Submissions Table -->
        <div class="w-full overflow-x-auto ca-card overflow-hidden">
          <table class="w-full text-left border-collapse">
            <thead>
              <tr class="bg-surface-subtle border-b border-outline">
                <th scope="col" class="px-lg py-md w-24 font-label text-label-sm text-on-surface-muted uppercase tracking-wider">ID</th>
                <th scope="col" class="px-lg py-md font-label text-label-sm text-on-surface-muted uppercase tracking-wider">{{ i18n.pick('Exercice', 'Problem') }}</th>
                <th scope="col" class="px-lg py-md w-44 font-label text-label-sm text-on-surface-muted uppercase tracking-wider">{{ i18n.pick('Verdict', 'Verdict') }}</th>
                <th scope="col" class="px-lg py-md w-24 text-right font-label text-label-sm text-on-surface-muted uppercase tracking-wider hidden sm:table-cell">{{ i18n.pick('Tests', 'Tests') }}</th>
                <th scope="col" class="px-lg py-md w-28 text-right font-label text-label-sm text-on-surface-muted uppercase tracking-wider hidden md:table-cell">{{ i18n.pick('Temps', 'Runtime') }}</th>
                <th scope="col" class="px-lg py-md w-32 font-label text-label-sm text-on-surface-muted uppercase tracking-wider">{{ i18n.pick('Langage', 'Language') }}</th>
                <th scope="col" class="px-lg py-md w-40 text-right font-label text-label-sm text-on-surface-muted uppercase tracking-wider hidden lg:table-cell">{{ i18n.pick('Soumis le', 'Submitted') }}</th>
                <th scope="col" class="px-lg py-md w-28 text-right font-label text-label-sm text-on-surface-muted uppercase tracking-wider">{{ i18n.pick('Action', 'Action') }}</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-outline/70">
              @for (s of filteredItems; track s.id) {
                <tr class="ca-row-hover">
                  <td class="px-lg py-md">
                    <span class="font-code text-code-sm text-on-surface-muted tabular-nums">#{{ s.id }}</span>
                  </td>
                  <td class="px-lg py-md">
                    <a [routerLink]="['/problems', s.problemId]" class="font-title font-medium text-body-md text-on-surface hover:opacity-80 transition-opacity">
                      {{ s.problemTitle }}
                    </a>
                  </td>
                  <td class="px-lg py-md">
                    <app-verdict-badge [verdict]="s.verdict" [status]="s.status" />
                  </td>
                  <td class="px-lg py-md text-right font-code text-code-sm text-on-surface tabular-nums hidden sm:table-cell">
                    {{ s.totalCount > 0 ? (s.passedCount + '/' + s.totalCount) : '—' }}
                  </td>
                  <td class="px-lg py-md text-right font-code text-code-sm text-on-surface tabular-nums hidden md:table-cell">
                    {{ s.runtimeMs != null ? s.runtimeMs + ' ms' : '—' }}
                  </td>
                  <td class="px-lg py-md font-code text-code-sm text-on-surface-muted">
                    {{ s.languageName }}
                  </td>
                  <td class="px-lg py-md text-right font-body text-body-sm text-on-surface-muted hidden lg:table-cell">
                    {{ s.createdAt | date:'dd/MM/yyyy HH:mm' }}
                  </td>
                  <td class="px-lg py-md text-right">
                    <a [routerLink]="['/submissions', s.id]" class="ca-action-btn">
                      <span>{{ i18n.pick('Détails', 'Inspect') }}</span>
                      <span aria-hidden="true">↗</span>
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
    </main>
  `
})
export class SubmissionHistoryComponent implements OnInit {
  private readonly api = inject(ApiService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  readonly i18n = inject(I18nService);

  items: SubmissionHistoryItem[] = [];
  readonly skeletonRows = Array.from({ length: 15 }, (_, index) => index);
  readonly skeletonCells = Array.from({ length: 7 }, (_, index) => index);
  filterProblemId: number | null = null;
  searchQuery = '';
  selectedVerdict = '';
  selectedLanguage = '';

  page = 0;
  size = 15;
  totalElements = 0;
  totalPages = 0;

  loading = true;
  errorMessage = '';

  get hasLocalFilters(): boolean {
    return Boolean(this.searchQuery.trim() || this.selectedVerdict || this.selectedLanguage);
  }

  skeletonColumnClass(column: number): string {
    switch (column) {
      case 3: return 'hidden sm:table-cell';
      case 4: return 'hidden md:table-cell';
      case 6: return 'hidden lg:table-cell';
      default: return '';
    }
  }

  get languageOptions(): string[] {
    return Array.from(new Set(this.items.map((i) => i.languageName).filter(Boolean)));
  }

  get filteredItems(): SubmissionHistoryItem[] {
    return this.items.filter((item) => {
      if (this.searchQuery.trim() && !item.problemTitle.toLowerCase().includes(this.searchQuery.trim().toLowerCase())) {
        return false;
      }
      if (this.selectedVerdict && item.verdict !== this.selectedVerdict) {
        return false;
      }
      if (this.selectedLanguage && item.languageName !== this.selectedLanguage) {
        return false;
      }
      return true;
    });
  }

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
        this.errorMessage = err?.error?.message || 'Unable to load submissions.';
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
