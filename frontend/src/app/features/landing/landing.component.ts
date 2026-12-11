import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';

@Component({
  selector: 'app-landing',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <div class="w-full max-w-7xl mx-auto px-page-x py-section flex flex-col gap-section">
      <!-- Hero Section (Left-aligned copy + Right static Java code panel) -->
      <section aria-labelledby="hero-title" class="grid grid-cols-1 lg:grid-cols-12 gap-2xl items-start pt-md pb-lg border-b border-outline">
        <div class="lg:col-span-6 flex flex-col gap-lg pt-sm">
          <h1 id="hero-title" class="font-title text-page-title text-on-surface text-balance">
            Practice your course exercises with instant automatic verdicts
          </h1>
          <p class="font-body text-body-md text-on-surface-muted text-pretty max-w-prose">
            A teacher-driven practice platform for software engineering students.
          </p>
          <div class="flex flex-wrap items-center gap-md pt-xs">
            @if (auth.isLoggedIn()) {
              <a
                routerLink="/problems"
                class="inline-flex items-center justify-center px-lg py-sm rounded bg-primary text-on-primary hover:bg-primary-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary transition-colors duration-state-change ease-state-change font-label text-label-md"
              >
                Browse problems
              </a>
              <a
                routerLink="/submissions"
                class="inline-flex items-center justify-center px-lg py-sm rounded bg-surface text-on-surface border border-outline hover:bg-surface-subtle hover:border-outline-strong focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary transition-colors duration-state-change ease-state-change font-label text-label-md"
              >
                My submissions
              </a>
            } @else {
              <a
                routerLink="/register"
                class="inline-flex items-center justify-center px-lg py-sm rounded bg-primary text-on-primary hover:bg-primary-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary transition-colors duration-state-change ease-state-change font-label text-label-md"
              >
                Create account
              </a>
              <a
                routerLink="/login"
                class="inline-flex items-center justify-center px-lg py-sm rounded bg-surface text-on-surface border border-outline hover:bg-surface-subtle hover:border-outline-strong focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary transition-colors duration-state-change ease-state-change font-label text-label-md"
              >
                Log in
              </a>
            }
          </div>
        </div>

        <div class="lg:col-span-6">
          <div class="rounded border border-outline bg-surface-subtle overflow-hidden">
            <div class="px-lg py-sm border-b border-outline bg-surface flex items-center justify-between">
              <span class="font-code text-code-sm text-on-surface-muted">BinarySearch.java</span>
              <span class="font-code text-code-sm text-on-surface-muted">Java 17</span>
            </div>
            <pre class="p-lg font-code text-code-md text-on-surface overflow-x-auto"><code>{{ sampleCode }}</code></pre>
            <div class="px-lg py-md border-t border-outline bg-surface flex flex-wrap items-center justify-between gap-md">
              <div class="flex items-center gap-md">
                <span role="status" class="inline-flex items-center gap-xs px-sm py-xs rounded-sm border border-verdict-accepted bg-verdict-accepted-bg text-on-verdict-accepted-bg font-label text-label-sm">
                  <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <polyline points="20 6 9 17 4 12"/>
                  </svg>
                  Accepted
                </span>
                <span class="font-code text-code-sm text-on-surface tabular-nums">12/12 tests passed</span>
              </div>
              <span class="font-code text-code-sm text-on-surface-muted tabular-nums">84 ms</span>
            </div>
          </div>
        </div>
      </section>

      <!-- How it works Section -->
      <section aria-labelledby="how-it-works-title" class="flex flex-col gap-lg">
        <h2 id="how-it-works-title" class="font-section text-section-heading text-on-surface">How it works</h2>

        <ol class="grid grid-cols-1 md:grid-cols-3 gap-2xl">
          <li class="flex flex-col gap-sm pt-md border-t border-outline">
            <div class="flex items-center gap-sm text-on-surface-muted">
              <svg class="w-4 h-4 text-primary" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/>
                <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>
              </svg>
              <span class="font-code text-code-sm text-on-surface-muted tabular-nums">1</span>
            </div>
            <p class="font-label text-label-md text-on-surface">Pick an exercise from your course</p>
          </li>

          <li class="flex flex-col gap-sm pt-md border-t border-outline">
            <div class="flex items-center gap-sm text-on-surface-muted">
              <svg class="w-4 h-4 text-primary" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <polyline points="16 18 22 12 16 6"/>
                <polyline points="8 6 2 12 8 18"/>
              </svg>
              <span class="font-code text-code-sm text-on-surface-muted tabular-nums">2</span>
            </div>
            <p class="font-label text-label-md text-on-surface">Write and submit your code</p>
          </li>

          <li class="flex flex-col gap-sm pt-md border-t border-outline">
            <div class="flex items-center gap-sm text-on-surface-muted">
              <svg class="w-4 h-4 text-primary" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
                <path d="m9 12 2 2 4-4"/>
              </svg>
              <span class="font-code text-code-sm text-on-surface-muted tabular-nums">3</span>
            </div>
            <p class="font-label text-label-md text-on-surface">Get a verdict from an isolated sandbox</p>
          </li>
        </ol>
      </section>

      <!-- Verdicts Section -->
      <section aria-labelledby="verdicts-title" class="flex flex-col gap-lg">
        <h2 id="verdicts-title" class="font-section text-section-heading text-on-surface">Verdicts</h2>

        <div class="w-full overflow-x-auto rounded border border-outline bg-surface">
          <table class="w-full text-left border-collapse">
            <thead>
              <tr class="bg-surface-subtle border-b border-outline">
                <th scope="col" class="px-lg py-md text-on-surface-muted w-24 font-label text-label-sm">Code</th>
                <th scope="col" class="px-lg py-md text-on-surface-muted w-64 font-label text-label-sm">Status</th>
                <th scope="col" class="px-lg py-md text-on-surface-muted font-label text-label-sm">Meaning</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-outline">
              <tr>
                <td class="px-lg py-md"><span class="font-code text-code-sm text-on-surface">AC</span></td>
                <td class="px-lg py-md">
                  <span role="status" class="inline-flex items-center gap-xs px-sm py-xs rounded-sm border border-verdict-accepted bg-verdict-accepted-bg text-on-verdict-accepted-bg font-label text-label-sm">
                    <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>
                    Accepted
                  </span>
                </td>
                <td class="px-lg py-md font-body text-body-sm text-on-surface-muted">All hidden and sample test cases passed within the time and memory limits.</td>
              </tr>
              <tr>
                <td class="px-lg py-md"><span class="font-code text-code-sm text-on-surface">WA</span></td>
                <td class="px-lg py-md">
                  <span role="status" class="inline-flex items-center gap-xs px-sm py-xs rounded-sm border border-verdict-wa bg-verdict-wa-bg text-on-verdict-wa-bg font-label text-label-sm">
                    <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                    Wrong Answer
                  </span>
                </td>
                <td class="px-lg py-md font-body text-body-sm text-on-surface-muted">Program output did not match the expected output on one or more test cases.</td>
              </tr>
              <tr>
                <td class="px-lg py-md"><span class="font-code text-code-sm text-on-surface">TLE</span></td>
                <td class="px-lg py-md">
                  <span role="status" class="inline-flex items-center gap-xs px-sm py-xs rounded-sm border border-verdict-tle bg-verdict-tle-bg text-on-verdict-tle-bg font-label text-label-sm">
                    <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
                    Time Limit Exceeded
                  </span>
                </td>
                <td class="px-lg py-md font-body text-body-sm text-on-surface-muted">Execution exceeded the CPU time limit configured for the exercise.</td>
              </tr>
              <tr>
                <td class="px-lg py-md"><span class="font-code text-code-sm text-on-surface">CE</span></td>
                <td class="px-lg py-md">
                  <span role="status" class="inline-flex items-center gap-xs px-sm py-xs rounded-sm border border-outline-strong bg-verdict-neutral-bg text-on-verdict-neutral-bg font-label text-label-sm">
                    <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
                    Compilation Error
                  </span>
                </td>
                <td class="px-lg py-md font-body text-body-sm text-on-surface-muted">Source code failed to compile; compiler diagnostics are shown in the submission log.</td>
              </tr>
              <tr>
                <td class="px-lg py-md"><span class="font-code text-code-sm text-on-surface">RE</span></td>
                <td class="px-lg py-md">
                  <span role="status" class="inline-flex items-center gap-xs px-sm py-xs rounded-sm border border-outline-strong bg-verdict-neutral-bg text-on-verdict-neutral-bg font-label text-label-sm">
                    <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="4 17 10 11 4 5"/><line x1="12" y1="19" x2="20" y2="19"/></svg>
                    Runtime Error
                  </span>
                </td>
                <td class="px-lg py-md font-body text-body-sm text-on-surface-muted">Program terminated abnormally during execution (uncaught exception or non-zero exit code).</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </div>
  `
})
export class LandingComponent {
  readonly auth = inject(AuthService);

  readonly sampleCode = `public class BinarySearch {
    public static int search(int[] nums, int target) {
        int lo = 0, hi = nums.length - 1;
        while (lo <= hi) {
            int mid = lo + (hi - lo) / 2;
            if (nums[mid] == target) return mid;
            if (nums[mid] < target) lo = mid + 1;
            else hi = mid - 1;
        }
        return -1;
    }
}`;
}
