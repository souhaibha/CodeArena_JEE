import { Component, EventEmitter, Input, OnChanges, Output, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivityDayDto, ProfileActivityResponse, Role } from '../core/models';
import { I18nService } from '../core/i18n.service';
import { SpotlightCardDirective } from './spotlight-card.directive';

interface HeatmapCell {
  isoDate: string;
  labelDate: string;
  count: number;
  acceptedCount: number;
  level: 0 | 1 | 2 | 3 | 4;
  isFuture: boolean;
}

interface HeatmapWeek {
  index: number;
  days: HeatmapCell[];
}

interface MonthMarker {
  label: string;
  weekIndex: number;
}

const SHORT_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

@Component({
  selector: 'app-activity-heatmap',
  standalone: true,
  imports: [CommonModule, SpotlightCardDirective],
  template: `
    <section caSpotlight aria-labelledby="activity-heatmap-heading" class="ca-card ca-spotlight p-xl flex flex-col gap-lg">
      <!-- Top Header: Headline + Streak / Active Days Stats -->
      <div class="flex flex-wrap items-end justify-between gap-md pb-md border-b border-outline">
        <div class="flex flex-col gap-0.5">
          <span class="font-code text-[10.5px] uppercase tracking-[0.14em] text-on-surface-muted">
            {{ role === 'TEACHER' ? i18n.pick('Graphique de création & pratique', 'Authoring & Practice Graph') : i18n.pick('Graphique d’activité des exercices', 'Exercise Activity Graph') }}
          </span>
          <h2 id="activity-heatmap-heading" class="font-title text-[19px] font-semibold tracking-[-0.02em] text-on-surface tabular-nums">
            @if (loading) {
              <span class="inline-block h-5 w-56 rounded-sm ca-skeleton align-middle"></span>
            } @else {
              {{ data?.totalCount ?? 0 }}
              {{ role === 'TEACHER'
                ? ((data?.totalCount ?? 0) === 1 ? i18n.pick('contribution', 'contribution') : i18n.pick('contributions', 'contributions'))
                : ((data?.totalCount ?? 0) === 1 ? i18n.pick('soumission', 'exercise submission') : i18n.pick('soumissions', 'exercise submissions')) }}
              <span class="font-body font-normal text-[14px] text-on-surface-muted">{{ i18n.pick('cette dernière année', 'in the last year') }}</span>
            }
          </h2>
        </div>

        @if (!loading && data) {
          <div class="flex flex-wrap items-center gap-2">
            <!-- Streak Pill with Flame Icon -->
            <span class="inline-flex items-center gap-1.5 h-7 px-2.5 rounded-full border border-outline bg-surface-subtle font-code text-[11px] text-on-surface tabular-nums">
              <svg
                class="w-3.5 h-3.5 shrink-0"
                [ngClass]="data.currentStreak > 0 ? 'text-amber-500' : 'text-on-surface-muted'"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
                aria-hidden="true"
              >
                <path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/>
              </svg>
              <span class="text-on-surface-muted">{{ i18n.pick('Série', 'Streak') }}</span>
              <strong class="font-semibold">{{ data.currentStreak }}{{ i18n.pick('j', 'd') }}</strong>
            </span>

            <!-- Best Streak Pill with Trophy Icon -->
            <span class="inline-flex items-center gap-1.5 h-7 px-2.5 rounded-full border border-outline bg-surface-subtle font-code text-[11px] text-on-surface tabular-nums">
              <svg class="w-3.5 h-3.5 shrink-0 text-yellow-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/>
                <path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/>
                <path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/>
                <path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/>
              </svg>
              <span class="text-on-surface-muted">{{ i18n.pick('Record', 'Best') }}</span>
              <strong class="font-semibold">{{ data.longestStreak }}{{ i18n.pick('j', 'd') }}</strong>
            </span>

            <!-- Active Days Pill with Calendar Icon -->
            <span class="inline-flex items-center gap-1.5 h-7 px-2.5 rounded-full border border-outline bg-surface-subtle font-code text-[11px] text-on-surface tabular-nums">
              <svg class="w-3.5 h-3.5 shrink-0 text-sky-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <rect x="3" y="4" width="18" height="18" rx="2"/>
                <line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/>
                <line x1="3" y1="10" x2="21" y2="10"/>
                <path d="m9 16 2 2 4-4"/>
              </svg>
              <span class="text-on-surface-muted">{{ i18n.pick('Jours actifs', 'Active days') }}</span>
              <strong class="font-semibold">{{ data.activeDays }}</strong>
            </span>

            <!-- Accepted Pill with Verified Check Icon -->
            @if (role !== 'TEACHER') {
              <span class="inline-flex items-center gap-1.5 h-7 px-2.5 rounded-full border border-verdict-accepted bg-verdict-accepted-bg font-code text-[11px] text-on-verdict-accepted-bg tabular-nums">
                <svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <circle cx="12" cy="12" r="9"/>
                  <path d="m9 12 2 2 4-4"/>
                </svg>
                <span>{{ i18n.pick('Acceptés', 'Accepted') }}</span>
                <strong class="font-semibold">{{ data.acceptedCount }}</strong>
              </span>
            }

            <!-- Reorder Button (Move Section Up/Down) -->
            @if (showMoveControl) {
              <button
                type="button"
                (click)="togglePosition.emit()"
                [title]="position === 'bottom' ? i18n.pick('Déplacer le graphique en haut', 'Move Activity Graph to top') : i18n.pick('Déplacer le graphique en bas', 'Move Activity Graph below Profile Settings')"
                class="inline-flex items-center gap-1 h-7 px-2.5 rounded-full border border-outline bg-surface text-on-surface-muted hover:text-on-surface hover:border-on-surface font-code text-[10.5px] transition-colors"
              >
                <svg class="w-3 h-3 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  @if (position === 'bottom') {
                    <path d="m18 15-6-6-6 6"/>
                  } @else {
                    <path d="m6 9 6 6 6-6"/>
                  }
                </svg>
                <span>{{ position === 'bottom' ? i18n.pick('Monter', 'Move up') : i18n.pick('Descendre', 'Move down') }}</span>
              </button>
            }
          </div>
        }
      </div>

      <!-- Scrollable 53-Week × 7-Day Grid -->
      @if (loading) {
        <div class="h-32 w-full rounded ca-skeleton" aria-busy="true" aria-label="Loading activity graph"></div>
      } @else {
        <div class="w-full overflow-x-auto pb-1">
          <div class="inline-flex flex-col gap-1.5 min-w-max">
            <!-- Month Labels Row -->
            <div class="flex items-end pl-9 h-4 relative">
              @for (m of monthMarkers; track m.weekIndex) {
                <span
                  class="absolute font-code text-[10.5px] text-on-surface-muted select-none"
                  [style.left.px]="36 + m.weekIndex * 16"
                >
                  {{ m.label }}
                </span>
              }
            </div>

            <!-- Weekday Axis + Weeks Matrix -->
            <div class="flex items-start gap-2">
              <!-- Weekday labels aligned with rows 1 (Mon), 3 (Wed), 5 (Fri) -->
              <div class="grid grid-rows-7 gap-[3.5px] w-7 shrink-0 text-right pr-1 font-code text-[10px] text-on-surface-muted select-none">
                <span class="h-[12.5px] leading-[12.5px]"></span>
                <span class="h-[12.5px] leading-[12.5px]">Mon</span>
                <span class="h-[12.5px] leading-[12.5px]"></span>
                <span class="h-[12.5px] leading-[12.5px]">Wed</span>
                <span class="h-[12.5px] leading-[12.5px]"></span>
                <span class="h-[12.5px] leading-[12.5px]">Fri</span>
                <span class="h-[12.5px] leading-[12.5px]"></span>
              </div>

              <!-- 53 Week Columns -->
              <div
                class="flex items-start gap-[3.5px]"
                role="grid"
                aria-label="Daily exercise activity over the past year"
                (mouseleave)="hoveredCell.set(null)"
              >
                @for (week of weeks; track week.index) {
                  <div class="grid grid-rows-7 gap-[3.5px]" role="row">
                    @for (cell of week.days; track cell.isoDate) {
                      @if (cell.isFuture) {
                        <span class="w-[12.5px] h-[12.5px] block" aria-hidden="true"></span>
                      } @else {
                        <button
                          type="button"
                          role="gridcell"
                          (mouseenter)="hoveredCell.set(cell)"
                          (focus)="hoveredCell.set(cell)"
                          (blur)="hoveredCell.set(null)"
                          [title]="tooltipFor(cell)"
                          [attr.aria-label]="tooltipFor(cell)"
                          class="ca-heat-cell relative w-[12.5px] h-[12.5px] block cursor-pointer p-0"
                          [ngClass]="'ca-heat-' + cell.level"
                        ></button>
                      }
                    }
                  </div>
                }
              </div>
            </div>
          </div>
        </div>

        <!-- Bottom Bar: Live Hover Readout + GitHub Less/More Legend -->
        <div class="pt-sm border-t border-outline/60 flex flex-wrap items-center justify-between gap-sm">
          <div class="font-body text-[12.5px] text-on-surface-muted min-h-[18px]" aria-live="polite">
            @if (hoveredCell(); as c) {
              <span class="text-on-surface font-medium">{{ summaryCount(c) }}</span>
              <span> · {{ c.labelDate }}</span>
            } @else {
              <span>{{ i18n.pick('Survolez une case pour consulter l’activité quotidienne.', 'Hover any square to inspect daily exercise activity.') }}</span>
            }
          </div>

          <div class="inline-flex items-center gap-1.5 font-code text-[11px] text-on-surface-muted select-none">
            <span>{{ i18n.pick('Moins', 'Less') }}</span>
            <span class="ca-heat-cell ca-heat-0 w-[11px] h-[11px] inline-block !transform-none !shadow-none" aria-hidden="true"></span>
            <span class="ca-heat-cell ca-heat-1 w-[11px] h-[11px] inline-block !transform-none !shadow-none" aria-hidden="true"></span>
            <span class="ca-heat-cell ca-heat-2 w-[11px] h-[11px] inline-block !transform-none !shadow-none" aria-hidden="true"></span>
            <span class="ca-heat-cell ca-heat-3 w-[11px] h-[11px] inline-block !transform-none !shadow-none" aria-hidden="true"></span>
            <span class="ca-heat-cell ca-heat-4 w-[11px] h-[11px] inline-block !transform-none !shadow-none" aria-hidden="true"></span>
            <span>{{ i18n.pick('Plus', 'More') }}</span>
          </div>
        </div>
      }
    </section>
  `
})
export class ActivityHeatmapComponent implements OnChanges {
  readonly i18n = inject(I18nService);
  @Input() data: ProfileActivityResponse | null = null;
  @Input() loading = false;
  @Input() role: Role | null = 'STUDENT';
  @Input() position: 'top' | 'bottom' = 'bottom';
  @Input() showMoveControl = false;
  @Output() togglePosition = new EventEmitter<void>();

  readonly hoveredCell = signal<HeatmapCell | null>(null);

  weeks: HeatmapWeek[] = [];
  monthMarkers: MonthMarker[] = [];

  ngOnChanges() {
    this.buildGrid();
  }

  tooltipFor(cell: HeatmapCell): string {
    return `${this.summaryCount(cell)} on ${cell.labelDate}`;
  }

  summaryCount(cell: HeatmapCell): string {
    if (cell.count === 0) {
      return this.role === 'TEACHER' ? 'No activity' : 'No submissions';
    }
    if (this.role === 'TEACHER') {
      const unit = cell.count === 1 ? 'contribution' : 'contributions';
      return `${cell.count} ${unit}`;
    }
    const unit = cell.count === 1 ? 'submission' : 'submissions';
    return cell.acceptedCount > 0
      ? `${cell.count} ${unit} (${cell.acceptedCount} accepted)`
      : `${cell.count} ${unit}`;
  }

  private buildGrid() {
    const byDate = new Map<string, ActivityDayDto>();
    for (const d of this.data?.days ?? []) {
      byDate.set(d.date, d);
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Start 52 weeks ago, aligned back to Sunday so every column is Sun..Sat
    const start = new Date(today);
    start.setDate(start.getDate() - 364);
    start.setDate(start.getDate() - start.getDay());

    const weeks: HeatmapWeek[] = [];
    const markers: MonthMarker[] = [];
    let lastMonth = -1;
    let lastMarkerWeek = -10;

    const cursor = new Date(start);
    let weekIndex = 0;

    while (cursor <= today || cursor.getDay() !== 0) {
      const days: HeatmapCell[] = [];
      let monthForWeek: number | null = null;

      for (let dow = 0; dow < 7; dow++) {
        const d = new Date(cursor);
        const iso = this.toIsoLocal(d);
        const isFuture = d > today;
        const entry = byDate.get(iso);
        const count = isFuture ? 0 : (entry?.count ?? 0);
        const acceptedCount = isFuture ? 0 : (entry?.acceptedCount ?? 0);

        if (!isFuture && d.getDate() === 1) {
          monthForWeek = d.getMonth();
        }
        if (weekIndex === 0 && dow === 0) {
          monthForWeek = d.getMonth();
        }

        days.push({
          isoDate: iso,
          labelDate: this.formatHumanDate(d),
          count,
          acceptedCount,
          level: this.computeLevel(count),
          isFuture
        });

        cursor.setDate(cursor.getDate() + 1);
      }

      if (monthForWeek !== null && monthForWeek !== lastMonth && weekIndex - lastMarkerWeek >= 2) {
        markers.push({ label: SHORT_MONTHS[monthForWeek], weekIndex });
        lastMonth = monthForWeek;
        lastMarkerWeek = weekIndex;
      }

      weeks.push({ index: weekIndex, days });
      weekIndex++;
      if (weekIndex > 54) break;
    }

    this.weeks = weeks;
    this.monthMarkers = markers;
  }

  private computeLevel(count: number): 0 | 1 | 2 | 3 | 4 {
    if (count <= 0) return 0;
    if (count === 1) return 1;
    if (count <= 3) return 2;
    if (count <= 6) return 3;
    return 4;
  }

  private toIsoLocal(date: Date): string {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  private formatHumanDate(date: Date): string {
    try {
      return new Intl.DateTimeFormat('en-GB', {
        weekday: 'short',
        day: '2-digit',
        month: 'short',
        year: 'numeric'
      }).format(date);
    } catch {
      return this.toIsoLocal(date);
    }
  }
}
