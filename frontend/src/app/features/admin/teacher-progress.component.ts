import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { I18nService } from '../../core/i18n.service';
import { Difficulty, TeacherProgressResponse } from '../../core/models';
import { RoleIconComponent } from '../../shared/role-icon.component';
import { SpotlightCardDirective } from '../../shared/spotlight-card.directive';

interface ChapterGroup {
  name: string;
  shortName: string;
  problems: {
    id: number;
    index: number;
    title: string;
    difficulty: Difficulty;
    chapter: string;
    solvedCount: number;
    groupStart: boolean;
  }[];
}

@Component({
  selector: 'app-teacher-progress',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, RoleIconComponent, SpotlightCardDirective],
  template: `
    <div class="relative min-h-[calc(100vh-4rem)]">
      <div
        class="pointer-events-none absolute inset-x-0 top-0 h-52 ca-swiss-grid opacity-[0.22] [mask-image:linear-gradient(to_bottom,black,transparent)]"
        aria-hidden="true"
      ></div>

      <main class="relative max-w-[1400px] mx-auto px-page-x py-section flex flex-col gap-xl ca-animate-in">
        <!-- Editorial Header -->
        <header class="relative pb-lg border-b border-outline flex flex-wrap items-end justify-between gap-lg">
          <div class="flex flex-col gap-xs max-w-2xl">
            <div class="flex items-center gap-2 font-code text-[11px] uppercase tracking-[0.15em] text-on-surface-muted">
              <app-role-icon role="TEACHER" size="xs" [framed]="false" />
              <span>{{ i18n.pick('Enseignant · Matrice de maîtrise par chapitre', 'Instructor · Chapter Mastery Matrix') }}</span>
            </div>
            <h1 class="font-title font-semibold text-[32px] sm:text-[38px] leading-[1.08] tracking-[-0.03em] text-on-surface">
              {{ i18n.pick('Progression par', 'Chapter') }} <span class="font-editorial font-normal">{{ i18n.pick('Chapitre.', 'Progress.') }}</span>
            </h1>
            <p class="font-body text-[14.5px] text-on-surface-muted">
              {{ i18n.pick('Visualisez qui a résolu chaque exercice par chapitre en un coup d’œil — sans défilement horizontal.', 'Track who solved what across every course chapter at a glance — no horizontal scrolling needed.') }}
            </p>
          </div>

          <div class="flex flex-wrap items-center gap-2">
            <a routerLink="/creator/problems" class="ca-action-btn !h-9 !px-3.5">
              <span>{{ i18n.pick('Mes exercices', 'My problems') }}</span>
              <span aria-hidden="true">↗</span>
            </a>
            <a routerLink="/classes" class="ca-action-btn !h-9 !px-3.5">
              <span>{{ i18n.pick('Mes classes', 'My classes') }}</span>
              <span aria-hidden="true">↗</span>
            </a>
          </div>
        </header>

        <!-- Filters + View Mode Strip -->
        <div class="ca-card p-md flex flex-wrap items-center justify-between gap-md">
          <div class="flex flex-wrap items-center gap-3 flex-1 min-w-[240px]">
            <search class="relative flex-1 max-w-xs">
              <svg class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-on-surface-muted" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
              </svg>
              <input
                type="search"
                [(ngModel)]="studentQuery"
                [placeholder]="i18n.pick('Filtrer un étudiant par nom…', 'Filter student by username…')"
                [attr.aria-label]="i18n.pick('Filtrer un étudiant par nom', 'Filter student by username')"
                class="w-full h-9 pl-9 pr-3 rounded-full border border-outline bg-surface-subtle font-body text-[13px] text-on-surface placeholder:text-on-surface-muted focus:bg-surface focus:border-on-surface focus:outline-none"
              />
            </search>

            <div class="relative inline-flex items-center">
              <label for="progress-class-select" class="sr-only">Filter by class</label>
              <select
                id="progress-class-select"
                [(ngModel)]="selectedClassId"
                (ngModelChange)="loadProgress()"
                class="appearance-none h-9 pl-3.5 pr-8 rounded-full border border-outline bg-surface-subtle font-body text-[12.5px] font-medium text-on-surface focus:border-on-surface focus:outline-none cursor-pointer"
              >
                <option [ngValue]="null">{{ i18n.pick('Toutes mes classes', 'All my classes') }}</option>
                @for (c of data()?.classes ?? []; track c.id) {
                  <option [ngValue]="c.id">{{ c.name }} · {{ c.subjectName }}</option>
                }
              </select>
              <svg class="pointer-events-none absolute right-2.5 w-3.5 h-3.5 text-on-surface-muted" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <polyline points="6 9 12 15 18 9"/>
              </svg>
            </div>
          </div>

          <div class="flex flex-wrap items-center gap-md">
            <!-- Status Legend -->
            <div class="hidden md:flex items-center gap-3 font-code text-[11px] text-on-surface-muted">
              <span class="inline-flex items-center gap-1.5">
                <span class="w-4 h-4 rounded-sm border border-verdict-accepted bg-verdict-accepted-bg text-on-verdict-accepted-bg inline-flex items-center justify-center text-[10px]">✓</span>
                {{ i18n.pick('Résolu', 'Solved') }}
              </span>
              <span class="inline-flex items-center gap-1.5">
                <span class="w-4 h-4 rounded-sm border border-verdict-tle bg-verdict-tle-bg inline-flex items-center justify-center">
                  <span class="w-1.5 h-1.5 rounded-full bg-amber-500"></span>
                </span>
                {{ i18n.pick('Tenté', 'Attempted') }}
              </span>
              <span class="inline-flex items-center gap-1.5">
                <span class="w-4 h-4 rounded-sm border border-outline bg-surface-subtle inline-flex items-center justify-center text-[10px]">·</span>
                {{ i18n.pick('Non tenté', 'Untouched') }}
              </span>
            </div>

            <!-- View Switcher: Fit-All Matrix vs Student Cards -->
            <div role="tablist" aria-label="Progress layout view" class="inline-flex rounded-full border border-outline bg-surface-subtle p-0.5 gap-0.5">
              <button
                type="button"
                role="tab"
                [attr.aria-selected]="viewMode() === 'matrix'"
                (click)="viewMode.set('matrix')"
                [ngClass]="viewMode() === 'matrix' ? 'bg-surface text-on-surface shadow-sm border border-outline' : 'text-on-surface-muted hover:text-on-surface border border-transparent'"
                class="h-8 px-3 rounded-full font-code text-[11px] font-medium transition-all"
              >
                {{ i18n.pick('Matrice compacte', 'Compact Matrix') }}
              </button>
              <button
                type="button"
                role="tab"
                [attr.aria-selected]="viewMode() === 'students'"
                (click)="viewMode.set('students')"
                [ngClass]="viewMode() === 'students' ? 'bg-surface text-on-surface shadow-sm border border-outline' : 'text-on-surface-muted hover:text-on-surface border border-transparent'"
                class="h-8 px-3 rounded-full font-code text-[11px] font-medium transition-all"
              >
                {{ i18n.pick('Par étudiant', 'By Student') }}
              </button>
            </div>
          </div>
        </div>

        @if (error()) {
          <div role="alert" class="rounded border border-verdict-wa bg-verdict-wa-bg px-lg py-md font-body text-body-sm text-on-verdict-wa-bg">
            {{ error() }}
          </div>
        }

        @if (loading()) {
          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-md">
            <div class="h-24 rounded-md ca-skeleton"></div>
            <div class="h-24 rounded-md ca-skeleton"></div>
            <div class="h-24 rounded-md ca-skeleton"></div>
            <div class="h-24 rounded-md ca-skeleton"></div>
          </div>
          <div class="h-72 rounded-md ca-skeleton"></div>
        } @else {
          @if (data(); as d) {
            <!-- Chapter Summary Cards (Click any chapter to focus & expand full titles) -->
            @if (d.chapters.length > 0) {
              <section aria-label="Chapter completion breakdown" class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-md ca-stagger">
                <button
                  type="button"
                  caSpotlight
                  (click)="selectChapter(null)"
                  class="ca-card ca-spotlight p-lg text-left flex flex-col gap-2 transition-all"
                  [ngClass]="selectedChapter === null ? 'border-on-surface ring-1 ring-on-surface' : 'hover:border-outline-strong'"
                >
                  <div class="flex items-center justify-between gap-2">
                    <span class="font-code text-[10.5px] uppercase tracking-wider text-on-surface-muted">{{ i18n.pick('Tous les chapitres', 'All Chapters') }}</span>
                    <span class="font-code text-[11px] text-on-surface-muted tabular-nums">{{ totalChaptersProblems() }} ex.</span>
                  </div>
                  <div class="flex items-baseline justify-between">
                    <span class="font-title font-semibold text-[22px] text-on-surface tabular-nums">{{ overallCompletionRate() }}%</span>
                    <span class="font-code text-[11px] text-on-surface-muted tabular-nums">{{ totalSolvedCells() }}/{{ totalMatrixCells() }}</span>
                  </div>
                  <div class="w-full h-1.5 rounded-full bg-outline/50 overflow-hidden">
                    <div class="h-full rounded-full bg-on-surface transition-all duration-500" [style.width.%]="overallCompletionRate()"></div>
                  </div>
                </button>

                @for (ch of d.chapters; track ch.name) {
                  <button
                    type="button"
                    caSpotlight
                    (click)="selectChapter(selectedChapter === ch.name ? null : ch.name)"
                    class="ca-card ca-spotlight p-lg text-left flex flex-col gap-2 transition-all"
                    [ngClass]="selectedChapter === ch.name ? 'border-on-surface ring-1 ring-on-surface' : 'hover:border-outline-strong'"
                  >
                    <div class="flex items-center justify-between gap-2">
                      <span class="font-title font-semibold text-[13.5px] text-on-surface truncate">{{ ch.name }}</span>
                      <span class="font-code text-[11px] text-on-surface-muted tabular-nums shrink-0">{{ ch.problemCount }} ex.</span>
                    </div>
                    <div class="flex items-baseline justify-between">
                      <span class="font-title font-semibold text-[22px] text-on-surface tabular-nums">{{ ch.completionRate }}%</span>
                      <span class="font-code text-[11px] text-on-surface-muted tabular-nums">{{ ch.solvedCells }}/{{ ch.totalCells }}</span>
                    </div>
                    <div class="w-full h-1.5 rounded-full bg-outline/50 overflow-hidden">
                      <div class="h-full rounded-full bg-emerald-500 transition-all duration-500" [style.width.%]="ch.completionRate"></div>
                    </div>
                  </button>
                }
              </section>
            }

            @if (d.problems.length === 0 || filteredStudents().length === 0) {
              <div class="ca-card py-section px-xl flex flex-col items-center text-center gap-sm">
                <p class="font-title text-[17px] font-semibold text-on-surface">No progress rows to display</p>
                <p class="font-body text-[13.5px] text-on-surface-muted">
                  Assign published problems to your classes and enroll students to inspect chapter mastery here.
                </p>
              </div>
            } @else if (viewMode() === 'matrix') {
              <!-- ZERO-HORIZONTAL-SCROLL COMPACT MATRIX -->
              <div class="ca-card overflow-hidden flex flex-col">
                <!-- Live Hover Exercise Inspector Strip -->
                <div class="px-lg py-2.5 border-b border-outline bg-surface-subtle flex flex-wrap items-center justify-between gap-sm min-h-[44px]">
                  @if (inspectedProblem(); as hp) {
                    <div class="flex flex-wrap items-center gap-2.5 min-w-0">
                      <span class="inline-flex items-center justify-center px-2 py-0.5 rounded border border-outline-strong bg-surface font-code text-[11px] font-semibold text-on-surface tabular-nums">
                        E{{ hp.index }}
                      </span>
                      <span class="w-2 h-2 rounded-full shrink-0" [ngClass]="difficultyDotClass(hp.difficulty)" aria-hidden="true"></span>
                      <span class="font-title text-[13.5px] font-semibold text-on-surface truncate">{{ hp.title }}</span>
                      <span class="font-code text-[11px] text-on-surface-muted">· {{ hp.chapter }}</span>
                      <span class="font-code text-[11px] text-on-verdict-accepted-bg tabular-nums">
                        ({{ hp.solvedCount }}/{{ filteredStudents().length }} solved)
                      </span>
                    </div>
                    <div class="flex items-center gap-2 shrink-0">
                      <a [routerLink]="['/creator/problems', hp.id, 'flags']" class="ca-action-btn !h-7 !px-2.5 !text-[11px]">
                        Integrity flags ↗
                      </a>
                      @if (totalColPages() > 1) {
                        <div class="inline-flex items-center gap-1 pl-2 border-l border-outline">
                          <button type="button" (click)="prevColPage()" [disabled]="colPage() === 0" class="ca-action-btn !h-7 !px-2 !text-[11px] disabled:opacity-40" aria-label="Previous exercises">‹</button>
                          <span class="font-code text-[11px] text-on-surface-muted tabular-nums px-1">
                            {{ colPageStart() }}–{{ colPageEnd() }} / {{ flatProblems().length }}
                          </span>
                          <button type="button" (click)="nextColPage()" [disabled]="colPage() >= totalColPages() - 1" class="ca-action-btn !h-7 !px-2 !text-[11px] disabled:opacity-40" aria-label="Next exercises">›</button>
                        </div>
                      }
                    </div>
                  } @else {
                    <span class="font-code text-[11px] text-on-surface-muted">
                      Hover any exercise column (E{{ colPageStart() }}–E{{ colPageEnd() }}) or cell to inspect its full title &amp; completion rate.
                    </span>
                    <div class="flex items-center gap-2 shrink-0">
                      @if (totalColPages() > 1) {
                        <div class="inline-flex items-center gap-1">
                          <button type="button" (click)="prevColPage()" [disabled]="colPage() === 0" class="ca-action-btn !h-7 !px-2 !text-[11px] disabled:opacity-40" aria-label="Previous exercises">‹ Prev</button>
                          <span class="font-code text-[11px] text-on-surface-muted tabular-nums px-1">
                            E{{ colPageStart() }}–E{{ colPageEnd() }} of {{ flatProblems().length }}
                          </span>
                          <button type="button" (click)="nextColPage()" [disabled]="colPage() >= totalColPages() - 1" class="ca-action-btn !h-7 !px-2 !text-[11px] disabled:opacity-40" aria-label="Next exercises">Next ›</button>
                        </div>
                      } @else {
                        <span class="font-code text-[11px] text-on-surface-muted tabular-nums">
                          {{ flatProblems().length }} exercises · {{ filteredStudents().length }} students
                        </span>
                      }
                    </div>
                  }
                </div>

                <!-- Fit-All Table (No Horizontal Scrollbar on Desktop) -->
                <div class="w-full overflow-x-auto">
                  <table class="w-full text-left border-collapse table-fixed">
                    <thead>
                      <!-- Row 1: Chapter Group Spans -->
                      <tr class="bg-surface border-b border-outline/70">
                        <th scope="col" rowspan="2" class="w-[210px] px-lg py-3 border-r border-outline align-bottom font-code text-[10.5px] uppercase tracking-wider text-on-surface-muted">
                          Student ({{ filteredStudents().length }})
                        </th>
                        <th scope="col" rowspan="2" class="w-[120px] px-md py-3 border-r border-outline align-bottom font-code text-[10.5px] uppercase tracking-wider text-on-surface-muted">
                          Progress
                        </th>
                        @for (grp of pagedChapterGroups(); track grp.name) {
                          <th
                            scope="colgroup"
                            [attr.colspan]="grp.problems.length"
                            [title]="grp.name"
                            class="px-1.5 py-2 text-center border-l border-outline/70 font-code text-[10px] uppercase tracking-[0.1em] text-on-surface-muted truncate"
                          >
                            {{ grp.shortName }}
                          </th>
                        }
                      </tr>

                      <!-- Row 2: Compact Exercise Badges (or Full Titles when filtered to <= 4 problems) -->
                      <tr class="bg-surface-subtle border-b border-outline">
                        @for (p of pagedProblems(); track p.id) {
                          <th
                            scope="col"
                            (mouseenter)="hoveredProblemId.set(p.id)"
                            [ngClass]="p.groupStart ? 'border-l border-outline/70' : ''"
                            class="px-1 py-2 text-center align-middle"
                          >
                            <a
                              [routerLink]="['/creator/problems', p.id, 'flags']"
                              [title]="'E' + p.index + ': ' + p.title + ' (' + p.chapter + ') — Click for integrity flags'"
                              class="group inline-flex flex-col items-center justify-center gap-1 w-full rounded py-0.5 transition-colors"
                              [ngClass]="hoveredProblemId() === p.id ? 'bg-surface text-on-surface' : 'hover:bg-surface'"
                            >
                              @if (isExpandedTitles()) {
                                <span class="font-body text-[12px] font-medium text-on-surface group-hover:underline truncate max-w-[160px] px-1">
                                  {{ p.title }}
                                </span>
                              } @else {
                                <span class="font-code text-[11px] font-semibold text-on-surface group-hover:underline tabular-nums">
                                  E{{ p.index }}
                                </span>
                              }
                              <span class="w-1.5 h-1.5 rounded-full" [ngClass]="difficultyDotClass(p.difficulty)" aria-hidden="true"></span>
                            </a>
                          </th>
                        }
                      </tr>
                    </thead>

                    <tbody class="divide-y divide-outline/70">
                      @for (s of filteredStudents(); track s.studentId) {
                        <tr class="ca-row-hover transition-colors">
                          <!-- Student Info -->
                          <td class="px-lg py-2.5 border-r border-outline">
                            <div class="flex items-center gap-2.5 min-w-0">
                              <app-role-icon role="STUDENT" size="sm" />
                              <div class="flex flex-col min-w-0">
                                <span class="font-title font-medium text-[13.5px] text-on-surface truncate">{{ s.username }}</span>
                                <span class="font-code text-[10px] text-on-surface-muted truncate">
                                  {{ s.classNames.join(', ') }}
                                </span>
                              </div>
                            </div>
                          </td>

                          <!-- Compact Inline Progress Bar -->
                          <td class="px-md py-2.5 border-r border-outline">
                            <div class="flex flex-col gap-1">
                              <div class="flex items-center justify-between font-code text-[11px] tabular-nums">
                                <span class="font-semibold text-on-surface">{{ s.solvedCount }}/{{ s.totalProblems }}</span>
                                <span class="text-on-surface-muted">{{ studentPct(s.solvedCount, s.totalProblems) }}%</span>
                              </div>
                              <div class="w-full h-1.5 rounded-full bg-outline/50 overflow-hidden">
                                <div
                                  class="h-full rounded-full transition-all duration-500"
                                  [ngClass]="s.solvedCount > 0 ? 'bg-emerald-500' : 'bg-outline-strong'"
                                  [style.width.%]="studentPct(s.solvedCount, s.totalProblems)"
                                ></div>
                              </div>
                            </div>
                          </td>

                          <!-- Compact Cells (Paged cleanly at 12 per page so it NEVER needs horizontal scroll!) -->
                          @for (p of pagedProblems(); track p.id) {
                            <td
                              (mouseenter)="hoveredProblemId.set(p.id)"
                              [ngClass]="(p.groupStart ? 'border-l border-outline/60 ' : '') + (hoveredProblemId() === p.id ? 'bg-surface-subtle/60' : '')"
                              class="px-1 py-2.5 text-center transition-colors"
                            >
                              @switch (s.cells[p.id]) {
                                @case ('SOLVED') {
                                  <span
                                    [title]="s.username + ' solved E' + p.index + ': ' + p.title"
                                    class="inline-flex items-center justify-center w-7 h-7 rounded-md border border-verdict-accepted bg-verdict-accepted-bg text-on-verdict-accepted-bg"
                                  >
                                    <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                                      <polyline points="20 6 9 17 4 12"/>
                                    </svg>
                                  </span>
                                }
                                @case ('ATTEMPTED') {
                                  <span
                                    [title]="s.username + ' attempted E' + p.index + ': ' + p.title"
                                    class="inline-flex items-center justify-center w-7 h-7 rounded-md border border-verdict-tle bg-verdict-tle-bg"
                                  >
                                    <span class="w-2 h-2 rounded-full bg-amber-500"></span>
                                  </span>
                                }
                                @default {
                                  <span
                                    [title]="s.username + ' has not tried E' + p.index + ': ' + p.title"
                                    class="inline-flex items-center justify-center w-7 h-7 rounded-md border border-outline/50 bg-surface-subtle text-on-surface-muted/60 font-code text-[11px]"
                                  >
                                    ·
                                  </span>
                                }
                              }
                            </td>
                          }
                        </tr>
                      }
                    </tbody>
                  </table>
                </div>
              </div>
            } @else {
              <!-- VIEW 2: BY-STUDENT VERTICAL BREAKDOWN CARDS (Zero Horizontal Scroll) -->
              <section aria-label="Student progress breakdown" class="flex flex-col gap-md">
                @for (s of filteredStudents(); track s.studentId) {
                  <article caSpotlight class="ca-card ca-spotlight p-lg flex flex-col gap-md">
                    <div class="flex flex-wrap items-center justify-between gap-md">
                      <div class="flex items-center gap-3 min-w-0">
                        <app-role-icon role="STUDENT" size="md" />
                        <div class="flex flex-col min-w-0">
                          <span class="font-title font-semibold text-[15px] text-on-surface truncate">{{ s.username }}</span>
                          <span class="font-code text-[11px] text-on-surface-muted truncate">{{ s.classNames.join(' · ') }}</span>
                        </div>
                      </div>

                      <div class="flex items-center gap-4 min-w-[200px]">
                        <div class="flex-1 flex flex-col gap-1">
                          <div class="flex items-center justify-between font-code text-[11px] tabular-nums">
                            <span class="text-on-surface font-semibold">{{ s.solvedCount }} / {{ s.totalProblems }} solved</span>
                            <span class="text-on-surface-muted">{{ studentPct(s.solvedCount, s.totalProblems) }}%</span>
                          </div>
                          <div class="w-full h-1.5 rounded-full bg-outline/50 overflow-hidden">
                            <div
                              class="h-full rounded-full bg-emerald-500 transition-all duration-500"
                              [style.width.%]="studentPct(s.solvedCount, s.totalProblems)"
                            ></div>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div class="flex flex-wrap gap-2 pt-sm border-t border-outline">
                      @for (p of flatProblems(); track p.id) {
                        <a
                          [routerLink]="['/creator/problems', p.id, 'flags']"
                          [ngClass]="studentCellChipClass(s.cells[p.id])"
                          class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border font-body text-[12px] transition-colors hover:border-on-surface"
                        >
                          <span class="font-code text-[10px] opacity-75">E{{ p.index }}</span>
                          <span class="truncate max-w-[200px]">{{ p.title }}</span>
                        </a>
                      }
                    </div>
                  </article>
                }
              </section>
            }
          }
        }
      </main>
    </div>
  `
})
export class TeacherProgressComponent implements OnInit {
  private readonly api = inject(ApiService);
  readonly i18n = inject(I18nService);

  readonly data = signal<TeacherProgressResponse | null>(null);
  readonly loading = signal(true);
  readonly error = signal('');
  readonly viewMode = signal<'matrix' | 'students'>('matrix');
  readonly hoveredProblemId = signal<number | null>(null);
  readonly colPage = signal(0);
  private readonly colsPerPage = 12;

  selectedClassId: number | null = null;
  selectedChapter: string | null = null;
  studentQuery = '';

  readonly filteredStudents = computed(() => {
    const list = this.data()?.students ?? [];
    const q = this.studentQuery.trim().toLowerCase();
    if (!q) return list;
    return list.filter((s) => s.username.toLowerCase().includes(q));
  });

  readonly chapterGroups = computed<ChapterGroup[]>(() => {
    const problems = this.data()?.problems ?? [];
    const students = this.filteredStudents();
    const groups: ChapterGroup[] = [];
    const map = new Map<string, ChapterGroup>();

    problems.forEach((p, idx) => {
      let grp = map.get(p.chapter);
      let isStart = false;
      if (!grp) {
        grp = {
          name: p.chapter,
          shortName: this.shortChapter(p.chapter),
          problems: []
        };
        map.set(p.chapter, grp);
        groups.push(grp);
        isStart = true;
      }
      let solvedCount = 0;
      for (const s of students) {
        if (s.cells[p.id] === 'SOLVED') solvedCount++;
      }
      grp.problems.push({
        id: p.id,
        index: idx + 1,
        title: p.title,
        difficulty: p.difficulty,
        chapter: p.chapter,
        solvedCount,
        groupStart: isStart
      });
    });

    return groups;
  });

  readonly flatProblems = computed(() => {
    const out: ChapterGroup['problems'] = [];
    for (const g of this.chapterGroups()) {
      for (const p of g.problems) {
        out.push(p);
      }
    }
    return out;
  });

  readonly totalColPages = computed(() =>
    Math.max(1, Math.ceil(this.flatProblems().length / this.colsPerPage))
  );

  readonly pagedProblems = computed(() => {
    const all = this.flatProblems();
    const page = Math.min(this.colPage(), this.totalColPages() - 1);
    const start = page * this.colsPerPage;
    return all.slice(start, start + this.colsPerPage).map((p, idx, arr) => ({
      ...p,
      groupStart: idx === 0 || arr[idx - 1].chapter !== p.chapter
    }));
  });

  readonly pagedChapterGroups = computed<ChapterGroup[]>(() => {
    const groups: ChapterGroup[] = [];
    for (const p of this.pagedProblems()) {
      const last = groups[groups.length - 1];
      if (last && last.name === p.chapter) {
        last.problems.push(p);
      } else {
        groups.push({
          name: p.chapter,
          shortName: this.shortChapter(p.chapter),
          problems: [p]
        });
      }
    }
    return groups;
  });

  readonly colPageStart = computed(() =>
    this.flatProblems().length === 0 ? 0 : Math.min(this.colPage(), this.totalColPages() - 1) * this.colsPerPage + 1
  );

  readonly colPageEnd = computed(() =>
    Math.min(this.flatProblems().length, (Math.min(this.colPage(), this.totalColPages() - 1) + 1) * this.colsPerPage)
  );

  readonly isExpandedTitles = computed(() => this.pagedProblems().length <= 4);

  readonly inspectedProblem = computed(() => {
    const id = this.hoveredProblemId();
    if (id == null) return null;
    return this.flatProblems().find((p) => p.id === id) ?? null;
  });

  readonly totalChaptersProblems = computed(() =>
    (this.data()?.chapters ?? []).reduce((sum, c) => sum + c.problemCount, 0)
  );

  readonly totalSolvedCells = computed(() =>
    (this.data()?.chapters ?? []).reduce((sum, c) => sum + c.solvedCells, 0)
  );

  readonly totalMatrixCells = computed(() =>
    (this.data()?.chapters ?? []).reduce((sum, c) => sum + c.totalCells, 0)
  );

  readonly overallCompletionRate = computed(() => {
    const solved = this.totalSolvedCells();
    const total = this.totalMatrixCells();
    return total > 0 ? Math.round((solved * 1000) / total) / 10 : 0;
  });

  ngOnInit() {
    this.loadProgress();
  }

  selectChapter(chapter: string | null) {
    this.selectedChapter = chapter;
    this.colPage.set(0);
    this.hoveredProblemId.set(null);
    this.loadProgress();
  }

  prevColPage() {
    this.colPage.update((p) => Math.max(0, p - 1));
  }

  nextColPage() {
    this.colPage.update((p) => Math.min(this.totalColPages() - 1, p + 1));
  }

  loadProgress() {
    this.loading.set(true);
    this.error.set('');
    this.api.getTeacherProgress(this.selectedClassId, this.selectedChapter).subscribe({
      next: (res) => {
        this.data.set(res);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(err?.error?.message || 'Unable to load chapter progress.');
        this.loading.set(false);
      }
    });
  }

  studentPct(solved: number, total: number): number {
    if (!total) return 0;
    return Math.round((solved * 100) / total);
  }

  difficultyDotClass(diff: Difficulty): string {
    switch (diff) {
      case 'EASY': return 'bg-emerald-500';
      case 'MEDIUM': return 'bg-amber-500';
      case 'HARD': return 'bg-rose-500';
    }
  }

  studentCellChipClass(status: 'SOLVED' | 'ATTEMPTED' | 'UNTOUCHED' | undefined): string {
    switch (status) {
      case 'SOLVED':
        return 'border-verdict-accepted bg-verdict-accepted-bg text-on-verdict-accepted-bg font-medium';
      case 'ATTEMPTED':
        return 'border-verdict-tle bg-verdict-tle-bg text-on-verdict-tle-bg';
      default:
        return 'border-outline bg-surface-subtle text-on-surface-muted';
    }
  }

  shortChapter(name: string): string {
    const m = name.match(/^(?:chapitre|chapter)\s*(\d+)/i);
    return m ? `Ch. ${m[1]}` : name;
  }
}
