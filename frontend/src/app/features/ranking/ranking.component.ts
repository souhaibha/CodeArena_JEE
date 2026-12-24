import { Component, OnInit, inject } from '@angular/core';
import { CommonModule, Location } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { RankingResponse, ClassDto } from '../../core/models';
import { AuthService } from '../../core/auth.service';
import { I18nService } from '../../core/i18n.service';
import { RoleIconComponent } from '../../shared/role-icon.component';
import { SpotlightCardDirective } from '../../shared/spotlight-card.directive';

@Component({
  selector: 'app-ranking',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, RoleIconComponent, SpotlightCardDirective],
  template: `
    <div class="relative w-full">
      <div class="pointer-events-none absolute inset-x-0 top-0 h-48 ca-swiss-grid opacity-25 [mask-image:radial-gradient(ellipse_75%_90%_at_50%_0%,#000_20%,transparent_100%)]" aria-hidden="true"></div>
    <main class="relative z-10 w-full max-w-[1360px] mx-auto px-page-x py-xl flex flex-col gap-xl min-h-[calc(100vh-7rem)] ca-animate-in">
      <!-- Editorial Header + Class Picker + Sweeping Beam -->
      <header class="relative flex flex-wrap items-end justify-between gap-lg pb-lg border-b border-outline">
        <div class="flex flex-col gap-xs">
          <div class="inline-flex items-center gap-2 w-fit px-3 py-1 rounded-full border border-outline bg-surface font-body text-[12px] font-medium text-on-surface-muted">
            <app-role-icon role="STUDENT" size="xs" [framed]="false" />
            <span>{{ i18n.pick('Étudiant · Classement', 'Student · Standings') }}</span>
          </div>
          <h1 class="font-title font-semibold text-[32px] sm:text-[38px] leading-[1.08] tracking-[-0.035em] text-on-surface">
            <span class="ca-mask">
              <span class="ca-mask-line ca-mask-delay-1">
                {{ i18n.pick('Classement de', 'Class') }} <span class="font-editorial font-normal text-[38px] sm:text-[44px]">{{ i18n.pick('la Classe.', 'Leaderboard.') }}</span>
              </span>
            </span>
          </h1>
          <p class="font-body text-body-sm text-on-surface-muted">
            {{ i18n.pick('Barème : Facile 1 · Moyen 2 · Difficile 3, attribué une fois par exercice dès la première soumission acceptée.', 'Points: Easy 1 · Medium 2 · Hard 3, awarded once per problem on first Accepted submission.') }}
          </p>
        </div>

        @if (student && classes.length > 0) {
          <label for="ranking-class" class="flex flex-col gap-xs min-w-[260px]">
            <span class="font-label text-label-sm text-on-surface-muted">{{ i18n.pick('Choisir une classe', 'Select class') }}</span>
            <select id="ranking-class" [(ngModel)]="selectedClassId" (ngModelChange)="selectClass($event)" class="min-h-10 rounded border border-outline bg-surface px-md text-body-sm text-on-surface shadow-sm focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none">
              @for (item of classes; track item.id) { <option [ngValue]="item.id">{{item.name}} · {{item.subjectName}}</option> }
            </select>
          </label>
        }

      </header>

      @if (student && !classLoading && classes.length===0) {
        <section class="ca-card p-2xl flex flex-col items-center text-center gap-md">
          <p class="font-body text-body-md text-on-surface-muted">{{ i18n.pick('Rejoignez une classe pour débloquer votre classement.', 'Join a class to unlock your class ranking.') }}</p>
          <a routerLink="/join" class="inline-flex items-center px-xl py-sm rounded ca-btn-primary font-label text-label-md">{{ i18n.pick('Rejoindre une classe', 'Join a class') }}</a>
        </section>
      }

      @if (loading) {
        <div aria-busy="true" class="flex flex-col gap-xl">
          <span class="sr-only">Loading ranking...</span>
          <div class="h-28 ca-card p-xl flex items-center justify-between gap-lg">
            <span class="h-6 w-40 rounded ca-skeleton" aria-hidden="true"></span>
            <span class="h-6 w-48 rounded ca-skeleton" aria-hidden="true"></span>
          </div>
          <section aria-label="Leaderboard loading" class="flex flex-col gap-md">
            <h2 class="font-section text-section-heading text-on-surface">Leaderboard</h2>
            <div class="w-full overflow-x-auto ca-card overflow-hidden">
              <table class="w-full text-left border-collapse">
                <thead>
                  <tr class="bg-surface-subtle border-b border-outline">
                    <th scope="col" class="px-lg py-md">Rank</th>
                    <th scope="col" class="px-lg py-md">Username</th>
                    <th scope="col" class="px-lg py-md">Points</th>
                    <th scope="col" class="px-lg py-md">Problems solved</th>
                    <th scope="col" class="px-lg py-md hidden sm:table-cell">Last accepted</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-outline">
                  @for (row of skeletonRows; track row) {
                    <tr class="h-12">
                      @for (cell of skeletonCells; track cell) {
                        <td [ngClass]="cell === 4 ? 'hidden sm:table-cell' : ''" class="px-lg py-md">
                          <span class="block h-4 rounded ca-skeleton" [class.w-24]="cell === 1" [class.w-12]="cell !== 1"></span>
                        </td>
                      }
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          </section>
        </div>
      } @else {
        @if (errorMessage) {
          <div role="alert" class="min-h-40 rounded-md border border-verdict-wa bg-verdict-wa-bg px-lg py-md flex items-center font-body text-body-sm text-on-verdict-wa-bg">
            {{ errorMessage }}
          </div>
        } @else if (ranking) {
          @let data = ranking;
        @if (data.myRank !== null) {
          <section caSpotlight aria-label="Your rank" class="ca-rank-card p-xl sm:p-2xl flex flex-wrap items-center justify-between gap-xl ca-animate-scale">
            <div class="flex flex-col gap-xs">
              <span class="font-code text-[11px] font-semibold uppercase tracking-wider opacity-70">{{ i18n.pick('Votre position', 'Your Standing') }}</span>
              <span class="font-title font-semibold text-[30px] leading-[36px] tabular-nums">
                {{ i18n.pick('Rang', 'Rank') }} #{{ data.myRank }} <span class="text-[18px] font-normal opacity-70">{{ i18n.pick('sur', 'of') }} {{ data.totalUsers }}</span>
              </span>
            </div>
            <div class="flex flex-wrap items-center gap-2xl">
              <div class="flex flex-col gap-0.5">
                <span class="font-label text-label-sm opacity-70">{{ i18n.pick('Total points', 'Total Points') }}</span>
                <span class="font-code font-semibold text-[22px] tabular-nums">{{ data.myPoints }} {{ data.myPoints === 1 ? 'pt' : 'pts' }}</span>
              </div>
              <div class="flex flex-col gap-0.5">
                <span class="font-label text-label-sm opacity-70">{{ i18n.pick('Exercices résolus', 'Problems Solved') }}</span>
                <span class="font-code font-semibold text-[22px] tabular-nums">{{ data.mySolvedCount }}</span>
              </div>
            </div>
          </section>
        }

        <section aria-labelledby="leaderboard-heading" class="flex flex-col gap-md">
          <h2 id="leaderboard-heading" class="font-section text-section-heading text-on-surface">{{ i18n.pick('Classement général', 'Leaderboard') }}</h2>

          @if (data.entries.length === 0) {
            <div class="min-h-40 ca-card flex items-center justify-center px-xl text-center font-body text-body-md text-on-surface-muted">
              {{ i18n.pick('Aucune soumission classée pour le moment.', 'No ranked submissions yet.') }}
            </div>
          } @else {
            <div class="w-full overflow-x-auto ca-card overflow-hidden">
              <table class="w-full text-left border-collapse">
                <thead>
                  <tr class="bg-surface-subtle border-b border-outline">
                    <th scope="col" class="px-xl py-md w-24 font-label text-label-sm text-on-surface-muted uppercase tracking-wider">{{ i18n.pick('Rang', 'Rank') }}</th>
                    <th scope="col" class="px-lg py-md font-label text-label-sm text-on-surface-muted uppercase tracking-wider">{{ i18n.pick('Étudiant', 'Student') }}</th>
                    <th scope="col" class="px-lg py-md w-28 text-right font-label text-label-sm text-on-surface-muted uppercase tracking-wider">{{ i18n.pick('Points', 'Points') }}</th>
                    <th scope="col" class="px-lg py-md w-40 text-right font-label text-label-sm text-on-surface-muted uppercase tracking-wider">{{ i18n.pick('Résolus', 'Solved') }}</th>
                    <th scope="col" class="px-xl py-md w-48 text-right font-label text-label-sm text-on-surface-muted uppercase tracking-wider hidden sm:table-cell">{{ i18n.pick('Dernier accepté', 'Last accepted') }}</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-outline/70">
                  @for (row of data.entries; track row.username) {
                    <tr [ngClass]="student && row.username === username ? 'bg-primary-tint/70 font-semibold' : 'ca-row-hover'">
                      <td class="px-xl py-md">
                        @if (row.rank === 1) {
                          <span class="inline-flex items-center justify-center w-7 h-7 rounded-full bg-amber-100 border border-amber-300 text-amber-800 font-code font-bold text-code-sm">1</span>
                        } @else if (row.rank === 2) {
                          <span class="inline-flex items-center justify-center w-7 h-7 rounded-full bg-slate-100 border border-slate-300 text-slate-700 font-code font-bold text-code-sm">2</span>
                        } @else if (row.rank === 3) {
                          <span class="inline-flex items-center justify-center w-7 h-7 rounded-full bg-orange-100 border border-orange-300 text-orange-800 font-code font-bold text-code-sm">3</span>
                        } @else {
                          <span class="font-code text-code-sm text-on-surface-muted tabular-nums pl-2">{{ row.rank }}</span>
                        }
                      </td>
                      <td class="px-lg py-md">
                        <div class="flex items-center gap-2.5">
                          <app-role-icon role="STUDENT" size="sm" />
                          <span class="font-title font-medium text-[14.5px] text-on-surface">{{ row.username }}</span>
                          @if (student && row.username === username) {
                            <span class="px-2 py-0.5 rounded-sm bg-primary text-on-primary font-code text-[10px] uppercase tracking-wider">{{ i18n.pick('Vous', 'You') }}</span>
                          }
                        </div>
                      </td>
                      <td class="px-lg py-md text-right font-code font-bold text-code-md text-on-surface tabular-nums">{{ row.points }}</td>
                      <td class="px-lg py-md text-right font-code text-code-sm text-on-surface-muted tabular-nums">{{ row.solvedCount }}</td>
                      <td class="px-xl py-md text-right font-body text-body-sm text-on-surface-muted hidden sm:table-cell">
                        {{ row.lastAcceptedAt ? (row.lastAcceptedAt | date:'dd/MM/yyyy HH:mm') : '—' }}
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }
        </section>
        } @else if (!student || classes.length > 0) {
          <div role="alert" class="min-h-40 rounded-md border border-verdict-wa bg-verdict-wa-bg px-lg py-md flex items-center font-body text-body-sm text-on-verdict-wa-bg">
            Ranking data is unavailable.
          </div>
        }
      }
    </main>
    </div>
  `
})
export class RankingComponent implements OnInit {
  private readonly api = inject(ApiService);
  private readonly auth = inject(AuthService);
  readonly i18n = inject(I18nService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly location = inject(Location);

  loading = true;
  errorMessage = '';
  ranking: RankingResponse | null = null;
  readonly skeletonRows = Array.from({ length: 10 }, (_, index) => index);
  readonly skeletonCells = Array.from({ length: 5 }, (_, index) => index);
  student = this.auth.role() === 'STUDENT';
  username = this.auth.user()?.username ?? '';
  classes: ClassDto[] = [];
  selectedClassId: number | null = null;
  classLoading = false;

  ngOnInit() {
    if (this.auth.role() === 'TEACHER') { void this.router.navigate(['/classes']); return; }
    if (this.student) {
      this.classLoading = true;
      this.api.getMyClasses().subscribe({next: classes => {
        this.classes = classes; this.classLoading = false;
        if (!classes.length) { this.loading = false; return; }
        const requested = Number(this.route.snapshot.queryParamMap.get('classId'));
        this.selectedClassId = classes.some(c => c.id === requested) ? requested : classes[0].id;
        this.location.replaceState(`/ranking?classId=${this.selectedClassId}`);
        this.loadRanking(this.selectedClassId);
      }, error:()=>{this.classLoading=false;this.loading=false;this.errorMessage='Unable to load your classes.';}});
      return;
    }
    this.loadRanking();
  }

  selectClass(id:number) {
    this.selectedClassId = id;
    this.location.replaceState(`/ranking?classId=${id}`);
    this.loadRanking(id);
  }

  private loadRanking(classId?:number) {
    this.loading = true;
    this.api.getRanking(classId).subscribe({
      next: (res) => {
        this.loading = false;
        this.ranking = res;
      },
      error: (err) => {
        this.loading = false;
        this.errorMessage = err?.error?.message || 'Unable to load ranking.';
      }
    });
  }
}
