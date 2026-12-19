import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { TeacherProgressResponse } from '../../core/models';
import { RoleIconComponent } from '../../shared/role-icon.component';
import { SpotlightCardDirective } from '../../shared/spotlight-card.directive';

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
              <span>Instructor · Chapter Mastery Matrix</span>
            </div>
            <h1 class="font-title font-semibold text-[32px] sm:text-[38px] leading-[1.08] tracking-[-0.03em] text-on-surface">
              Chapter <span class="font-editorial font-normal">Progress.</span>
            </h1>
            <p class="font-body text-[14.5px] text-on-surface-muted">
              Track who solved what across every course chapter and spot topics needing classroom review.
            </p>
          </div>

          <div class="flex flex-wrap items-center gap-2">
            <a routerLink="/creator/problems" class="ca-action-btn !h-9 !px-3.5">
              <span>My problems</span>
              <span aria-hidden="true">↗</span>
            </a>
            <a routerLink="/classes" class="ca-action-btn !h-9 !px-3.5">
              <span>My classes</span>
              <span aria-hidden="true">↗</span>
            </a>
          </div>

          <div class="ca-header-beam-track" aria-hidden="true">
            <span class="ca-header-beam"></span>
          </div>
        </header>

        <!-- Filters Strip -->
        <div class="ca-card p-md flex flex-wrap items-center justify-between gap-md">
          <div class="flex flex-wrap items-center gap-3 flex-1 min-w-[240px]">
            <div class="relative flex-1 max-w-xs">
              <svg class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-on-surface-muted" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
              </svg>
              <input
                type="search"
                [(ngModel)]="studentQuery"
                placeholder="Filter student by username…"
                aria-label="Filter student by username"
                class="w-full h-9 pl-9 pr-3 rounded-full border border-outline bg-surface-subtle font-body text-[13px] text-on-surface placeholder:text-on-surface-muted focus:bg-surface focus:border-on-surface focus:outline-none"
              />
            </div>

            <div class="relative inline-flex items-center">
              <label for="progress-class-select" class="sr-only">Filter by class</label>
              <select
                id="progress-class-select"
                [(ngModel)]="selectedClassId"
                (ngModelChange)="loadProgress()"
                class="appearance-none h-9 pl-3.5 pr-8 rounded-full border border-outline bg-surface-subtle font-body text-[12.5px] font-medium text-on-surface focus:border-on-surface focus:outline-none cursor-pointer"
              >
                <option [ngValue]="null">All my classes</option>
                @for (c of data()?.classes ?? []; track c.id) {
                  <option [ngValue]="c.id">{{ c.name }} · {{ c.subjectName }}</option>
                }
              </select>
              <svg class="pointer-events-none absolute right-2.5 w-3.5 h-3.5 text-on-surface-muted" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <polyline points="6 9 12 15 18 9"/>
              </svg>
            </div>
          </div>

          <div class="flex items-center gap-3 font-code text-[11px] text-on-surface-muted">
            <span class="inline-flex items-center gap-1.5">
              <span class="w-4 h-4 rounded-sm border border-verdict-accepted bg-verdict-accepted-bg text-on-verdict-accepted-bg inline-flex items-center justify-center text-[10px]">✓</span>
              Solved
            </span>
            <span class="inline-flex items-center gap-1.5">
              <span class="w-4 h-4 rounded-sm border border-verdict-tle bg-verdict-tle-bg inline-flex items-center justify-center">
                <span class="w-1.5 h-1.5 rounded-full bg-amber-500"></span>
              </span>
              Attempted
            </span>
            <span class="inline-flex items-center gap-1.5">
              <span class="w-4 h-4 rounded-sm border border-outline bg-surface-subtle inline-flex items-center justify-center text-[10px]">—</span>
              Not tried
            </span>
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
          <!-- Chapter Summary Cards (Click to filter matrix by chapter) -->
          @if (d.chapters.length > 0) {
            <section aria-label="Chapter completion breakdown" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-md ca-stagger">
              <button
                type="button"
                caSpotlight
                (click)="selectChapter(null)"
                class="ca-card ca-spotlight p-lg text-left flex flex-col gap-2 transition-all"
                [ngClass]="selectedChapter === null ? 'border-on-surface ring-1 ring-on-surface' : 'hover:border-outline-strong'"
              >
                <div class="flex items-center justify-between">
                  <span class="font-code text-[10.5px] uppercase tracking-wider text-on-surface-muted">All Chapters</span>
                  <span class="font-code text-[11px] text-on-surface-muted tabular-nums">{{ totalChaptersProblems() }} ex.</span>
                </div>
                <span class="font-title font-semibold text-[22px] text-on-surface tabular-nums">
                  {{ overallCompletionRate() }}%
                </span>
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

          <!-- Matrix Table: Students × Exercises -->
          @if (d.problems.length === 0 || filteredStudents().length === 0) {
            <div class="ca-card py-section px-xl flex flex-col items-center text-center gap-sm">
              <p class="font-title text-[17px] font-semibold text-on-surface">No matrix rows to display</p>
              <p class="font-body text-[13.5px] text-on-surface-muted">
                Assign published problems to your classes and enroll students to inspect chapter mastery here.
              </p>
            </div>
          } @else {
            <div class="w-full overflow-x-auto ca-card">
              <table class="w-full text-left border-collapse">
                <thead>
                  <tr class="bg-surface-subtle border-b border-outline">
                    <th scope="col" class="sticky left-0 z-10 bg-surface-subtle px-lg py-3.5 min-w-[210px] border-r border-outline font-code text-[11px] uppercase tracking-wider text-on-surface-muted">
                      Student ({{ filteredStudents().length }})
                    </th>
                    <th scope="col" class="px-md py-3.5 w-24 text-center font-code text-[11px] uppercase tracking-wider text-on-surface-muted">
                      Solved
                    </th>
                    @for (p of d.problems; track p.id) {
                      <th scope="col" class="px-2.5 py-3 min-w-[110px] max-w-[140px] text-center align-bottom">
                        <a
                          [routerLink]="['/creator/problems', p.id, 'flags']"
                          [title]="p.title + ' (' + p.chapter + ') — Click for integrity flags'"
                          class="group inline-flex flex-col items-center gap-1 hover:text-on-surface transition-colors"
                        >
                          <span class="font-code text-[9.5px] uppercase tracking-wider text-on-surface-muted truncate max-w-[120px]">
                            {{ shortChapter(p.chapter) }}
                          </span>
                          <span class="font-body text-[12px] font-medium text-on-surface group-hover:underline truncate max-w-[125px]">
                            {{ p.title }}
                          </span>
                          <span
                            class="w-1.5 h-1.5 rounded-full"
                            [ngClass]="p.difficulty === 'EASY' ? 'bg-emerald-500' : p.difficulty === 'MEDIUM' ? 'bg-amber-500' : 'bg-rose-500'"
                            [title]="p.difficulty"
                          ></span>
                        </a>
                      </th>
                    }
                  </tr>
                </thead>
                <tbody class="divide-y divide-outline/70">
                  @for (s of filteredStudents(); track s.studentId) {
                    <tr class="ca-row-hover transition-colors">
                      <td class="sticky left-0 z-10 bg-surface px-lg py-3 border-r border-outline">
                        <div class="flex items-center gap-2.5">
                          <app-role-icon role="STUDENT" size="sm" />
                          <div class="flex flex-col min-w-0">
                            <span class="font-title font-medium text-[14px] text-on-surface truncate">{{ s.username }}</span>
                            <span class="font-code text-[10.5px] text-on-surface-muted truncate">
                              {{ s.classNames.join(', ') }}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td class="px-md py-3 text-center">
                        <span class="font-code text-[12px] font-semibold text-on-surface tabular-nums">
                          {{ s.solvedCount }}/{{ s.totalProblems }}
                        </span>
                      </td>
                      @for (p of d.problems; track p.id) {
                        <td class="px-2.5 py-3 text-center">
                          @switch (s.cells[p.id]) {
                            @case ('SOLVED') {
                              <span
                                [title]="s.username + ' solved ' + p.title"
                                class="inline-flex items-center justify-center w-7 h-7 rounded border border-verdict-accepted bg-verdict-accepted-bg text-on-verdict-accepted-bg"
                              >
                                <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                                  <polyline points="20 6 9 17 4 12"/>
                                </svg>
                              </span>
                            }
                            @case ('ATTEMPTED') {
                              <span
                                [title]="s.username + ' attempted ' + p.title"
                                class="inline-flex items-center justify-center w-7 h-7 rounded border border-verdict-tle bg-verdict-tle-bg"
                              >
                                <span class="w-2 h-2 rounded-full bg-amber-500"></span>
                              </span>
                            }
                            @default {
                              <span
                                [title]="s.username + ' has not attempted ' + p.title"
                                class="inline-flex items-center justify-center w-7 h-7 rounded border border-outline/60 bg-surface-subtle text-on-surface-muted font-code text-[11px]"
                              >
                                —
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
          }
          }
        }
      </main>
    </div>
  `
})
export class TeacherProgressComponent implements OnInit {
  private readonly api = inject(ApiService);

  readonly data = signal<TeacherProgressResponse | null>(null);
  readonly loading = signal(true);
  readonly error = signal('');

  selectedClassId: number | null = null;
  selectedChapter: string | null = null;
  studentQuery = '';

  readonly filteredStudents = computed(() => {
    const list = this.data()?.students ?? [];
    const q = this.studentQuery.trim().toLowerCase();
    if (!q) return list;
    return list.filter((s) => s.username.toLowerCase().includes(q));
  });

  readonly totalChaptersProblems = computed(() =>
    (this.data()?.chapters ?? []).reduce((sum, c) => sum + c.problemCount, 0)
  );

  readonly overallCompletionRate = computed(() => {
    const chapters = this.data()?.chapters ?? [];
    const solved = chapters.reduce((s, c) => s + c.solvedCells, 0);
    const total = chapters.reduce((s, c) => s + c.totalCells, 0);
    return total > 0 ? Math.round((solved * 1000) / total) / 10 : 0;
  });

  ngOnInit() {
    this.loadProgress();
  }

  selectChapter(chapter: string | null) {
    this.selectedChapter = chapter;
    this.loadProgress();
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

  shortChapter(name: string): string {
    const m = name.match(/^(?:chapitre|chapter)\s*(\d+)/i);
    return m ? `Ch. ${m[1]}` : name;
  }
}
