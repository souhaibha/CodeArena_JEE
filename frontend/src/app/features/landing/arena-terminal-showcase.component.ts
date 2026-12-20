import {
  AfterViewInit,
  Component,
  HostListener,
  OnDestroy,
  computed,
  signal
} from '@angular/core';
import { CommonModule } from '@angular/common';

interface ArenaTestLine {
  label: string;
  timeMs: number;
}

interface ArenaScenario {
  id: string;
  fileName: string;
  lang: 'Java 21' | 'Python 3';
  command: string;
  points: string;
  runtimeMs: number;
  memoryMb: string;
  codeLines: readonly { ln: string; text: string; accent?: 'keyword' | 'emerald' | 'muted' }[];
  tests: readonly ArenaTestLine[];
}

const ARENA_SCENARIOS: readonly ArenaScenario[] = [
  {
    id: 'bfs',
    fileName: 'Main.java',
    lang: 'Java 21',
    command: 'codearena submit Main.java --problem shortest-path-bfs --judge docker',
    points: '+3 pts',
    runtimeMs: 14,
    memoryMb: '28.4 MB',
    codeLines: [
      { ln: '09', text: 'List<List<Integer>> adj = buildGraph(n, edges);', accent: 'muted' },
      { ln: '10', text: 'Queue<Integer> q = new ArrayDeque<>();', accent: 'keyword' },
      { ln: '11', text: 'Arrays.fill(dist, -1); dist[1] = 0; q.add(1);', accent: 'muted' },
      { ln: '12', text: 'while (!q.isEmpty()) {', accent: 'keyword' },
      { ln: '13', text: '    int u = q.poll(); if (u == n) break;', accent: 'muted' },
      { ln: '14', text: '    for (int v : adj.get(u)) relax(u, v, dist, q);', accent: 'emerald' },
      { ln: '15', text: '}', accent: 'keyword' },
      { ln: '16', text: 'System.out.println(dist[n]);', accent: 'emerald' }
    ],
    tests: [
      { label: 'test_01_sample_small_graph', timeMs: 4 },
      { label: 'test_02_unreachable_target', timeMs: 5 },
      { label: 'test_03_hidden_dense_100k', timeMs: 11 },
      { label: 'test_04_hidden_single_node', timeMs: 3 },
      { label: 'test_05_hidden_long_chain', timeMs: 14 }
    ]
  },
  {
    id: 'kadane',
    fileName: 'solution.py',
    lang: 'Python 3',
    command: 'codearena submit solution.py --problem max-subarray-kadane --judge docker',
    points: '+2 pts',
    runtimeMs: 19,
    memoryMb: '14.2 MB',
    codeLines: [
      { ln: '01', text: 'import sys', accent: 'keyword' },
      { ln: '02', text: 'def max_subarray(nums: list[int]) -> int:', accent: 'keyword' },
      { ln: '03', text: '    best = cur = nums[0]', accent: 'muted' },
      { ln: '04', text: '    for x in nums[1:]:', accent: 'keyword' },
      { ln: '05', text: '        cur = max(x, cur + x)', accent: 'emerald' },
      { ln: '06', text: '        best = max(best, cur)', accent: 'emerald' },
      { ln: '07', text: '    return best', accent: 'keyword' },
      { ln: '08', text: 'print(max_subarray(list(map(int, sys.stdin.read().split()[1:]))))', accent: 'muted' }
    ],
    tests: [
      { label: 'test_01_mixed_integers', timeMs: 6 },
      { label: 'test_02_all_positive', timeMs: 5 },
      { label: 'test_03_hidden_negative', timeMs: 8 },
      { label: 'test_04_hidden_single_el', timeMs: 4 },
      { label: 'test_05_hidden_100k_arr', timeMs: 19 }
    ]
  },
  {
    id: 'stack',
    fileName: 'Main.java',
    lang: 'Java 21',
    command: 'codearena submit Main.java --problem balanced-brackets --judge docker',
    points: '+2 pts',
    runtimeMs: 11,
    memoryMb: '24.8 MB',
    codeLines: [
      { ln: '07', text: 'Deque<Character> stack = new ArrayDeque<>();', accent: 'keyword' },
      { ln: '08', text: 'for (char c : input.toCharArray()) {', accent: 'keyword' },
      { ln: '09', text: '    if (isOpening(c)) stack.push(c);', accent: 'muted' },
      { ln: '10', text: '    else if (!matchesTop(stack, c)) {', accent: 'emerald' },
      { ln: '11', text: '        System.out.println("NO"); return;', accent: 'muted' },
      { ln: '12', text: '    }', accent: 'muted' },
      { ln: '13', text: '}', accent: 'keyword' },
      { ln: '14', text: 'System.out.println(stack.isEmpty() ? "YES" : "NO");', accent: 'emerald' }
    ],
    tests: [
      { label: 'test_01_nested_valid', timeMs: 3 },
      { label: 'test_02_crossed_brackets', timeMs: 4 },
      { label: 'test_03_hidden_deep_stack', timeMs: 9 },
      { label: 'test_04_hidden_unclosed', timeMs: 3 },
      { label: 'test_05_hidden_100k_chars', timeMs: 11 }
    ]
  }
];

@Component({
  selector: 'app-arena-terminal-showcase',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div
      class="ca-arena-bg-root pointer-events-none absolute inset-0 overflow-hidden select-none"
      aria-hidden="true"
    >
      <!-- ==================== FULL-BLEED 3D PERSPECTIVE ARENA FLOOR ==================== -->
      <div class="ca-arena-perspective absolute inset-0 flex items-center justify-center overflow-hidden">
        <div
          class="ca-arena-floor relative w-[1080px] h-[1080px] lg:w-[1440px] lg:h-[1440px]"
          [style.transform]="arenaFloorTransform()"
        >
          <svg class="w-full h-full" viewBox="0 0 800 800" fill="none" xmlns="http://www.w3.org/2000/svg">
            <!-- Arena Sector Grid Lines -->
            <g stroke="var(--color-outline-strong)" stroke-opacity="0.55" stroke-width="1">
              <line x1="400" y1="18" x2="400" y2="782"/>
              <line x1="18" y1="400" x2="782" y2="400"/>
              <line x1="128" y1="128" x2="672" y2="672"/>
              <line x1="672" y1="128" x2="128" y2="672"/>
            </g>

            <!-- Concentric Architectural Arena Rings -->
            <circle cx="400" cy="400" r="380" stroke="var(--color-outline-strong)" stroke-opacity="0.6" stroke-width="1.2"/>
            <circle cx="400" cy="400" r="320" stroke="var(--color-outline-strong)" stroke-opacity="0.5" stroke-width="1" stroke-dasharray="6 9"/>
            <circle cx="400" cy="400" r="255" stroke="var(--color-outline-strong)" stroke-opacity="0.65" stroke-width="1.3"/>
            <circle cx="400" cy="400" r="185" stroke="var(--color-outline-strong)" stroke-opacity="0.45" stroke-width="1" stroke-dasharray="3 9"/>
            <circle cx="400" cy="400" r="115" stroke="var(--color-outline-strong)" stroke-opacity="0.6" stroke-width="1.2"/>

            <!-- Outer Orbiting Arena Arc -->
            <g class="ca-arena-orbit-cw">
              <path d="M 400 20 A 380 380 0 0 1 668 131" stroke="var(--color-on-surface)" stroke-opacity="0.55" stroke-width="2" stroke-linecap="round"/>
              <path d="M 400 780 A 380 380 0 0 1 132 669" stroke="var(--color-on-surface)" stroke-opacity="0.35" stroke-width="2" stroke-linecap="round"/>
              <circle cx="668" cy="131" r="4.5" fill="var(--color-on-surface)"/>
              <circle cx="132" cy="669" r="4.5" fill="#10B981"/>
            </g>

            <!-- Counter-Rotating Inner Ring -->
            <g class="ca-arena-orbit-ccw">
              <path d="M 145 400 A 255 255 0 0 1 280 175" stroke="#10B981" stroke-opacity="0.7" stroke-width="2" stroke-linecap="round"/>
              <path d="M 655 400 A 255 255 0 0 1 520 625" stroke="var(--color-on-surface)" stroke-opacity="0.45" stroke-width="1.8" stroke-linecap="round"/>
              <circle cx="280" cy="175" r="4.5" fill="#10B981"/>
              <circle cx="520" cy="625" r="3.5" fill="var(--color-on-surface)"/>
            </g>

            <!-- Sweeping Arena Radar -->
            <g class="ca-arena-radar">
              <path d="M 400 400 L 400 80 A 320 320 0 0 1 588 141 Z" fill="url(#caHeroRadarGrad)"/>
            </g>

            <defs>
              <linearGradient id="caHeroRadarGrad" x1="400" y1="80" x2="545" y2="345" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stop-color="#10B981" stop-opacity="0.18"/>
                <stop offset="100%" stop-color="#10B981" stop-opacity="0"/>
              </linearGradient>
            </defs>
          </svg>

          <!-- Verdict Shockwave Ring across the Arena Floor -->
          @if (verdictPulse()) {
            <span class="ca-arena-shockwave absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-emerald-500"></span>
          }
        </div>
      </div>

      <!-- ==================== GIANT MOVING TERMINAL BACKDROP ==================== -->
      <div class="absolute inset-0 flex items-center justify-center px-4 sm:px-10 pt-6 pb-20">
        <div
          class="ca-arena-bg-terminal w-full max-w-[1160px]"
          [style.transform]="terminalTransform()"
        >
          <div class="ca-arena-bg-window rounded-2xl border border-outline-strong overflow-hidden">
            <!-- Giant Terminal Header -->
            <div class="px-5 py-3 border-b border-outline flex items-center justify-between gap-4">
              <div class="flex items-center gap-3">
                <div class="flex items-center gap-1.5">
                  <span class="w-2.5 h-2.5 rounded-full bg-outline-strong"></span>
                  <span class="w-2.5 h-2.5 rounded-full bg-outline-strong"></span>
                  <span class="w-2.5 h-2.5 rounded-full bg-outline-strong"></span>
                </div>
                <span class="font-code text-[12px] text-on-surface-muted">
                  arena&#64;codearena:~/workspace/{{ currentScenario().fileName }}
                </span>
              </div>
              <div class="flex items-center gap-3 font-code text-[11px] text-on-surface-muted">
                <span>{{ currentScenario().lang }}</span>
                <span class="opacity-40">·</span>
                <span class="tabular-nums">{{ currentScenario().memoryMb }}</span>
                <span class="opacity-40">·</span>
                <span [ngClass]="verdictReady() ? 'text-emerald-500 font-semibold' : ''">
                  {{ verdictReady() ? 'ACCEPTED' : 'RUNNING' }}
                </span>
              </div>
            </div>

            <!-- Giant Terminal Body -->
            <div class="p-6 sm:p-8 font-code text-[13px] sm:text-[14px] leading-[1.75] flex flex-col gap-5">
              <!-- Live Typed Command Line -->
              <div class="flex items-center gap-2.5 text-on-surface min-h-[24px]">
                <span class="text-emerald-500 font-bold">$</span>
                <span class="truncate">{{ typedCommand() }}</span>
                @if (!commandDone()) {
                  <span class="inline-block w-2.5 h-4 bg-emerald-500 animate-pulse"></span>
                }
              </div>

              <!-- Wide Two-Column Live Code + Docker Verdict Stream -->
              <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-4 border-t border-outline">
                <!-- Left: Giant Code Stream -->
                <div class="lg:col-span-7 flex flex-col gap-1 overflow-hidden">
                  @for (line of currentScenario().codeLines; track line.ln) {
                    <div class="flex items-baseline gap-4 whitespace-nowrap overflow-hidden">
                      <span class="text-on-surface-muted opacity-50 w-5 text-right tabular-nums text-[12px]">{{ line.ln }}</span>
                      <span
                        class="truncate"
                        [ngClass]="line.accent === 'emerald'
                          ? 'text-emerald-500 font-medium'
                          : line.accent === 'keyword'
                          ? 'text-on-surface font-medium'
                          : 'text-on-surface-muted'"
                      >
                        {{ line.text }}
                      </span>
                    </div>
                  }
                </div>

                <!-- Right: Giant Live Test Suite Execution -->
                <div class="lg:col-span-5 lg:border-l border-outline lg:pl-6 flex flex-col justify-between gap-3">
                  <div class="flex flex-col gap-1.5">
                    <div class="flex items-center justify-between text-[11px] uppercase tracking-[0.12em] text-on-surface-muted pb-1 border-b border-outline">
                      <span>Docker Sandbox Output</span>
                      <span class="tabular-nums">{{ passedTestsCount() }} / {{ currentScenario().tests.length }}</span>
                    </div>
                    @for (t of currentScenario().tests; track t.label; let idx = $index) {
                      <div
                        class="flex items-center justify-between gap-3 text-[12.5px] transition-opacity duration-200"
                        [class.opacity-30]="idx >= passedTestsCount()"
                      >
                        <span class="flex items-center gap-2 truncate">
                          @if (idx < passedTestsCount()) {
                            <span class="text-emerald-500 font-bold">✓</span>
                          } @else if (idx === passedTestsCount() && commandDone() && !verdictReady()) {
                            <span class="text-amber-500 animate-pulse">▸</span>
                          } @else {
                            <span class="text-on-surface-muted">·</span>
                          }
                          <span class="text-on-surface truncate">{{ t.label }}</span>
                        </span>
                        <span class="tabular-nums shrink-0" [ngClass]="idx < passedTestsCount() ? 'text-emerald-500' : 'text-on-surface-muted'">
                          {{ idx < passedTestsCount() ? t.timeMs + ' ms' : '—' }}
                        </span>
                      </div>
                    }
                  </div>

                  <div
                    class="px-3.5 py-2 rounded-lg border flex items-center justify-between gap-2 text-[12px] transition-all duration-300"
                    [ngClass]="verdictReady()
                      ? 'border-emerald-500 bg-emerald-500/15 text-emerald-500 font-semibold'
                      : 'border-outline text-on-surface-muted'"
                  >
                    <span>
                      {{ verdictReady() ? '✓ VERDICT: ACCEPTED' : (commandDone() ? '▸ Evaluating test suite…' : '▸ Initializing container…') }}
                    </span>
                    <span class="tabular-nums">
                      {{ verdictReady() ? currentScenario().runtimeMs + ' ms · ' + currentScenario().points : currentScenario().lang }}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Soft Edge-Fade Readability Scrim (keeps Hero Headline & Buttons 100% razor-sharp in Dark & Light Mode) -->
      <div class="ca-arena-bg-scrim absolute inset-0"></div>
    </div>
  `
})
export class ArenaTerminalShowcaseComponent implements AfterViewInit, OnDestroy {
  readonly scenarios = ARENA_SCENARIOS;
  readonly scenarioIndex = signal<number>(0);
  readonly currentScenario = computed(() => this.scenarios[this.scenarioIndex()] ?? this.scenarios[0]);

  readonly typedCommand = signal<string>('');
  readonly commandDone = signal<boolean>(false);
  readonly passedTestsCount = signal<number>(0);
  readonly verdictReady = signal<boolean>(false);
  readonly verdictPulse = signal<boolean>(false);

  readonly terminalTransform = signal<string>('perspective(1200px) translate3d(0px, 0px, 0px) rotateX(6deg) rotateY(0deg)');
  readonly arenaFloorTransform = signal<string>('rotateX(65deg) translate3d(0px, 40px, 0px)');

  private rafId: number | null = null;
  private timers: number[] = [];
  private targetPointerX = 0;
  private targetPointerY = 0;
  private curPointerX = 0;
  private curPointerY = 0;
  private reducedMotion = false;

  @HostListener('window:pointermove', ['$event'])
  onWindowPointerMove(event: PointerEvent) {
    if (typeof window === 'undefined') return;
    const nx = (event.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
    const ny = (event.clientY / Math.max(1, window.innerHeight)) * 2 - 1;
    this.targetPointerX = Math.max(-1, Math.min(1, nx));
    this.targetPointerY = Math.max(-1, Math.min(1, ny));
  }

  ngAfterViewInit() {
    this.reducedMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    this.runScenarioSequence(0);
    this.startMotionLoop();
  }

  ngOnDestroy() {
    if (this.rafId !== null) window.cancelAnimationFrame(this.rafId);
    this.clearSequenceTimers();
  }

  private startMotionLoop() {
    if (typeof window === 'undefined') return;
    const start = performance.now();

    const tick = (now: number) => {
      const t = (now - start) / 1000;
      this.curPointerX += (this.targetPointerX - this.curPointerX) * 0.06;
      this.curPointerY += (this.targetPointerY - this.curPointerY) * 0.06;

      // Sweeping figure-8 orbital glide inside the giant background arena
      const glideX = this.reducedMotion ? 0 : Math.sin(t * 0.55) * 44;
      const glideY = this.reducedMotion ? 0 : Math.sin(t * 1.1) * 14 + Math.cos(t * 0.55) * 8;
      const autoRotY = this.reducedMotion ? 0 : Math.cos(t * 0.55) * 6.5;
      const autoRotX = this.reducedMotion ? 6 : 6 + Math.sin(t * 1.1) * 3;

      const finalX = glideX + this.curPointerX * 22;
      const finalY = glideY + this.curPointerY * 12;
      const rotY = autoRotY + this.curPointerX * 6;
      const rotX = autoRotX - this.curPointerY * 4;

      this.terminalTransform.set(
        `perspective(1200px) translate3d(${finalX.toFixed(1)}px, ${finalY.toFixed(1)}px, 0px) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg)`
      );

      const floorTiltX = 65 - this.curPointerY * 2.5;
      const floorShiftX = -this.curPointerX * 20;
      this.arenaFloorTransform.set(
        `rotateX(${floorTiltX.toFixed(2)}deg) translate3d(${floorShiftX.toFixed(1)}px, 40px, 0px)`
      );

      this.rafId = window.requestAnimationFrame(tick);
    };

    this.rafId = window.requestAnimationFrame(tick);
  }

  private runScenarioSequence(index: number) {
    this.clearSequenceTimers();
    const sc = this.scenarios[index] ?? this.scenarios[0];

    this.typedCommand.set('');
    this.commandDone.set(false);
    this.passedTestsCount.set(0);
    this.verdictReady.set(false);
    this.verdictPulse.set(false);

    if (this.reducedMotion) {
      this.typedCommand.set(sc.command);
      this.commandDone.set(true);
      this.passedTestsCount.set(sc.tests.length);
      this.verdictReady.set(true);
      return;
    }

    const chars = sc.command.length;
    const stepMs = 22;
    for (let i = 1; i <= chars; i++) {
      this.schedule(() => {
        this.typedCommand.set(sc.command.slice(0, i));
      }, i * stepMs);
    }

    const afterCmd = chars * stepMs + 220;
    this.schedule(() => this.commandDone.set(true), afterCmd);

    sc.tests.forEach((_, idx) => {
      this.schedule(() => {
        this.passedTestsCount.set(idx + 1);
      }, afterCmd + 240 + idx * 280);
    });

    const afterTests = afterCmd + 240 + sc.tests.length * 280 + 180;
    this.schedule(() => {
      this.verdictReady.set(true);
      this.verdictPulse.set(true);
    }, afterTests);

    this.schedule(() => {
      this.verdictPulse.set(false);
    }, afterTests + 1100);

    this.schedule(() => {
      const nextIdx = (index + 1) % this.scenarios.length;
      this.scenarioIndex.set(nextIdx);
      this.runScenarioSequence(nextIdx);
    }, afterTests + 3000);
  }

  private schedule(fn: () => void, ms: number) {
    this.timers.push(window.setTimeout(fn, ms));
  }

  private clearSequenceTimers() {
    for (const id of this.timers) window.clearTimeout(id);
    this.timers = [];
  }
}
