import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { I18nService } from '../../core/i18n.service';
import { ToastService } from '../../core/toast.service';
import { ClassDto, StudentDashboard } from '../../core/models';
import { RoleIconComponent } from '../../shared/role-icon.component';

type ClassStat = StudentDashboard['classes'][number];

@Component({
  selector: 'app-student-join',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, RoleIconComponent],
  template: `
    <main class="w-full max-w-[1440px] mx-auto px-page-x py-2xl flex flex-col gap-xl min-h-[calc(100vh-7rem)] ca-animate-in">
      <!-- Editorial Page Header + Quick KPI Strip -->
      <header class="pb-lg border-b border-outline flex flex-col lg:flex-row lg:items-end justify-between gap-lg">
        <div class="flex flex-col gap-xs">
          <div class="flex items-center gap-2 font-code text-[11px] uppercase tracking-[0.14em] text-on-surface-muted">
            <app-role-icon role="STUDENT" size="sm" [framed]="false" />
            <span>{{ i18n.pick('Étudiant · Classes', 'Student · Classrooms') }}</span>
          </div>
          <h1 class="font-title font-semibold text-[34px] sm:text-[42px] leading-[1.06] tracking-[-0.035em] text-on-surface">
            {{ i18n.pick('Mes', 'My') }} <span class="font-editorial font-normal text-[40px] sm:text-[48px]">{{ i18n.pick('Classes.', 'Classes.') }}</span>
          </h1>
          <p class="font-body text-[14.5px] text-on-surface-muted max-w-xl">
            {{ i18n.pick('Consultez vos cours inscrits, reprenez vos exercices assignés et suivez votre classement en temps réel.', 'Manage your enrolled courses, pick up assigned exercises, and track your live class standings.') }}
          </p>
        </div>

        <!-- Balanced KPI Tiles -->
        <div class="grid grid-cols-3 gap-sm sm:gap-md shrink-0">
          <div class="px-4 py-3 rounded-md border border-outline bg-surface flex flex-col gap-0.5 min-w-[104px]">
            <span class="font-code text-[10px] uppercase tracking-[0.1em] text-on-surface-muted">{{ i18n.pick('Inscriptions', 'Enrolled') }}</span>
            <span class="font-title font-semibold text-[24px] leading-tight tabular-nums text-on-surface">{{ classes().length }}</span>
          </div>
          <div class="px-4 py-3 rounded-md border border-outline bg-surface flex flex-col gap-0.5 min-w-[104px]">
            <span class="font-code text-[10px] uppercase tracking-[0.1em] text-on-surface-muted">{{ i18n.pick('Meilleur rang', 'Best rank') }}</span>
            <span class="font-title font-semibold text-[24px] leading-tight tabular-nums text-on-surface">
              {{ bestRank() !== null ? '#' + bestRank() : '—' }}
            </span>
          </div>
          <div class="px-4 py-3 rounded-md border border-outline bg-surface flex flex-col gap-0.5 min-w-[104px]">
            <span class="font-code text-[10px] uppercase tracking-[0.1em] text-on-surface-muted">{{ i18n.pick('Points', 'Points') }}</span>
            <span class="font-title font-semibold text-[24px] leading-tight tabular-nums text-on-surface">{{ totalPoints() }}</span>
          </div>
        </div>
      </header>

      <!-- Balanced 12-Column Repartition: 8 Cols Enrolled Courses + 4 Cols Sticky Join Card -->
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-xl items-start">
        <!-- Left (8 Cols): Enrolled Classes Grid -->
        <section aria-labelledby="enrolled-heading" class="lg:col-span-8 flex flex-col gap-md">
          <div class="flex items-center justify-between gap-md">
            <div class="flex items-center gap-2.5">
              <h2 id="enrolled-heading" class="font-title font-semibold text-[18px] tracking-[-0.02em] text-on-surface">
                {{ i18n.pick('Cours actifs', 'Active courses') }}
              </h2>
              <span class="px-2 py-0.5 rounded-full border border-outline bg-surface-subtle font-code text-[11px] text-on-surface-muted tabular-nums">
                {{ classes().length }}
              </span>
            </div>
            <a routerLink="/problems" class="font-body text-[13px] font-medium text-on-surface-muted hover:text-on-surface transition-colors">
              {{ i18n.pick('Tous les exercices ↗', 'All problems ↗') }}
            </a>
          </div>

          @if (loading()) {
            <div aria-busy="true" class="grid grid-cols-1 md:grid-cols-2 gap-lg">
              <span class="sr-only">Loading your classes…</span>
              <div class="h-52 ca-card p-xl flex flex-col justify-between">
                <div class="flex flex-col gap-sm">
                  <div class="h-4 w-24 rounded ca-skeleton"></div>
                  <div class="h-6 w-44 rounded ca-skeleton"></div>
                </div>
                <div class="h-9 w-full rounded ca-skeleton"></div>
              </div>
              <div class="h-52 ca-card p-xl flex flex-col justify-between">
                <div class="flex flex-col gap-sm">
                  <div class="h-4 w-24 rounded ca-skeleton"></div>
                  <div class="h-6 w-44 rounded ca-skeleton"></div>
                </div>
                <div class="h-9 w-full rounded ca-skeleton"></div>
              </div>
            </div>
          } @else if (classes().length === 0) {
            <div class="ca-card p-2xl flex flex-col items-center text-center gap-md">
              <div class="w-12 h-12 rounded-full border border-outline bg-surface-subtle flex items-center justify-center text-on-surface-muted">
                <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/>
                </svg>
              </div>
              <div class="flex flex-col gap-1">
                <h3 class="font-title font-semibold text-[17px] text-on-surface">{{ i18n.pick('Aucune classe inscrite', 'No enrolled classes yet') }}</h3>
                <p class="font-body text-body-sm text-on-surface-muted max-w-sm">
                  {{ i18n.pick('Saisissez le code fourni par votre enseignant dans le panneau à droite pour accéder aux exercices et au classement.', 'Enter the course join code from your instructor in the panel on the right to unlock class exercises and leaderboards.') }}
                </p>
              </div>
            </div>
          } @else {
            <div class="grid grid-cols-1 md:grid-cols-2 gap-lg ca-stagger">
              @for (c of classes(); track c.id) {
                @let st = statsByClass()[c.id];
                <article class="ca-card ca-card-interactive p-xl flex flex-col justify-between gap-lg">
                  <!-- Top Metadata Row: Subject Emblem + Rank Pill -->
                  <div class="flex flex-col gap-md">
                    <div class="flex items-center justify-between gap-sm">
                      <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-outline bg-surface-subtle font-code text-[11px] font-medium text-on-surface-muted">
                        <svg class="w-3 h-3 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                          <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/>
                        </svg>
                        <span>{{ c.subjectName }}</span>
                      </span>

                      <span
                        class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full font-code text-[11px] font-semibold tabular-nums shrink-0 border"
                        [ngClass]="st && st.myRank !== null && st.myRank <= 3
                          ? 'border-on-surface bg-on-surface text-surface'
                          : 'border-outline bg-surface-subtle text-on-surface'"
                      >
                        <svg class="w-3 h-3 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                          <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/>
                          <path d="M4 22h16"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/>
                        </svg>
                        <span>{{ i18n.pick('Rang', 'Rank') }} {{ st?.myRank !== null && st?.myRank !== undefined ? '#' + st.myRank : '—' }}</span>
                      </span>
                    </div>

                    <!-- Class Title + Instructor -->
                    <div class="flex flex-col gap-1">
                      <h3 class="font-title font-semibold text-[21px] leading-snug tracking-[-0.02em] text-on-surface">
                        {{ c.name }}
                      </h3>
                      <div class="inline-flex items-center gap-1.5 font-body text-[13px] text-on-surface-muted">
                        <svg class="w-3.5 h-3.5 shrink-0 opacity-75" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                          <circle cx="12" cy="8" r="4"/>
                          <path d="M20 21a8 8 0 1 0-16 0"/>
                        </svg>
                        <span>{{ i18n.pick('Enseignant ·', 'Instructor ·') }} <strong class="font-medium text-on-surface">{{ c.teacherUsername }}</strong></span>
                      </div>
                    </div>

                    <!-- Real Course Progress Strip -->
                    @if (st) {
                      <div class="flex flex-col gap-1.5 pt-1">
                        <div class="flex items-center justify-between font-code text-[11px] text-on-surface-muted tabular-nums">
                          <span>{{ st.solvedCount }} / {{ st.assignedCount }} {{ i18n.pick('résolus', 'solved') }}</span>
                          <span>{{ st.myPoints }} pts</span>
                        </div>
                        <div class="w-full h-1.5 rounded-full bg-surface-subtle border border-outline overflow-hidden">
                          <div
                            class="h-full rounded-full bg-on-surface transition-all duration-500"
                            [style.width.%]="progressPercent(st)"
                          ></div>
                        </div>
                        @if (st.nextProblemId && st.nextProblemTitle) {
                          <a
                            [routerLink]="['/problems', st.nextProblemId]"
                            [queryParams]="{ classId: c.id }"
                            class="mt-1 inline-flex items-center justify-between gap-2 px-3 py-1.5 rounded border border-outline bg-surface-subtle hover:border-on-surface text-[12px] transition-colors group"
                          >
                            <span class="font-body text-on-surface-muted truncate">
                              {{ i18n.pick('Suivant :', 'Next:') }} <strong class="font-medium text-on-surface">{{ st.nextProblemTitle }}</strong>
                            </span>
                            <span class="font-code text-[11px] text-on-surface-muted group-hover:text-on-surface group-hover:translate-x-0.5 transition-all shrink-0" aria-hidden="true">→</span>
                          </a>
                        }
                      </div>
                    }
                  </div>

                  <!-- Action Buttons -->
                  <div class="flex items-center gap-sm pt-md border-t border-outline">
                    <a
                      [routerLink]="['/problems']"
                      [queryParams]="{ classId: c.id }"
                      class="flex-1 inline-flex items-center justify-center gap-1.5 px-md py-2 rounded ca-btn-primary font-label text-label-sm group"
                    >
                      <span>{{ i18n.pick('Voir les exercices', 'View problems') }}</span>
                      <span class="transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true">↗</span>
                    </a>
                    <a
                      [routerLink]="['/ranking']"
                      [queryParams]="{ classId: c.id }"
                      class="flex-1 inline-flex items-center justify-center gap-1.5 px-md py-2 rounded ca-btn-secondary font-label text-label-sm"
                    >
                      <span>{{ i18n.pick('Classement', 'Leaderboard') }}</span>
                    </a>
                  </div>
                </article>
              }
            </div>
          }
        </section>

        <!-- Right (4 Cols, Sticky): Join a Class Card -->
        <aside aria-labelledby="join-heading" class="lg:col-span-4 lg:sticky lg:top-24">
          <div class="ca-card p-xl flex flex-col gap-lg">
            <div class="flex items-start justify-between gap-md">
              <div class="flex flex-col gap-1">
                <span class="font-code text-[10.5px] uppercase tracking-[0.14em] text-on-surface-muted">
                  {{ i18n.pick('Inscription au cours', 'Course Enrollment') }}
                </span>
                <h2 id="join-heading" class="font-title font-semibold text-[26px] leading-[1.1] tracking-[-0.03em] text-on-surface">
                  {{ i18n.pick('Rejoindre une', 'Join a') }} <span class="font-editorial font-normal text-[32px]">{{ i18n.pick('Classe.', 'Class.') }}</span>
                </h2>
              </div>
              <div class="w-10 h-10 rounded-md border border-outline bg-surface-subtle flex items-center justify-center text-on-surface shrink-0">
                <svg class="w-4.5 h-4.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"/>
                  <polyline points="10 17 15 12 10 7"/>
                  <line x1="15" y1="12" x2="3" y2="12"/>
                </svg>
              </div>
            </div>

            <p class="font-body text-[13.5px] leading-[22px] text-on-surface-muted">
              {{ i18n.pick('Saisissez le code partagé par votre enseignant pour débloquer les exercices et le classement de la classe.', 'Enter the join code shared by your instructor to access course exercises, deadlines, and class rankings.') }}
            </p>

            <form (ngSubmit)="join()" class="flex flex-col gap-md">
              <label for="join-code" class="flex flex-col gap-1.5">
                <span class="font-label text-label-sm text-on-surface">{{ i18n.pick('Code de la classe', 'Class code') }}</span>
                <div class="relative flex items-center">
                  <span class="absolute left-3.5 font-code text-[13px] text-on-surface-muted select-none" aria-hidden="true">#</span>
                  <input
                    id="join-code"
                    name="code"
                    [(ngModel)]="code"
                    (ngModelChange)="uppercase()"
                    autocomplete="off"
                    [placeholder]="i18n.pick('EX. JEE2026', 'E.G. JEE2026')"
                    class="w-full rounded border border-outline bg-surface-subtle pl-8 pr-md py-2.5 font-code text-[14.5px] tracking-[0.14em] uppercase text-on-surface placeholder:text-on-surface-muted/70 focus:bg-surface focus:border-primary focus:ring-2 focus:ring-primary/15 focus:outline-none transition-all"
                  />
                </div>
              </label>

              <button
                type="submit"
                class="w-full inline-flex items-center justify-center gap-2 px-xl py-2.5 rounded ca-btn-primary font-label text-label-md disabled:opacity-50 group"
                [disabled]="joining() || !code.trim()"
              >
                <span>{{ joining() ? i18n.pick('Inscription…', 'Joining…') : i18n.pick('Rejoindre la classe', 'Join class') }}</span>
                <span class="transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true">↗</span>
              </button>
            </form>

            @if (success()) {
              <p role="status" class="rounded border border-verdict-accepted bg-verdict-accepted-bg px-md py-sm font-body text-body-sm text-on-verdict-accepted-bg">
                {{ success() }}
              </p>
            }

            @if (error()) {
              <p role="alert" class="rounded border border-verdict-wa bg-verdict-wa-bg px-md py-sm font-body text-body-sm text-on-verdict-wa-bg">
                {{ error() }}
              </p>
            }

            <!-- Clean Micro-Steps Guide -->
            <div class="pt-md border-t border-outline flex flex-col gap-2 font-body text-[12px] text-on-surface-muted">
              <div class="flex items-center gap-2">
                <span class="font-code text-[10px] px-1.5 py-0.5 rounded bg-surface-subtle border border-outline text-on-surface">01</span>
                <span>{{ i18n.pick('Demandez le code du cours à votre enseignant', 'Ask your instructor for the course code') }}</span>
              </div>
              <div class="flex items-center gap-2">
                <span class="font-code text-[10px] px-1.5 py-0.5 rounded bg-surface-subtle border border-outline text-on-surface">02</span>
                <span>{{ i18n.pick('Accédez immédiatement aux exercices & au classement', 'Unlock problems & leaderboard instantly') }}</span>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </main>
  `
})
export class StudentJoinComponent implements OnInit {
  private api = inject(ApiService);
  readonly i18n = inject(I18nService);
  private toast = inject(ToastService);
  code = '';
  loading = signal(true);
  joining = signal(false);
  error = signal('');
  success = signal('');
  classes = signal<ClassDto[]>([]);
  statsByClass = signal<Record<number, ClassStat>>({});

  readonly bestRank = computed<number | null>(() => {
    const ranks = Object.values(this.statsByClass())
      .map((s) => s.myRank)
      .filter((r): r is number => r !== null && r !== undefined);
    return ranks.length > 0 ? Math.min(...ranks) : null;
  });

  readonly totalPoints = computed<number>(() =>
    Object.values(this.statsByClass()).reduce((acc, s) => acc + (s.myPoints ?? 0), 0)
  );

  ngOnInit() {
    this.load();
  }

  uppercase() {
    this.code = this.code.toUpperCase();
  }

  progressPercent(st: ClassStat): number {
    if (!st.assignedCount || st.assignedCount <= 0) return 0;
    return Math.min(100, Math.round((st.solvedCount / st.assignedCount) * 100));
  }

  load() {
    this.loading.set(true);
    this.api.getMyClasses().subscribe({
      next: (list) => {
        this.classes.set(list);
        this.loading.set(false);
        this.api.getStudentDashboard().subscribe({
          next: (d) =>
            this.statsByClass.set(
              Object.fromEntries(d.classes.map((c) => [c.classId, c]))
            ),
          error: () => this.statsByClass.set({})
        });
      },
      error: () => this.loading.set(false)
    });
  }

  join() {
    this.error.set('');
    this.success.set('');
    this.joining.set(true);
    const code = this.code.trim();
    this.api.joinClass(code).subscribe({
      next: () => {
        this.joining.set(false);
        this.code = '';
        const msg = this.i18n.pick('Vous avez rejoint la classe avec succès !', 'Successfully enrolled in class!');
        this.success.set(msg);
        this.toast.success(this.i18n.pick('Inscription réussie !', 'Joined class!'), msg);
        this.load();
      },
      error: (e) => {
        this.joining.set(false);
        const msg = e.status === 429
          ? this.i18n.pick('Trop de tentatives. Réessayez dans quelques minutes.', 'Too many attempts. Try again in a few minutes.')
          : this.toast.extractApiError(e, 'Code invalide ou classe indisponible.', 'Invalid or unavailable code');
        this.error.set(msg);
        this.toast.error(this.i18n.pick('Code refusé', 'Unable to join'), msg);
      }
    });
  }
}
