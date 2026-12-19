import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';

@Component({
  selector: 'app-landing',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <div class="w-full flex flex-col">
      <!-- Hero Section (Synced with Figma Screen 01) -->
      <section aria-labelledby="hero-title" class="w-full ca-hero-gradient border-b border-outline">
        <div class="max-w-[1360px] mx-auto px-page-x py-section lg:py-16 grid grid-cols-1 lg:grid-cols-12 gap-2xl items-center">
          <div class="lg:col-span-6 flex flex-col gap-lg ca-animate-in">
            <div class="inline-flex items-center gap-sm px-md py-1.5 rounded-full bg-primary-tint border border-blue-200 w-fit">
              <span class="w-2 h-2 rounded-full bg-primary" aria-hidden="true"></span>
              <span class="font-label text-label-sm text-on-primary-tint">ENSIASD Taroudant · Jakarta EE 10 + Docker Sandbox</span>
            </div>

            <h1 id="hero-title" class="font-title font-extrabold text-[34px] sm:text-[42px] leading-[1.15] tracking-[-0.03em] text-on-surface text-balance">
              Master course algorithms with instant sandbox verdicts.
            </h1>

            <p class="font-body text-[16px] leading-[26px] text-on-surface-muted text-pretty max-w-xl">
              A teacher-curated coding judge built for software engineering classes. Write Java or Python, test visible samples, and receive real-time automated feedback on hidden tests.
            </p>

            <div class="flex flex-wrap items-center gap-md pt-xs">
              @if (auth.isLoggedIn()) {
                <a
                  [routerLink]="auth.landingPath() ?? '/login'"
                  class="inline-flex items-center justify-center px-xl py-md rounded ca-btn-primary font-label text-label-md"
                >
                  Browse problems
                </a>
                <a
                  routerLink="/submissions"
                  class="inline-flex items-center justify-center px-xl py-md rounded ca-btn-secondary font-label text-label-md"
                >
                  My submissions
                </a>
              } @else {
                <a
                  routerLink="/register"
                  class="inline-flex items-center justify-center px-xl py-md rounded ca-btn-primary font-label text-label-md"
                >
                  Create student account
                </a>
                <a
                  routerLink="/login"
                  class="inline-flex items-center justify-center px-xl py-md rounded ca-btn-secondary font-label text-label-md"
                >
                  Sign in to workspace
                </a>
              }
            </div>

            <!-- Trust Metrics Strip -->
            <div class="grid grid-cols-3 gap-lg pt-lg mt-xs border-t border-outline/80">
              <div class="flex flex-col gap-0.5">
                <span class="font-title font-bold text-body-md text-on-surface">Java 21 &amp; Python 3</span>
                <span class="font-body text-label-sm text-on-surface-muted">Multi-language runners</span>
              </div>
              <div class="flex flex-col gap-0.5">
                <span class="font-title font-bold text-body-md text-on-surface">&lt; 2s Isolation</span>
                <span class="font-body text-label-sm text-on-surface-muted">Docker container sandbox</span>
              </div>
              <div class="flex flex-col gap-0.5">
                <span class="font-title font-bold text-body-md text-on-surface">100% Hidden Tests</span>
                <span class="font-body text-label-sm text-on-surface-muted">Zero test leakage</span>
              </div>
            </div>
          </div>

          <!-- Dark IDE Preview Window -->
          <div class="lg:col-span-6 ca-animate-in">
            <div class="rounded-[16px] overflow-hidden bg-[#0B1120] border border-[#1E293B] shadow-hero-ide ca-float">
              <!-- Window Chrome -->
              <div class="px-lg py-md bg-[#111827] border-b border-[#1E293B] flex items-center justify-between">
                <div class="flex items-center gap-md">
                  <div class="flex items-center gap-1.5" aria-hidden="true">
                    <span class="w-2.5 h-2.5 rounded-full bg-rose-500"></span>
                    <span class="w-2.5 h-2.5 rounded-full bg-amber-400"></span>
                    <span class="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
                  </div>
                  <span class="font-code text-code-sm font-medium text-slate-200">BinarySearch.java</span>
                </div>
                <span class="px-2 py-0.5 rounded bg-[#1E293B] font-code text-[11px] text-slate-400">Java 21 · Docker</span>
              </div>

              <!-- Syntax Highlighted Code -->
              <div class="p-xl font-code text-code-md leading-[22px] overflow-x-auto">
                @for (line of highlightedLines; track line.num) {
                  <div class="flex items-start gap-lg whitespace-pre">
                    <span class="w-6 shrink-0 text-right text-slate-600 select-none tabular-nums">{{ line.num }}</span>
                    <span [ngClass]="line.color">{{ line.code }}</span>
                  </div>
                }
              </div>

              <!-- Live Verdict Strip -->
              <div class="px-lg py-md bg-emerald-950/60 border-t border-emerald-500/30 flex items-center justify-between gap-md">
                <div class="flex items-center gap-sm">
                  <span class="w-2 h-2 rounded-full bg-emerald-400" aria-hidden="true"></span>
                  <span class="font-label text-label-md text-emerald-300">Accepted · 12 / 12 tests passed</span>
                </div>
                <span class="font-code text-code-sm text-emerald-200 tabular-nums">34 ms · 28 MB</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- Main Lower Sections -->
      <div class="w-full max-w-[1360px] mx-auto px-page-x py-section flex flex-col gap-section">
        <!-- How it works Section -->
        <section aria-labelledby="how-it-works-title" class="flex flex-col gap-xl">
          <div class="flex flex-col gap-xs">
            <h2 id="how-it-works-title" class="font-section text-[24px] leading-[32px] font-bold text-on-surface">How CodeArena works</h2>
            <p class="font-body text-body-md text-on-surface-muted">Three streamlined steps from course assignment to verified submission.</p>
          </div>

          <ol class="grid grid-cols-1 md:grid-cols-3 gap-xl ca-stagger">
            <li class="ca-card ca-card-interactive p-xl flex flex-col gap-md">
              <span class="inline-flex items-center px-2.5 py-1 rounded bg-primary-tint text-on-primary-tint font-code text-[11px] font-bold w-fit">STEP 01</span>
              <h3 class="font-title font-bold text-[17px] text-on-surface">Pick a course exercise</h3>
              <p class="font-body text-body-md text-on-surface-muted">Filter teacher-curated problems by class, chapter tags, and difficulty level.</p>
            </li>

            <li class="ca-card ca-card-interactive p-xl flex flex-col gap-md">
              <span class="inline-flex items-center px-2.5 py-1 rounded bg-indigo-50 text-indigo-700 font-code text-[11px] font-bold w-fit">STEP 02</span>
              <h3 class="font-title font-bold text-[17px] text-on-surface">Write &amp; test in the browser</h3>
              <p class="font-body text-body-md text-on-surface-muted">Code in Java 21 or Python 3 with CodeMirror 6 and run visible sample cases instantly.</p>
            </li>

            <li class="ca-card ca-card-interactive p-xl flex flex-col gap-md">
              <span class="inline-flex items-center px-2.5 py-1 rounded bg-verdict-accepted-bg text-on-verdict-accepted-bg font-code text-[11px] font-bold w-fit">STEP 03</span>
              <h3 class="font-title font-bold text-[17px] text-on-surface">Get isolated Docker verdicts</h3>
              <p class="font-body text-body-md text-on-surface-muted">Submit to the bounded async worker for secure compilation and hidden test grading.</p>
            </li>
          </ol>
        </section>

        <!-- Verdicts Section -->
        <section aria-labelledby="verdicts-title" class="flex flex-col gap-xl">
          <div class="flex flex-col gap-xs">
            <h2 id="verdicts-title" class="font-section text-[24px] leading-[32px] font-bold text-on-surface">Automated Judge Verdicts</h2>
            <p class="font-body text-body-md text-on-surface-muted">Every submission receives a deterministic verdict from our isolated container judge.</p>
          </div>

          <div class="w-full overflow-x-auto ca-card overflow-hidden">
            <table class="w-full text-left border-collapse">
              <thead>
                <tr class="bg-surface-subtle border-b border-outline">
                  <th scope="col" class="px-xl py-md text-on-surface-muted w-24 font-label text-label-sm uppercase tracking-wider">Code</th>
                  <th scope="col" class="px-xl py-md text-on-surface-muted w-56 font-label text-label-sm uppercase tracking-wider">Status</th>
                  <th scope="col" class="px-xl py-md text-on-surface-muted font-label text-label-sm uppercase tracking-wider">Meaning</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-outline/70">
                <tr class="hover:bg-surface-subtle/60 transition-colors">
                  <td class="px-xl py-lg"><span class="font-code font-bold text-code-md text-on-surface">AC</span></td>
                  <td class="px-xl py-lg">
                    <span role="status" class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border border-verdict-accepted bg-verdict-accepted-bg text-on-verdict-accepted-bg font-label text-label-sm">
                      <span class="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                      Accepted
                    </span>
                  </td>
                  <td class="px-xl py-lg font-body text-body-md text-on-surface-muted">All hidden and sample test cases passed within the time and memory limits.</td>
                </tr>
                <tr class="hover:bg-surface-subtle/60 transition-colors">
                  <td class="px-xl py-lg"><span class="font-code font-bold text-code-md text-on-surface">WA</span></td>
                  <td class="px-xl py-lg">
                    <span role="status" class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border border-verdict-wa bg-verdict-wa-bg text-on-verdict-wa-bg font-label text-label-sm">
                      <span class="w-1.5 h-1.5 rounded-full bg-rose-500"></span>
                      Wrong Answer
                    </span>
                  </td>
                  <td class="px-xl py-lg font-body text-body-md text-on-surface-muted">Program output did not match the expected output on one or more test cases.</td>
                </tr>
                <tr class="hover:bg-surface-subtle/60 transition-colors">
                  <td class="px-xl py-lg"><span class="font-code font-bold text-code-md text-on-surface">TLE</span></td>
                  <td class="px-xl py-lg">
                    <span role="status" class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border border-verdict-tle bg-verdict-tle-bg text-on-verdict-tle-bg font-label text-label-sm">
                      <span class="w-1.5 h-1.5 rounded-full bg-amber-500"></span>
                      Time Limit
                    </span>
                  </td>
                  <td class="px-xl py-lg font-body text-body-md text-on-surface-muted">Execution exceeded the CPU time limit configured for the exercise.</td>
                </tr>
                <tr class="hover:bg-surface-subtle/60 transition-colors">
                  <td class="px-xl py-lg"><span class="font-code font-bold text-code-md text-on-surface">CE</span></td>
                  <td class="px-xl py-lg">
                    <span role="status" class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border border-outline-strong bg-verdict-neutral-bg text-on-verdict-neutral-bg font-label text-label-sm">
                      <span class="w-1.5 h-1.5 rounded-full bg-slate-500"></span>
                      Compile Error
                    </span>
                  </td>
                  <td class="px-xl py-lg font-body text-body-md text-on-surface-muted">Source code failed to compile; compiler diagnostics are shown in the submission log.</td>
                </tr>
                <tr class="hover:bg-surface-subtle/60 transition-colors">
                  <td class="px-xl py-lg"><span class="font-code font-bold text-code-md text-on-surface">RE</span></td>
                  <td class="px-xl py-lg">
                    <span role="status" class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border border-outline-strong bg-verdict-neutral-bg text-on-verdict-neutral-bg font-label text-label-sm">
                      <span class="w-1.5 h-1.5 rounded-full bg-slate-500"></span>
                      Runtime Error
                    </span>
                  </td>
                  <td class="px-xl py-lg font-body text-body-md text-on-surface-muted">Program terminated abnormally during execution (uncaught exception or non-zero exit code).</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  `
})
export class LandingComponent implements OnInit {
  readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  ngOnInit() {
    this.auth.ensureSessionLoaded().subscribe((user) => {
      const destination = user ? this.auth.landingPath() : null;
      if (destination) {
        this.router.navigateByUrl(destination);
      }
    });
  }

  readonly highlightedLines = [
    { num: '01', code: 'public class BinarySearch {', color: 'text-blue-300' },
    { num: '02', code: '    public static int search(int[] nums, int target) {', color: 'text-slate-100' },
    { num: '03', code: '        int lo = 0, hi = nums.length - 1;', color: 'text-slate-300' },
    { num: '04', code: '        while (lo <= hi) {', color: 'text-violet-300' },
    { num: '05', code: '            int mid = lo + (hi - lo) / 2;', color: 'text-slate-100' },
    { num: '06', code: '            if (nums[mid] == target) return mid;', color: 'text-emerald-300' },
    { num: '07', code: '            if (nums[mid] < target) lo = mid + 1;', color: 'text-slate-300' },
    { num: '08', code: '            else hi = mid - 1;', color: 'text-slate-300' },
    { num: '09', code: '        }', color: 'text-violet-300' },
    { num: '10', code: '        return -1;', color: 'text-rose-300' },
    { num: '11', code: '    }', color: 'text-slate-100' },
    { num: '12', code: '}', color: 'text-blue-300' },
  ];
}
