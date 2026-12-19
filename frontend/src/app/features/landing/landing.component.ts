import { AfterViewInit, Component, ElementRef, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';

interface DemoTest {
  id: number;
  label: string;
  hidden: boolean;
  state: 'idle' | 'running' | 'ac' | 'wa';
  ms: number;
}

interface VerdictSpec {
  code: 'AC' | 'WA' | 'TLE' | 'CE' | 'RE';
  title: string;
  badgeClass: string;
  dotClass: string;
  exitCode: string;
  signal: string;
  summary: string;
  terminal: string[];
}

@Component({
  selector: 'app-landing',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <div class="relative w-full ca-obsidian overflow-hidden">
      <!-- ==================== HERO SECTION (Interactive Obsidian + Kinetic Spotlight) ==================== -->
      <section
        aria-labelledby="hero-title"
        (mousemove)="onHeroMove($event)"
        class="relative w-full ca-grid-bg border-b border-white/10"
      >
        <!-- Cursor-reactive ambient emerald spotlight -->
        <div
          class="pointer-events-none absolute inset-0 transition-opacity duration-500"
          [style.background]="'radial-gradient(640px circle at ' + mouseX() + 'px ' + mouseY() + 'px, rgba(16, 185, 129, 0.14), transparent 60%)'"
          aria-hidden="true"
        ></div>

        <!-- Drifting Aurora Orbs -->
        <div class="pointer-events-none absolute -top-32 -left-24 w-[520px] h-[520px] rounded-full ca-aurora-emerald blur-3xl" aria-hidden="true"></div>
        <div class="pointer-events-none absolute top-20 -right-24 w-[460px] h-[460px] rounded-full ca-aurora-amber blur-3xl" aria-hidden="true"></div>

        <div class="relative z-10 max-w-[1360px] mx-auto px-page-x pt-14 pb-20 lg:pt-20 lg:pb-24 grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-10 items-center">
          <!-- Left Editorial Typography -->
          <div class="lg:col-span-6 flex flex-col gap-6 ca-animate-in">
            <div class="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-white/[0.04] border border-emerald-500/30 w-fit backdrop-blur-md">
              <span class="relative flex h-2 w-2" aria-hidden="true">
                <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span class="relative inline-flex rounded-full h-2 w-2 bg-emerald-400"></span>
              </span>
              <span class="font-code text-[11.5px] font-medium tracking-wide text-emerald-300 uppercase">
                ENSIASD Taroudant · Live Docker Judge
              </span>
            </div>

            <h1 id="hero-title" class="font-title font-bold text-[42px] sm:text-[56px] lg:text-[62px] leading-[1.04] tracking-[-0.04em] text-white">
              Code. Compile.
              <span class="block text-transparent bg-clip-text bg-gradient-to-r from-emerald-300 via-emerald-400 to-amber-300">
                Prove it in real time.
              </span>
            </h1>

            <p class="font-body text-[17px] leading-[28px] text-slate-400 max-w-xl">
              An academic coding arena engineered on <span class="text-slate-200 font-medium">Jakarta EE 10</span> and isolated <span class="text-slate-200 font-medium">Docker sandboxes</span>. Solve teacher-curated exercises in Java or Python and get deterministic verdicts in milliseconds.
            </p>

            <!-- Action Buttons -->
            <div class="flex flex-wrap items-center gap-3.5 pt-2">
              @if (auth.isLoggedIn()) {
                <a
                  [routerLink]="auth.landingPath() ?? '/login'"
                  class="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl ca-btn-emerald font-title text-[15px]"
                >
                  Open Workspace
                  <span aria-hidden="true">→</span>
                </a>
                <a
                  routerLink="/submissions"
                  class="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl ca-btn-ghost-dark font-title text-[15px]"
                >
                  My Submissions
                </a>
              } @else {
                <a
                  routerLink="/register"
                  class="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl ca-btn-emerald font-title text-[15px]"
                >
                  Start Solving Free
                  <span aria-hidden="true">→</span>
                </a>
                <a
                  routerLink="/login"
                  class="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl ca-btn-ghost-dark font-title text-[15px]"
                >
                  Sign In to Class
                </a>
              }
            </div>

            <!-- Sharp Engineering KPIs -->
            <div class="grid grid-cols-3 gap-6 pt-6 mt-2 border-t border-white/10">
              <div class="flex flex-col gap-1">
                <span class="font-title font-bold text-[24px] text-white tabular-nums">12+</span>
                <span class="font-code text-[11px] uppercase tracking-wider text-slate-400">Course Problems</span>
              </div>
              <div class="flex flex-col gap-1">
                <span class="font-title font-bold text-[24px] text-emerald-400 tabular-nums">0 ms</span>
                <span class="font-code text-[11px] uppercase tracking-wider text-slate-400">Net Access Inside</span>
              </div>
              <div class="flex flex-col gap-1">
                <span class="font-title font-bold text-[24px] text-amber-300 tabular-nums">2</span>
                <span class="font-code text-[11px] uppercase tracking-wider text-slate-400">Java 21 &amp; Python 3</span>
              </div>
            </div>
          </div>

          <!-- Right: LIVE INTERACTIVE SANDBOX SIMULATOR -->
          <div class="lg:col-span-6 ca-animate-in">
            <div class="relative rounded-2xl overflow-hidden bg-[#0B101D] border border-white/15 shadow-[0_32px_80px_-20px_rgba(0,0,0,0.85),0_0_40px_-12px_rgba(16,185,129,0.2)]">
              <!-- Animated emerald scan beam while running -->
              @if (simRunning()) {
                <div class="absolute top-0 left-0 right-0 h-[2px] overflow-hidden z-20" aria-hidden="true">
                  <div class="w-1/2 h-full ca-scanline"></div>
                </div>
              }

              <!-- IDE Chrome Header with Interactive Language Switcher -->
              <div class="px-4 py-3 bg-[#101726] border-b border-white/10 flex flex-wrap items-center justify-between gap-2">
                <div class="flex items-center gap-3">
                  <div class="flex items-center gap-1.5" aria-hidden="true">
                    <span class="w-2.5 h-2.5 rounded-full bg-rose-500/90"></span>
                    <span class="w-2.5 h-2.5 rounded-full bg-amber-400/90"></span>
                    <span class="w-2.5 h-2.5 rounded-full bg-emerald-400/90"></span>
                  </div>
                  <div class="flex items-center rounded-lg bg-black/40 p-0.5 border border-white/10">
                    <button
                      type="button"
                      (click)="switchLang('java')"
                      class="px-2.5 py-1 rounded-md font-code text-[11.5px] transition-all"
                      [ngClass]="demoLang() === 'java' ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30' : 'text-slate-400 hover:text-slate-200'"
                    >
                      Main.java
                    </button>
                    <button
                      type="button"
                      (click)="switchLang('python')"
                      class="px-2.5 py-1 rounded-md font-code text-[11.5px] transition-all"
                      [ngClass]="demoLang() === 'python' ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30' : 'text-slate-400 hover:text-slate-200'"
                    >
                      solution.py
                    </button>
                  </div>
                </div>

                <div class="flex items-center gap-2">
                  <button
                    type="button"
                    (click)="toggleBuggy()"
                    class="px-2.5 py-1 rounded-md font-code text-[11px] border transition-all"
                    [ngClass]="simulateBug() ? 'border-rose-500/50 bg-rose-500/15 text-rose-300' : 'border-white/10 bg-white/5 text-slate-400 hover:text-slate-200'"
                  >
                    {{ simulateBug() ? 'Mode: Buggy (WA)' : 'Mode: Optimal (AC)' }}
                  </button>
                  <button
                    type="button"
                    (click)="runSimulation()"
                    [disabled]="simRunning()"
                    class="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-emerald-500 text-[#04130D] font-code text-[11.5px] font-bold hover:bg-emerald-400 disabled:opacity-50 transition-all"
                  >
                    <span>{{ simRunning() ? 'Running...' : '▶ Run Judge' }}</span>
                  </button>
                </div>
              </div>

              <!-- Code Body -->
              <div class="px-5 py-4 font-code text-[12.5px] leading-[21px] overflow-x-auto bg-[#080C17]">
                @for (line of currentCodeLines(); track line.num) {
                  <div
                    class="flex items-start gap-4 whitespace-pre px-2 rounded transition-colors duration-200"
                    [ngClass]="line.highlight ? (simulateBug() ? 'bg-rose-500/15' : 'bg-emerald-500/10') : ''"
                  >
                    <span class="w-5 shrink-0 text-right text-slate-600 select-none tabular-nums">{{ line.num }}</span>
                    <span [ngClass]="line.color">{{ line.code }}</span>
                  </div>
                }
                <div class="flex items-center gap-4 px-2 pt-2 text-[11px] text-slate-500">
                  <span class="w-5"></span>
                  <span>$ docker run --rm --network=none --read-only --memory=256m codearena-runner-{{ demoLang() }}:local<span class="ca-typing-cursor"></span></span>
                </div>
              </div>

              <!-- Live Animated Test Execution Matrix -->
              <div class="p-4 bg-[#0D1322] border-t border-white/10 flex flex-col gap-3">
                <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  @for (tc of demoTests(); track tc.id) {
                    <div
                      class="px-3 py-2 rounded-lg border font-code text-[11.5px] flex flex-col gap-1 transition-all duration-300"
                      [ngClass]="{
                        'border-white/10 bg-white/[0.02] text-slate-500': tc.state === 'idle',
                        'border-amber-400/50 bg-amber-500/10 text-amber-300 scale-[1.02]': tc.state === 'running',
                        'border-emerald-500/40 bg-emerald-500/10 text-emerald-300': tc.state === 'ac',
                        'border-rose-500/50 bg-rose-500/15 text-rose-300 scale-[1.02]': tc.state === 'wa'
                      }"
                    >
                      <div class="flex items-center justify-between">
                        <span class="font-semibold">{{ tc.label }}</span>
                        @if (tc.hidden) {
                          <span class="text-[9px] px-1 py-0.5 rounded bg-white/10 text-slate-300">HIDDEN</span>
                        }
                      </div>
                      <div class="flex items-center justify-between text-[11px]">
                        <span>
                          @switch (tc.state) {
                            @case ('idle') { Queued }
                            @case ('running') { Testing… }
                            @case ('ac') { ✓ AC }
                            @case ('wa') { ✕ WA }
                          }
                        </span>
                        <span class="tabular-nums opacity-80">{{ tc.state === 'ac' || tc.state === 'wa' ? tc.ms + 'ms' : '—' }}</span>
                      </div>
                    </div>
                  }
                </div>

                <!-- Live Verdict Footer Bar -->
                <div
                  class="px-3.5 py-2.5 rounded-xl border flex flex-wrap items-center justify-between gap-2 transition-all duration-300"
                  [ngClass]="{
                    'border-white/10 bg-white/[0.03] text-slate-400': simVerdict() === 'IDLE' || simVerdict() === 'RUNNING',
                    'border-emerald-500/40 bg-emerald-500/15 text-emerald-300 shadow-[0_0_24px_-6px_rgba(16,185,129,0.5)]': simVerdict() === 'AC',
                    'border-rose-500/40 bg-rose-500/15 text-rose-300 shadow-[0_0_24px_-6px_rgba(244,63,94,0.45)]': simVerdict() === 'WA'
                  }"
                >
                  <div class="flex items-center gap-2 font-title font-bold text-[13.5px]">
                    @if (simVerdict() === 'RUNNING') {
                      <span class="w-2 h-2 rounded-full bg-amber-400 animate-ping"></span>
                      <span>Executing in isolated container…</span>
                    } @else if (simVerdict() === 'AC') {
                      <span class="w-2 h-2 rounded-full bg-emerald-400"></span>
                      <span>ACCEPTED · 4 / 4 tests passed</span>
                    } @else if (simVerdict() === 'WA') {
                      <span class="w-2 h-2 rounded-full bg-rose-400"></span>
                      <span>WRONG ANSWER · Failed on Hidden Test #3 (details masked)</span>
                    } @else {
                      <span class="w-2 h-2 rounded-full bg-slate-500"></span>
                      <span>Ready — click Run Judge to watch live grading</span>
                    }
                  </div>
                  <span class="font-code text-[11.5px] opacity-85 tabular-nums">
                    {{ simVerdict() === 'AC' ? 'Max 24 ms · 28 MB' : simVerdict() === 'WA' ? 'Hidden I/O Protected' : 'Docker Sandbox' }}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- ==================== INFINITE MARQUEE TECH RIBBON ==================== -->
      <div class="w-full border-b border-white/10 bg-[#0A0E18] py-4 overflow-hidden select-none">
        <div class="ca-marquee-track flex items-center gap-10">
          @for (item of marqueeDouble; track $index) {
            <div class="flex items-center gap-10 shrink-0">
              <span class="font-code text-[12px] font-semibold tracking-[0.14em] uppercase text-slate-400">{{ item }}</span>
              <span class="w-1.5 h-1.5 rounded-full bg-emerald-500/70" aria-hidden="true"></span>
            </div>
          }
        </div>
      </div>

      <!-- ==================== BENTO ARCHITECTURE SHOWCASE ==================== -->
      <section class="max-w-[1360px] mx-auto px-page-x py-20 lg:py-24 flex flex-col gap-12 ca-reveal">
        <div class="flex flex-col gap-3 max-w-2xl">
          <span class="font-code text-[12px] font-semibold tracking-[0.14em] uppercase text-emerald-400">Engineered for Integrity</span>
          <h2 class="font-title font-bold text-[32px] sm:text-[42px] leading-[1.1] tracking-[-0.03em] text-white">
            Not a toy wrapper. A real systems architecture.
          </h2>
          <p class="font-body text-[16px] leading-[26px] text-slate-400">
            Every submission passes through JTA post-commit orchestration, a CPU-bounded concurrency semaphore, and disposable non-root Docker containers.
          </p>
        </div>

        <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <!-- Bento Card 1: Zero-Trust Sandbox -->
          <article class="lg:col-span-7 ca-bento-dark p-7 sm:p-8 flex flex-col justify-between gap-6">
            <div class="flex flex-col gap-2">
              <span class="font-code text-[11px] uppercase tracking-widest text-emerald-400">01 / CONTAINER ISOLATION</span>
              <h3 class="font-title font-bold text-[24px] text-white">Hardened Short-Lived Sandboxes</h3>
              <p class="font-body text-[14.5px] leading-[23px] text-slate-400">
                Student code compiles once and runs each test with an individual timeout inside a locked container — zero network, read-only filesystem, strict memory and process caps.
              </p>
            </div>
            <div class="flex flex-wrap gap-2">
              @for (flag of sandboxFlags; track flag) {
                <span class="px-3 py-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/25 font-code text-[12px] text-emerald-300">
                  {{ flag }}
                </span>
              }
            </div>
          </article>

          <!-- Bento Card 2: Async Pipeline -->
          <article class="lg:col-span-5 ca-bento-dark p-7 sm:p-8 flex flex-col justify-between gap-6">
            <div class="flex flex-col gap-2">
              <span class="font-code text-[11px] uppercase tracking-widest text-amber-300">02 / BOUNDED CONCURRENCY</span>
              <h3 class="font-title font-bold text-[24px] text-white">Crash-Safe Async Worker</h3>
              <p class="font-body text-[14.5px] leading-[23px] text-slate-400">
                Persisted as <code class="text-slate-200 font-code">PENDING</code> before dispatch, guarded by a fair <code class="text-slate-200 font-code">Semaphore</code>, and automatically resumed after server restarts.
              </p>
            </div>
            <div class="flex items-center justify-between gap-2 px-4 py-3 rounded-xl bg-black/40 border border-white/10 font-code text-[11.5px]">
              <span class="px-2.5 py-1 rounded bg-slate-800 text-slate-300">PENDING</span>
              <span class="text-emerald-400">→</span>
              <span class="px-2.5 py-1 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30">RUNNING</span>
              <span class="text-emerald-400">→</span>
              <span class="px-2.5 py-1 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">DONE</span>
            </div>
          </article>

          <!-- Bento Card 3: Class Podium Preview -->
          <article class="lg:col-span-5 ca-bento-dark p-7 sm:p-8 flex flex-col justify-between gap-6">
            <div class="flex flex-col gap-2">
              <span class="font-code text-[11px] uppercase tracking-widest text-sky-400">03 / CLASS LEADERBOARDS</span>
              <h3 class="font-title font-bold text-[24px] text-white">Fair Per-Class Standings</h3>
              <p class="font-body text-[14.5px] leading-[23px] text-slate-400">
                Teachers organize modules into classes with join codes. Points (1 / 2 / 3) count once at first Accepted submission so everyone competes on the same pool.
              </p>
            </div>
            <div class="flex flex-col gap-2.5">
              @for (row of miniPodium; track row.rank) {
                <div class="flex items-center justify-between px-3.5 py-2 rounded-xl bg-white/[0.03] border border-white/10">
                  <div class="flex items-center gap-3">
                    <span class="w-6 h-6 rounded-full flex items-center justify-center font-code text-[11px] font-bold" [ngClass]="row.badge">{{ row.rank }}</span>
                    <span class="font-code text-[12.5px] text-slate-200">{{ row.user }}</span>
                  </div>
                  <span class="font-code text-[12px] font-bold text-emerald-300 tabular-nums">{{ row.pts }} pts</span>
                </div>
              }
            </div>
          </article>

          <!-- Bento Card 4: Interactive Verdict Explorer -->
          <article class="lg:col-span-7 ca-bento-dark p-7 sm:p-8 flex flex-col justify-between gap-5">
            <div class="flex flex-wrap items-center justify-between gap-3">
              <div class="flex flex-col gap-1">
                <span class="font-code text-[11px] uppercase tracking-widest text-emerald-400">04 / INTERACTIVE VERDICT INSPECTOR</span>
                <h3 class="font-title font-bold text-[24px] text-white">Click a verdict to inspect judge output</h3>
              </div>
              <div class="flex flex-wrap gap-1.5">
                @for (v of verdicts; track v.code) {
                  <button
                    type="button"
                    (click)="selectedVerdict.set(v.code)"
                    class="px-3 py-1.5 rounded-lg font-code text-[12px] font-bold border transition-all duration-200"
                    [ngClass]="selectedVerdict() === v.code ? v.badgeClass + ' scale-105' : 'border-white/10 bg-white/[0.03] text-slate-400 hover:text-white'"
                  >
                    {{ v.code }}
                  </button>
                }
              </div>
            </div>

            @if (activeVerdict(); as av) {
              <div class="rounded-xl bg-[#070B14] border border-white/10 p-4 flex flex-col gap-3">
                <div class="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-white/10">
                  <div class="flex items-center gap-2.5">
                    <span class="w-2.5 h-2.5 rounded-full" [ngClass]="av.dotClass"></span>
                    <span class="font-title font-bold text-[16px] text-white">{{ av.code }} — {{ av.title }}</span>
                  </div>
                  <span class="font-code text-[11.5px] text-slate-400">{{ av.exitCode }} · {{ av.signal }}</span>
                </div>
                <p class="font-body text-[13.5px] text-slate-300">{{ av.summary }}</p>
                <div class="rounded-lg bg-black/50 p-3 font-code text-[12px] leading-[19px] text-slate-300 flex flex-col gap-0.5">
                  @for (tl of av.terminal; track $index) {
                    <span>{{ tl }}</span>
                  }
                </div>
              </div>
            }
          </article>
        </div>
      </section>

      <!-- ==================== FINAL CTA BANNER ==================== -->
      <section class="max-w-[1360px] mx-auto px-page-x pb-24 ca-reveal">
        <div class="relative rounded-3xl overflow-hidden border border-emerald-500/25 bg-gradient-to-br from-[#0D1A18] via-[#0B1220] to-[#090D16] p-10 sm:p-14 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8 shadow-[0_24px_70px_-20px_rgba(16,185,129,0.25)]">
          <div class="flex flex-col gap-3 max-w-xl">
            <span class="font-code text-[11.5px] uppercase tracking-widest text-emerald-400">Ready to enter the arena?</span>
            <h2 class="font-title font-bold text-[30px] sm:text-[38px] leading-[1.1] tracking-[-0.03em] text-white">
              Join your ENSIASD class and ship your first Accepted verdict.
            </h2>
          </div>
          <div class="flex flex-wrap items-center gap-3.5 shrink-0">
            <a routerLink="/register" class="inline-flex items-center gap-2 px-7 py-3.5 rounded-xl ca-btn-emerald font-title text-[15px]">
              Create Account →
            </a>
            <a routerLink="/login" class="inline-flex items-center gap-2 px-7 py-3.5 rounded-xl ca-btn-ghost-dark font-title text-[15px]">
              Sign In
            </a>
          </div>
        </div>
      </section>
    </div>
  `
})
export class LandingComponent implements OnInit, AfterViewInit, OnDestroy {
  readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly el = inject(ElementRef<HTMLElement>);

  mouseX = signal(320);
  mouseY = signal(220);
  demoLang = signal<'java' | 'python'>('java');
  simulateBug = signal(false);
  simRunning = signal(false);
  simVerdict = signal<'IDLE' | 'RUNNING' | 'AC' | 'WA'>('IDLE');
  selectedVerdict = signal<'AC' | 'WA' | 'TLE' | 'CE' | 'RE'>('AC');

  demoTests = signal<DemoTest[]>([
    { id: 1, label: 'Test #1', hidden: false, state: 'idle', ms: 11 },
    { id: 2, label: 'Test #2', hidden: false, state: 'idle', ms: 14 },
    { id: 3, label: 'Test #3', hidden: true, state: 'idle', ms: 19 },
    { id: 4, label: 'Test #4', hidden: true, state: 'idle', ms: 24 },
  ]);

  private timers: number[] = [];
  private observer?: IntersectionObserver;

  readonly marqueeItems = [
    'Jakarta EE 10',
    'WildFly Application Server',
    'PostgreSQL 16 Database-First',
    'Docker Isolated Runners',
    'Java 21 & Python 3',
    'CodeMirror 6 Dark IDE',
    'Hidden Test Protection',
    'Bounded Async Worker',
    'ENSIASD Taroudant',
  ];
  readonly marqueeDouble = [...this.marqueeItems, ...this.marqueeItems];

  readonly sandboxFlags = [
    '--network=none',
    '--read-only',
    '--memory=256m',
    '--cpus=0.5',
    '--pids-limit=64',
    'user: judge (uid 1000)',
  ];

  readonly miniPodium = [
    { rank: '1', user: 'yassine.bennani', pts: 24, badge: 'bg-amber-400/20 text-amber-300 border border-amber-400/40' },
    { rank: '2', user: 'salma.idrissi', pts: 21, badge: 'bg-slate-400/20 text-slate-200 border border-slate-400/40' },
    { rank: '3', user: 'omar.tazi', pts: 18, badge: 'bg-orange-400/20 text-orange-300 border border-orange-400/40' },
  ];

  readonly verdicts: VerdictSpec[] = [
    {
      code: 'AC',
      title: 'Accepted',
      badgeClass: 'border-emerald-500/50 bg-emerald-500/20 text-emerald-300',
      dotClass: 'bg-emerald-400',
      exitCode: 'exit 0',
      signal: 'comparator == match',
      summary: 'Every visible and hidden test case matched expected output within CPU and memory bounds.',
      terminal: [
        '✔ Compiled Main.java (312 ms)',
        '✔ 12 / 12 tests passed · max runtime 24 ms',
        '★ First solve recorded -> +2 pts added to class ranking',
      ],
    },
    {
      code: 'WA',
      title: 'Wrong Answer',
      badgeClass: 'border-rose-500/50 bg-rose-500/20 text-rose-300',
      dotClass: 'bg-rose-400',
      exitCode: 'exit 0',
      signal: 'diff detected',
      summary: 'Program exited cleanly, but stdout differed on a test case. Hidden test I/O is strictly masked.',
      terminal: [
        '✔ Test #1 (Sample): AC (11 ms)',
        '✔ Test #2 (Sample): AC (14 ms)',
        '✕ Test #3 (Hidden): WA — expected/actual output hidden by DTO policy',
      ],
    },
    {
      code: 'TLE',
      title: 'Time Limit Exceeded',
      badgeClass: 'border-amber-500/50 bg-amber-500/20 text-amber-300',
      dotClass: 'bg-amber-400',
      exitCode: 'exit 124',
      signal: 'SIGKILL timeout',
      summary: 'Per-test timeout killed the process inside the container before completion (e.g. O(N²) loop).',
      terminal: [
        '⏱ Running Test #4 with timeout=2000ms...',
        '✕ Container terminated by timeout guard (exit 124)',
        '→ Verdict: TLE · Check algorithmic complexity',
      ],
    },
    {
      code: 'CE',
      title: 'Compilation Error',
      badgeClass: 'border-sky-500/50 bg-sky-500/20 text-sky-300',
      dotClass: 'bg-sky-400',
      exitCode: 'javac exit 1',
      signal: 'no tests run',
      summary: 'Compilation failed before any test executed; safe truncated compiler diagnostics are returned.',
      terminal: [
        'Main.java:7: error: ";" expected',
        '        return mid',
        '                  ^  (1 error)',
      ],
    },
    {
      code: 'RE',
      title: 'Runtime Error',
      badgeClass: 'border-violet-500/50 bg-violet-500/20 text-violet-300',
      dotClass: 'bg-violet-400',
      exitCode: 'non-zero exit',
      signal: 'uncaught exception',
      summary: 'Process crashed during execution (e.g. ArrayIndexOutOfBoundsException or ZeroDivisionError).',
      terminal: [
        'Exception in thread "main" java.lang.ArrayIndexOutOfBoundsException',
        '✕ Test #2 terminated abnormally (exit 1)',
        '→ Verdict: RE (Runtime Error)',
      ],
    },
  ];

  ngOnInit() {
    this.auth.ensureSessionLoaded().subscribe((user) => {
      const destination = user ? this.auth.landingPath() : null;
      if (destination) {
        this.router.navigateByUrl(destination);
      }
    });
    // Auto-run the live sandbox simulation shortly after landing
    const id = window.setTimeout(() => this.runSimulation(), 650);
    this.timers.push(id);
  }

  ngAfterViewInit() {
    const nodes: NodeListOf<Element> = this.el.nativeElement.querySelectorAll('.ca-reveal');
    if (typeof IntersectionObserver === 'undefined') {
      nodes.forEach((node: Element) => node.classList.add('is-visible'));
      return;
    }
    this.observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            this.observer?.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.12 }
    );
    nodes.forEach((node: Element) => this.observer?.observe(node));
  }

  ngOnDestroy() {
    this.clearTimers();
    this.observer?.disconnect();
  }

  onHeroMove(event: MouseEvent) {
    const target = event.currentTarget as HTMLElement | null;
    if (!target) return;
    const rect = target.getBoundingClientRect();
    this.mouseX.set(Math.round(event.clientX - rect.left));
    this.mouseY.set(Math.round(event.clientY - rect.top));
  }

  switchLang(lang: 'java' | 'python') {
    this.demoLang.set(lang);
    this.runSimulation();
  }

  toggleBuggy() {
    this.simulateBug.update((v) => !v);
    this.runSimulation();
  }

  activeVerdict(): VerdictSpec {
    return this.verdicts.find((v) => v.code === this.selectedVerdict()) ?? this.verdicts[0];
  }

  currentCodeLines() {
    if (this.demoLang() === 'python') {
      return [
        { num: '01', code: 'def binary_search(nums: list[int], target: int) -> int:', color: 'text-sky-300', highlight: false },
        { num: '02', code: '    lo, hi = 0, len(nums) - 1', color: 'text-slate-300', highlight: false },
        { num: '03', code: '    while lo <= hi:', color: 'text-amber-300', highlight: false },
        { num: '04', code: this.simulateBug() ? '        mid = (lo + hi) // 2 + 1  # off-by-one!' : '        mid = lo + (hi - lo) // 2', color: this.simulateBug() ? 'text-rose-300' : 'text-emerald-300', highlight: true },
        { num: '05', code: '        if nums[mid] == target: return mid', color: 'text-slate-100', highlight: false },
        { num: '06', code: '        if nums[mid] < target: lo = mid + 1', color: 'text-slate-300', highlight: false },
        { num: '07', code: '        else: hi = mid - 1', color: 'text-slate-300', highlight: false },
        { num: '08', code: '    return -1', color: 'text-rose-300', highlight: false },
      ];
    }
    return [
      { num: '01', code: 'public class Main {', color: 'text-sky-300', highlight: false },
      { num: '02', code: '    static int binarySearch(int[] nums, int target) {', color: 'text-slate-100', highlight: false },
      { num: '03', code: '        int lo = 0, hi = nums.length - 1;', color: 'text-slate-300', highlight: false },
      { num: '04', code: '        while (lo <= hi) {', color: 'text-amber-300', highlight: false },
      { num: '05', code: this.simulateBug() ? '            int mid = (lo + hi) / 2 + 1; // off-by-one!' : '            int mid = lo + (hi - lo) / 2;', color: this.simulateBug() ? 'text-rose-300' : 'text-emerald-300', highlight: true },
      { num: '06', code: '            if (nums[mid] == target) return mid;', color: 'text-slate-100', highlight: false },
      { num: '07', code: '            if (nums[mid] < target) lo = mid + 1; else hi = mid - 1;', color: 'text-slate-300', highlight: false },
      { num: '08', code: '        } return -1;', color: 'text-rose-300', highlight: false },
      { num: '09', code: '    }', color: 'text-slate-100', highlight: false },
      { num: '10', code: '}', color: 'text-sky-300', highlight: false },
    ];
  }

  runSimulation() {
    this.clearTimers();
    this.simRunning.set(true);
    this.simVerdict.set('RUNNING');
    const isBuggy = this.simulateBug();

    this.demoTests.set([
      { id: 1, label: 'Test #1', hidden: false, state: 'idle', ms: 11 },
      { id: 2, label: 'Test #2', hidden: false, state: 'idle', ms: 14 },
      { id: 3, label: 'Test #3', hidden: true, state: 'idle', ms: 19 },
      { id: 4, label: 'Test #4', hidden: true, state: 'idle', ms: 24 },
    ]);

    [0, 1, 2, 3].forEach((idx) => {
      const startAt = 240 + idx * 380;
      const doneAt = startAt + 280;

      this.timers.push(window.setTimeout(() => {
        if (isBuggy && idx === 3) return;
        this.demoTests.update((list) => list.map((t, i) => (i === idx ? { ...t, state: 'running' } : t)));
      }, startAt));

      this.timers.push(window.setTimeout(() => {
        if (isBuggy && idx === 3) return;
        const outcome = isBuggy && idx === 2 ? 'wa' : 'ac';
        this.demoTests.update((list) => list.map((t, i) => (i === idx ? { ...t, state: outcome } : t)));

        if (isBuggy && idx === 2) {
          this.simRunning.set(false);
          this.simVerdict.set('WA');
        } else if (!isBuggy && idx === 3) {
          this.simRunning.set(false);
          this.simVerdict.set('AC');
        }
      }, doneAt));
    });
  }

  private clearTimers() {
    for (const id of this.timers) {
      window.clearTimeout(id);
    }
    this.timers = [];
  }
}
