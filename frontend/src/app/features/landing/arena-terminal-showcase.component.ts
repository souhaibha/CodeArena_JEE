import {
  AfterViewInit,
  Component,
  ElementRef,
  OnDestroy,
  ViewChild,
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
  tabLabel: string;
  fileName: string;
  lang: 'Java 21' | 'Python 3';
  command: string;
  points: string;
  runtimeMs: number;
  memoryMb: string;
  codeLines: readonly { ln: string; tokens: readonly { text: string; cls: string }[] }[];
  tests: readonly ArenaTestLine[];
}

const ARENA_SCENARIOS: readonly ArenaScenario[] = [
  {
    id: 'bfs',
    tabLabel: 'BFS · Java 21',
    fileName: 'Main.java',
    lang: 'Java 21',
    command: 'codearena submit Main.java --problem shortest-path-bfs',
    points: '+3 pts',
    runtimeMs: 14,
    memoryMb: '28.4 MB',
    codeLines: [
      {
        ln: '12',
        tokens: [
          { text: 'Queue', cls: 'text-sky-300' },
          { text: '<Integer> q = ', cls: 'text-slate-300' },
          { text: 'new ', cls: 'text-violet-300' },
          { text: 'ArrayDeque', cls: 'text-sky-300' },
          { text: '<>();', cls: 'text-slate-300' }
        ]
      },
      {
        ln: '13',
        tokens: [
          { text: 'dist[', cls: 'text-slate-300' },
          { text: '1', cls: 'text-amber-300' },
          { text: '] = ', cls: 'text-slate-300' },
          { text: '0', cls: 'text-amber-300' },
          { text: '; q.', cls: 'text-slate-300' },
          { text: 'add', cls: 'text-emerald-300' },
          { text: '(', cls: 'text-slate-300' },
          { text: '1', cls: 'text-amber-300' },
          { text: ');', cls: 'text-slate-300' }
        ]
      },
      {
        ln: '14',
        tokens: [
          { text: 'while ', cls: 'text-violet-300' },
          { text: '(!q.', cls: 'text-slate-300' },
          { text: 'isEmpty', cls: 'text-emerald-300' },
          { text: '()) {', cls: 'text-slate-300' }
        ]
      },
      {
        ln: '15',
        tokens: [
          { text: '  int ', cls: 'text-violet-300' },
          { text: 'u = q.', cls: 'text-slate-300' },
          { text: 'poll', cls: 'text-emerald-300' },
          { text: '(); ', cls: 'text-slate-300' },
          { text: 'if ', cls: 'text-violet-300' },
          { text: '(u == n) ', cls: 'text-slate-300' },
          { text: 'break', cls: 'text-violet-300' },
          { text: ';', cls: 'text-slate-300' }
        ]
      },
      {
        ln: '16',
        tokens: [
          { text: '  for ', cls: 'text-violet-300' },
          { text: '(int v : adj.get(u)) ', cls: 'text-slate-300' },
          { text: 'relax', cls: 'text-emerald-300' },
          { text: '(u, v, dist, q);', cls: 'text-slate-300' }
        ]
      }
    ],
    tests: [
      { label: 'sample_01_small_graph', timeMs: 4 },
      { label: 'sample_02_unreachable', timeMs: 5 },
      { label: 'hidden_03_dense_100k', timeMs: 11 },
      { label: 'hidden_04_single_node', timeMs: 3 },
      { label: 'hidden_05_long_chain', timeMs: 14 }
    ]
  },
  {
    id: 'kadane',
    tabLabel: 'Kadane · Python 3',
    fileName: 'solution.py',
    lang: 'Python 3',
    command: 'codearena submit solution.py --problem max-subarray',
    points: '+2 pts',
    runtimeMs: 19,
    memoryMb: '14.2 MB',
    codeLines: [
      {
        ln: '04',
        tokens: [
          { text: 'def ', cls: 'text-violet-300' },
          { text: 'max_subarray', cls: 'text-emerald-300' },
          { text: '(nums: ', cls: 'text-slate-300' },
          { text: 'list', cls: 'text-sky-300' },
          { text: '[int]) -> int:', cls: 'text-slate-300' }
        ]
      },
      {
        ln: '05',
        tokens: [
          { text: '  best = cur = nums[', cls: 'text-slate-300' },
          { text: '0', cls: 'text-amber-300' },
          { text: ']', cls: 'text-slate-300' }
        ]
      },
      {
        ln: '06',
        tokens: [
          { text: '  for ', cls: 'text-violet-300' },
          { text: 'x ', cls: 'text-slate-300' },
          { text: 'in ', cls: 'text-violet-300' },
          { text: 'nums[', cls: 'text-slate-300' },
          { text: '1', cls: 'text-amber-300' },
          { text: ':]:', cls: 'text-slate-300' }
        ]
      },
      {
        ln: '07',
        tokens: [
          { text: '    cur = ', cls: 'text-slate-300' },
          { text: 'max', cls: 'text-emerald-300' },
          { text: '(x, cur + x)', cls: 'text-slate-300' }
        ]
      },
      {
        ln: '08',
        tokens: [
          { text: '    best = ', cls: 'text-slate-300' },
          { text: 'max', cls: 'text-emerald-300' },
          { text: '(best, cur)', cls: 'text-slate-300' }
        ]
      }
    ],
    tests: [
      { label: 'sample_01_mixed_values', timeMs: 6 },
      { label: 'sample_02_all_positive', timeMs: 5 },
      { label: 'hidden_03_all_negative', timeMs: 8 },
      { label: 'hidden_04_single_elem', timeMs: 4 },
      { label: 'hidden_05_stress_100k', timeMs: 19 }
    ]
  },
  {
    id: 'stack',
    tabLabel: 'Stack · Java 21',
    fileName: 'Main.java',
    lang: 'Java 21',
    command: 'codearena submit Main.java --problem balanced-brackets',
    points: '+2 pts',
    runtimeMs: 11,
    memoryMb: '24.8 MB',
    codeLines: [
      {
        ln: '08',
        tokens: [
          { text: 'Deque', cls: 'text-sky-300' },
          { text: '<Character> st = ', cls: 'text-slate-300' },
          { text: 'new ', cls: 'text-violet-300' },
          { text: 'ArrayDeque', cls: 'text-sky-300' },
          { text: '<>();', cls: 'text-slate-300' }
        ]
      },
      {
        ln: '09',
        tokens: [
          { text: 'for ', cls: 'text-violet-300' },
          { text: '(char c : s.', cls: 'text-slate-300' },
          { text: 'toCharArray', cls: 'text-emerald-300' },
          { text: '()) {', cls: 'text-slate-300' }
        ]
      },
      {
        ln: '10',
        tokens: [
          { text: '  if ', cls: 'text-violet-300' },
          { text: '(isOpen(c)) st.', cls: 'text-slate-300' },
          { text: 'push', cls: 'text-emerald-300' },
          { text: '(c);', cls: 'text-slate-300' }
        ]
      },
      {
        ln: '11',
        tokens: [
          { text: '  else if ', cls: 'text-violet-300' },
          { text: '(!matches(st, c)) ', cls: 'text-slate-300' },
          { text: 'return ', cls: 'text-violet-300' },
          { text: 'false', cls: 'text-amber-300' },
          { text: ';', cls: 'text-slate-300' }
        ]
      },
      {
        ln: '12',
        tokens: [
          { text: '} ', cls: 'text-slate-300' },
          { text: 'return ', cls: 'text-violet-300' },
          { text: 'st.', cls: 'text-slate-300' },
          { text: 'isEmpty', cls: 'text-emerald-300' },
          { text: '();', cls: 'text-slate-300' }
        ]
      }
    ],
    tests: [
      { label: 'sample_01_nested_valid', timeMs: 3 },
      { label: 'sample_02_crossed_pair', timeMs: 4 },
      { label: 'hidden_03_deep_nesting', timeMs: 9 },
      { label: 'hidden_04_unclosed_top', timeMs: 3 },
      { label: 'hidden_05_large_stream', timeMs: 11 }
    ]
  }
];

@Component({
  selector: 'app-arena-terminal-showcase',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div
      #arenaStage
      (pointermove)="onArenaPointerMove($event)"
      (pointerleave)="onArenaPointerLeave()"
      class="ca-arena-stage relative w-full h-[430px] sm:h-[470px] rounded-2xl border border-outline bg-surface-subtle overflow-hidden select-none"
      aria-label="Interactive CodeArena live execution arena"
    >
      <!-- Subtle Architectural Radial Spotlight -->
      <div
        class="pointer-events-none absolute inset-0"
        style="background: radial-gradient(ellipse 68% 58% at 50% 56%, color-mix(in srgb, var(--color-on-surface) 7%, transparent) 0%, transparent 72%)"
        aria-hidden="true"
      ></div>

      <!-- ==================== 3D PERSPECTIVE ARENA FLOOR & RINGS ==================== -->
      <div class="ca-arena-perspective pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden" aria-hidden="true">
        <div
          class="ca-arena-floor relative w-[760px] h-[760px] sm:w-[920px] sm:h-[920px]"
          [style.transform]="arenaFloorTransform()"
        >
          <!-- Outer Architectural Arena Stadium SVG -->
          <svg class="w-full h-full" viewBox="0 0 800 800" fill="none" xmlns="http://www.w3.org/2000/svg">
            <!-- Radial Arena Sector Hairlines -->
            <g stroke="var(--color-outline-strong)" stroke-opacity="0.45" stroke-width="1">
              <line x1="400" y1="30" x2="400" y2="770"/>
              <line x1="30" y1="400" x2="770" y2="400"/>
              <line x1="138" y1="138" x2="662" y2="662"/>
              <line x1="662" y1="138" x2="138" y2="662"/>
            </g>

            <!-- Concentric Stadium Tiers -->
            <circle cx="400" cy="400" r="365" stroke="var(--color-outline-strong)" stroke-opacity="0.55" stroke-width="1.2"/>
            <circle cx="400" cy="400" r="310" stroke="var(--color-outline-strong)" stroke-opacity="0.45" stroke-width="1" stroke-dasharray="6 8"/>
            <circle cx="400" cy="400" r="245" stroke="var(--color-outline-strong)" stroke-opacity="0.6" stroke-width="1.3"/>
            <circle cx="400" cy="400" r="175" stroke="var(--color-outline-strong)" stroke-opacity="0.4" stroke-width="1" stroke-dasharray="3 9"/>
            <circle cx="400" cy="400" r="105" stroke="var(--color-outline-strong)" stroke-opacity="0.65" stroke-width="1.2"/>

            <!-- Rotating Outer Tactical Arc + Orbiting Nodes -->
            <g class="ca-arena-orbit-cw">
              <path d="M 400 35 A 365 365 0 0 1 658 142" stroke="var(--color-on-surface)" stroke-opacity="0.5" stroke-width="2" stroke-linecap="round"/>
              <path d="M 400 765 A 365 365 0 0 1 142 658" stroke="var(--color-on-surface)" stroke-opacity="0.35" stroke-width="2" stroke-linecap="round"/>
              <circle cx="658" cy="142" r="4.5" fill="var(--color-on-surface)"/>
              <circle cx="142" cy="658" r="4" fill="#10B981"/>
            </g>

            <!-- Counter-Rotating Inner Arena Ring -->
            <g class="ca-arena-orbit-ccw">
              <path d="M 155 400 A 245 245 0 0 1 285 184" stroke="#10B981" stroke-opacity="0.65" stroke-width="2" stroke-linecap="round"/>
              <path d="M 645 400 A 245 245 0 0 1 515 616" stroke="var(--color-on-surface)" stroke-opacity="0.4" stroke-width="1.8" stroke-linecap="round"/>
              <circle cx="285" cy="184" r="4.5" fill="#10B981"/>
              <circle cx="515" cy="616" r="3.5" fill="var(--color-on-surface)"/>
            </g>

            <!-- Sweeping Arena Radar Wedge -->
            <g class="ca-arena-radar">
              <path d="M 400 400 L 400 90 A 310 310 0 0 1 582 149 Z" fill="url(#caRadarGrad)"/>
            </g>

            <defs>
              <linearGradient id="caRadarGrad" x1="400" y1="90" x2="540" y2="340" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stop-color="#10B981" stop-opacity="0.16"/>
                <stop offset="100%" stop-color="#10B981" stop-opacity="0"/>
              </linearGradient>
            </defs>
          </svg>

          <!-- Verdict Shockwave Ring (pulses outward across the arena when ACCEPTED hits!) -->
          @if (verdictPulse()) {
            <span class="ca-arena-shockwave pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-emerald-500"></span>
          }
        </div>
      </div>

      <!-- ==================== ORBITING ARENA CORNER TELEMETRY CHIPS ==================== -->
      <div class="pointer-events-none hidden md:flex items-center gap-2 absolute top-4 left-4 px-3 py-1.5 rounded-full border border-outline bg-surface font-code text-[10.5px] text-on-surface-muted ca-arena-chip-1">
        <span class="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" aria-hidden="true"></span>
        <span>ARENA · LIVE EXECUTION</span>
      </div>

      <div class="pointer-events-none hidden md:flex items-center gap-2 absolute top-4 right-4 px-3 py-1.5 rounded-full border border-outline bg-surface font-code text-[10.5px] text-on-surface-muted ca-arena-chip-2">
        <span>{{ currentScenario().lang }}</span>
        <span class="opacity-40">·</span>
        <span class="tabular-nums">{{ currentScenario().memoryMb }}</span>
      </div>

      <div class="pointer-events-none hidden lg:flex items-center gap-2 absolute bottom-4 left-4 px-3 py-1.5 rounded-full border border-outline bg-surface font-code text-[10.5px] text-on-surface-muted ca-arena-chip-2">
        <span class="tabular-nums">TESTS {{ passedTestsCount() }}/{{ currentScenario().tests.length }}</span>
      </div>

      <div
        class="pointer-events-none hidden lg:flex items-center gap-2 absolute bottom-4 right-4 px-3 py-1.5 rounded-full border font-code text-[10.5px] transition-colors duration-300 ca-arena-chip-1"
        [ngClass]="verdictReady()
          ? 'border-emerald-500/45 bg-emerald-500/10 text-emerald-500'
          : 'border-outline bg-surface text-on-surface-muted'"
      >
        <span class="w-1.5 h-1.5 rounded-full" [ngClass]="verdictReady() ? 'bg-emerald-500' : 'bg-on-surface-muted'" aria-hidden="true"></span>
        <span>{{ verdictReady() ? 'VERDICT · ACCEPTED (' + currentScenario().runtimeMs + ' ms)' : 'JUDGING IN SANDBOX…' }}</span>
      </div>

      <!-- ==================== FLOATING & MOVING 3D TERMINAL INSIDE THE ARENA ==================== -->
      <div class="relative z-10 w-full h-full flex items-center justify-center p-4 sm:p-6">
        <div
          class="ca-arena-terminal-wrap relative w-full max-w-[660px]"
          [style.transform]="terminalTransform()"
        >
          <!-- Dynamic Ground Shadow Projected on the Arena Floor -->
          <div
            class="pointer-events-none absolute -bottom-7 left-1/2 -translate-x-1/2 w-[82%] h-7 rounded-full blur-xl transition-opacity duration-300"
            style="background: color-mix(in srgb, var(--color-on-surface) 24%, transparent)"
            [style.transform]="shadowTransform()"
            aria-hidden="true"
          ></div>

          <!-- Crisp Dark Terminal Window (stays high-contrast in BOTH Dark & Light Mode) -->
          <div class="rounded-xl border border-[#2A3142] bg-[#0B0F17] text-slate-100 shadow-2xl overflow-hidden">
            <!-- Terminal Titlebar + Interactive Scenario Switcher -->
            <div class="px-3.5 py-2.5 border-b border-white/10 bg-[#111723] flex flex-wrap items-center justify-between gap-2">
              <div class="flex items-center gap-2.5 min-w-0">
                <div class="flex items-center gap-1.5 shrink-0" aria-hidden="true">
                  <span class="w-2.5 h-2.5 rounded-full bg-[#FF5F56]/85"></span>
                  <span class="w-2.5 h-2.5 rounded-full bg-[#FFBD2E]/85"></span>
                  <span class="w-2.5 h-2.5 rounded-full bg-[#27C93F]/85"></span>
                </div>
                <span class="font-code text-[11px] text-slate-400 truncate">
                  arena&#64;codearena:~/{{ currentScenario().fileName }}
                </span>
              </div>

              <!-- Clickable Language/Challenge Switcher -->
              <div class="flex items-center gap-1">
                @for (sc of scenarios; track sc.id; let idx = $index) {
                  <button
                    type="button"
                    (click)="selectScenario(idx)"
                    [ngClass]="idx === scenarioIndex()
                      ? 'bg-white/15 text-white border-white/25'
                      : 'text-slate-400 border-transparent hover:text-slate-200 hover:bg-white/5'"
                    class="px-2 py-0.5 rounded-md border font-code text-[10px] transition-colors cursor-pointer"
                  >
                    {{ sc.tabLabel }}
                  </button>
                }
              </div>
            </div>

            <!-- Terminal Body -->
            <div class="p-4 sm:p-5 font-code text-[12px] sm:text-[12.5px] leading-[1.6] flex flex-col gap-3">
              <!-- Live Typed Command Line -->
              <div class="flex items-center gap-2 text-slate-200 min-h-[20px]">
                <span class="text-emerald-400 font-semibold shrink-0">$</span>
                <span class="truncate">{{ typedCommand() }}</span>
                @if (!commandDone()) {
                  <span class="inline-block w-2 h-4 bg-emerald-400 animate-pulse shrink-0" aria-hidden="true"></span>
                }
              </div>

              <!-- Split Terminal Panel: Algorithm Excerpt + Live Judge Output -->
              <div class="grid grid-cols-1 md:grid-cols-12 gap-3 pt-2 border-t border-white/10">
                <!-- Left: Compact Syntax-Highlighted Code -->
                <div class="md:col-span-6 rounded-lg border border-white/10 bg-black/35 p-3 flex flex-col gap-0.5 overflow-hidden">
                  <div class="flex items-center justify-between pb-1.5 mb-1 border-b border-white/10 text-[10px] text-slate-500">
                    <span>{{ currentScenario().fileName }}</span>
                    <span>{{ currentScenario().lang }}</span>
                  </div>
                  @for (line of currentScenario().codeLines; track line.ln) {
                    <div class="flex items-baseline gap-2.5 whitespace-nowrap overflow-hidden">
                      <span class="text-slate-600 select-none w-4 text-right tabular-nums text-[10.5px]">{{ line.ln }}</span>
                      <span class="truncate">
                        @for (tok of line.tokens; track $index) {
                          <span [class]="tok.cls">{{ tok.text }}</span>
                        }
                      </span>
                    </div>
                  }
                </div>

                <!-- Right: Live Docker Judge Test Stream -->
                <div class="md:col-span-6 rounded-lg border border-white/10 bg-black/35 p-3 flex flex-col justify-between gap-2">
                  <div class="flex flex-col gap-1">
                    <div class="flex items-center justify-between pb-1.5 mb-0.5 border-b border-white/10 text-[10px] text-slate-500">
                      <span>Docker Judge · stdout</span>
                      <span class="tabular-nums text-slate-400">{{ passedTestsCount() }}/{{ currentScenario().tests.length }}</span>
                    </div>
                    @for (t of currentScenario().tests; track t.label; let idx = $index) {
                      <div class="flex items-center justify-between gap-2 text-[11px] transition-opacity duration-200" [class.opacity-35]="idx >= passedTestsCount()">
                        <span class="flex items-center gap-1.5 truncate">
                          @if (idx < passedTestsCount()) {
                            <span class="text-emerald-400 font-semibold">✓</span>
                          } @else if (idx === passedTestsCount() && commandDone() && !verdictReady()) {
                            <span class="text-amber-400 animate-pulse">▸</span>
                          } @else {
                            <span class="text-slate-600">·</span>
                          }
                          <span class="text-slate-300 truncate">{{ t.label }}</span>
                        </span>
                        <span class="tabular-nums shrink-0" [ngClass]="idx < passedTestsCount() ? 'text-emerald-400' : 'text-slate-600'">
                          {{ idx < passedTestsCount() ? t.timeMs + ' ms' : '—' }}
                        </span>
                      </div>
                    }
                  </div>

                  <!-- Live Verdict Pill inside Terminal -->
                  <div
                    class="mt-1 px-2.5 py-1.5 rounded-md border flex items-center justify-between gap-2 text-[11px] transition-all duration-300"
                    [ngClass]="verdictReady()
                      ? 'border-emerald-500/45 bg-emerald-500/15 text-emerald-300'
                      : 'border-white/10 bg-white/5 text-slate-400'"
                  >
                    <span class="flex items-center gap-1.5 font-semibold truncate">
                      @if (verdictReady()) {
                        <span>✓ ACCEPTED</span>
                      } @else if (commandDone()) {
                        <span class="inline-block w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse"></span>
                        <span>Running test suite…</span>
                      } @else {
                        <span class="inline-block w-1.5 h-1.5 rounded-full bg-slate-500"></span>
                        <span>Preparing sandbox…</span>
                      }
                    </span>
                    <span class="tabular-nums shrink-0 text-[10.5px]">
                      {{ verdictReady() ? currentScenario().runtimeMs + ' ms · ' + currentScenario().points : currentScenario().lang }}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  `
})
export class ArenaTerminalShowcaseComponent implements AfterViewInit, OnDestroy {
  @ViewChild('arenaStage') private stageRef?: ElementRef<HTMLDivElement>;

  readonly scenarios = ARENA_SCENARIOS;
  readonly scenarioIndex = signal<number>(0);
  readonly currentScenario = computed(() => this.scenarios[this.scenarioIndex()] ?? this.scenarios[0]);

  readonly typedCommand = signal<string>('');
  readonly commandDone = signal<boolean>(false);
  readonly passedTestsCount = signal<number>(0);
  readonly verdictReady = signal<boolean>(false);
  readonly verdictPulse = signal<boolean>(false);

  // Live 3D glide + mouse-parallax transforms
  readonly terminalTransform = signal<string>('translate3d(0px, 0px, 0px) rotateX(0deg) rotateY(0deg)');
  readonly shadowTransform = signal<string>('translateX(-50%) scale(1)');
  readonly arenaFloorTransform = signal<string>('rotateX(64deg) translate3d(0px, 24px, 0px)');

  private rafId: number | null = null;
  private timers: number[] = [];
  private targetPointerX = 0;
  private targetPointerY = 0;
  private curPointerX = 0;
  private curPointerY = 0;
  private reducedMotion = false;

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

  selectScenario(index: number) {
    if (index < 0 || index >= this.scenarios.length) return;
    this.scenarioIndex.set(index);
    this.runScenarioSequence(index);
  }

  onArenaPointerMove(event: PointerEvent) {
    const el = this.stageRef?.nativeElement;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const nx = ((event.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
    const ny = ((event.clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1;
    this.targetPointerX = Math.max(-1, Math.min(1, nx));
    this.targetPointerY = Math.max(-1, Math.min(1, ny));
  }

  onArenaPointerLeave() {
    this.targetPointerX = 0;
    this.targetPointerY = 0;
  }

  private startMotionLoop() {
    if (typeof window === 'undefined') return;
    const start = performance.now();

    const tick = (now: number) => {
      const t = (now - start) / 1000;
      this.curPointerX += (this.targetPointerX - this.curPointerX) * 0.08;
      this.curPointerY += (this.targetPointerY - this.curPointerY) * 0.08;

      // Smooth figure-8 arena glide + subtle 3D levitation sway
      const glideX = this.reducedMotion ? 0 : Math.sin(t * 0.65) * 26;
      const glideY = this.reducedMotion ? 0 : Math.sin(t * 1.3) * 8 + Math.cos(t * 0.65) * 4;
      const autoRotY = this.reducedMotion ? 0 : Math.cos(t * 0.65) * 4.5;
      const autoRotX = this.reducedMotion ? 0 : Math.sin(t * 1.3) * 2.2;

      const finalX = glideX + this.curPointerX * 14;
      const finalY = glideY + this.curPointerY * 8;
      const rotY = autoRotY + this.curPointerX * 7;
      const rotX = autoRotX - this.curPointerY * 5;

      this.terminalTransform.set(
        `perspective(1100px) translate3d(${finalX.toFixed(1)}px, ${finalY.toFixed(1)}px, 0px) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg)`
      );

      const shadowScale = 1 - finalY * 0.006;
      this.shadowTransform.set(
        `translateX(calc(-50% + ${(finalX * 0.35).toFixed(1)}px)) scale(${shadowScale.toFixed(3)})`
      );

      const floorTiltX = 64 - this.curPointerY * 3;
      const floorShiftX = -this.curPointerX * 16;
      this.arenaFloorTransform.set(
        `rotateX(${floorTiltX.toFixed(2)}deg) translate3d(${floorShiftX.toFixed(1)}px, 24px, 0px)`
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

    // 1) Type CLI command
    const chars = sc.command.length;
    const stepMs = 24;
    for (let i = 1; i <= chars; i++) {
      this.schedule(() => {
        this.typedCommand.set(sc.command.slice(0, i));
      }, i * stepMs);
    }

    const afterCmd = chars * stepMs + 220;
    this.schedule(() => this.commandDone.set(true), afterCmd);

    // 2) Pass test cases sequentially
    sc.tests.forEach((_, idx) => {
      this.schedule(() => {
        this.passedTestsCount.set(idx + 1);
      }, afterCmd + 260 + idx * 270);
    });

    // 3) Show ACCEPTED verdict + trigger arena shockwave pulse
    const afterTests = afterCmd + 260 + sc.tests.length * 270 + 180;
    this.schedule(() => {
      this.verdictReady.set(true);
      this.verdictPulse.set(true);
    }, afterTests);

    this.schedule(() => {
      this.verdictPulse.set(false);
    }, afterTests + 1100);

    // 4) Auto-advance to the next scenario smoothly
    this.schedule(() => {
      const nextIdx = (index + 1) % this.scenarios.length;
      this.scenarioIndex.set(nextIdx);
      this.runScenarioSequence(nextIdx);
    }, afterTests + 3200);
  }

  private schedule(fn: () => void, ms: number) {
    const id = window.setTimeout(fn, ms);
    this.timers.push(id);
  }

  private clearSequenceTimers() {
    for (const id of this.timers) {
      window.clearTimeout(id);
    }
    this.timers = [];
  }
}
