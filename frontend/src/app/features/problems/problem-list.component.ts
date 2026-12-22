import { Component, OnDestroy, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { Difficulty, ProblemSummary, RankingResponse, SubmissionHistoryItem, StudentDashboard, ClassDto, TagDto, Verdict } from '../../core/models';
import { AuthService } from '../../core/auth.service';
import { I18nService } from '../../core/i18n.service';
import { DifficultyBadgeComponent } from '../../shared/difficulty-badge.component';
import { PaginationComponent } from '../../shared/pagination.component';
import { RoleIconComponent } from '../../shared/role-icon.component';
import { SpotlightCardDirective } from '../../shared/spotlight-card.directive';

@Component({
  selector: 'app-problem-list',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, DifficultyBadgeComponent, PaginationComponent, RoleIconComponent, SpotlightCardDirective],
  template: `
    <div class="relative w-full">
      <div class="pointer-events-none absolute inset-x-0 top-0 h-48 ca-swiss-grid opacity-25 [mask-image:radial-gradient(ellipse_75%_90%_at_50%_0%,#000_20%,transparent_100%)]" aria-hidden="true"></div>
    <div class="relative z-10 w-full max-w-[1360px] mx-auto px-page-x py-xl flex flex-col gap-xl ca-animate-in">
      <!-- Editorial Page Header + Animated Progress Ring + Sweeping Beam -->
      <header class="relative flex flex-wrap items-end justify-between gap-lg pb-lg border-b border-outline">
        <div class="flex flex-col gap-xs">
          <div class="inline-flex items-center gap-2 w-fit px-3 py-1 rounded-full border border-outline bg-surface font-body text-[12px] font-medium text-on-surface-muted">
            <app-role-icon role="STUDENT" size="xs" [framed]="false" />
            <span>{{ i18n.pick('Étudiant · Espace d’exercices', 'Student · Exercise Workspace') }}</span>
          </div>
          <h1 class="font-title font-semibold text-[32px] sm:text-[38px] leading-[1.08] tracking-[-0.035em] text-on-surface">
            <span class="ca-mask">
              <span class="ca-mask-line ca-mask-delay-1">
                {{ i18n.pick('Catalogue', 'Problem') }} <span class="font-editorial font-normal text-[38px] sm:text-[44px]">{{ i18n.pick('d’exercices.', 'Catalog.') }}</span>
              </span>
            </span>
          </h1>
          @if (loading) {
            <span class="inline-block h-4 w-40 rounded-sm ca-skeleton mt-1" aria-hidden="true"></span>
            <span class="sr-only">{{ i18n.pick('Chargement du nombre d’exercices', 'Loading problem count') }}</span>
          } @else {
            <p class="font-body text-body-sm text-on-surface-muted tabular-nums">
              {{ i18n.isFr() ? (problemCount + ' exercice' + (problemCount !== 1 ? 's' : '') + ' publié' + (problemCount !== 1 ? 's' : '') + ' prêt' + (problemCount !== 1 ? 's' : '') + ' à résoudre') : (problemCount + ' published exercise' + (problemCount !== 1 ? 's' : '') + ' ready to solve') }}
            </p>
          }
        </div>

        @if (!loading && problems.length > 0 && auth.role() === 'STUDENT') {
          <div caSpotlight class="flex items-center gap-3 px-4 py-2 rounded-md border border-outline bg-surface">
            <svg class="w-10 h-10 shrink-0 -rotate-90" viewBox="0 0 40 40" aria-hidden="true">
              <circle cx="20" cy="20" r="15" fill="none" stroke="var(--color-outline)" stroke-width="3.5" />
              <circle
                cx="20" cy="20" r="15"
                fill="none"
                stroke="var(--color-on-surface)"
                stroke-width="3.5"
                stroke-linecap="round"
                pathLength="100"
                [attr.stroke-dasharray]="(problems.length > 0 ? (solvedOnPageCount * 100 / problems.length) : 0) + ' 100'"
                class="transition-all duration-500 ease-out"
              />
            </svg>
            <div class="flex flex-col">
              <span class="font-body text-[11px] font-medium text-on-surface-muted">{{ i18n.pick('Progression de la page', 'Page progress') }}</span>
              <span class="font-title font-semibold text-[15px] text-on-surface tabular-nums">
                {{ solvedOnPageCount }} / {{ problems.length }} <span class="font-body text-[12px] font-normal text-on-surface-muted">{{ i18n.pick('résolus', 'solved') }}</span>
              </span>
            </div>
          </div>
        }

      </header>

      <!-- Content + 300px Right Sidebar -->
      <div class="flex flex-col lg:flex-row items-start gap-2xl">
        <!-- Left Main Column -->
        <div class="flex-1 min-w-0 w-full flex flex-col gap-lg">
          <!-- Architectural Minimalist Filter Surface -->
          <search>
            <div caSpotlight class="ca-card ca-spotlight p-4 flex flex-col gap-3.5">
              <!-- Row 1: Unified Search Field + Difficulty Segmented Pill -->
              <div class="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                <div class="relative flex-1 min-w-0 flex items-center">
                  <span class="absolute left-3.5 text-on-surface-muted pointer-events-none" aria-hidden="true">
                    <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                      <circle cx="11" cy="11" r="8"/>
                      <line x1="21" y1="21" x2="16.65" y2="16.65"/>
                    </svg>
                  </span>
                  <input
                    type="search"
                    [ngModel]="searchQuery"
                    (ngModelChange)="onSearchInput($event)"
                    (keyup.enter)="applyFilters()"
                    [attr.aria-label]="i18n.pick('Rechercher un exercice par titre', 'Search exercises by title')"
                    [placeholder]="i18n.pick('Rechercher un exercice par titre…', 'Search exercises by title…')"
                    class="w-full h-10 pl-10 pr-9 rounded-md border border-outline bg-surface-subtle font-body text-[13.5px] text-on-surface placeholder:text-on-surface-muted focus:bg-surface focus:border-on-surface focus:outline-none transition-colors"
                  />
                  @if (searchQuery) {
                    <button
                      type="button"
                      (click)="clearSearch()"
                      aria-label="Clear search"
                      class="absolute right-2 inline-flex items-center justify-center w-6 h-6 rounded text-on-surface-muted hover:text-on-surface hover:bg-surface transition-colors"
                    >
                      <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                        <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
                      </svg>
                    </button>
                  }
                </div>

                <!-- Difficulty Segmented Pill with Micro Indicators -->
                <div role="group" aria-label="Filter by difficulty" class="inline-flex items-center h-10 p-1 rounded-md border border-outline bg-surface-subtle shrink-0 overflow-x-auto">
                  @for (opt of difficultyOptions; track opt.value) {
                    <button
                      type="button"
                      (click)="setDifficulty(opt.value)"
                      [attr.aria-pressed]="selectedDifficulty === opt.value"
                      class="inline-flex items-center gap-1.5 h-full px-3 rounded font-body text-[12.5px] font-medium whitespace-nowrap transition-all duration-150"
                      [ngClass]="selectedDifficulty === opt.value
                        ? 'bg-primary text-on-primary shadow-sm'
                        : 'text-on-surface-muted hover:text-on-surface'"
                    >
                      @if (opt.value === 'EASY') {
                        <span class="w-1.5 h-1.5 rounded-full" [ngClass]="selectedDifficulty === 'EASY' ? 'bg-emerald-400' : 'bg-emerald-500/80'" aria-hidden="true"></span>
                      } @else if (opt.value === 'MEDIUM') {
                        <span class="w-1.5 h-1.5 rounded-full" [ngClass]="selectedDifficulty === 'MEDIUM' ? 'bg-amber-400' : 'bg-amber-500/80'" aria-hidden="true"></span>
                      } @else if (opt.value === 'HARD') {
                        <span class="w-1.5 h-1.5 rounded-full" [ngClass]="selectedDifficulty === 'HARD' ? 'bg-rose-400' : 'bg-rose-500/80'" aria-hidden="true"></span>
                      }
                      <span>{{ difficultyOptionLabel(opt.value) }}</span>
                    </button>
                  }
                </div>
              </div>

              <!-- Row 2: Interactive Status Pills (with Icons + Counts) & Custom Icon Dropdowns -->
              <div class="flex flex-wrap items-center justify-between gap-2.5 pt-3 border-t border-outline/50">
                <!-- Interactive Status Pills (replaces redundant legend + mismatched tabs) -->
                <div role="group" aria-label="Filter by completion status" class="flex flex-wrap items-center gap-1.5">
                  @for (st of statusOptions; track st.value) {
                    <button
                      type="button"
                      (click)="setStatus(st.value)"
                      [attr.aria-pressed]="selectedStatus === st.value"
                      class="inline-flex items-center gap-1.5 h-8 px-3 rounded-full border font-body text-[12px] font-medium whitespace-nowrap transition-all duration-150"
                      [ngClass]="selectedStatus === st.value
                        ? 'border-on-surface bg-primary text-on-primary shadow-sm'
                        : 'border-outline bg-surface-subtle text-on-surface-muted hover:text-on-surface hover:border-outline-strong hover:bg-surface'"
                    >
                      @if (st.value === 'solved') {
                        <svg class="w-3.5 h-3.5 shrink-0" [ngClass]="selectedStatus === 'solved' ? 'text-emerald-400' : 'text-emerald-500'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                          <polyline points="20 6 9 17 4 12"/>
                        </svg>
                      } @else if (st.value === 'attempted') {
                        <span class="w-2 h-2 rounded-full shrink-0" [ngClass]="selectedStatus === 'attempted' ? 'bg-amber-400' : 'bg-amber-500'" aria-hidden="true"></span>
                      } @else if (st.value === 'unsolved') {
                        <span class="w-2 h-2 rounded-full border border-current opacity-65 shrink-0" aria-hidden="true"></span>
                      }
                      <span>{{ statusOptionLabel(st.value) }}</span>
                      @if (!loading) {
                        <span
                          class="font-code text-[10.5px] tabular-nums px-1.5 py-0.5 rounded-full leading-none"
                          [ngClass]="selectedStatus === st.value
                            ? 'bg-on-primary/15 text-on-primary'
                            : 'bg-surface text-on-surface-muted border border-outline/80'"
                        >
                          {{ statusCount(st.value) }}
                        </span>
                      }
                    </button>
                  }
                </div>

                <!-- Right-aligned Custom Pill Selects + Reset -->
                <div class="flex flex-wrap items-center gap-2">
                  @if (auth.role() === 'STUDENT') {
                    <div class="relative inline-flex items-center">
                      <label for="problem-class-filter" class="sr-only">Class</label>
                      <svg class="pointer-events-none absolute left-2.5 w-3.5 h-3.5 text-on-surface-muted" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                        <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/>
                      </svg>
                      <select
                        id="problem-class-filter"
                        [(ngModel)]="selectedClassId"
                        (ngModelChange)="classChanged($event)"
                        aria-label="Filter by class"
                        class="appearance-none h-8 max-w-[195px] pl-8 pr-7 rounded-full border font-body text-[12px] font-medium focus:border-on-surface focus:outline-none transition-colors cursor-pointer"
                        [ngClass]="selectedClassId !== null
                          ? 'border-on-surface bg-surface text-on-surface'
                          : 'border-outline bg-surface-subtle text-on-surface-muted hover:text-on-surface hover:border-outline-strong'"
                      >
                        <option [ngValue]="null">{{ i18n.pick('Toutes mes classes', 'All my classes') }}</option>
                        @for (c of classes; track c.id) {
                          <option [ngValue]="c.id">{{ c.name }} · {{ c.subjectName }}</option>
                        }
                      </select>
                      <svg class="pointer-events-none absolute right-2.5 w-3.5 h-3.5 text-on-surface-muted" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                        <polyline points="6 9 12 15 18 9"/>
                      </svg>
                    </div>
                  }

                  <div class="relative inline-flex items-center">
                    <label for="problem-topic-filter" class="sr-only">Topic</label>
                    <svg class="pointer-events-none absolute left-2.5 w-3.5 h-3.5 text-on-surface-muted" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                      <line x1="4" y1="9" x2="20" y2="9"/><line x1="4" y1="15" x2="20" y2="15"/>
                      <line x1="10" y1="3" x2="8" y2="21"/><line x1="16" y1="3" x2="14" y2="21"/>
                    </svg>
                    <select
                      id="problem-topic-filter"
                      [(ngModel)]="selectedTag"
                      (change)="applyFilters()"
                      aria-label="Filter by topic"
                      class="appearance-none h-8 max-w-[180px] pl-8 pr-7 rounded-full border font-body text-[12px] font-medium focus:border-on-surface focus:outline-none transition-colors cursor-pointer"
                      [ngClass]="selectedTag
                        ? 'border-on-surface bg-surface text-on-surface'
                        : 'border-outline bg-surface-subtle text-on-surface-muted hover:text-on-surface hover:border-outline-strong'"
                    >
                      <option value="">{{ i18n.pick('Tous les thèmes', 'All topics') }}</option>
                      @for (t of tags; track t.id) {
                        <option [value]="t.name">{{ t.name }}</option>
                      }
                    </select>
                    <svg class="pointer-events-none absolute right-2.5 w-3.5 h-3.5 text-on-surface-muted" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                      <polyline points="6 9 12 15 18 9"/>
                    </svg>
                  </div>

                  @if (hasActiveFilters) {
                    <button
                      type="button"
                      (click)="resetFilters()"
                      class="inline-flex items-center gap-1.5 h-8 px-3 rounded-full border border-outline-strong bg-surface text-on-surface hover:bg-primary hover:text-on-primary hover:border-on-surface font-code text-[11px] uppercase tracking-wider transition-colors"
                    >
                      <svg class="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                        <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>
                      </svg>
                      <span>{{ i18n.pick('Réinitialiser', 'Reset') }}</span>
                    </button>
                  }
                </div>
              </div>
            </div>
          </search>

          @if (errorMessage) {
            <div role="alert" class="rounded-md border border-verdict-wa bg-verdict-wa-bg px-lg py-md font-body text-body-sm text-on-verdict-wa-bg">
              {{ errorMessage }}
            </div>
          }

          @if (loading) {
            <div aria-busy="true" aria-label="Loading problems" class="w-full overflow-x-auto ca-card overflow-hidden">
              <span class="sr-only">Loading problems...</span>
              <table class="w-full text-left border-collapse">
                <thead>
                  <tr class="bg-surface-subtle border-b border-outline">
                    <th scope="col" class="pl-lg pr-sm py-md w-10"><span class="sr-only">Status</span></th>
                    <th scope="col" class="px-md py-md w-12">#</th>
                    <th scope="col" class="px-md py-md">Exercise</th>
                    <th scope="col" class="px-md py-md hidden md:table-cell">Topics</th>
                    <th scope="col" class="px-md py-md w-28">Difficulty</th>
                    <th scope="col" class="px-md py-md w-16 text-right">Pts</th>
                    <th scope="col" class="px-md py-md w-24 text-right">Accept</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-outline">
                  @for (row of skeletonRows; track row) {
                    <tr class="h-14">
                      @for (cell of skeletonCells; track cell) {
                        <td class="px-md py-md" [class.hidden]="cell === 3" [class.md:table-cell]="cell === 3">
                          <span class="block h-4 rounded-sm ca-skeleton" [class.w-36]="cell === 2" [class.w-12]="cell !== 2"></span>
                        </td>
                      }
                    </tr>
                  }
                </tbody>
              </table>
            </div>
            <div class="min-h-10" aria-hidden="true"></div>
          } @else if (filteredProblems.length === 0) {
            <div class="ca-card py-section px-2xl flex flex-col items-center text-center gap-md">
              <span class="inline-flex items-center justify-center w-10 h-10 rounded-full border border-outline bg-surface-subtle text-on-surface-muted" aria-hidden="true">
                <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
                  <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
                </svg>
              </span>
              <p class="font-body text-body-md text-on-surface-muted max-w-md">
                {{ auth.role() === 'STUDENT' && !totalElements ? i18n.pick('Aucun exercice pour le moment. Rejoignez une classe ou demandez à votre enseignant d’assigner des exercices.', 'No problems yet. Join a class or ask your teacher to assign exercises.') : i18n.pick('Aucun exercice publié ne correspond à vos filtres.', 'No published exercises match your active filters.') }}
              </p>
              <div class="flex items-center gap-sm">
                @if (auth.role() === 'STUDENT' && !totalElements) {
                  <a routerLink="/classes" class="inline-flex items-center gap-1.5 px-lg py-sm rounded ca-btn-primary font-label text-label-md">
                    {{ i18n.pick('Mes classes ↗', 'My classes ↗') }}
                  </a>
                }
                @if (hasActiveFilters) {
                  <button
                    type="button"
                    (click)="resetFilters()"
                    class="inline-flex items-center justify-center px-lg py-sm rounded ca-btn-secondary font-label text-label-md"
                  >
                    {{ i18n.pick('Afficher tous les exercices', 'Show all exercises') }}
                  </button>
                }
              </div>
            </div>
          } @else {
            <!-- Main Scannable Problem Table -->
            <div class="w-full overflow-x-auto ca-card overflow-hidden">
              <table class="w-full text-left border-collapse">
                <thead>
                  <tr class="bg-surface-subtle border-b border-outline">
                    <th scope="col" class="pl-lg pr-sm py-3 w-20 font-code text-[11px] text-on-surface-muted uppercase tracking-wider">{{ i18n.pick('Statut', 'Status') }}</th>
                    <th scope="col" class="px-sm py-3 w-12 font-code text-[11px] text-on-surface-muted uppercase tracking-wider">#</th>
                    <th scope="col" class="px-md py-3 font-code text-[11px] text-on-surface-muted uppercase tracking-wider">{{ i18n.pick('Exercice', 'Exercise') }}</th>
                    <th scope="col" class="px-md py-3 hidden md:table-cell font-code text-[11px] text-on-surface-muted uppercase tracking-wider">{{ i18n.pick('Thèmes', 'Topics') }}</th>
                    <th scope="col" class="px-md py-3 w-28 font-code text-[11px] text-on-surface-muted uppercase tracking-wider">{{ i18n.pick('Difficulté', 'Difficulty') }}</th>
                    <th scope="col" class="px-md py-3 w-16 text-right font-code text-[11px] text-on-surface-muted uppercase tracking-wider">{{ i18n.pick('Pts', 'Pts') }}</th>
                    <th scope="col" class="pl-sm pr-lg py-3 w-24 text-right font-code text-[11px] text-on-surface-muted uppercase tracking-wider">{{ i18n.pick('Accept.', 'Accept') }}</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-outline/70 ca-stagger">
                  @for (p of filteredProblems; track p.id) {
                    <tr class="group ca-row-hover transition-colors">
                      <td class="pl-lg pr-sm py-3.5 align-middle">
                        @if (p.solved) {
                          <span
                            [title]="i18n.pick('Résolu (Accepté)', 'Solved (Accepted)')"
                            [attr.aria-label]="i18n.pick('Résolu', 'Solved')"
                            class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border border-verdict-accepted bg-verdict-accepted-bg text-on-verdict-accepted-bg font-code text-[10.5px]"
                          >
                            <svg class="w-3 h-3 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                              <polyline points="20 6 9 17 4 12"/>
                            </svg>
                            <span class="hidden xl:inline">{{ i18n.pick('Fait', 'Done') }}</span>
                          </span>
                        } @else if (isAttempted(p.id)) {
                          <span
                            [title]="i18n.pick('Tenté — soumis au moins une fois, pas encore accepté', 'Attempted — submitted at least once, not yet accepted')"
                            [attr.aria-label]="i18n.pick('Tenté', 'Attempted')"
                            class="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full border border-verdict-tle bg-verdict-tle-bg text-on-verdict-tle-bg font-code text-[10.5px]"
                          >
                            <span class="w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0" aria-hidden="true"></span>
                            <span class="hidden xl:inline">{{ i18n.pick('Tenté', 'Tried') }}</span>
                          </span>
                        } @else {
                          <span
                            [title]="i18n.pick('Non commencé', 'Untouched — no submission yet')"
                            [attr.aria-label]="i18n.pick('Nouveau', 'Untouched')"
                            class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border border-outline bg-surface-subtle text-on-surface-muted font-code text-[10.5px]"
                          >
                            <span aria-hidden="true">—</span>
                            <span class="hidden xl:inline">{{ i18n.pick('Nouveau', 'New') }}</span>
                          </span>
                        }
                      </td>
                      <td class="px-sm py-3.5 align-middle">
                        <span class="font-code text-[12px] text-on-surface-muted tabular-nums">{{ p.id | number:'2.0-0' }}</span>
                      </td>
                      <td class="px-md py-3.5 align-middle">
                        <div class="flex items-center gap-3">
                          <!-- Thematic Monochrome Icon per Exercise -->
                          <a
                            [routerLink]="['/problems', p.id]"
                            tabindex="-1"
                            aria-hidden="true"
                            class="inline-flex items-center justify-center w-8 h-8 rounded-md border border-outline bg-surface-subtle text-on-surface-muted group-hover:border-on-surface group-hover:bg-primary group-hover:text-on-primary transition-all duration-200 shrink-0"
                          >
                            @switch (problemIcon(p)) {
                              @case ('io') {
                                <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">
                                  <polyline points="4 17 10 11 4 5"/><line x1="12" y1="19" x2="20" y2="19"/>
                                </svg>
                              }
                              @case ('branch') {
                                <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">
                                  <line x1="6" y1="3" x2="6" y2="15"/><circle cx="18" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M18 9a9 9 0 0 1-9 9"/>
                                </svg>
                              }
                              @case ('math') {
                                <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">
                                  <path d="M18 6H6l6 6-6 6h12"/>
                                </svg>
                              }
                              @case ('string') {
                                <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">
                                  <polyline points="4 7 4 4 20 4 20 7"/><line x1="9" y1="20" x2="15" y2="20"/><line x1="12" y1="4" x2="12" y2="20"/>
                                </svg>
                              }
                              @case ('array') {
                                <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">
                                  <rect x="3" y="8" width="5" height="8" rx="1"/><rect x="9.5" y="8" width="5" height="8" rx="1"/><rect x="16" y="8" width="5" height="8" rx="1"/>
                                </svg>
                              }
                              @case ('stack') {
                                <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">
                                  <polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 12 12 17 22 12"/><polyline points="2 17 12 22 22 17"/>
                                </svg>
                              }
                              @case ('search') {
                                <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">
                                  <circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.65" y2="16.65"/><line x1="8" y1="11" x2="14" y2="11"/>
                                </svg>
                              }
                              @case ('dp') {
                                <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">
                                  <rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/>
                                  <rect x="14" y="14" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/>
                                </svg>
                              }
                              @case ('graph') {
                                <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">
                                  <circle cx="6" cy="6" r="2.5"/><circle cx="18" cy="6" r="2.5"/><circle cx="12" cy="18" r="2.5"/>
                                  <line x1="8.2" y1="7.2" x2="10.8" y2="15.8"/><line x1="15.8" y1="7.2" x2="13.2" y2="15.8"/><line x1="8.5" y1="6" x2="15.5" y2="6"/>
                                </svg>
                              }
                              @default {
                                <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">
                                  <polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/>
                                </svg>
                              }
                            }
                          </a>

                          <div class="flex flex-col gap-0.5 min-w-0">
                            <a
                              [routerLink]="['/problems', p.id]"
                              class="inline-flex items-center gap-1.5 font-title font-medium text-[15px] text-on-surface group-hover:underline underline-offset-4"
                            >
                              <span>{{ p.title }}</span>
                              <span class="font-code text-[11px] text-on-surface-muted opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-200" aria-hidden="true">↗</span>
                            </a>
                            @if ((p.classes?.length ?? 0) > 0) {
                              <div class="flex flex-wrap items-center gap-1.5">
                                @for (c of p.classes ?? []; track c.classId) {
                                  <button
                                    type="button"
                                    (click)="classChanged(c.classId)"
                                    class="inline-flex items-center gap-1 font-code text-[10.5px] text-on-surface-muted hover:text-on-surface transition-colors"
                                  >
                                    <span class="w-1 h-1 rounded-full bg-outline-strong" aria-hidden="true"></span>
                                    {{ c.className }}
                                  </button>
                                }
                              </div>
                            }
                          </div>
                        </div>
                      </td>
                      <td class="px-md py-3.5 align-middle hidden md:table-cell">
                        <div class="flex flex-wrap items-center gap-1.5">
                          @for (chip of formatTopics(p.tags); track chip.raw) {
                            <button
                              type="button"
                              (click)="filterByTag(chip.raw)"
                              [title]="chip.raw"
                              class="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border font-code text-[11px] whitespace-nowrap transition-colors"
                              [ngClass]="selectedTag === chip.raw
                                ? 'border-on-surface bg-primary text-on-primary'
                                : chip.isChapter
                                  ? 'border-outline bg-surface-subtle text-on-surface-muted hover:text-on-surface hover:border-on-surface'
                                  : 'border-outline bg-surface text-on-surface hover:border-on-surface'"
                            >
                              @if (!chip.isChapter) {
                                <span class="opacity-50" aria-hidden="true">#</span>
                              }
                              <span>{{ chip.shortLabel }}</span>
                            </button>
                          }
                        </div>
                      </td>
                      <td class="px-md py-3.5 align-middle">
                        <app-difficulty-badge [difficulty]="p.difficulty" />
                      </td>
                      <td class="px-md py-3.5 align-middle text-right">
                        <span class="font-code font-semibold text-code-sm text-on-surface tabular-nums">{{ p.points }}</span>
                      </td>
                      <td class="pl-sm pr-lg py-3.5 align-middle text-right">
                        @if (p.acceptanceRate != null) {
                          <span class="font-code text-code-sm text-on-surface-muted tabular-nums">{{ p.acceptanceRate | number:'1.0-1' }}%</span>
                        } @else {
                          <span class="font-code text-code-sm text-on-surface-muted">—</span>
                        }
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

        <!-- Right Sidebar (300px) -->
        @if (auth.role() === 'STUDENT') {
          <aside class="w-full lg:w-[300px] lg:shrink-0 flex flex-col gap-lg ca-stagger">
            @if (rankingLoading) {
              <section aria-busy="true" class="min-h-36 ca-card p-xl flex flex-col justify-center gap-md">
                <h2 class="font-title text-card-title text-on-surface">Class Ranking</h2>
                <span class="block h-8 w-24 rounded-sm ca-skeleton" aria-hidden="true"></span>
                <span class="sr-only">Loading ranking</span>
              </section>
            } @else if (ranking) {
              <section aria-labelledby="rank-heading" class="ca-rank-card p-xl flex flex-col gap-sm">
                <div class="flex items-center justify-between">
                  <h2 id="rank-heading" class="font-code text-[11px] font-semibold tracking-wider uppercase opacity-75">{{ i18n.pick('Classement de classe', 'Class Ranking') }}</h2>
                  <svg class="w-4 h-4 opacity-75" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/>
                    <path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/>
                    <path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/>
                    <path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/>
                  </svg>
                </div>
                <span class="font-title font-semibold text-[36px] leading-[42px] tabular-nums">
                  {{ ranking.myRank != null ? '#' + ranking.myRank : i18n.pick('Non classé', 'Unranked') }}
                </span>
                <p class="font-body text-body-sm opacity-75 tabular-nums">
                  {{ ranking.totalUsers }} {{ i18n.pick('étudiants', 'students') }} · {{ ranking.myPoints }} {{ i18n.pick('points obtenus', 'points earned') }}
                </p>
                <a routerLink="/ranking" class="group self-start mt-xs inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-current/25 hover:border-current/60 font-label text-label-sm transition-colors">
                  <span>{{ i18n.pick('Voir le classement', 'View leaderboard') }}</span>
                  <span class="transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true">↗</span>
                </a>
              </section>
            } @else if (rankingError) {
              <p role="alert" class="min-h-10 font-body text-body-sm text-on-verdict-wa-bg">{{ rankingError }}</p>
            }

            <!-- Your Classes Card -->
            <section caSpotlight aria-labelledby="classes-progress-heading" class="ca-card ca-card-interactive p-xl flex flex-col gap-md">
              <div class="flex items-center justify-between gap-2">
                <div class="flex items-center gap-2">
                  <svg class="w-4 h-4 text-on-surface-muted" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/>
                  </svg>
                  <h2 id="classes-progress-heading" class="font-title text-card-title text-on-surface">{{ i18n.pick('Vos classes', 'Your classes') }}</h2>
                </div>
                @if (selectedClassId !== null) {
                  <button
                    type="button"
                    (click)="classChanged(null)"
                    class="font-code text-[10.5px] uppercase tracking-wider text-on-surface-muted hover:text-on-surface transition-colors"
                  >
                    {{ i18n.pick('Toutes', 'All') }}
                  </button>
                }
              </div>

              @if (studentDashboardLoading) {
                <div aria-busy="true" class="flex flex-col gap-sm">
                  <span class="block h-12 w-full rounded ca-skeleton"></span>
                  <span class="block h-12 w-full rounded ca-skeleton"></span>
                </div>
              } @else if (studentDashboardError) {
                <p role="alert" class="text-body-sm text-on-verdict-wa-bg">{{ studentDashboardError }}</p>
              } @else if (studentDashboard?.classes?.length) {
                <div class="flex flex-col gap-sm">
                  @for (c of studentDashboard!.classes; track c.classId) {
                    <button
                      type="button"
                      (click)="classChanged(selectedClassId === c.classId ? null : c.classId)"
                      class="w-full text-left p-md rounded border transition-all duration-200 flex flex-col gap-1.5"
                      [ngClass]="selectedClassId === c.classId
                        ? 'border-on-surface bg-surface-subtle'
                        : 'border-outline bg-surface hover:border-outline-strong hover:bg-surface-subtle/60'"
                    >
                      <div class="flex items-center justify-between gap-2">
                        <span class="font-title font-medium text-[14px] text-on-surface">{{ c.className }}</span>
                        <span class="font-code text-[11px] text-on-surface-muted tabular-nums">{{ i18n.pick('Rang', 'Rank') }} #{{ c.myRank ?? '—' }}</span>
                      </div>
                      <p class="font-code text-[11px] text-on-surface-muted tabular-nums">
                        {{ c.myPoints }} pts · {{ c.solvedCount }}/{{ c.assignedCount }} {{ i18n.pick('résolus', 'solved') }}
                      </p>
                      <div class="w-full h-1.5 rounded-full bg-outline/50 overflow-hidden mt-0.5">
                        <div
                          class="h-full rounded-full bg-on-surface transition-all duration-500 ease-out"
                          [style.width.%]="c.assignedCount > 0 ? (c.solvedCount * 100 / c.assignedCount) : 0"
                        ></div>
                      </div>
                    </button>
                  }
                </div>
              } @else {
                <p class="text-body-sm text-on-surface-muted">{{ i18n.pick('Aucune classe rejointe pour le moment.', 'No classes joined yet.') }}</p>
                <a routerLink="/classes" class="ca-action-btn-primary w-fit">{{ i18n.pick('Rejoindre une classe ↗', 'Join a class ↗') }}</a>
              }
            </section>

            <!-- Continue Practicing Card -->
            @if (continueLoading) {
              <section aria-busy="true" class="min-h-36 ca-card p-xl flex flex-col justify-center gap-md">
                <h2 class="font-title text-card-title text-on-surface">{{ i18n.pick('Reprendre l’entraînement', 'Continue practicing') }}</h2>
                <span class="block h-4 w-32 rounded-sm ca-skeleton" aria-hidden="true"></span>
                <span class="sr-only">{{ i18n.pick('Chargement de votre dernière soumission', 'Loading your latest submission') }}</span>
              </section>
            } @else if (continueSubmission) {
              <section caSpotlight aria-labelledby="continue-heading" class="ca-card ca-card-interactive p-xl flex flex-col justify-center gap-md">
                <div class="flex items-center gap-2">
                  <svg class="w-4 h-4 text-on-surface-muted" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <polyline points="4 17 10 11 4 5"/><line x1="12" y1="19" x2="20" y2="19"/>
                  </svg>
                  <h2 id="continue-heading" class="font-title text-card-title text-on-surface">{{ i18n.pick('Reprendre l’entraînement', 'Continue practicing') }}</h2>
                </div>
                <div class="flex flex-col items-start gap-sm">
                  <a [routerLink]="['/problems', continueSubmission.problemId]" class="font-title font-medium text-[15px] text-on-surface hover:underline underline-offset-4">
                    {{ continueSubmission.problemTitle }}
                  </a>
                  <span
                    class="inline-flex items-center px-2.5 py-0.5 rounded-full border font-code text-[11px]"
                    [ngClass]="continueVerdictClass(continueSubmission.verdict)"
                  >
                    {{ continueSummary(continueSubmission) }}
                  </span>
                </div>
                <a
                  [routerLink]="['/problems', continueSubmission.problemId]"
                  class="group inline-flex items-center justify-center gap-2 w-full px-lg py-sm rounded ca-btn-primary font-label text-label-md"
                >
                  <span>{{ i18n.pick('Reprendre dans l’éditeur', 'Resume in editor') }}</span>
                  <span class="transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true">↗</span>
                </a>
              </section>
            } @else if (continueError) {
              <p role="alert" class="min-h-10 font-body text-body-sm text-on-verdict-wa-bg">{{ continueError }}</p>
            }
          </aside>
        }
      </div>
    </div>
    </div>
  `
})
export class ProblemListComponent implements OnInit, OnDestroy {
  private readonly api = inject(ApiService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  readonly auth = inject(AuthService);
  readonly i18n = inject(I18nService);

  readonly skeletonRows = Array.from({ length: 8 }, (_, index) => index);
  readonly skeletonCells = Array.from({ length: 7 }, (_, index) => index);

  readonly difficultyOptions: readonly { label: string; value: Difficulty | '' }[] = [
    { label: 'All', value: '' },
    { label: 'Easy', value: 'EASY' },
    { label: 'Medium', value: 'MEDIUM' },
    { label: 'Hard', value: 'HARD' }
  ];

  readonly statusOptions: readonly { label: string; value: 'all' | 'solved' | 'attempted' | 'unsolved' }[] = [
    { label: 'All', value: 'all' },
    { label: 'Solved', value: 'solved' },
    { label: 'Attempted', value: 'attempted' },
    { label: 'Untouched', value: 'unsolved' }
  ];

  problems: ProblemSummary[] = [];
  tags: TagDto[] = [];
  classes: ClassDto[] = [];
  attemptedProblemIds = new Set<number>();
  selectedClassId: number | null = null;
  studentDashboard: StudentDashboard | null = null;
  studentDashboardLoading = true;
  studentDashboardError = '';

  selectedDifficulty: Difficulty | '' = '';
  selectedTag = '';
  selectedStatus: 'all' | 'solved' | 'attempted' | 'unsolved' = 'all';
  searchQuery = '';

  page = 0;
  size = 10;
  totalElements = 0;
  totalPages = 0;

  loading = true;
  errorMessage = '';
  ranking: RankingResponse | null = null;
  rankingLoading = true;
  rankingError = '';
  continueSubmission: SubmissionHistoryItem | null = null;
  continueLoading = true;
  continueError = '';

  private searchDebounceId?: number;

  get problemCount(): number {
    return this.totalElements;
  }

  get solvedOnPageCount(): number {
    return this.problems.filter((p) => p.solved).length;
  }

  statusCount(status: 'all' | 'solved' | 'attempted' | 'unsolved'): number {
    if (status === 'solved') {
      return this.problems.filter((p) => p.solved).length;
    }
    if (status === 'attempted') {
      return this.problems.filter((p) => !p.solved && this.attemptedProblemIds.has(p.id)).length;
    }
    if (status === 'unsolved') {
      return this.problems.filter((p) => !p.solved && !this.attemptedProblemIds.has(p.id)).length;
    }
    return this.problems.length;
  }

  get hasActiveFilters(): boolean {
    return Boolean(
      this.selectedDifficulty ||
      this.selectedTag ||
      this.searchQuery.trim() ||
      this.selectedStatus !== 'all' ||
      this.selectedClassId !== null
    );
  }

  isAttempted(problemId: number): boolean {
    return this.attemptedProblemIds.has(problemId);
  }

  get filteredProblems(): ProblemSummary[] {
    if (this.selectedStatus === 'solved') {
      return this.problems.filter((p) => p.solved);
    }
    if (this.selectedStatus === 'attempted') {
      return this.problems.filter((p) => !p.solved && this.attemptedProblemIds.has(p.id));
    }
    if (this.selectedStatus === 'unsolved') {
      return this.problems.filter((p) => !p.solved && !this.attemptedProblemIds.has(p.id));
    }
    return this.problems;
  }

  ngOnInit() {
    const q = this.route.snapshot.queryParamMap;
    this.selectedDifficulty = (q.get('difficulty') as Difficulty) || '';
    this.selectedTag = q.get('tag') || '';
    this.searchQuery = q.get('q') || '';
    const st = q.get('status');
    this.selectedStatus =
      st === 'solved' || st === 'attempted' || st === 'unsolved' ? st : 'all';
    this.page = Number(q.get('page') || 0);

    this.api.getTags().subscribe({
      next: (tags) => (this.tags = tags),
      error: () => {}
    });

    if (this.auth.role() === 'STUDENT') {
      const requested = Number(q.get('classId'));
      this.api.getMyClasses().subscribe({
        next: (cs) => {
          this.classes = cs;
          this.selectedClassId = cs.some((c) => c.id === requested) ? requested : null;
          this.loadStudentDashboard();
          this.loadProblems();
          this.loadStudentRanking();
          this.loadContinueSubmission();
        },
        error: () => {
          this.classes = [];
          this.studentDashboardLoading = false;
          this.studentDashboardError = 'Unable to load your classes.';
          this.loadProblems();
        }
      });
    } else {
      this.loadProblems();
    }
  }

  ngOnDestroy() {
    if (this.searchDebounceId) {
      window.clearTimeout(this.searchDebounceId);
    }
  }

  onSearchInput(value: string) {
    this.searchQuery = value;
    if (this.searchDebounceId) {
      window.clearTimeout(this.searchDebounceId);
    }
    this.searchDebounceId = window.setTimeout(() => {
      this.applyFilters();
    }, 260);
  }

  clearSearch() {
    if (this.searchDebounceId) {
      window.clearTimeout(this.searchDebounceId);
    }
    this.searchQuery = '';
    this.applyFilters();
  }

  setDifficulty(diff: Difficulty | '') {
    this.selectedDifficulty = diff;
    this.applyFilters();
  }

  setStatus(status: 'all' | 'solved' | 'attempted' | 'unsolved') {
    this.selectedStatus = status;
    this.syncQuery();
  }

  private loadStudentDashboard() {
    this.studentDashboardLoading = true;
    this.api.getStudentDashboard().subscribe({
      next: (d) => {
        this.studentDashboard = d;
        this.studentDashboardLoading = false;
      },
      error: () => {
        this.studentDashboardError = 'Unable to load class progress.';
        this.studentDashboardLoading = false;
      }
    });
  }

  classChanged(id: number | null) {
    this.selectedClassId = id;
    this.page = 0;
    this.syncQuery();
    this.loadProblems();
    this.loadStudentRanking();
  }

  private syncQuery() {
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: {
        classId: this.selectedClassId,
        difficulty: this.selectedDifficulty || null,
        tag: this.selectedTag || null,
        q: this.searchQuery.trim() || null,
        status: this.selectedStatus === 'all' ? null : this.selectedStatus,
        page: this.page || null
      },
      queryParamsHandling: 'merge',
      replaceUrl: true
    });
  }

  private loadStudentRanking() {
    if (this.selectedClassId === null) {
      this.ranking = null;
      this.rankingLoading = false;
      this.rankingError = '';
      return;
    }
    this.rankingLoading = true;
    this.api.getRanking(this.selectedClassId ?? undefined).subscribe({
      next: (ranking) => {
        this.ranking = ranking;
        this.rankingLoading = false;
      },
      error: (err) => {
        this.rankingLoading = false;
        this.rankingError = err?.error?.message || 'Unable to load your ranking.';
      }
    });
  }

  private loadContinueSubmission() {
    this.api.getMySubmissions(null, 0, 100).subscribe({
      next: (response) => {
        const items = response.items ?? [];
        this.continueSubmission = items[0] ?? null;
        this.attemptedProblemIds = new Set(items.map((item) => item.problemId));
        this.continueLoading = false;
      },
      error: (err) => {
        this.continueLoading = false;
        this.continueError = err?.error?.message || 'Unable to load your latest submission.';
      }
    });
  }

  continueSummary(submission: SubmissionHistoryItem): string {
    const label = this.verdictLabel(submission.verdict, submission.status);
    return submission.totalCount > 0
      ? this.i18n.isFr()
        ? `${label}, ${submission.passedCount}/${submission.totalCount} tests réussis`
        : `${label}, ${submission.passedCount}/${submission.totalCount} tests passed`
      : label;
  }

  difficultyOptionLabel(value: Difficulty | ''): string {
    switch (value) {
      case 'EASY': return this.i18n.pick('Facile', 'Easy');
      case 'MEDIUM': return this.i18n.pick('Moyen', 'Medium');
      case 'HARD': return this.i18n.pick('Difficile', 'Hard');
      default: return this.i18n.pick('Tout', 'All');
    }
  }

  statusOptionLabel(value: 'all' | 'solved' | 'attempted' | 'unsolved'): string {
    switch (value) {
      case 'solved': return this.i18n.pick('Résolus', 'Solved');
      case 'attempted': return this.i18n.pick('Tentés', 'Attempted');
      case 'unsolved': return this.i18n.pick('À faire', 'Untouched');
      default: return this.i18n.pick('Tous', 'All');
    }
  }

  continueVerdictClass(verdict: Verdict | null | undefined): string {
    switch (verdict) {
      case 'AC': return 'border-verdict-accepted bg-verdict-accepted-bg text-on-verdict-accepted-bg';
      case 'WA': return 'border-verdict-wa bg-verdict-wa-bg text-on-verdict-wa-bg';
      case 'TLE': return 'border-verdict-tle bg-verdict-tle-bg text-on-verdict-tle-bg';
      default: return 'border-outline-strong bg-verdict-neutral-bg text-on-verdict-neutral-bg';
    }
  }

  private verdictLabel(verdict: Verdict | null | undefined, status: SubmissionHistoryItem['status']): string {
    if (verdict) {
      switch (verdict) {
        case 'AC': return this.i18n.pick('Accepté', 'Accepted');
        case 'WA': return this.i18n.pick('Mauvaise réponse', 'Wrong answer');
        case 'TLE': return this.i18n.pick('Temps dépassé', 'Time limit exceeded');
        case 'CE': return this.i18n.pick('Erreur de compilation', 'Compilation error');
        case 'RE': return this.i18n.pick('Erreur d’exécution', 'Runtime error');
        case 'MLE': return this.i18n.pick('Mémoire dépassée', 'Memory limit exceeded');
        case 'IE': return this.i18n.pick('Juge indisponible', 'Judge unavailable');
      }
    }
    return status === 'DONE' ? this.i18n.pick('Verdict indisponible', 'Verdict unavailable') : this.i18n.pick(`Soumission ${status.toLowerCase()}`, `Submission ${status.toLowerCase()}`);
  }

  loadProblems() {
    this.loading = true;
    this.errorMessage = '';
    this.api
      .getProblems({
        difficulty: this.selectedDifficulty,
        tag: this.selectedTag,
        q: this.searchQuery,
        classId: this.selectedClassId ?? undefined,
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
    this.syncQuery();
    this.loadProblems();
  }

  filterByTag(tag: string) {
    this.selectedTag = this.selectedTag === tag ? '' : tag;
    this.applyFilters();
  }

  resetFilters() {
    if (this.searchDebounceId) {
      window.clearTimeout(this.searchDebounceId);
    }
    this.selectedDifficulty = '';
    this.selectedTag = '';
    this.selectedStatus = 'all';
    this.searchQuery = '';
    this.selectedClassId = null;
    this.page = 0;
    this.syncQuery();
    this.loadProblems();
    this.loadStudentRanking();
  }

  onPageChange(nextPage: number) {
    this.page = nextPage;
    this.syncQuery();
    this.loadProblems();
  }

  formatTopics(tags: string[]): { raw: string; shortLabel: string; isChapter: boolean }[] {
    const mapped = tags.map((raw) => {
      const chMatch = raw.match(/^Chapitre\s*(\d+)/i);
      if (chMatch) {
        return { raw, shortLabel: `Ch. ${chMatch[1]}`, isChapter: true };
      }
      return { raw, shortLabel: raw, isChapter: false };
    });
    // Place compact chapter chip first, followed by full readable concept tags
    mapped.sort((a, b) => Number(b.isChapter) - Number(a.isChapter));
    return mapped.slice(0, 3);
  }

  problemIcon(p: ProblemSummary): 'io' | 'branch' | 'math' | 'string' | 'array' | 'stack' | 'search' | 'dp' | 'graph' | 'code' {
    const text = `${p.title} ${p.tags.join(' ')}`.toLowerCase();
    if (/graphe|arbre|bfs|dfs|chemin|tree|graph/.test(text)) return 'graph';
    if (/dynamique|kadane|sous-tableau|dp/.test(text)) return 'dp';
    if (/pile|file|parenth|stack|queue|structures/.test(text)) return 'stack';
    if (/dichotom|tri|recherche|diviser|sort|search/.test(text)) return 'search';
    if (/chaîne|chaine|voyelle|palindrome|string/.test(text)) return 'string';
    if (/tableau|intervalle|maximum|pointeur|array/.test(text)) return 'array';
    if (/factorielle|math|boucle|récursiv|recursiv/.test(text)) return 'math';
    if (/parité|parite|condition|signe/.test(text)) return 'branch';
    if (/entrée|entree|sortie|somme|bases/.test(text)) return 'io';
    return 'code';
  }
}
