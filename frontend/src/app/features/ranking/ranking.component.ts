import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';

export interface RankingEntry {
  rank: number;
  username: string;
  points: number;
  solvedCount: number;
  lastAcceptedAt?: string | null;
}

export interface RankingResponse {
  myRank?: number | null;
  totalUsers?: number;
  myPoints?: number;
  mySolvedCount?: number;
  entries: RankingEntry[];
}

@Component({
  selector: 'app-ranking',
  standalone: true,
  imports: [CommonModule],
  template: `
    <main class="w-full max-w-5xl mx-auto px-page-x py-2xl flex flex-col gap-xl">
      <!-- Page Title + Subtitle -->
      <div class="flex flex-col gap-xs">
        <h1 class="font-title text-page-title text-on-surface">Ranking</h1>
        <p class="font-body text-body-sm text-on-surface-muted">
          Points: Easy 1, Medium 2, Hard 3, counted once per problem at the first accepted submission.
        </p>
      </div>

      @if (loading) {
        <div class="rounded border border-outline bg-surface py-section px-2xl text-center font-body text-body-sm text-on-surface-muted">
          Loading ranking...
        </div>
      } @else {
        <!-- Top Card: Your rank (navy left border) -->
        @if (myRank != null) {
          <section aria-label="Your rank" class="rounded border border-outline border-l-4 border-l-primary bg-surface p-xl flex flex-wrap items-center justify-between gap-lg">
            <div class="flex flex-col gap-xs">
              <span class="font-label text-label-sm text-on-surface-muted">Your rank</span>
              <span class="font-title text-section-heading text-on-surface tabular-nums">
                Rank {{ myRank }} of {{ totalUsers }}
              </span>
            </div>
            <div class="flex items-center gap-2xl">
              <div class="flex flex-col gap-xs">
                <span class="font-label text-label-sm text-on-surface-muted">Points</span>
                <span class="font-code text-card-title text-on-surface tabular-nums">{{ myPoints }} points</span>
              </div>
              <div class="flex flex-col gap-xs">
                <span class="font-label text-label-sm text-on-surface-muted">Solved</span>
                <span class="font-code text-card-title text-on-surface tabular-nums">{{ mySolvedCount }} problems solved</span>
              </div>
            </div>
          </section>
        }

        @if (unavailableMessage) {
          <div class="rounded border border-outline bg-surface-subtle px-lg py-md font-body text-body-sm text-on-surface-muted">
            {{ unavailableMessage }}
          </div>
        }

        <!-- Main Table -->
        <section aria-labelledby="top-10-heading" class="flex flex-col gap-md">
          <h2 id="top-10-heading" class="font-section text-section-heading text-on-surface">Leaderboard</h2>

          @if (entries.length === 0) {
            <div class="rounded border border-outline bg-surface py-section px-2xl text-center font-body text-body-sm text-on-surface-muted">
              No ranked submissions yet.
            </div>
          } @else {
            <div class="w-full overflow-x-auto rounded border border-outline bg-surface">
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
                  @for (row of entries; track row.username) {
                    <tr class="hover:bg-surface-subtle transition-colors duration-state-change">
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
      }
    </main>
  `
})
export class RankingComponent implements OnInit {
  private readonly http = inject(HttpClient);

  loading = true;
  unavailableMessage = '';
  myRank: number | null = null;
  totalUsers = 0;
  myPoints = 0;
  mySolvedCount = 0;
  entries: RankingEntry[] = [];

  ngOnInit() {
    this.http.get<RankingResponse | RankingEntry[]>('/api/ranking').subscribe({
      next: (res) => {
        this.loading = false;
        if (Array.isArray(res)) {
          this.entries = res;
        } else {
          this.entries = res.entries ?? [];
          this.myRank = res.myRank ?? null;
          this.totalUsers = res.totalUsers ?? this.entries.length;
          this.myPoints = res.myPoints ?? 0;
          this.mySolvedCount = res.mySolvedCount ?? 0;
        }
      },
      error: (err) => {
        this.loading = false;
        if (err?.status === 404 || err?.status === 0) {
          this.unavailableMessage = 'Ranking endpoint (/api/ranking) is not yet available in this backend instance.';
        } else {
          this.unavailableMessage = err?.error?.message || 'Unable to load ranking.';
        }
      }
    });
  }
}
