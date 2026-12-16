import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { Difficulty, ProblemSummary, RankingResponse, SubmissionHistoryItem, StudentDashboard, ClassDto, TagDto, Verdict } from '../../core/models';
import { AuthService } from '../../core/auth.service';
import { DifficultyBadgeComponent } from '../../shared/difficulty-badge.component';
import { PaginationComponent } from '../../shared/pagination.component';
import { forkJoin } from 'rxjs';

@Component({
  selector: 'app-problem-list',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, DifficultyBadgeComponent, PaginationComponent],
  template: `
    <div class="w-full max-w-[1360px] mx-auto px-page-x py-2xl flex flex-col gap-xl">
      <!-- Page Title + Count -->
      <div class="flex items-baseline gap-md">
        <h1 class="font-title text-page-title text-on-surface">Problems</h1>
        @if (loading) {
          <span class="inline-block h-4 w-24 rounded-sm bg-surface-subtle" aria-hidden="true"></span>
          <span class="sr-only">Loading problem count</span>
        } @else {
          <span class="font-body text-body-sm text-on-surface-muted tabular-nums">
            {{ problemCount }} problem{{ problemCount !== 1 ? 's' : '' }}
          </span>
        }
      </div>

      <!-- Content + 280px Right Sidebar -->
      <div class="flex flex-col lg:flex-row items-start gap-2xl">
        <!-- Left Main Column -->
        <div class="flex-1 min-w-0 w-full flex flex-col gap-lg">
          <!-- Single-Line Filter Bar -->
          <div class="flex flex-wrap lg:flex-nowrap items-center gap-md">
            <div class="relative flex-1 min-w-0 flex items-center">
              <span class="absolute left-md text-on-surface-muted pointer-events-none" aria-hidden="true">
                <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
                  <circle cx="11" cy="11" r="8"/>
                  <line x1="21" y1="21" x2="16.65" y2="16.65"/>
                </svg>
              </span>
              <input
                type="search"
                [(ngModel)]="searchQuery"
                (keyup.enter)="applyFilters()"
                aria-label="Search by title"
                placeholder="Search by title"
                class="w-full pl-2xl pr-md py-sm rounded border border-outline bg-surface text-body-sm text-on-surface placeholder:text-on-surface-muted focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none transition-colors duration-state-change ease-state-change"
              />
            </div>

            <select
              [(ngModel)]="selectedDifficulty"
              (change)="applyFilters()"
              aria-label="Difficulty"
              class="px-md py-sm rounded border border-outline bg-surface text-body-sm text-on-surface focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none transition-colors duration-state-change ease-state-change"
            >
              <option value="">Difficulty: All</option>
              <option value="EASY">Easy</option>
              <option value="MEDIUM">Medium</option>
              <option value="HARD">Hard</option>
            </select>

            @if(auth.role()==='STUDENT'){<label for="problem-class-filter" class="sr-only">Class</label><select id="problem-class-filter" [(ngModel)]="selectedClassId" (ngModelChange)="classChanged($event)" aria-label="Filter by class" class="px-md py-sm rounded border border-outline bg-surface"><option [ngValue]="null">All my classes</option>@for(c of classes;track c.id){<option [ngValue]="c.id">{{c.name}} · {{c.subjectName}}</option>}</select>}

            <select
              [(ngModel)]="selectedTag"
              (change)="applyFilters()"
              aria-label="Tags"
              class="px-md py-sm rounded border border-outline bg-surface text-body-sm text-on-surface focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none transition-colors duration-state-change ease-state-change"
            >
              <option value="">Tags: All</option>
              @for (t of tags; track t.id) {
                <option [value]="t.name">{{ t.name }}</option>
              }
            </select>

            <select
              [(ngModel)]="selectedStatus"
              aria-label="Status"
              class="px-md py-sm rounded border border-outline bg-surface text-body-sm text-on-surface focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none transition-colors duration-state-change ease-state-change"
            >
              <option value="all">Status: All</option>
              <option value="solved">Solved</option>
              <option value="unsolved">Not solved</option>
            </select>
          </div>

          @if (selectedDifficulty || selectedTag || searchQuery || selectedStatus !== 'all') {
            <div class="flex items-center justify-between text-body-sm text-on-surface-muted">
              <span>Filters applied</span>
              <button type="button" (click)="resetFilters()" class="font-label text-label-md text-primary hover:underline">
                Reset filters
              </button>
            </div>
          }

          @if (errorMessage) {
            <div role="alert" class="rounded border border-verdict-wa bg-verdict-wa-bg px-lg py-md font-body text-body-sm text-on-verdict-wa-bg">
              {{ errorMessage }}
            </div>
          }

          @if (loading) {
            <div aria-busy="true" aria-label="Loading problems" class="w-full overflow-x-auto rounded border border-outline bg-surface">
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
                          <span class="block h-4 rounded-sm bg-surface-subtle" [class.w-20]="cell === 2" [class.w-12]="cell !== 2"></span>
                        </td>
                      }
                    </tr>
                  }
                </tbody>
              </table>
            </div>
            <div class="min-h-10" aria-hidden="true"></div>
          } @else if (filteredProblems.length === 0) {
            <div class="rounded border border-outline bg-surface py-section px-2xl flex flex-col items-center text-center gap-md">
              <p class="font-body text-body-sm text-on-surface-muted">{{auth.role()==='STUDENT' && !totalElements ? 'No problems yet. Join a class or ask your teacher to assign problems.' : 'No published problems match your criteria.'}}</p>
              @if(auth.role()==='STUDENT' && !totalElements){<a routerLink="/classes" class="text-primary underline">My classes</a>}
              <button
                type="button"
                (click)="resetFilters()"
                class="inline-flex items-center justify-center px-lg py-sm rounded bg-surface text-on-surface border border-outline hover:bg-surface-subtle font-label text-label-md transition-colors duration-state-change"
              >
                Show all problems
              </button>
            </div>
          } @else {
            <!-- Main Table -->
            <div class="w-full overflow-x-auto rounded border border-outline bg-surface">
              <table class="w-full text-left border-collapse">
                <thead>
                  <tr class="bg-surface-subtle border-b border-outline">
                    <th scope="col" class="pl-lg pr-sm py-md w-10 text-on-surface-muted">
                      <span class="sr-only">Status</span>
                    </th>
                    <th scope="col" class="px-md py-md w-14 font-label text-label-sm text-on-surface-muted">#</th>
                    <th scope="col" class="px-md py-md font-label text-label-sm text-on-surface-muted">Title</th>
                    <th scope="col" class="px-md py-md font-label text-label-sm text-on-surface-muted">Class</th>
                    <th scope="col" class="px-md py-md font-label text-label-sm text-on-surface-muted">Tags</th>
                    <th scope="col" class="px-md py-md w-28 font-label text-label-sm text-on-surface-muted">Difficulty</th>
                    <th scope="col" class="px-md py-md w-20 text-right font-label text-label-sm text-on-surface-muted">Points</th>
                    <th scope="col" class="px-md py-md w-28 text-right font-label text-label-sm text-on-surface-muted">Acceptance</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-outline">
                  @for (p of filteredProblems; track p.id) {
                    <tr class="hover:bg-surface-subtle transition-colors duration-state-change ease-state-change">
                      <td class="pl-lg pr-sm py-md">
                        @if (p.solved) {
                          <span title="Solved" aria-label="Solved" class="inline-flex items-center justify-center text-verdict-accepted">
                            <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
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
                        <a [routerLink]="['/problems', p.id]" class="font-label text-label-md text-primary hover:underline">
                          {{ p.title }}
                        </a>
                      </td>
                      <td class="px-md py-md"><div class="flex flex-wrap gap-xs">@for(c of p.classes??[];track c.classId){<span class="rounded-sm border border-outline px-sm py-xs text-label-sm">{{c.className}}</span>}</div></td>
                      <td class="px-md py-md">
                        <div class="flex flex-wrap items-center gap-xs">
                          @for (tag of p.tags; track tag) {
                            <button
                              type="button"
                              (click)="filterByTag(tag)"
                              class="inline-flex items-center px-sm py-xs rounded-sm border border-outline bg-surface font-label text-label-sm text-on-surface-muted hover:text-on-surface hover:bg-surface-subtle transition-colors"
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
                        <span class="font-code text-code-sm text-on-surface tabular-nums">{{ p.points }}</span>
                      </td>
                      <td class="px-md py-md text-right">
                        @if (p.acceptanceRate != null) {
                          <span class="font-code text-code-sm text-on-surface tabular-nums">{{ p.acceptanceRate | number:'1.0-1' }}%</span>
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

        <!-- Narrow Right Sidebar (280px) -->
        @if (auth.role() === 'STUDENT') {
          <aside class="w-full lg:w-[280px] lg:shrink-0 flex flex-col gap-lg">
            <section aria-labelledby="classes-progress-heading" class="min-h-40 rounded-md border border-outline bg-surface p-xl flex flex-col gap-md"><h2 id="classes-progress-heading" class="font-title text-card-title text-on-surface">Your classes</h2>@if(studentDashboardLoading){<p aria-busy="true">Loading your classes…</p>}@else if(studentDashboardError){<p role="alert">{{studentDashboardError}}</p>}@else if(studentDashboard?.classes?.length){@for(c of studentDashboard!.classes;track c.classId){<article class="border-t border-outline pt-sm"><a [routerLink]="['/problems']" [queryParams]="{classId:c.classId}" class="font-label text-label-md text-primary underline">{{c.className}}</a><p class="text-body-sm">{{c.myPoints}} points · Rank {{c.myRank??'—'}} · {{c.solvedCount}}/{{c.assignedCount}} solved</p></article>}}@else{<p class="text-on-surface-muted">No classes joined yet.</p><a routerLink="/classes" class="text-primary underline">Join a class</a>}</section>

            @if (rankingLoading) {
              <section aria-busy="true" class="min-h-40 rounded-md border border-outline bg-surface p-xl flex flex-col justify-center gap-md">
                <h2 class="font-title text-card-title text-on-surface">Your rank</h2>
                <span class="block h-8 w-24 rounded-sm bg-surface-subtle" aria-hidden="true"></span>
                <span class="sr-only">Loading ranking</span>
              </section>
            } @else if (ranking) {
              <section aria-labelledby="rank-heading" class="min-h-40 rounded-md border border-outline bg-surface p-xl flex flex-col justify-center gap-md">
                <h2 id="rank-heading" class="font-title text-card-title text-on-surface">Your rank</h2>
                <div class="flex flex-col gap-xs">
                  <span class="font-code text-page-title text-on-surface tabular-nums">
                    {{ ranking.myRank != null ? '#' + ranking.myRank : 'Unranked' }}
                  </span>
                  <p class="font-body text-body-sm text-on-surface-muted tabular-nums">
                    {{ ranking.totalUsers }} students, {{ ranking.myPoints }} points
                  </p>
                </div>
                <a routerLink="/ranking" class="self-start font-label text-label-sm text-primary hover:underline">View ranking</a>
              </section>
            } @else if (rankingError) {
              <p role="alert" class="min-h-10 font-body text-body-sm text-on-verdict-wa-bg">{{ rankingError }}</p>
            }

            @if (continueLoading) {
              <section aria-busy="true" class="min-h-40 rounded-md border border-outline bg-surface p-xl flex flex-col justify-center gap-md">
                <h2 class="font-title text-card-title text-on-surface">Continue</h2>
                <span class="block h-4 w-32 rounded-sm bg-surface-subtle" aria-hidden="true"></span>
                <span class="sr-only">Loading your latest submission</span>
              </section>
            } @else if (continueSubmission) {
              <section aria-labelledby="continue-heading" class="min-h-40 rounded-md border border-outline bg-surface p-xl flex flex-col justify-center gap-md">
                <h2 id="continue-heading" class="font-title text-card-title text-on-surface">Continue</h2>
                <div class="flex flex-col items-start gap-sm">
                  <a [routerLink]="['/problems', continueSubmission.problemId]" class="font-label text-label-md text-primary hover:underline">
                    {{ continueSubmission.problemTitle }}
                  </a>
                  <span class="inline-flex items-center px-sm py-xs rounded-sm border font-label text-label-sm"
                    [ngClass]="continueVerdictClass(continueSubmission.verdict)">
                    {{ continueSummary(continueSubmission) }}
                  </span>
                </div>
                <a
                  [routerLink]="['/problems', continueSubmission.problemId]"
                  class="inline-flex items-center justify-center w-full px-lg py-sm rounded border border-outline bg-surface text-on-surface hover:bg-surface-subtle focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary transition-colors duration-state-change ease-state-change font-label text-label-md"
                >
                  Open problem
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
  progressProblems: ProblemSummary[] = [];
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
  progressLoading = true;
  progressError = '';
  ranking: RankingResponse | null = null;
  rankingLoading = true;
  rankingError = '';
  continueSubmission: SubmissionHistoryItem | null = null;
  continueLoading = true;
  continueError = '';
  private progressRequestId = 0;

  get problemCount(): number {
    return this.auth.role() === 'STUDENT' && !this.progressLoading && !this.progressError
      ? this.progressProblems.length
      : this.totalElements;
  }

  get progressTotal(): number {
    return this.progressProblems.length;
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

  get solvedCount(): number {
    return this.progressProblems.filter((p) => p.solved).length;
  }

  get solvedEasy(): number {
    return this.progressProblems.filter((p) => p.solved && p.difficulty === 'EASY').length;
  }

  get solvedMedium(): number {
    return this.progressProblems.filter((p) => p.solved && p.difficulty === 'MEDIUM').length;
  }

  get solvedHard(): number {
    return this.progressProblems.filter((p) => p.solved && p.difficulty === 'HARD').length;
  }

  get progressPercent(): number {
    if (!this.progressTotal) return 0;
    return Math.round((this.solvedCount / this.progressTotal) * 100);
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
    const requestId = ++this.progressRequestId;
    this.loading = true;
    this.errorMessage = '';
    this.progressLoading = this.auth.role() === 'STUDENT';
    this.progressError = '';
    this.progressProblems = [];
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
          this.progressLoading = false;
        },
        error: (err) => {
          this.loading = false;
          this.errorMessage = err?.error?.message || 'Unable to load problem catalog.';
          this.progressLoading = false;
          if (this.auth.role() === 'STUDENT') {
            this.progressError = this.errorMessage;
          }
        }
      });
  }

  private loadProgressProblems(requestId: number) {
    this.progressLoading = true;
    this.progressError = '';
    const filters = {
      difficulty: this.selectedDifficulty,
      tag: this.selectedTag,
      q: this.searchQuery,
      size: 50
    };

    this.api.getProblems({ ...filters, page: 0 }).subscribe({
      next: (firstPage) => {
        const remainingPages = Array.from(
          { length: Math.max(0, firstPage.totalPages - 1) },
          (_, index) => this.api.getProblems({ ...filters, page: index + 1 })
        );
        if (!remainingPages.length) {
          this.setProgressProblems(requestId, firstPage.items);
          return;
        }
        forkJoin(remainingPages).subscribe({
          next: (pages) => this.setProgressProblems(
            requestId,
            [...firstPage.items, ...pages.flatMap((page) => page.items)]
          ),
          error: (err) => this.setProgressError(requestId, err)
        });
      },
      error: (err) => this.setProgressError(requestId, err)
    });
  }

  private setProgressProblems(requestId: number, problems: ProblemSummary[]) {
    if (requestId !== this.progressRequestId) return;
    this.progressProblems = problems;
    this.progressLoading = false;
  }

  private setProgressError(requestId: number, err: { error?: { message?: string } }) {
    if (requestId !== this.progressRequestId) return;
    this.progressLoading = false;
    this.progressError = err?.error?.message || 'Unable to load your progress.';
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
