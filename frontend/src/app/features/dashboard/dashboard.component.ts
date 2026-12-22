import { CommonModule, DatePipe, DecimalPipe } from '@angular/common';
import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { AuthService } from '../../core/auth.service';
import { I18nService } from '../../core/i18n.service';
import { AdminDashboard, TeacherDashboard } from '../../core/models';
import { RoleIconComponent } from '../../shared/role-icon.component';
import { SpotlightCardDirective } from '../../shared/spotlight-card.directive';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, DatePipe, DecimalPipe, RouterLink, RoleIconComponent, SpotlightCardDirective],
  template: `
    <div class="relative w-full">
      <!-- Subtle Airy Top Grid Backdrop (fades smoothly) -->
      <div class="pointer-events-none absolute inset-x-0 top-0 h-52 ca-swiss-grid opacity-25 [mask-image:radial-gradient(ellipse_75%_90%_at_50%_0%,#000_20%,transparent_100%)]" aria-hidden="true"></div>

    <main class="relative z-10 mx-auto flex w-full max-w-[1360px] flex-col gap-xl px-page-x py-xl">
      <!-- Light Animated Editorial Header with Sweeping Hairline Beam -->
      <header class="relative flex flex-wrap items-end justify-between gap-lg pb-lg border-b border-outline">
        <div class="flex flex-col gap-2">
          <div class="inline-flex items-center gap-2 w-fit px-3 py-1 rounded-full border border-outline bg-surface font-body text-[12px] font-medium text-on-surface-muted ca-animate-in">
            <app-role-icon [role]="auth.role()" size="xs" [framed]="false" />
            <span>{{ auth.role() === 'ADMIN' ? i18n.pick('Administration', 'Administration') : i18n.pick('Enseignant', 'Instructor') }}</span>
          </div>
          <h1 class="font-title font-semibold text-[34px] sm:text-[42px] leading-[1.04] tracking-[-0.035em] text-on-surface">
            <span class="ca-mask">
              <span class="ca-mask-line ca-mask-delay-1">
                {{ i18n.isFr() ? 'Tableau de bord' : (auth.role() === 'ADMIN' ? 'Administration' : 'Teaching') }}
                <span class="font-editorial font-normal text-[40px] sm:text-[50px]">{{ i18n.isFr() ? (auth.role() === 'ADMIN' ? 'Admin.' : 'Enseignant.') : 'Dashboard.' }}</span>
              </span>
            </span>
          </h1>
          <p class="font-body text-[14px] text-on-surface-muted ca-animate-in">
            {{ i18n.pick('Suivez les performances des classes, les tendances d’acceptation et l’état de validation des exercices.', 'Monitor class performance, acceptance trends, and problem review status.') }}
          </p>
        </div>

        <div class="flex items-center gap-2.5 ca-animate-in">
          @if (auth.role() === 'ADMIN') {
            <a routerLink="/admin/problems" class="group inline-flex items-center gap-2 h-9 px-4 rounded-full ca-btn-primary font-body text-[13px] font-medium">
              <span>{{ i18n.pick('File de validation', 'Review queue') }}</span>
              <span class="transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true">↗</span>
            </a>
          } @else {
            <a routerLink="/creator/problems/new" class="group inline-flex items-center gap-2 h-9 px-4 rounded-full ca-btn-primary font-body text-[13px] font-medium">
              <span>{{ i18n.pick('+ Nouvel exercice', '+ New Problem') }}</span>
            </a>
          }
        </div>

      </header>

      @if (loading()) {
        <section aria-busy="true" class="grid gap-lg sm:grid-cols-2 xl:grid-cols-4">
          <span class="sr-only">Loading dashboard…</span>
          @for (s of [1, 2, 3, 4]; track s) {
            <div class="ca-card p-xl flex flex-col gap-md">
              <div class="h-4 w-24 rounded bg-surface-subtle animate-pulse"></div>
              <div class="h-9 w-20 rounded bg-surface-subtle animate-pulse"></div>
            </div>
          }
        </section>
      } @else if (error()) {
        <p role="alert" class="rounded-md border border-verdict-wa bg-verdict-wa-bg p-lg font-body text-body-sm text-on-verdict-wa-bg">
          {{ error() }}
        </p>
      } @else {
        @if (data(); as d) {
          @if (auth.role() === 'TEACHER') {
            <!-- Teacher KPI Row (Spotlight + Count-Up + Micro-Visuals) -->
            <section aria-label="Teacher statistics" class="grid gap-md sm:grid-cols-2 xl:grid-cols-4 ca-stagger">
              <a routerLink="/classes" caSpotlight class="group ca-card ca-kpi-card p-lg flex flex-col justify-between gap-md">
                <div class="flex items-center justify-between gap-sm">
                  <h2 class="font-body text-[13px] font-medium text-on-surface-muted">{{ i18n.pick('Classes actives', 'Active Classes') }}</h2>
                  <span class="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-outline bg-surface-subtle text-on-surface group-hover:bg-primary group-hover:text-on-primary group-hover:border-primary transition-all duration-200 group-hover:scale-110" aria-hidden="true">
                    <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">
                      <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/>
                    </svg>
                  </span>
                </div>
                <div class="flex items-end justify-between gap-sm">
                  <p class="font-title font-semibold text-[36px] leading-none text-on-surface tabular-nums">{{ animTClasses() }}</p>
                  <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border border-outline bg-surface-subtle text-on-surface-muted font-body text-[11.5px] font-medium">
                    {{ i18n.pick('Gérées ↗', 'Managed ↗') }}
                  </span>
                </div>
              </a>

              <article caSpotlight class="group ca-card ca-kpi-card p-lg flex flex-col justify-between gap-md">
                <div class="flex items-center justify-between gap-sm">
                  <h2 class="font-body text-[13px] font-medium text-on-surface-muted">{{ i18n.pick('Étudiants inscrits', 'Enrolled Students') }}</h2>
                  <span class="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-outline bg-surface-subtle text-on-surface group-hover:bg-primary group-hover:text-on-primary group-hover:border-primary transition-all duration-200 group-hover:scale-110" aria-hidden="true">
                    <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">
                      <path d="M22 10L12 5 2 10l10 5 10-5Z"/><path d="M6 12v5c2.2 1.8 4.4 2.5 6 2.5s3.8-.7 6-2.5v-5"/>
                    </svg>
                  </span>
                </div>
                <div class="flex items-end justify-between gap-sm">
                  <p class="font-title font-semibold text-[36px] leading-none text-on-surface tabular-nums">{{ animTStudents() }}</p>
                  <span class="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full border border-outline bg-surface-subtle text-on-surface-muted font-body text-[11.5px] font-medium">
                    <span class="w-1.5 h-1.5 rounded-full bg-emerald-500" aria-hidden="true"></span>
                    {{ i18n.pick('Inscrits', 'Enrolled') }}
                  </span>
                </div>
              </article>

              <a routerLink="/creator/problems" caSpotlight class="group ca-card ca-kpi-card p-lg flex flex-col justify-between gap-md">
                <div class="flex items-center justify-between gap-sm">
                  <h2 class="font-body text-[13px] font-medium text-on-surface-muted">{{ i18n.pick('Exercices publiés', 'Published Problems') }}</h2>
                  <span class="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-verdict-accepted bg-verdict-accepted-bg text-on-verdict-accepted-bg transition-transform duration-200 group-hover:scale-110" aria-hidden="true">
                    <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                      <polyline points="20 6 9 17 4 12"/>
                    </svg>
                  </span>
                </div>
                <div class="flex items-end justify-between gap-sm">
                  <p class="font-title font-semibold text-[36px] leading-none text-on-surface tabular-nums">{{ animTPublished() }}</p>
                  <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border border-verdict-accepted bg-verdict-accepted-bg text-on-verdict-accepted-bg font-body text-[11.5px] font-medium">
                    {{ i18n.pick('En ligne ↗', 'Live ↗') }}
                  </span>
                </div>
              </a>

              <article caSpotlight class="group ca-card ca-kpi-card p-lg flex flex-col justify-between gap-md">
                <div class="flex items-center justify-between gap-sm">
                  <h2 class="font-body text-[13px] font-medium text-on-surface-muted">{{ i18n.pick('Acceptation (7 jours)', '7-Day Acceptance') }}</h2>
                  <span class="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-verdict-tle bg-verdict-tle-bg text-on-verdict-tle-bg transition-transform duration-200 group-hover:scale-110" aria-hidden="true">
                    <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                      <polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/><polyline points="16 7 22 7 22 13"/>
                    </svg>
                  </span>
                </div>
                <div class="flex items-end justify-between gap-sm">
                  <p class="font-title font-semibold text-[36px] leading-none text-on-surface tabular-nums">
                    {{ d.stats.acceptanceRate7d == null ? '—' : (d.stats.acceptanceRate7d | number:'1.0-1') + '%' }}
                  </p>
                  <svg class="w-16 h-6 shrink-0 text-on-surface" viewBox="0 0 80 24" fill="none" aria-hidden="true">
                    <path d="M2 14 H18 L24 14 L28 5 L34 20 L40 9 L44 14 H78" stroke="var(--color-outline-strong)" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" opacity="0.55" />
                    <path d="M2 14 H18 L24 14 L28 5 L34 20 L40 9 L44 14 H78" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" class="ca-ecg-trace" />
                  </svg>
                </div>
              </article>
            </section>

            <!-- Teacher Problem Lifecycle Donut + Needs Attention -->
            <div class="grid grid-cols-1 lg:grid-cols-2 gap-xl ca-stagger">
              <!-- Problem Pipeline Donut -->
              <section caSpotlight class="ca-card p-xl flex flex-col gap-lg">
                <div class="flex items-center justify-between gap-sm">
                  <div class="flex flex-col gap-0.5">
                    <span class="font-body text-[11.5px] font-medium text-on-surface-muted">{{ i18n.pick('Cycle de création', 'Authoring pipeline') }}</span>
                    <h2 class="font-title font-semibold text-[19px] text-on-surface">{{ i18n.pick('Statut des exercices', 'Problem status') }}</h2>
                  </div>
                  <a routerLink="/creator/problems" class="ca-action-btn">
                    <span>{{ i18n.pick('Mes exercices', 'My problems') }}</span>
                    <span aria-hidden="true">↗</span>
                  </a>
                </div>

                @if (teacherProblemSegments(d).length) {
                  <div class="flex flex-col sm:flex-row items-center gap-xl py-xs">
                    <div class="relative w-[132px] h-[132px] shrink-0 flex items-center justify-center">
                      <svg class="w-full h-full overflow-visible" viewBox="0 0 120 120" aria-hidden="true">
                        <defs>
                          <mask id="ca-teacher-donut-mask">
                            <circle cx="60" cy="60" r="42" fill="none" stroke="white" stroke-width="14" pathLength="100" transform="rotate(-90 60 60)" class="ca-donut-mask-arc" />
                          </mask>
                        </defs>
                        <circle cx="60" cy="60" r="53" fill="none" stroke="var(--color-outline-strong)" stroke-width="1" stroke-dasharray="1.5 6.5" opacity="0.45" class="ca-donut-orbit" />
                        <circle cx="60" cy="60" r="42" fill="none" stroke="var(--color-outline)" stroke-width="6.5" opacity="0.55" />
                        <g mask="url(#ca-teacher-donut-mask)" transform="rotate(-90 60 60)">
                          @for (seg of teacherProblemSegments(d); track seg.key) {
                            <circle
                              cx="60" cy="60" r="42" fill="none" pathLength="100" stroke-linecap="butt" class="ca-donut-arc"
                              [attr.stroke]="seg.color"
                              [attr.stroke-width]="hoveredTeacherStatus() === seg.key ? 9 : 6.5"
                              [attr.stroke-dasharray]="seg.dash + ' 100'"
                              [attr.stroke-dashoffset]="-seg.offset"
                              [style.opacity]="hoveredTeacherStatus() && hoveredTeacherStatus() !== seg.key ? 0.25 : 1"
                              (mouseenter)="hoveredTeacherStatus.set(seg.key)"
                              (mouseleave)="hoveredTeacherStatus.set(null)"
                            />
                          }
                        </g>
                      </svg>
                      <div class="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none px-3">
                        @if (activeTeacherSegment(d); as active) {
                          <span class="font-title font-semibold text-[24px] leading-none text-on-surface tabular-nums">{{ active.count }}</span>
                          <span class="font-body text-[11px] text-on-surface-muted mt-1 truncate max-w-[74px]">{{ active.pct }}% · {{ active.label }}</span>
                        } @else {
                          <span class="font-title font-semibold text-[26px] leading-none text-on-surface tabular-nums">{{ teacherProblemTotal(d) }}</span>
                          <span class="font-body text-[11px] text-on-surface-muted mt-1">{{ i18n.pick('créés', 'authored') }}</span>
                        }
                      </div>
                    </div>

                    <div class="flex-1 w-full flex flex-col gap-1.5 ca-list-stagger">
                      @for (seg of teacherProblemSegments(d); track seg.key) {
                        <div
                          class="px-3 py-2 rounded-md border transition-colors flex items-center justify-between gap-sm cursor-default"
                          [ngClass]="hoveredTeacherStatus() === seg.key ? 'border-outline-strong bg-surface-subtle' : 'border-transparent hover:bg-surface-subtle/60'"
                          (mouseenter)="hoveredTeacherStatus.set(seg.key)"
                          (mouseleave)="hoveredTeacherStatus.set(null)"
                        >
                          <div class="flex items-center gap-2.5 min-w-0">
                            <span class="w-2.5 h-2.5 rounded-full shrink-0" [style.background-color]="seg.color" aria-hidden="true"></span>
                            <span class="font-body font-medium text-[13.5px] text-on-surface truncate">{{ seg.label }}</span>
                          </div>
                          <div class="flex items-baseline gap-2 shrink-0">
                            <span class="font-title font-semibold text-[14px] text-on-surface tabular-nums">{{ seg.count }}</span>
                            <span class="font-code text-[11.5px] text-on-surface-muted tabular-nums w-9 text-right">{{ seg.pct }}%</span>
                          </div>
                        </div>
                      }
                    </div>
                  </div>
                } @else {
                  <p class="font-body text-body-sm text-on-surface-muted py-lg text-center">{{ i18n.pick('Aucun exercice créé pour le moment.', 'No exercises authored yet.') }}</p>
                }
              </section>

              <!-- Needs Attention -->
              <section caSpotlight aria-labelledby="attention-heading" class="ca-card p-xl flex flex-col gap-md">
                <div class="flex items-center justify-between">
                  <div class="flex flex-col gap-0.5">
                    <span class="font-body text-[11.5px] font-medium text-on-surface-muted">{{ i18n.pick('Actions requises', 'Action items') }}</span>
                    <h2 id="attention-heading" class="font-title font-semibold text-[19px] text-on-surface">{{ i18n.pick('À surveiller', 'Needs attention') }}</h2>
                  </div>
                </div>
                @if (d.needsAttention.changesRequested.length + d.needsAttention.unassignedPublished.length + d.needsAttention.emptyClasses.length === 0) {
                  <div class="flex-1 flex items-center justify-center py-lg">
                    <span class="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-verdict-accepted bg-verdict-accepted-bg text-on-verdict-accepted-bg font-body text-[12.5px] font-medium">
                      {{ i18n.pick('✓ Tout est à jour — aucune action requise.', '✓ Everything looks great — nothing needs attention.') }}
                    </span>
                  </div>
                } @else {
                  <ul class="flex flex-col gap-sm ca-list-stagger">
                    @for (p of d.needsAttention.changesRequested; track p.problemId) {
                      <li class="px-lg py-md rounded border border-verdict-tle bg-verdict-tle-bg/60 flex flex-wrap items-center justify-between gap-sm">
                        <div class="font-body text-body-sm text-on-surface">
                          <span class="font-title font-semibold text-on-surface">{{ p.title }}</span>
                          <span class="text-on-verdict-tle-bg font-medium ml-xs">{{ i18n.pick('· Modifications demandées', '· Changes requested') }}</span>
                          @if (p.reviewComment) {
                            <span class="text-on-surface-muted"> — {{ p.reviewComment }}</span>
                          }
                        </div>
                        <a [routerLink]="['/creator/problems', p.problemId, 'edit']" class="ca-action-btn-primary">
                          <span>{{ i18n.pick('Réviser', 'Revise') }}</span>
                          <span aria-hidden="true">↗</span>
                        </a>
                      </li>
                    }
                    @for (p of d.needsAttention.unassignedPublished; track p.problemId) {
                      <li class="px-lg py-md rounded border border-outline bg-surface-subtle flex flex-wrap items-center justify-between gap-sm">
                        <div class="font-body text-body-sm text-on-surface">
                          <span class="font-title font-semibold text-on-surface">{{ p.title }}</span>
                          <span class="text-on-surface-muted ml-xs">{{ i18n.pick('· Publié, non assigné', '· Published, not yet assigned') }}</span>
                        </div>
                        <a routerLink="/creator/problems" class="ca-action-btn">
                          <span>{{ i18n.pick('Assigner', 'Assign') }}</span>
                          <span aria-hidden="true">↗</span>
                        </a>
                      </li>
                    }
                    @for (c of d.needsAttention.emptyClasses; track c.classId) {
                      <li class="px-lg py-md rounded border border-outline bg-surface-subtle flex flex-wrap items-center justify-between gap-sm">
                        <div class="font-body text-body-sm text-on-surface">
                          <span class="font-title font-semibold text-on-surface">{{ c.name }}</span>
                          <span class="text-on-surface-muted ml-xs">{{ i18n.pick('· Aucun étudiant inscrit', '· No students enrolled yet') }}</span>
                        </div>
                        <a [routerLink]="['/classes', c.classId]" class="ca-action-btn">
                          <span>{{ i18n.pick('Gérer', 'Manage') }}</span>
                          <span aria-hidden="true">↗</span>
                        </a>
                      </li>
                    }
                  </ul>
                }
              </section>
            </div>

            <!-- Classes Overview Table -->
            <section aria-labelledby="classes-heading" class="ca-card overflow-hidden">
              <div class="px-xl py-lg border-b border-outline flex items-center justify-between">
                <h2 id="classes-heading" class="font-section text-section-heading text-on-surface">{{ i18n.pick('Vue d’ensemble des classes', 'Classes Overview') }}</h2>
                <span class="font-code text-code-sm text-on-surface-muted">{{ d.classes.length }} {{ i18n.pick('actives', 'active') }}</span>
              </div>
              @if (d.classes.length === 0) {
                <p class="p-xl font-body text-body-sm text-on-surface-muted">{{ i18n.pick('Créez une classe pour commencer.', 'Create a class to get started.') }}</p>
              } @else {
                <div class="overflow-x-auto">
                  <table class="w-full text-left border-collapse">
                    <thead>
                      <tr class="bg-surface-subtle border-b border-outline">
                        <th class="px-xl py-md font-label text-label-sm text-on-surface-muted uppercase tracking-wider">{{ i18n.pick('Classe', 'Class') }}</th>
                        <th class="px-md py-md font-label text-label-sm text-on-surface-muted uppercase tracking-wider">{{ i18n.pick('Matière', 'Subject') }}</th>
                        <th class="px-md py-md font-label text-label-sm text-on-surface-muted uppercase tracking-wider">{{ i18n.pick('Étudiants', 'Students') }}</th>
                        <th class="px-md py-md font-label text-label-sm text-on-surface-muted uppercase tracking-wider">{{ i18n.pick('Exercices', 'Problems') }}</th>
                        <th class="px-md py-md font-label text-label-sm text-on-surface-muted uppercase tracking-wider">{{ i18n.pick('Soum. 7j', '7d Subs') }}</th>
                        <th class="px-md py-md font-label text-label-sm text-on-surface-muted uppercase tracking-wider">{{ i18n.pick('Acceptation', 'Acceptance') }}</th>
                        <th class="px-md py-md font-label text-label-sm text-on-surface-muted uppercase tracking-wider">{{ i18n.pick('Meilleur étudiant', 'Top student') }}</th>
                        <th class="px-xl py-md font-label text-label-sm text-on-surface-muted uppercase tracking-wider text-right">{{ i18n.pick('Action', 'Action') }}</th>
                      </tr>
                    </thead>
                    <tbody class="divide-y divide-outline/70">
                      @for (c of d.classes; track c.classId) {
                        <tr class="hover:bg-surface-subtle/60 transition-colors">
                          <td class="px-xl py-md font-label text-body-md text-primary">{{ c.name }}</td>
                          <td class="px-md py-md font-body text-body-sm text-on-surface-muted">{{ c.subject }}</td>
                          <td class="px-md py-md font-code text-code-sm text-on-surface tabular-nums">{{ c.students }}</td>
                          <td class="px-md py-md font-code text-code-sm text-on-surface tabular-nums">{{ c.problemsAssigned }}</td>
                          <td class="px-md py-md font-code text-code-sm text-on-surface tabular-nums">{{ c.submissions7d }}</td>
                          <td class="px-md py-md font-code font-semibold text-code-sm text-on-verdict-accepted-bg tabular-nums">
                            {{ c.acceptanceRate == null ? '—' : (c.acceptanceRate | number:'1.0-1') + '%' }}
                          </td>
                          <td class="px-md py-md font-code text-code-sm text-on-surface">{{ c.topStudent || '—' }}</td>
                          <td class="px-xl py-md text-right">
                            <a [routerLink]="['/classes', c.classId]" class="ca-action-btn">
                              <span>{{ i18n.pick('Ouvrir', 'Open') }}</span>
                              <span aria-hidden="true">↗</span>
                            </a>
                          </td>
                        </tr>
                      }
                    </tbody>
                  </table>
                </div>
              }
            </section>

            <div class="grid grid-cols-1 lg:grid-cols-2 gap-xl">
              @if (d.lowestAcceptanceProblems.length) {
                <section class="ca-card p-xl flex flex-col gap-md">
                  <h2 class="font-section text-section-heading text-on-surface">{{ i18n.pick('Acceptation la plus basse (5+ soumissions)', 'Lowest acceptance (5+ submissions)') }}</h2>
                  <ul class="divide-y divide-outline/70">
                    @for (p of d.lowestAcceptanceProblems; track p.problemId) {
                      <li class="py-md flex flex-wrap items-center justify-between gap-md">
                        <div class="flex flex-col gap-0.5">
                          <span class="font-title font-medium text-body-md text-on-surface">{{ p.title }}</span>
                          <span class="font-code text-code-sm text-on-verdict-wa-bg tabular-nums">
                            {{ p.acceptanceRate | number:'1.0-1' }}% ({{ p.submissions }} {{ i18n.pick('soum.', 'subs') }})
                          </span>
                        </div>
                        <a [routerLink]="['/creator/problems', p.problemId, 'edit']" class="ca-action-btn">
                          <span>{{ i18n.pick('Modifier', 'Edit') }}</span>
                          <span aria-hidden="true">↗</span>
                        </a>
                      </li>
                    }
                  </ul>
                </section>
              }

              @if (d.recentSubmissions.length) {
                <section class="ca-card p-xl flex flex-col gap-md">
                  <h2 class="font-section text-section-heading text-on-surface">{{ i18n.pick('Soumissions récentes', 'Recent submissions') }}</h2>
                  <ul class="divide-y divide-outline/70">
                    @for (s of d.recentSubmissions; track s.submittedAt + s.studentUsername) {
                      <li class="py-md flex flex-wrap items-center justify-between gap-sm text-body-sm">
                        <div class="flex flex-col">
                          <span class="font-label text-on-surface">{{ s.problemTitle }}</span>
                          <span class="font-code text-code-sm text-on-surface-muted">{{ s.studentUsername }} · {{ s.language }}</span>
                        </div>
                        <div class="flex items-center gap-sm font-code text-code-sm">
                          <span class="px-2 py-0.5 rounded-full bg-surface-subtle border border-outline">{{ s.verdict || i18n.pick('En attente', 'Pending') }}</span>
                          <span class="text-on-surface-muted tabular-nums">{{ s.passedCount }}/{{ s.totalCount }}</span>
                          <span class="text-on-surface-muted hidden sm:inline">{{ s.submittedAt | date:'short' }}</span>
                        </div>
                      </li>
                    }
                  </ul>
                </section>
              }
            </div>
          }
        }

        @if (adminData(); as a) {
          <section aria-label="Administration statistics" class="grid gap-md sm:grid-cols-2 xl:grid-cols-4 ca-stagger">
            <!-- Pending Review Card -->
            <a routerLink="/admin/problems" caSpotlight class="group ca-card ca-kpi-card p-lg flex flex-col justify-between gap-md">
              <div class="flex items-center justify-between gap-sm">
                <h2 class="font-body text-[13px] font-medium text-on-surface-muted">{{ i18n.pick('En attente', 'Pending review') }}</h2>
                <span class="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-verdict-tle bg-verdict-tle-bg text-on-verdict-tle-bg transition-transform duration-200 group-hover:scale-110 group-hover:-rotate-6" aria-hidden="true">
                  <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                    <circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15 14"/>
                  </svg>
                </span>
              </div>
              <div class="flex items-end justify-between gap-sm">
                <p class="font-title font-semibold text-[36px] leading-none text-on-surface tabular-nums">{{ animPending() }}</p>
                @if (a.stats.pendingReviews > 0) {
                  <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border border-verdict-tle bg-verdict-tle-bg text-on-verdict-tle-bg font-body text-[11.5px] font-medium tabular-nums">
                    {{ i18n.pick('Attente', 'Wait') }} {{ a.stats.oldestWaitingMinutes }}m
                  </span>
                } @else {
                  <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border border-verdict-accepted bg-verdict-accepted-bg text-on-verdict-accepted-bg font-body text-[11.5px] font-medium">
                    {{ i18n.pick('✓ À jour', '✓ Clear') }}
                  </span>
                }
              </div>
            </a>

            <!-- Users & Banned Card with Active Ratio Micro-Gauge -->
            <a routerLink="/admin/users" caSpotlight class="group ca-card ca-kpi-card p-lg flex flex-col justify-between gap-md">
              <div class="flex items-center justify-between gap-sm">
                <h2 class="font-body text-[13px] font-medium text-on-surface-muted">{{ i18n.pick('Utilisateurs', 'Users') }}</h2>
                <span class="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-outline bg-surface-subtle text-on-surface group-hover:bg-primary group-hover:text-on-primary group-hover:border-primary transition-all duration-200 group-hover:scale-110" aria-hidden="true">
                  <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/>
                    <path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>
                  </svg>
                </span>
              </div>
              <div class="flex flex-col gap-2.5">
                <div class="flex items-end justify-between gap-sm">
                  <p class="font-title font-semibold text-[36px] leading-none text-on-surface tabular-nums">{{ animUsers() }}</p>
                  <span
                    class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border font-body text-[11.5px] font-medium tabular-nums"
                    [ngClass]="a.stats.bannedUsers > 0
                      ? 'border-verdict-wa bg-verdict-wa-bg text-on-verdict-wa-bg'
                      : 'border-outline bg-surface-subtle text-on-surface-muted'"
                  >
                    {{ a.stats.bannedUsers }} {{ i18n.pick('banni(s)', 'banned') }}
                  </span>
                </div>
                <div class="w-full h-[3px] rounded-full bg-outline/50 overflow-hidden" [title]="activeRatio(a.stats.users - a.stats.bannedUsers, a.stats.users) + '% ' + i18n.pick('actifs', 'active')">
                  <div
                    class="h-full rounded-full bg-on-surface/80 ca-bar-grow"
                    [style.width.%]="activeRatio(a.stats.users - a.stats.bannedUsers, a.stats.users)"
                  ></div>
                </div>
              </div>
            </a>

            <!-- Active & Archived Classes Card with Active Ratio Micro-Gauge -->
            <a routerLink="/admin/classes" caSpotlight class="group ca-card ca-kpi-card p-lg flex flex-col justify-between gap-md">
              <div class="flex items-center justify-between gap-sm">
                <h2 class="font-body text-[13px] font-medium text-on-surface-muted">{{ i18n.pick('Classes actives', 'Active classes') }}</h2>
                <span class="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-verdict-accepted bg-verdict-accepted-bg text-on-verdict-accepted-bg transition-transform duration-200 group-hover:scale-110" aria-hidden="true">
                  <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/>
                  </svg>
                </span>
              </div>
              <div class="flex flex-col gap-2.5">
                <div class="flex items-end justify-between gap-sm">
                  <p class="font-title font-semibold text-[36px] leading-none text-on-surface tabular-nums">{{ animClasses() }}</p>
                  <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border border-outline bg-surface-subtle text-on-surface-muted font-body text-[11.5px] font-medium tabular-nums">
                    {{ a.stats.archivedClasses }} {{ i18n.pick('archivée(s)', 'archived') }}
                  </span>
                </div>
                <div class="w-full h-[3px] rounded-full bg-outline/50 overflow-hidden" [title]="activeRatio(a.stats.activeClasses, a.stats.activeClasses + a.stats.archivedClasses) + '% ' + i18n.pick('actives', 'active')">
                  <div
                    class="h-full rounded-full bg-emerald-500/80 ca-bar-grow"
                    [style.width.%]="activeRatio(a.stats.activeClasses, a.stats.activeClasses + a.stats.archivedClasses)"
                  ></div>
                </div>
              </div>
            </a>

            <!-- Submissions (24h) Card with Animated ECG Sparkline -->
            <article caSpotlight class="group ca-card ca-kpi-card p-lg flex flex-col justify-between gap-md">
              <div class="flex items-center justify-between gap-sm">
                <h2 class="font-body text-[13px] font-medium text-on-surface-muted">{{ i18n.pick('Soumissions (24h)', 'Submissions (24h)') }}</h2>
                <span class="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-outline bg-surface-subtle text-on-surface group-hover:bg-primary group-hover:text-on-primary group-hover:border-primary transition-all duration-200 group-hover:scale-110" aria-hidden="true">
                  <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                    <polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>
                  </svg>
                </span>
              </div>
              <div class="flex items-end justify-between gap-sm">
                <p class="font-title font-semibold text-[36px] leading-none text-on-surface tabular-nums">{{ animSubs24h() }}</p>
                <svg class="w-20 h-7 shrink-0 text-on-surface" viewBox="0 0 88 26" fill="none" aria-hidden="true">
                  <path d="M2 15 H22 L28 15 L33 5 L39 22 L45 10 L50 15 H86" stroke="var(--color-outline-strong)" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round" opacity="0.55" />
                  <path d="M2 15 H22 L28 15 L33 5 L39 22 L45 10 L50 15 H86" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" class="ca-ecg-trace" />
                </svg>
              </div>
            </article>
          </section>

          <!-- Animated SVG Donut Analytics Row (Light, Balanced, Interactive) -->
          <div class="grid grid-cols-1 lg:grid-cols-2 gap-xl ca-stagger">
            <!-- Left Donut Card: Accounts by Role -->
            <section caSpotlight class="ca-card p-xl flex flex-col gap-lg">
              <div class="flex items-center justify-between gap-sm">
                <div class="flex flex-col gap-0.5">
                  <span class="font-body text-[11.5px] font-medium text-on-surface-muted">{{ i18n.pick('Répartition annuaire', 'Directory split') }}</span>
                  <h2 class="font-title font-semibold text-[19px] text-on-surface">{{ i18n.pick('Comptes par rôle', 'Accounts by role') }}</h2>
                </div>
                <a routerLink="/admin/users" class="ca-action-btn">
                  <span>{{ i18n.pick('Annuaire', 'Directory') }}</span>
                  <span aria-hidden="true">↗</span>
                </a>
              </div>

              @if (roleDonutSegments(a).length) {
                <div class="flex flex-col sm:flex-row items-center gap-xl py-xs">
                  <!-- Interactive Animated SVG Donut Ring -->
                  <div class="relative w-[136px] h-[136px] shrink-0 flex items-center justify-center">
                    <svg class="w-full h-full overflow-visible" viewBox="0 0 120 120" aria-hidden="true">
                      <defs>
                        <mask id="ca-role-donut-mask">
                          <circle
                            cx="60" cy="60" r="42"
                            fill="none"
                            stroke="white"
                            stroke-width="14"
                            pathLength="100"
                            transform="rotate(-90 60 60)"
                            class="ca-donut-mask-arc"
                          />
                        </mask>
                      </defs>

                      <!-- Slow orbital outer tick hairline -->
                      <circle
                        cx="60" cy="60" r="53"
                        fill="none"
                        stroke="var(--color-outline-strong)"
                        stroke-width="1"
                        stroke-dasharray="1.5 6.5"
                        opacity="0.45"
                        class="ca-donut-orbit"
                      />

                      <!-- Subtle base track -->
                      <circle cx="60" cy="60" r="42" fill="none" stroke="var(--color-outline)" stroke-width="6.5" opacity="0.55" />

                      <!-- Animated slices -->
                      <g mask="url(#ca-role-donut-mask)" transform="rotate(-90 60 60)">
                        @for (seg of roleDonutSegments(a); track seg.key) {
                          <circle
                            cx="60" cy="60" r="42"
                            fill="none"
                            pathLength="100"
                            stroke-linecap="butt"
                            class="ca-donut-arc"
                            [attr.stroke]="seg.color"
                            [attr.stroke-width]="hoveredRole() === seg.key ? 9 : 6.5"
                            [attr.stroke-dasharray]="seg.dash + ' 100'"
                            [attr.stroke-dashoffset]="-seg.offset"
                            [style.opacity]="hoveredRole() && hoveredRole() !== seg.key ? 0.25 : 1"
                            (mouseenter)="hoveredRole.set(seg.key)"
                            (mouseleave)="hoveredRole.set(null)"
                          />
                        }
                      </g>
                    </svg>

                    <!-- Dynamic Center Readout -->
                    <div class="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none px-3">
                      @if (activeRoleSegment(a); as active) {
                        <span class="font-title font-semibold text-[24px] leading-none text-on-surface tabular-nums">{{ active.count }}</span>
                        <span class="font-body text-[11px] text-on-surface-muted mt-1 truncate max-w-[74px]">{{ active.pct }}% · {{ active.label }}</span>
                      } @else {
                        <span class="font-title font-semibold text-[26px] leading-none text-on-surface tabular-nums">{{ animUsers() }}</span>
                        <span class="font-body text-[11px] text-on-surface-muted mt-1">{{ i18n.pick('comptes', 'accounts') }}</span>
                      }
                    </div>
                  </div>

                  <!-- Clean Interactive Legend -->
                  <div class="flex-1 w-full flex flex-col gap-1.5 ca-list-stagger">
                    @for (seg of roleDonutSegments(a); track seg.key) {
                      <div
                        class="px-3 py-2 rounded-md border transition-colors flex items-center justify-between gap-sm cursor-default"
                        [ngClass]="hoveredRole() === seg.key
                          ? 'border-outline-strong bg-surface-subtle'
                          : 'border-transparent hover:bg-surface-subtle/60'"
                        (mouseenter)="hoveredRole.set(seg.key)"
                        (mouseleave)="hoveredRole.set(null)"
                      >
                        <div class="flex items-center gap-2.5 min-w-0">
                          <span class="w-2.5 h-2.5 rounded-full shrink-0" [style.background-color]="seg.color" aria-hidden="true"></span>
                          <app-role-icon [role]="seg.key" size="xs" [framed]="false" />
                          <span class="font-body font-medium text-[13.5px] text-on-surface truncate">{{ seg.label }}</span>
                          @if (seg.banned > 0) {
                            <span class="px-1.5 py-0.5 rounded-full border border-verdict-wa bg-verdict-wa-bg text-on-verdict-wa-bg font-body text-[10.5px]">
                              {{ seg.banned }} {{ i18n.pick('banni(s)', 'banned') }}
                            </span>
                          }
                        </div>
                        <div class="flex items-baseline gap-2 shrink-0">
                          <span class="font-title font-semibold text-[14px] text-on-surface tabular-nums">{{ seg.count }}</span>
                          <span class="font-code text-[11.5px] text-on-surface-muted tabular-nums w-9 text-right">{{ seg.pct }}%</span>
                        </div>
                      </div>
                    }
                  </div>
                </div>
              }
            </section>

            <!-- Right Donut Card: Verdict Breakdown (24h) -->
            <section caSpotlight class="ca-card p-xl flex flex-col gap-lg">
              <div class="flex items-center justify-between gap-sm">
                <div class="flex flex-col gap-0.5">
                  <span class="font-body text-[11.5px] font-medium text-on-surface-muted">{{ i18n.pick('Dernières 24 heures', 'Last 24 hours') }}</span>
                  <h2 class="font-title font-semibold text-[19px] text-on-surface">{{ i18n.pick('Répartition des verdicts', 'Verdict breakdown') }}</h2>
                </div>
                <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-outline bg-surface-subtle font-code text-[11.5px] text-on-surface-muted tabular-nums">
                  {{ a.stats.submissions24h }} {{ i18n.pick('au total', 'total') }}
                </span>
              </div>

              @if (verdictDonutSegments(a).length) {
                <div class="flex flex-col sm:flex-row items-center gap-xl py-xs">
                  <!-- Interactive Animated SVG Donut Ring -->
                  <div class="relative w-[136px] h-[136px] shrink-0 flex items-center justify-center">
                    <svg class="w-full h-full overflow-visible" viewBox="0 0 120 120" aria-hidden="true">
                      <defs>
                        <mask id="ca-verdict-donut-mask">
                          <circle
                            cx="60" cy="60" r="42"
                            fill="none"
                            stroke="white"
                            stroke-width="14"
                            pathLength="100"
                            transform="rotate(-90 60 60)"
                            class="ca-donut-mask-arc"
                          />
                        </mask>
                      </defs>

                      <circle
                        cx="60" cy="60" r="53"
                        fill="none"
                        stroke="var(--color-outline-strong)"
                        stroke-width="1"
                        stroke-dasharray="1.5 6.5"
                        opacity="0.45"
                        class="ca-donut-orbit"
                      />

                      <circle cx="60" cy="60" r="42" fill="none" stroke="var(--color-outline)" stroke-width="6.5" opacity="0.55" />

                      <g mask="url(#ca-verdict-donut-mask)" transform="rotate(-90 60 60)">
                        @for (seg of verdictDonutSegments(a); track seg.key) {
                          <circle
                            cx="60" cy="60" r="42"
                            fill="none"
                            pathLength="100"
                            stroke-linecap="butt"
                            class="ca-donut-arc"
                            [attr.stroke]="seg.color"
                            [attr.stroke-width]="hoveredVerdict() === seg.key ? 9 : 6.5"
                            [attr.stroke-dasharray]="seg.dash + ' 100'"
                            [attr.stroke-dashoffset]="-seg.offset"
                            [style.opacity]="hoveredVerdict() && hoveredVerdict() !== seg.key ? 0.25 : 1"
                            (mouseenter)="hoveredVerdict.set(seg.key)"
                            (mouseleave)="hoveredVerdict.set(null)"
                          />
                        }
                      </g>
                    </svg>

                    <!-- Dynamic Center Readout -->
                    <div class="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none px-3">
                      @if (activeVerdictSegment(a); as active) {
                        <span class="font-title font-semibold text-[24px] leading-none text-on-surface tabular-nums">{{ active.count }}</span>
                        <span class="font-code text-[11px] text-on-surface-muted mt-1">{{ active.pct }}% · {{ active.key }}</span>
                      } @else {
                        <span class="font-title font-semibold text-[26px] leading-none text-on-surface tabular-nums">{{ animSubs24h() }}</span>
                        <span class="font-body text-[11px] text-on-surface-muted mt-1">{{ i18n.pick('évaluées', 'evaluated') }}</span>
                      }
                    </div>
                  </div>

                  <!-- Clean Interactive Verdict Legend -->
                  <div class="flex-1 w-full flex flex-col gap-1.5 ca-list-stagger">
                    @for (seg of verdictDonutSegments(a); track seg.key) {
                      <div
                        class="px-3 py-2 rounded-md border transition-colors flex items-center justify-between gap-sm cursor-default"
                        [ngClass]="hoveredVerdict() === seg.key
                          ? 'border-outline-strong bg-surface-subtle'
                          : 'border-transparent hover:bg-surface-subtle/60'"
                        (mouseenter)="hoveredVerdict.set(seg.key)"
                        (mouseleave)="hoveredVerdict.set(null)"
                      >
                        <div class="flex items-center gap-2.5 min-w-0">
                          <span class="w-2.5 h-2.5 rounded-full shrink-0" [style.background-color]="seg.color" aria-hidden="true"></span>
                          <span class="font-code text-[12px] font-semibold text-on-surface">{{ seg.key }}</span>
                          <span class="font-body text-[13px] text-on-surface-muted truncate">{{ seg.label }}</span>
                        </div>
                        <div class="flex items-baseline gap-2 shrink-0">
                          <span class="font-title font-semibold text-[14px] text-on-surface tabular-nums">{{ seg.count }}</span>
                          <span class="font-code text-[11.5px] text-on-surface-muted tabular-nums w-9 text-right">{{ seg.pct }}%</span>
                        </div>
                      </div>
                    }
                  </div>
                </div>
              } @else {
                <div class="flex-1 flex flex-col items-center justify-center py-lg text-center gap-2">
                  <div class="w-24 h-24 rounded-full border-[5px] border-outline/60 flex flex-col items-center justify-center">
                    <span class="font-title font-semibold text-[22px] leading-none text-on-surface-muted">0</span>
                    <span class="font-body text-[10.5px] text-on-surface-muted mt-0.5">{{ i18n.pick('exéc.', 'runs') }}</span>
                  </div>
                  <span class="font-body text-body-sm text-on-surface-muted">{{ i18n.pick('Aucune soumission évaluée ces dernières 24 heures.', 'No submissions evaluated in the past 24 hours.') }}</span>
                </div>
              }
            </section>
          </div>

          <div class="grid grid-cols-1 lg:grid-cols-2 gap-xl ca-stagger">
            @if (a.classesNeedingAttention.length) {
              <section class="ca-card p-xl flex flex-col gap-md">
                <div class="flex items-center justify-between gap-sm pb-sm border-b border-outline">
                  <div class="flex items-center gap-2">
                    <span class="w-2 h-2 rounded-full bg-amber-500 ca-breathe-dot" aria-hidden="true"></span>
                    <h2 class="font-title font-semibold text-[19px] text-on-surface">{{ i18n.pick('Classes à surveiller', 'Classes needing attention') }}</h2>
                  </div>
                  <span class="font-code text-[11.5px] text-on-surface-muted tabular-nums">{{ a.classesNeedingAttention.length }}</span>
                </div>
                <ul class="divide-y divide-outline/70 ca-list-stagger">
                  @for (c of a.classesNeedingAttention; track c.classId) {
                    <li class="py-md flex flex-wrap items-center justify-between gap-sm text-body-sm">
                      <div class="flex flex-col gap-0.5">
                        <span class="font-title font-medium text-on-surface">{{ c.name }}</span>
                        <span class="font-body text-[12px] text-on-surface-muted">
                          {{ c.teacherUsername }}@if (c.noStudents) { {{ i18n.pick('· aucun étudiant', '· no students') }} }@if (c.noProblems) { {{ i18n.pick('· aucun exercice', '· no problems') }} }@if (c.inactiveTeacher) { {{ i18n.pick('· enseignant inactif', '· inactive teacher') }} }
                        </span>
                      </div>
                      <a [routerLink]="['/classes', c.classId]" class="ca-action-btn">
                        <span>{{ i18n.pick('Gérer', 'Manage') }}</span>
                        <span aria-hidden="true">↗</span>
                      </a>
                    </li>
                  }
                </ul>
              </section>
            }

            @if (a.newestRegistrations.length) {
              <section
                class="ca-card p-xl flex flex-col gap-md"
                [class.lg:col-span-2]="a.classesNeedingAttention.length === 0"
              >
                <div class="flex items-center justify-between gap-sm pb-sm border-b border-outline">
                  <div class="flex flex-col gap-0.5">
                    <span class="font-code text-[10.5px] uppercase tracking-[0.14em] text-on-surface-muted">{{ i18n.pick('Activité récente', 'Recent Activity') }}</span>
                    <h2 class="font-title font-semibold text-[19px] text-on-surface">{{ i18n.pick('Dernières inscriptions', 'Newest registrations') }}</h2>
                  </div>
                  <a routerLink="/admin/users" class="ca-action-btn">
                    <span>{{ i18n.pick('Tous les utilisateurs', 'All users') }}</span>
                    <span aria-hidden="true">↗</span>
                  </a>
                </div>
                <div
                  class="grid gap-sm ca-list-stagger"
                  [ngClass]="a.classesNeedingAttention.length === 0 ? 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3' : 'grid-cols-1'"
                >
                  @for (u of a.newestRegistrations; track u.userId) {
                    <div class="px-md py-3 rounded-md border border-outline bg-surface-subtle/50 hover:border-outline-strong transition-colors flex items-center justify-between gap-sm">
                      <div class="flex items-center gap-2.5 min-w-0">
                        <app-role-icon [role]="u.role" size="sm" />
                        <div class="flex flex-col min-w-0">
                          <span class="font-title font-medium text-[14px] text-on-surface truncate">{{ u.username }}</span>
                          <span class="font-body text-[11.5px] text-on-surface-muted">{{ roleSingularName(u.role) }} · {{ u.createdAt | date:'mediumDate' }}</span>
                        </div>
                      </div>
                      <span
                        class="px-2 py-0.5 rounded-full border font-body text-[11px] font-medium shrink-0"
                        [ngClass]="u.active ? 'border-verdict-accepted bg-verdict-accepted-bg text-on-verdict-accepted-bg' : 'border-verdict-wa bg-verdict-wa-bg text-on-verdict-wa-bg'"
                      >
                        {{ u.active ? i18n.pick('Actif', 'Active') : i18n.pick('Banni', 'Banned') }}
                      </span>
                    </div>
                  }
                </div>
              </section>
            }
          </div>
        }
      }
    </main>
    </div>
  `
})
export class DashboardComponent implements OnInit, OnDestroy {
  readonly auth = inject(AuthService);
  readonly i18n = inject(I18nService);
  private readonly api = inject(ApiService);
  data = signal<TeacherDashboard | null>(null);
  adminData = signal<AdminDashboard | null>(null);
  loading = signal(true);
  error = signal('');

  animPending = signal(0);
  animUsers = signal(0);
  animClasses = signal(0);
  animSubs24h = signal(0);
  animTClasses = signal(0);
  animTStudents = signal(0);
  animTPublished = signal(0);
  hoveredRole = signal<string | null>(null);
  hoveredVerdict = signal<string | null>(null);
  hoveredTeacherStatus = signal<string | null>(null);
  private rafId?: number;

  ngOnInit() {
    if (this.auth.role() === 'ADMIN') {
      this.api.getAdminDashboard().subscribe({
        next: (d) => {
          this.adminData.set(d);
          this.loading.set(false);
          this.animateAdminCounters(d);
        },
        error: () => {
          this.error.set(this.i18n.pick('Impossible de charger les données du tableau de bord.', 'Unable to load dashboard data.'));
          this.loading.set(false);
        }
      });
    } else {
      this.api.getTeacherDashboard().subscribe({
        next: (d) => {
          this.data.set(d);
          this.loading.set(false);
          this.animateTeacherCounters(d);
        },
        error: () => {
          this.error.set(this.i18n.pick('Impossible de charger les données du tableau de bord.', 'Unable to load dashboard data.'));
          this.loading.set(false);
        }
      });
    }
  }

  ngOnDestroy() {
    if (this.rafId) cancelAnimationFrame(this.rafId);
  }

  activeRatio(active: number, total: number): number {
    if (!total || total <= 0) return 100;
    return Math.max(0, Math.min(100, Math.round((active * 100) / total)));
  }

  teacherProblemTotal(d: TeacherDashboard): number {
    return d.stats.publishedProblems + d.stats.pendingProblems + d.stats.draftProblems + d.stats.changesRequestedProblems;
  }

  teacherProblemSegments(d: TeacherDashboard): { key: string; label: string; count: number; pct: number; dash: number; offset: number; color: string }[] {
    const raw = [
      { key: 'PUBLISHED', label: this.i18n.pick('Publiés', 'Published'), count: d.stats.publishedProblems, color: '#22C55E' },
      { key: 'PENDING', label: this.i18n.pick('En validation', 'Pending review'), count: d.stats.pendingProblems, color: '#F59E0B' },
      { key: 'DRAFT', label: this.i18n.pick('Brouillons', 'Drafts'), count: d.stats.draftProblems, color: 'var(--donut-role-teacher)' },
      { key: 'CHANGES', label: this.i18n.pick('À corriger', 'Needs changes'), count: d.stats.changesRequestedProblems, color: '#E11D48' }
    ].filter((i) => i.count > 0);
    const total = raw.reduce((s, i) => s + i.count, 0);
    if (!total) return [];
    const gap = raw.length > 1 ? 1.4 : 0;
    let offset = 0;
    return raw.map((item) => {
      const rawPct = (item.count / total) * 100;
      const dash = raw.length === 1 ? 100 : Math.max(1.5, rawPct - gap);
      const seg = { ...item, pct: Math.round(rawPct), dash, offset };
      offset += rawPct;
      return seg;
    });
  }

  activeTeacherSegment(d: TeacherDashboard) {
    const key = this.hoveredTeacherStatus();
    if (!key) return null;
    return this.teacherProblemSegments(d).find((s) => s.key === key) ?? null;
  }

  private animateTeacherCounters(d: TeacherDashboard) {
    const start = performance.now();
    const duration = 680;
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - p, 4);
      this.animTClasses.set(Math.round(d.stats.classes * eased));
      this.animTStudents.set(Math.round(d.stats.students * eased));
      this.animTPublished.set(Math.round(d.stats.publishedProblems * eased));
      if (p < 1) {
        this.rafId = requestAnimationFrame(tick);
      }
    };
    this.rafId = requestAnimationFrame(tick);
  }

  roleDisplayName(role: string): string {
    switch (role.toUpperCase()) {
      case 'ADMIN': return this.i18n.pick('Admins', 'Admins');
      case 'TEACHER': return this.i18n.pick('Enseignants', 'Teachers');
      case 'STUDENT': return this.i18n.pick('Étudiants', 'Students');
      default: return role;
    }
  }

  roleSingularName(role: string): string {
    switch (role.toUpperCase()) {
      case 'ADMIN': return this.i18n.pick('Admin', 'Admin');
      case 'TEACHER': return this.i18n.pick('Enseignant', 'Teacher');
      case 'STUDENT': return this.i18n.pick('Étudiant', 'Student');
      default: return role;
    }
  }

  rolePercent(count: number, total: number): number {
    if (!total || total <= 0) return 0;
    return Math.round((count * 100) / total);
  }

  verdictPercent(count: number, all: readonly { count: number }[]): number {
    const total = all.reduce((sum, item) => sum + item.count, 0);
    if (!total) return 0;
    return Math.round((count * 100) / total);
  }

  roleDonutSegments(a: AdminDashboard): { key: string; label: string; count: number; banned: number; pct: number; dash: number; offset: number; color: string }[] {
    const items = [...a.usersByRole]
      .filter((r) => r.count > 0)
      .sort((x, y) => y.count - x.count);
    const total = items.reduce((s, r) => s + r.count, 0);
    if (!total) return [];
    const gap = items.length > 1 ? 1.4 : 0;
    let offset = 0;
    return items.map((r) => {
      const rawPct = (r.count / total) * 100;
      const dash = items.length === 1 ? 100 : Math.max(1.5, rawPct - gap);
      const seg = {
        key: r.role,
        label: this.roleDisplayName(r.role),
        count: r.count,
        banned: r.banned,
        pct: Math.round(rawPct),
        dash,
        offset,
        color: this.roleStrokeColor(r.role)
      };
      offset += rawPct;
      return seg;
    });
  }

  activeRoleSegment(a: AdminDashboard) {
    const key = this.hoveredRole();
    if (!key) return null;
    return this.roleDonutSegments(a).find((s) => s.key === key) ?? null;
  }

  verdictDonutSegments(a: AdminDashboard): { key: string; label: string; count: number; pct: number; dash: number; offset: number; color: string }[] {
    const items = [...a.verdictCounts24h]
      .filter((v) => v.count > 0)
      .sort((x, y) => y.count - x.count);
    const total = items.reduce((s, v) => s + v.count, 0);
    if (!total) return [];
    const gap = items.length > 1 ? 1.4 : 0;
    let offset = 0;
    return items.map((v) => {
      const rawPct = (v.count / total) * 100;
      const dash = items.length === 1 ? 100 : Math.max(1.5, rawPct - gap);
      const seg = {
        key: v.verdict,
        label: this.verdictName(v.verdict),
        count: v.count,
        pct: Math.round(rawPct),
        dash,
        offset,
        color: this.verdictStrokeColor(v.verdict)
      };
      offset += rawPct;
      return seg;
    });
  }

  activeVerdictSegment(a: AdminDashboard) {
    const key = this.hoveredVerdict();
    if (!key) return null;
    return this.verdictDonutSegments(a).find((s) => s.key === key) ?? null;
  }

  private roleStrokeColor(role: string): string {
    switch (role.toUpperCase()) {
      case 'STUDENT': return 'var(--donut-role-student)';
      case 'TEACHER': return 'var(--donut-role-teacher)';
      case 'ADMIN': return 'var(--donut-role-admin)';
      default: return 'var(--donut-role-teacher)';
    }
  }

  private verdictStrokeColor(code: string): string {
    switch (code) {
      case 'AC': return '#22C55E';
      case 'WA': return '#E11D48';
      case 'TLE': return '#F59E0B';
      case 'CE': return '#F97316';
      case 'RE': return '#FB7185';
      case 'MLE': return '#D97706';
      default: return 'var(--donut-role-teacher)';
    }
  }

  verdictName(code: string): string {
    switch (code) {
      case 'AC': return this.i18n.pick('Accepté', 'Accepted');
      case 'WA': return this.i18n.pick('Mauvaise réponse', 'Wrong answer');
      case 'TLE': return this.i18n.pick('Temps dépassé', 'Time limit');
      case 'CE': return this.i18n.pick('Erreur de compilation', 'Compile error');
      case 'RE': return this.i18n.pick('Erreur d’exécution', 'Runtime error');
      case 'MLE': return this.i18n.pick('Mémoire dépassée', 'Memory limit');
      default: return code;
    }
  }

  verdictDotClass(code: string): string {
    switch (code) {
      case 'AC': return 'bg-emerald-500';
      case 'WA': return 'bg-rose-500';
      case 'TLE': return 'bg-amber-500';
      default: return 'bg-on-surface-muted';
    }
  }

  verdictBarClass(code: string): string {
    switch (code) {
      case 'AC': return 'bg-emerald-500/80';
      case 'WA': return 'bg-rose-500/80';
      case 'TLE': return 'bg-amber-500/80';
      default: return 'bg-on-surface';
    }
  }

  private animateAdminCounters(d: AdminDashboard) {
    const start = performance.now();
    const duration = 680;
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - p, 4);
      this.animPending.set(Math.round(d.stats.pendingReviews * eased));
      this.animUsers.set(Math.round(d.stats.users * eased));
      this.animClasses.set(Math.round(d.stats.activeClasses * eased));
      this.animSubs24h.set(Math.round(d.stats.submissions24h * eased));
      if (p < 1) {
        this.rafId = requestAnimationFrame(tick);
      }
    };
    this.rafId = requestAnimationFrame(tick);
  }
}
