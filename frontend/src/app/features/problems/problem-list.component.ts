import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { Difficulty, ProblemSummary, RankingResponse, SubmissionHistoryItem, StudentDashboard, ClassDto, TagDto, Verdict } from '../../core/models';
import { AuthService } from '../../core/auth.service';
import { DifficultyBadgeComponent } from '../../shared/difficulty-badge.component';
import { PaginationComponent } from '../../shared/pagination.component';

@Component({
  selector: 'app-problem-list',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, DifficultyBadgeComponent, PaginationComponent],
  template: `
    <div class="w-full max-w-[1360px] mx-auto px-page-x py-2xl flex flex-col gap-xl ca-animate-in">
      <!-- Page Title + Count -->
      <div class="flex flex-wrap items-center justify-between gap-md">
        <div class="flex flex-col gap-xs">
          <h1 class="font-title text-page-title text-on-surface">Problem Catalog</h1>
          @if (loading) {
            <span class="inline-block h-4 w-36 rounded-sm bg-surface animate-pulse" aria-hidden="true"></span>
            <span class="sr-only">Loading problem count</span>
          } @else {
            <p class="font-body text-body-md text-on-surface-muted tabular-nums">
              {{ problemCount }} published exercise{{ problemCount !== 1 ? 's' : '' }} ready to solve
            </p>
          }
        </div>
        @if (!loading && problems.length > 0 && auth.role() === 'STUDENT') {
          <span class="inline-flex items-center gap-sm px-md py-sm rounded-full border border-verdict-accepted bg-verdict-accepted-bg text-on-verdict-accepted-bg font-code text-code-sm font-bold tabular-nums">
            <span class="w-2 h-2 rounded-full bg-emerald-500" aria-hidden="true"></span>
            {{ solvedOnPageCount }} / {{ problems.length }} solved on page
          </span>
        }
      </div>

      <!-- Content + 300px Right Sidebar -->
      <div class="flex flex-col lg:flex-row items-start gap-2xl">
        <!-- Left Main Column -->
        <div class="flex-1 min-w-0 w-full flex flex-col gap-lg">
          <!-- Elevated Filter Bar Card -->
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
                (keyup.enter)="applyFilters()"
                aria-label="Search by title"
                placeholder="Search problems by title..."
                class="w-full pl-2xl pr-md py-2 rounded border border-outline bg-surface-subtle text-body-sm text-on-surface placeholder:text-on-surface-muted focus:bg-surface focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-all duration-state-change ease-state-change"
              />
            </div>

            <select
              [(ngModel)]="selectedDifficulty"
              (change)="applyFilters()"
              aria-label="Difficulty"
              class="px-md py-2 rounded border border-outline bg-surface text-body-sm text-on-surface focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-all duration-state-change ease-state-change"
            >
              <option value="">Difficulty: All</option>
              <option value="EASY">Easy</option>
              <option value="MEDIUM">Medium</option>
              <option value="HARD">Hard</option>
            </select>

            @if(auth.role()==='STUDENT'){<label for="problem-class-filter" class="sr-only">Class</label><select id="problem-class-filter" [(ngModel)]="selectedClassId" (ngModelChange)="classChanged($event)" aria-label="Filter by class" class="px-md py-2 rounded border border-outline bg-surface text-body-sm text-on-surface focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"><option [ngValue]="null">All my classes</option>@for(c of classes;track c.id){<option [ngValue]="c.id">{{c.name}} · {{c.subjectName}}</option>}</select>}

            <select
              [(ngModel)]="selectedTag"
              (change)="applyFilters()"
              aria-label="Tags"
              class="px-md py-2 rounded border border-outline bg-surface text-body-sm text-on-surface focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-all duration-state-change ease-state-change"
            >
              <option value="">Tags: All</option>
              @for (t of tags; track t.id) {
                <option [value]="t.name">{{ t.name }}</option>
              }
            </select>

            <select
              [(ngModel)]="selectedStatus"
              (change)="applyFilters()"
              aria-label="Status"
              class="px-md py-2 rounded border border-outline bg-surface text-body-sm text-on-surface focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-all duration-state-change ease-state-change"
            >
              <option value="all">Status: All</option>
              <option value="solved">Solved</option>
              <option value="unsolved">Not solved</option>
            </select>
          </div>

          @if (selectedDifficulty || selectedTag || searchQuery || selectedStatus !== 'all') {
            <div class="flex items-center justify-between text-body-sm text-on-surface-muted px-xs">
              <span>Filters applied</span>
              <button type="button" (click)="resetFilters()" class="font-label text-label-md text-primary hover:underline">
                Reset filters
              </button>
            </div>
          }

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
                    <th scope="col" class="px-md py-md w-14">#</th>
                    <th scope="col" class="px-md py-md">Title</th>
                    <th scope="col" class="px-md py-md">Tags</th>
                    <th scope="col" class="px-md py-md w-28">Difficulty</th>
                    <th scope="col" class="px-md py-md w-20 text-right">Points</th>
                    <th scope="col" class="px-md py-md w-28 text-right">Acceptance</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-outline">
                  @for (row of skeletonRows; track row) {
                    <tr class="h-12">
                      @for (cell of skeletonCells; track cell) {
                        <td class="px-md py-md">
                          <span class="block h-4 rounded-sm bg-surface-subtle animate-pulse" [class.w-20]="cell === 2" [class.w-12]="cell !== 2"></span>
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
              <p class="font-body text-body-md text-on-surface-muted">{{auth.role()==='STUDENT' && !totalElements ? 'No problems yet. Join a class or ask your teacher to assign problems.' : 'No published problems match your criteria.'}}</p>
              @if(auth.role()==='STUDENT' && !totalElements){<a routerLink="/classes" class="font-label text-primary hover:underline">My classes →</a>}
              <button
                type="button"
                (click)="resetFilters()"
                class="inline-flex items-center justify-center px-lg py-sm rounded ca-btn-secondary font-label text-label-md"
              >
                Show all problems
              </button>
            </div>
          } @else {
            <!-- Main Table Card -->
            <div class="w-full overflow-x-auto ca-card overflow-hidden">
              <table class="w-full text-left border-collapse">
                <thead>
                  <tr class="bg-surface-subtle border-b border-outline">
                    <th scope="col" class="pl-lg pr-sm py-md w-10 text-on-surface-muted">
                      <span class="sr-only">Status</span>
                    </th>
                    <th scope="col" class="px-md py-md w-14 font-label text-label-sm text-on-surface-muted uppercase tracking-wider">#</th>
                    <th scope="col" class="px-md py-md font-label text-label-sm text-on-surface-muted uppercase tracking-wider">Title</th>
                    <th scope="col" class="px-md py-md font-label text-label-sm text-on-surface-muted uppercase tracking-wider">Class</th>
                    <th scope="col" class="px-md py-md font-label text-label-sm text-on-surface-muted uppercase tracking-wider">Tags</th>
                    <th scope="col" class="px-md py-md w-28 font-label text-label-sm text-on-surface-muted uppercase tracking-wider">Difficulty</th>
                    <th scope="col" class="px-md py-md w-20 text-right font-label text-label-sm text-on-surface-muted uppercase tracking-wider">Pts</th>
                    <th scope="col" class="px-md py-md w-28 text-right font-label text-label-sm text-on-surface-muted uppercase tracking-wider">Acceptance</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-outline/70">
                  @for (p of filteredProblems; track p.id) {
                    <tr class="hover:bg-primary-tint/35 transition-colors duration-state-change ease-state-change">
                      <td class="pl-lg pr-sm py-md">
                        @if (p.solved) {
                          <span title="Solved" aria-label="Solved" class="inline-flex items-center justify-center w-5 h-5 rounded-full bg-verdict-accepted-bg text-emerald-600">
                            <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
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
                        <a [routerLink]="['/problems', p.id]" class="font-label text-body-md text-primary hover:underline">
                          {{ p.title }}
                        </a>
                      </td>
                      <td class="px-md py-md"><div class="flex flex-wrap gap-xs">@for(c of p.classes??[];track c.classId){<span class="rounded-full bg-primary-tint text-on-primary-tint px-sm py-0.5 font-label text-[11px]">{{c.className}}</span>}</div></td>
                      <td class="px-md py-md">
                        <div class="flex flex-wrap items-center gap-xs">
                          @for (tag of p.tags; track tag) {
                            <button
                              type="button"
                              (click)="filterByTag(tag)"
                              class="inline-flex items-center px-sm py-0.5 rounded bg-surface-subtle border border-outline font-label text-[11px] text-on-surface-muted hover:text-on-surface hover:border-outline-strong transition-colors"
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
                        <span class="font-code font-bold text-code-sm text-on-surface tabular-nums">{{ p.points }}</span>
                      </td>
                      <td class="px-md py-md text-right">
                        @if (p.acceptanceRate != null) {
                          <span class="font-code text-code-sm text-on-surface-muted tabular-nums">{{ p.acceptanceRate | number:'1.0-1' }}%</span>
                        } @else {
                          <span class="font-body text-body-sm text-on-surface-muted">—</span>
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

        <!-- Right Sidebar (300px — Synced with Figma Screen 02) -->
        @if (auth.role() === 'STUDENT') {
          <aside class="w-full lg:w-[300px] lg:shrink-0 flex flex-col gap-lg ca-stagger">
            @if (rankingLoading) {
              <section aria-busy="true" class="min-h-40 ca-card p-xl flex flex-col justify-center gap-md">
                <h2 class="font-title text-card-title text-on-surface">Class Ranking</h2>
                <span class="block h-8 w-24 rounded-sm bg-surface-subtle animate-pulse" aria-hidden="true"></span>
                <span class="sr-only">Loading ranking</span>
              </section>
            } @else if (ranking) {
              <section aria-labelledby="rank-heading" class="ca-rank-card p-xl flex flex-col gap-sm">
                <h2 id="rank-heading" class="font-code text-[11px] font-bold tracking-wider uppercase text-blue-200">Class Ranking</h2>
                <span class="font-title font-extrabold text-[36px] leading-[42px] text-white tabular-nums">
                  {{ ranking.myRank != null ? '#' + ranking.myRank : 'Unranked' }}
                </span>
                <p class="font-body text-body-sm text-blue-100 tabular-nums">
                  {{ ranking.totalUsers }} students · {{ ranking.myPoints }} points earned
                </p>
                <a routerLink="/ranking" class="self-start pt-xs font-label text-label-md text-white hover:underline">View leaderboard →</a>
              </section>
            } @else if (rankingError) {
              <p role="alert" class="min-h-10 font-body text-body-sm text-on-verdict-wa-bg">{{ rankingError }}</p>
            }

            <section aria-labelledby="classes-progress-heading" class="ca-card p-xl flex flex-col gap-md">
              <h2 id="classes-progress-heading" class="font-title text-card-title text-on-surface">Your classes</h2>
              @if(studentDashboardLoading){
                <p aria-busy="true" class="text-body-sm text-on-surface-muted">Loading your classes…</p>
              } @else if(studentDashboardError){
                <p role="alert" class="text-body-sm text-on-verdict-wa-bg">{{studentDashboardError}}</p>
              } @else if(studentDashboard?.classes?.length){
                <div class="flex flex-col gap-md">
                  @for(c of studentDashboard!.classes; track c.classId){
                    <article class="flex flex-col gap-1.5 pt-sm border-t border-outline first:border-t-0 first:pt-0">
                      <a [routerLink]="['/problems']" [queryParams]="{classId:c.classId}" class="font-label text-label-md text-primary hover:underline">{{c.className}}</a>
                      <p class="font-body text-[12px] text-on-surface-muted tabular-nums">{{c.myPoints}} pts · Rank {{c.myRank ?? '—'}} · {{c.solvedCount}}/{{c.assignedCount}} solved</p>
                      <div class="w-full h-1.5 rounded-full bg-surface-subtle overflow-hidden">
                        <div class="h-full rounded-full bg-primary transition-all" [style.width.%]="c.assignedCount > 0 ? (c.solvedCount * 100 / c.assignedCount) : 0"></div>
                      </div>
                    </article>
                  }
                </div>
              } @else {
                <p class="text-body-sm text-on-surface-muted">No classes joined yet.</p>
                <a routerLink="/classes" class="font-label text-label-md text-primary hover:underline">Join a class →</a>
              }
            </section>

            @if (continueLoading) {
              <section aria-busy="true" class="min-h-36 ca-card p-xl flex flex-col justify-center gap-md">
                <h2 class="font-title text-card-title text-on-surface">Continue practicing</h2>
                <span class="block h-4 w-32 rounded-sm bg-surface-subtle animate-pulse" aria-hidden="true"></span>
                <span class="sr-only">Loading your latest submission</span>
              </section>
            } @else if (continueSubmission) {
              <section aria-labelledby="continue-heading" class="ca-card p-xl flex flex-col justify-center gap-md">
                <h2 id="continue-heading" class="font-title text-card-title text-on-surface">Continue practicing</h2>
                <div class="flex flex-col items-start gap-sm">
                  <a [routerLink]="['/problems', continueSubmission.problemId]" class="font-label text-body-md text-on-surface hover:text-primary hover:underline">
                    {{ continueSubmission.problemTitle }}
                  </a>
                  <span class="inline-flex items-center px-2.5 py-0.5 rounded-full border font-label text-label-sm"
                    [ngClass]="continueVerdictClass(continueSubmission.verdict)">
                    {{ continueSummary(continueSubmission) }}
                  </span>
                </div>
                <a
                  [routerLink]="['/problems', continueSubmission.problemId]"
                  class="inline-flex items-center justify-center w-full px-lg py-sm rounded ca-btn-secondary font-label text-label-md"
                >
                  Resume in editor →
                </a>
              </section>
            } @else if (continueError) {
              <p role="alert" class="min-h-10 font-body text-body-sm text-on-verdict-wa-bg">{{ continueError }}</p>
            }
          </aside>
        }
      </div>
    </div>
  `
})
export class ProblemListComponent implements OnInit {
  private readonly api = inject(ApiService);
  private readonly route=inject(ActivatedRoute); private readonly router=inject(Router);
  readonly auth = inject(AuthService);
  readonly skeletonRows = Array.from({ length: 10 }, (_, index) => index);
  readonly skeletonCells = Array.from({ length: 7 }, (_, index) => index);

  problems: ProblemSummary[] = [];
  tags: TagDto[] = [];
  classes: ClassDto[] = []; selectedClassId:number|null=null; studentDashboard:StudentDashboard|null=null; studentDashboardLoading=true; studentDashboardError='';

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
  ranking: RankingResponse | null = null;
  rankingLoading = true;
  rankingError = '';
  continueSubmission: SubmissionHistoryItem | null = null;
  continueLoading = true;
  continueError = '';

  get problemCount(): number {
    return this.totalElements;
  }

  get solvedOnPageCount(): number {
    return this.problems.filter((p) => p.solved).length;
  }

  get filteredProblems(): ProblemSummary[] {
    if (this.selectedStatus === 'solved') {
      return this.problems.filter((p) => p.solved);
    }
    if (this.selectedStatus === 'unsolved') {
      return this.problems.filter((p) => !p.solved);
    }
    return this.problems;
  }

  ngOnInit() {
    const q=this.route.snapshot.queryParamMap;
    this.selectedDifficulty=(q.get('difficulty') as Difficulty)||'';this.selectedTag=q.get('tag')||'';this.searchQuery=q.get('q')||'';this.selectedStatus=(q.get('status') as 'all'|'solved'|'unsolved')||'all';this.page=Number(q.get('page')||0);
    this.api.getTags().subscribe({
      next: (tags) => (this.tags = tags),
      error: () => {}
    });
    if (this.auth.role() === 'STUDENT') {
      const requested=Number(q.get('classId'));
      this.api.getMyClasses().subscribe({next:cs=>{this.classes=cs;this.selectedClassId=cs.some(c=>c.id===requested)?requested:null;this.loadStudentDashboard();this.loadProblems();this.loadStudentRanking();this.loadContinueSubmission();},error:()=>{this.classes=[];this.studentDashboardLoading=false;this.studentDashboardError='Unable to load your classes.';this.loadProblems();}});
    } else this.loadProblems();
  }

  private loadStudentDashboard(){this.studentDashboardLoading=true;this.api.getStudentDashboard().subscribe({next:d=>{this.studentDashboard=d;this.studentDashboardLoading=false;},error:()=>{this.studentDashboardError='Unable to load class progress.';this.studentDashboardLoading=false;}});}
  classChanged(id:number|null){this.selectedClassId=id;this.page=0;this.syncQuery();this.loadProblems();this.loadStudentRanking();}
  private syncQuery(){void this.router.navigate([], {relativeTo:this.route,queryParams:{classId:this.selectedClassId,difficulty:this.selectedDifficulty||null,tag:this.selectedTag||null,q:this.searchQuery||null,status:this.selectedStatus==='all'?null:this.selectedStatus,page:this.page||null},queryParamsHandling:'merge',replaceUrl:true});}

  private loadStudentRanking() {
    if (this.selectedClassId === null) {
      this.ranking = null;
      this.rankingLoading = false;
      this.rankingError = '';
      return;
    }
    this.api.getRanking(this.selectedClassId??undefined).subscribe({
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
    this.api.getMySubmissions(null, 0, 1).subscribe({
      next: (response) => {
        this.continueSubmission = response.items[0] ?? null;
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
      ? `${label}, ${submission.passedCount}/${submission.totalCount} tests passed`
      : label;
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
        case 'AC': return 'Accepted';
        case 'WA': return 'Wrong answer';
        case 'TLE': return 'Time limit exceeded';
        case 'CE': return 'Compilation error';
        case 'RE': return 'Runtime error';
        case 'MLE': return 'Memory limit exceeded';
        case 'IE': return 'Judge unavailable';
      }
    }
    return status === 'DONE' ? 'Verdict unavailable' : `Submission ${status.toLowerCase()}`;
  }

  loadProblems() {
    this.loading = true;
    this.errorMessage = '';
    this.api
      .getProblems({
        difficulty: this.selectedDifficulty,
        tag: this.selectedTag,
        q: this.searchQuery,
        classId:this.selectedClassId??undefined,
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
    this.selectedTag = tag;
    this.applyFilters();
  }

  resetFilters() {
    this.selectedDifficulty = '';
    this.selectedTag = '';
    this.selectedStatus = 'all';
    this.searchQuery = '';
    this.selectedClassId=null;
    this.page = 0;
    this.syncQuery();
    this.loadProblems();
  }

  onPageChange(nextPage: number) {
    this.page = nextPage;
    this.syncQuery();
    this.loadProblems();
  }
}
