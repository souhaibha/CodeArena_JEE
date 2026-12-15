import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { RankingResponse, ClassDto } from '../../core/models';
import { AuthService } from '../../core/auth.service';

@Component({
  selector: 'app-ranking',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <main class="w-full max-w-[1360px] mx-auto px-page-x py-2xl flex flex-col gap-xl min-h-[calc(100vh-7rem)]">
      <!-- Page Title + Subtitle -->
      <div class="flex flex-col gap-xs">
        <h1 class="font-title text-page-title text-on-surface">Ranking</h1>
        <p class="font-body text-body-sm text-on-surface-muted">
          Points: Easy 1, Medium 2, Hard 3, counted once per problem at the first accepted submission.
        </p>
      </div>

      @if (student && classes.length > 0) {
        <label for="ranking-class" class="flex flex-col gap-xs max-w-md">Class
          <select id="ranking-class" [(ngModel)]="selectedClassId" (ngModelChange)="selectClass($event)" class="min-h-10 rounded border border-outline-strong bg-surface px-md">
            @for (item of classes; track item.id) { <option [ngValue]="item.id">{{item.name}} · {{item.subjectName}}</option> }
          </select>
        </label>
      }
      @if (student && !classLoading && classes.length===0) {
        <section class="rounded-md border border-outline bg-surface p-xl"><p>Join a class to see a ranking</p><a routerLink="/join" class="text-primary underline">Join a class</a></section>
      }

      @if (loading) {
        <div aria-busy="true" class="flex flex-col gap-xl">
          <span class="sr-only">Loading ranking...</span>
          <div class="h-24 rounded-md border border-outline bg-surface p-xl flex items-center justify-between gap-lg">
            <span class="h-5 w-40 rounded-sm bg-surface-subtle" aria-hidden="true"></span>
            <span class="h-5 w-48 rounded-sm bg-surface-subtle" aria-hidden="true"></span>
          </div>
          <section aria-label="Leaderboard loading" class="flex flex-col gap-md">
            <h2 class="font-section text-section-heading text-on-surface">Leaderboard</h2>
            <div class="w-full overflow-x-auto rounded-md border border-outline bg-surface">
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
                          <span class="block h-4 rounded-sm bg-surface-subtle" [class.w-20]="cell === 1" [class.w-12]="cell !== 1"></span>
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
          <section aria-label="Your rank" class="rounded-md border border-outline border-l-4 border-l-primary bg-surface p-xl flex flex-wrap items-center justify-between gap-lg">
            <div class="flex flex-col gap-xs">
              <span class="font-label text-label-sm text-on-surface-muted">Your rank</span>
              <span class="font-title text-section-heading text-on-surface tabular-nums">
                Rank {{ data.myRank }} of {{ data.totalUsers }}
              </span>
            </div>
            <div class="flex flex-wrap items-center gap-xl">
              <div class="flex flex-col gap-xs">
                <span class="font-label text-label-sm text-on-surface-muted">Points</span>
                <span class="font-code text-card-title text-on-surface tabular-nums">{{ data.myPoints }} points</span>
              </div>
              <div class="flex flex-col gap-xs">
                <span class="font-label text-label-sm text-on-surface-muted">Solved</span>
                <span class="font-code text-card-title text-on-surface tabular-nums">{{ data.mySolvedCount }} problems solved</span>
              </div>
            </div>
          </section>
        }

        <section aria-labelledby="leaderboard-heading" class="flex flex-col gap-md">
          <h2 id="leaderboard-heading" class="font-section text-section-heading text-on-surface">Leaderboard</h2>

          @if (data.entries.length === 0) {
            <div class="min-h-40 rounded-md border border-outline bg-surface flex items-center justify-center px-xl text-center font-body text-body-sm text-on-surface-muted">
              No ranked submissions yet.
            </div>
          } @else {
            <div class="w-full overflow-x-auto rounded-md border border-outline bg-surface">
              <table class="w-full text-left border-collapse">
                <thead>
                  <tr class="bg-surface-subtle border-b border-outline">
                    <th scope="col" class="px-lg py-md w-24 font-label text-label-sm text-on-surface-muted">Rank</th>
                    <th scope="col" class="px-lg py-md font-label text-label-sm text-on-surface-muted">Username</th>
                    <th scope="col" class="px-lg py-md w-28 text-right font-label text-label-sm text-on-surface-muted">Points</th>
                    <th scope="col" class="px-lg py-md w-40 text-right font-label text-label-sm text-on-surface-muted">Problems solved</th>
                    <th scope="col" class="px-lg py-md w-44 text-right font-label text-label-sm text-on-surface-muted hidden sm:table-cell">Last accepted</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-outline">
                  @for (row of data.entries; track row.username) {
                    <tr [class.bg-primary-subtle]="student && row.username === username" class="hover:bg-surface-subtle transition-colors duration-state-change">
                      <td class="px-lg py-md font-code text-code-sm text-on-surface tabular-nums">{{ row.rank }}</td>
                      <td class="px-lg py-md font-code text-code-sm text-on-surface">{{ row.username }}</td>
                      <td class="px-lg py-md text-right font-code text-code-sm text-on-surface tabular-nums">{{ row.points }}</td>
                      <td class="px-lg py-md text-right font-code text-code-sm text-on-surface tabular-nums">{{ row.solvedCount }}</td>
                      <td class="px-lg py-md text-right font-body text-body-sm text-on-surface-muted hidden sm:table-cell">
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
  `
})
export class RankingComponent implements OnInit {
  private readonly api = inject(ApiService);
  private readonly auth = inject(AuthService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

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
        void this.router.navigate([], {relativeTo:this.route, queryParams:{classId:this.selectedClassId}, queryParamsHandling:'merge',replaceUrl:true});
        this.loadRanking(this.selectedClassId);
      }, error:()=>{this.classLoading=false;this.loading=false;this.errorMessage='Unable to load your classes.';}});
      return;
    }
    this.loadRanking();
  }

  selectClass(id:number) { this.selectedClassId=id; void this.router.navigate([], {relativeTo:this.route, queryParams:{classId:id}, queryParamsHandling:'merge',replaceUrl:true}); this.loadRanking(id); }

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
