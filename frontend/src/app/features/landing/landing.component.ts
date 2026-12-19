import {
  AfterViewInit,
  Component,
  ElementRef,
  HostListener,
  OnDestroy,
  OnInit,
  inject,
  signal
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { ThemeService } from '../../core/theme.service';

interface ArchitectureChapter {
  index: string;
  title: string;
  subtitle: string;
  description: string;
  specTitle: string;
  specMeta: string;
  specLines: readonly { key: string; value: string }[];
  diagramSteps: readonly string[];
}

interface VerdictIndexRow {
  code: string;
  label: string;
  signal: string;
  meaning: string;
}

@Component({
  selector: 'app-landing',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <!-- GPU-Composited Scroll Progress Hairline (pinned flush to viewport top edge) -->
    <div class="fixed top-0 left-0 right-0 z-50 h-[2px] bg-transparent pointer-events-none" aria-hidden="true">
      <div
        class="h-full w-full bg-on-surface ca-scroll-progress-bar"
        [style.--scroll-progress]="supportsScrollTimeline ? null : scrollProgressRatio()"
      ></div>
    </div>

    <div class="w-full bg-surface text-on-surface">
      <!-- ==================== EDITORIAL MONUMENTAL HERO ==================== -->
      <section aria-labelledby="hero-title" class="relative w-full border-b border-outline overflow-hidden">
        <!-- Ultra-subtle architectural grid (fades out cleanly) -->
        <div class="pointer-events-none absolute inset-0 ca-swiss-grid opacity-35 [mask-image:radial-gradient(ellipse_70%_70%_at_50%_20%,#000_30%,transparent_100%)]" aria-hidden="true"></div>

        <div class="relative z-10 max-w-[1440px] mx-auto px-page-x">
          <!-- Monumental Swiss Headline -->
          <div class="pt-16 sm:pt-24 lg:pt-28 pb-16 sm:pb-24 grid grid-cols-1 lg:grid-cols-12 gap-12 items-end">
            <div class="lg:col-span-8 flex flex-col gap-5">
              <div class="inline-flex items-center gap-2.5 w-fit px-3 py-1 rounded-full border border-outline bg-surface-subtle font-code text-[11px] uppercase tracking-[0.12em] text-on-surface-muted ca-animate-in">
                <span class="w-1.5 h-1.5 rounded-full bg-on-surface ca-breathe-dot" aria-hidden="true"></span>
                <span>Academic Online Judge</span>
              </div>
              <h1 id="hero-title" class="font-title font-semibold text-[48px] sm:text-[68px] lg:text-[84px] leading-[0.98] tracking-[-0.045em] text-on-surface">
                <span class="ca-mask"><span class="ca-mask-line ca-mask-delay-1">Write clean code.</span></span>
                <span class="ca-mask">
                  <span class="ca-mask-line ca-mask-delay-2">
                    Earn honest <span class="font-editorial font-normal tracking-[-0.01em] text-[56px] sm:text-[78px] lg:text-[96px]">verdicts.</span>
                  </span>
                </span>
              </h1>
            </div>

            <div class="lg:col-span-4 flex flex-col gap-6 pb-2 ca-mask">
              <div class="ca-mask-line ca-mask-delay-3 flex flex-col gap-6">
                <p class="font-body text-[15.5px] leading-[25px] text-on-surface-muted">
                  A disciplined academic coding platform built for software engineering courses. Teachers author exercises and hidden test suites; isolated Docker containers evaluate every submission deterministically.
                </p>

                <div class="flex flex-wrap items-center gap-3">
                  @if (auth.isLoggedIn()) {
                    <a
                      [routerLink]="auth.landingPath() ?? '/login'"
                      class="group inline-flex items-center gap-2.5 px-6 py-3 rounded ca-btn-primary font-label text-label-md"
                    >
                      <span>Enter Workspace</span>
                      <span class="transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true">↗</span>
                    </a>
                    <a
                      routerLink="/submissions"
                      class="inline-flex items-center gap-2 px-5 py-3 rounded ca-btn-secondary font-label text-label-md"
                    >
                      Submissions
                    </a>
                  } @else {
                    <a
                      routerLink="/register"
                      class="group inline-flex items-center gap-2.5 px-6 py-3 rounded ca-btn-primary font-label text-label-md"
                    >
                      <span>Create Account</span>
                      <span class="transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true">↗</span>
                    </a>
                    <a
                      routerLink="/login"
                      class="inline-flex items-center gap-2 px-5 py-3 rounded ca-btn-secondary font-label text-label-md"
                    >
                      Sign In
                    </a>
                  }
                </div>
              </div>
            </div>
          </div>

          <!-- 4-Column Architectural Metric Strip (Hairline Grid) -->
          <div class="grid grid-cols-2 lg:grid-cols-4 border-t border-outline">
            <div class="py-7 pr-6 border-b lg:border-b-0 border-r border-outline flex flex-col gap-1.5">
              <span class="font-code text-[11px] uppercase tracking-[0.12em] text-on-surface-muted">01 · Catalog</span>
              <span class="font-title font-semibold text-[34px] sm:text-[42px] leading-none tracking-[-0.04em] tabular-nums">{{ statProblems() }}</span>
              <span class="font-body text-body-sm text-on-surface-muted">Curated course exercises</span>
            </div>

            <div class="py-7 px-6 border-b lg:border-b-0 lg:border-r border-outline flex flex-col gap-1.5">
              <span class="font-code text-[11px] uppercase tracking-[0.12em] text-on-surface-muted">02 · Verification</span>
              <span class="font-title font-semibold text-[34px] sm:text-[42px] leading-none tracking-[-0.04em] tabular-nums">{{ statTests() }}</span>
              <span class="font-body text-body-sm text-on-surface-muted">Automated backend unit tests</span>
            </div>

            <div class="py-7 pr-6 lg:px-6 border-r border-outline flex flex-col gap-1.5">
              <span class="font-code text-[11px] uppercase tracking-[0.12em] text-on-surface-muted">03 · Sandboxing</span>
              <span class="font-title font-semibold text-[34px] sm:text-[42px] leading-none tracking-[-0.04em] tabular-nums">0%</span>
              <span class="font-body text-body-sm text-on-surface-muted">Network access inside runner</span>
            </div>

            <div class="py-7 pl-6 flex flex-col gap-1.5">
              <span class="font-code text-[11px] uppercase tracking-[0.12em] text-on-surface-muted">04 · Runtimes</span>
              <span class="font-title font-semibold text-[34px] sm:text-[42px] leading-none tracking-[-0.04em] tabular-nums">2</span>
              <span class="font-body text-body-sm text-on-surface-muted">Java 21 &amp; Python 3 runners</span>
            </div>
          </div>
        </div>
      </section>

      <!-- ==================== ANIMATED LIVE EVALUATION PIPELINE ==================== -->
      <section aria-label="Automated evaluation pipeline" class="w-full border-b border-outline bg-surface-subtle overflow-hidden">
        <div class="max-w-[1440px] mx-auto px-page-x py-10 relative">
          <!-- Continuous hairline signal track (desktop) -->
          <div class="hidden md:block absolute left-0 right-0 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true">
            <div class="ca-pipeline-line w-full">
              <span class="ca-pipeline-packet"></span>
            </div>
          </div>

          <div class="relative z-10 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
            <div class="ca-pipeline-node rounded border border-outline bg-surface px-4 py-3.5 flex items-center justify-between gap-3">
              <div class="flex items-center gap-3 min-w-0">
                <span class="w-2 h-2 rounded-full bg-on-surface ca-pipeline-dot ca-pipeline-dot-1 shrink-0" aria-hidden="true"></span>
                <div class="flex flex-col min-w-0">
                  <span class="font-title font-semibold text-[14px] text-on-surface">01 · Submit</span>
                  <span class="font-code text-[11px] text-on-surface-muted truncate">Main.java / solution.py</span>
                </div>
              </div>
              <svg class="w-4 h-4 text-on-surface-muted shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/>
              </svg>
            </div>

            <div class="ca-pipeline-node rounded border border-outline bg-surface px-4 py-3.5 flex items-center justify-between gap-3">
              <div class="flex items-center gap-3 min-w-0">
                <span class="w-2 h-2 rounded-full bg-on-surface ca-pipeline-dot ca-pipeline-dot-2 shrink-0" aria-hidden="true"></span>
                <div class="flex flex-col min-w-0">
                  <span class="font-title font-semibold text-[14px] text-on-surface">02 · Compile</span>
                  <span class="font-code text-[11px] text-on-surface-muted truncate">Bounded build step</span>
                </div>
              </div>
              <svg class="w-4 h-4 text-on-surface-muted shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <rect x="4" y="4" width="16" height="16" rx="2"/><path d="M9 9h6v6H9z"/>
              </svg>
            </div>

            <div class="ca-pipeline-node rounded border border-outline bg-surface px-4 py-3.5 flex items-center justify-between gap-3">
              <div class="flex items-center gap-3 min-w-0">
                <span class="w-2 h-2 rounded-full bg-on-surface ca-pipeline-dot ca-pipeline-dot-3 shrink-0" aria-hidden="true"></span>
                <div class="flex flex-col min-w-0">
                  <span class="font-title font-semibold text-[14px] text-on-surface">03 · Isolate</span>
                  <span class="font-code text-[11px] text-on-surface-muted truncate">Offline sandbox run</span>
                </div>
              </div>
              <svg class="w-4 h-4 text-on-surface-muted shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
              </svg>
            </div>

            <div class="ca-pipeline-node rounded border border-outline bg-surface px-4 py-3.5 flex items-center justify-between gap-3">
              <div class="flex items-center gap-3 min-w-0">
                <span class="w-2 h-2 rounded-full bg-on-surface ca-pipeline-dot ca-pipeline-dot-4 shrink-0" aria-hidden="true"></span>
                <div class="flex flex-col min-w-0">
                  <span class="font-title font-semibold text-[14px] text-on-surface">04 · Verdict</span>
                  <span class="font-code text-[11px] text-on-surface-muted truncate">AC · WA · TLE · CE</span>
                </div>
              </div>
              <svg class="w-4 h-4 text-on-surface-muted shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <polyline points="20 6 9 17 4 12"/>
              </svg>
            </div>
          </div>
        </div>
      </section>

      <!-- ==================== ANIMATED MONOCHROME STACK LOGOS ==================== -->
      <section aria-label="Core technology stack" class="w-full border-b border-outline bg-surface">
        <div class="max-w-[1440px] mx-auto px-page-x">
          <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-px bg-outline border-x border-outline">
            <!-- Jakarta EE 10 -->
            <div class="ca-stack-tile bg-surface py-6 px-5 flex flex-col gap-3 cursor-default">
              <svg class="ca-stack-icon w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M12 2.5L20 12L12 21.5L4 12L12 2.5Z" />
                <path class="ca-stack-float" d="M12 7L16 12L12 17L8 12L12 7Z" />
              </svg>
              <div class="flex flex-col">
                <span class="font-title font-semibold text-[14px] tracking-tight">Jakarta EE</span>
                <span class="ca-stack-meta font-code text-[10.5px] uppercase tracking-wider text-on-surface-muted">Platform 10</span>
              </div>
            </div>

            <!-- WildFly 34 -->
            <div class="ca-stack-tile bg-surface py-6 px-5 flex flex-col gap-3 cursor-default">
              <svg class="ca-stack-icon w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <rect x="3" y="4" width="18" height="6" rx="1.5" />
                <rect x="3" y="14" width="18" height="6" rx="1.5" />
                <circle class="ca-stack-pulse" cx="7.5" cy="7" r="1" fill="currentColor" stroke="none" />
                <circle class="ca-stack-pulse" cx="7.5" cy="17" r="1" fill="currentColor" stroke="none" />
                <line x1="12" y1="7" x2="17" y2="7" />
                <line x1="12" y1="17" x2="17" y2="17" />
              </svg>
              <div class="flex flex-col">
                <span class="font-title font-semibold text-[14px] tracking-tight">WildFly</span>
                <span class="ca-stack-meta font-code text-[10.5px] uppercase tracking-wider text-on-surface-muted">Server 34</span>
              </div>
            </div>

            <!-- Java 21 -->
            <div class="ca-stack-tile bg-surface py-6 px-5 flex flex-col gap-3 cursor-default">
              <svg class="ca-stack-icon w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path class="ca-stack-float" d="M9.5 3.5c0 1.4-1.5 1.8-1.5 3.2M13.5 3.5c0 1.4-1.5 1.8-1.5 3.2" />
                <path d="M5 10h10v5a5 5 0 0 1-10 0v-5Z" />
                <path d="M15 11.5h2a2 2 0 0 1 0 4h-2" />
                <line x1="4" y1="21" x2="17" y2="21" />
              </svg>
              <div class="flex flex-col">
                <span class="font-title font-semibold text-[14px] tracking-tight">Java 21</span>
                <span class="ca-stack-meta font-code text-[10.5px] uppercase tracking-wider text-on-surface-muted">LTS Runner</span>
              </div>
            </div>

            <!-- Python 3 -->
            <div class="ca-stack-tile bg-surface py-6 px-5 flex flex-col gap-3 cursor-default">
              <svg class="ca-stack-icon w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M12 3H8.5A2.5 2.5 0 0 0 6 5.5V9h6v1.5H5.5A2.5 2.5 0 0 0 3 13v2.5A2.5 2.5 0 0 0 5.5 18H8" />
                <path d="M12 21h3.5a2.5 2.5 0 0 0 2.5-2.5V15h-6v-1.5h6.5A2.5 2.5 0 0 0 21 11V8.5A2.5 2.5 0 0 0 18.5 6H16" />
                <circle class="ca-stack-pulse" cx="9.25" cy="6" r="0.9" fill="currentColor" stroke="none" />
                <circle class="ca-stack-pulse" cx="14.75" cy="18" r="0.9" fill="currentColor" stroke="none" />
              </svg>
              <div class="flex flex-col">
                <span class="font-title font-semibold text-[14px] tracking-tight">Python 3</span>
                <span class="ca-stack-meta font-code text-[10.5px] uppercase tracking-wider text-on-surface-muted">CPython Runner</span>
              </div>
            </div>

            <!-- PostgreSQL 16 -->
            <div class="ca-stack-tile bg-surface py-6 px-5 flex flex-col gap-3 cursor-default">
              <svg class="ca-stack-icon w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <ellipse cx="12" cy="6" rx="7.5" ry="3" />
                <path d="M4.5 6v6c0 1.66 3.36 3 7.5 3s7.5-1.34 7.5-3V6" />
                <path d="M4.5 12v6c0 1.66 3.36 3 7.5 3s7.5-1.34 7.5-3v-6" />
              </svg>
              <div class="flex flex-col">
                <span class="font-title font-semibold text-[14px] tracking-tight">PostgreSQL</span>
                <span class="ca-stack-meta font-code text-[10.5px] uppercase tracking-wider text-on-surface-muted">Database 16</span>
              </div>
            </div>

            <!-- Docker Sandbox -->
            <div class="ca-stack-tile bg-surface py-6 px-5 flex flex-col gap-3 cursor-default">
              <svg class="ca-stack-icon w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <g class="ca-stack-float">
                  <rect x="4" y="9" width="3.5" height="3.5" rx="0.5" />
                  <rect x="8.5" y="9" width="3.5" height="3.5" rx="0.5" />
                  <rect x="13" y="9" width="3.5" height="3.5" rx="0.5" />
                  <rect x="8.5" y="4.5" width="3.5" height="3.5" rx="0.5" />
                </g>
                <path d="M2.5 14.5h17.5c-.6 3.4-3.3 5.5-7.6 5.5H8.5c-3.7 0-6-2-6-5.5Z" />
              </svg>
              <div class="flex flex-col">
                <span class="font-title font-semibold text-[14px] tracking-tight">Docker</span>
                <span class="ca-stack-meta font-code text-[10.5px] uppercase tracking-wider text-on-surface-muted">Zero-Trust Cage</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- ==================== INTERACTIVE ARCHITECTURAL SYSTEM INDEX ==================== -->
      <section aria-labelledby="system-heading" class="max-w-[1440px] mx-auto px-page-x py-20 lg:py-28 ca-reveal">
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 pb-12 border-b border-outline items-end">
          <div class="lg:col-span-7 flex flex-col gap-3">
            <span class="font-code text-[11px] uppercase tracking-[0.14em] text-on-surface-muted">002 / SYSTEM ARCHITECTURE</span>
            <h2 id="system-heading" class="font-title font-semibold text-[34px] sm:text-[46px] leading-[1.06] tracking-[-0.035em] text-on-surface">
              Built for rigor, <span class="font-editorial font-normal text-[40px] sm:text-[54px]">end to end.</span>
            </h2>
          </div>
          <p class="lg:col-span-5 font-body text-[15px] leading-[24px] text-on-surface-muted">
            Select any layer below to inspect how CodeArena enforces test secrecy, bounded execution, and reproducible grading across every classroom.
          </p>
        </div>

        <div class="grid grid-cols-1 lg:grid-cols-12 border-b border-outline">
          <!-- Left Interactive Accordion Index -->
          <div class="lg:col-span-6 lg:border-r border-outline divide-y divide-outline" (keydown)="onChapterKeydown($event)">
            @for (chapter of chapters; track chapter.index; let idx = $index) {
              <button
                type="button"
                (click)="activeChapter.set(idx)"
                (mouseenter)="activeChapter.set(idx)"
                [attr.aria-expanded]="activeChapter() === idx"
                class="w-full text-left py-7 pr-6 flex flex-col gap-2 transition-colors duration-200 group"
                [ngClass]="activeChapter() === idx ? 'text-on-surface' : 'text-on-surface-muted hover:text-on-surface'"
              >
                <div class="flex items-center justify-between gap-4">
                  <div class="flex items-baseline gap-4">
                    <span class="font-code text-[12px] tracking-wider" [ngClass]="activeChapter() === idx ? 'text-on-surface font-semibold' : 'text-on-surface-muted'">
                      {{ chapter.index }}
                    </span>
                    <span class="font-title font-semibold text-[20px] sm:text-[23px] tracking-[-0.025em]">
                      {{ chapter.title }}
                    </span>
                  </div>
                  <span
                    class="font-code text-[14px] transition-transform duration-300"
                    [ngClass]="activeChapter() === idx ? 'translate-x-0 opacity-100' : '-translate-x-2 opacity-30'"
                    aria-hidden="true"
                  >
                    {{ activeChapter() === idx ? '—' : '+' }}
                  </span>
                </div>

                <div class="ca-accordion-body pl-9" [class.is-open]="activeChapter() === idx">
                  <div class="ca-accordion-inner">
                    <p class="pt-2 font-body text-[14.5px] leading-[23px] text-on-surface-muted max-w-lg">
                      {{ chapter.description }}
                    </p>
                  </div>
                </div>
              </button>
            }
          </div>

          <!-- Right Monochrome Architectural Specimen Panel -->
          <div class="lg:col-span-6 py-8 lg:py-10 lg:pl-12 flex flex-col justify-between gap-8">
            @for (ch of [currentChapter()]; track ch.index) {
              <div class="flex flex-col gap-6 ca-specimen-enter">
                <div class="flex items-center justify-between border-b border-outline pb-4">
                  <div class="flex flex-col gap-1">
                    <span class="font-code text-[11px] uppercase tracking-[0.14em] text-on-surface-muted">SPECIMEN {{ ch.index }}</span>
                    <h3 class="font-title font-semibold text-[20px] tracking-[-0.02em] text-on-surface">{{ ch.specTitle }}</h3>
                  </div>
                  <span class="px-2.5 py-1 rounded border border-outline bg-surface-subtle font-code text-[11px] text-on-surface-muted">
                    {{ ch.specMeta }}
                  </span>
                </div>

                <!-- Minimalist Monochrome Key-Value Technical Sheet -->
                <div class="border border-outline rounded bg-surface-subtle divide-y divide-outline">
                  @for (row of ch.specLines; track row.key) {
                    <div class="px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
                      <span class="font-code text-[12px] text-on-surface-muted">{{ row.key }}</span>
                      <span class="font-code text-[12.5px] font-medium text-on-surface">{{ row.value }}</span>
                    </div>
                  }
                </div>

                <!-- Pipeline Sequence Strip -->
                <div class="flex flex-col gap-2.5">
                  <span class="font-code text-[11px] uppercase tracking-[0.12em] text-on-surface-muted">Execution Sequence</span>
                  <div class="flex flex-wrap items-center gap-2">
                    @for (step of ch.diagramSteps; track step; let last = $last) {
                      <span class="px-3 py-1.5 rounded border border-outline bg-surface font-code text-[11.5px] text-on-surface">
                        {{ step }}
                      </span>
                      @if (!last) {
                        <span class="font-code text-on-surface-muted" aria-hidden="true">→</span>
                      }
                    }
                  </div>
                </div>
              </div>
            }
          </div>
        </div>
      </section>

      <!-- ==================== SWISS EDITORIAL VERDICT INDEX (Hover-Inverting Rows) ==================== -->
      <section aria-labelledby="verdicts-heading" class="max-w-[1440px] mx-auto px-page-x pb-24 ca-reveal">
        <div class="flex flex-wrap items-end justify-between gap-6 pb-8 border-b border-outline">
          <div class="flex flex-col gap-2">
            <span class="font-code text-[11px] uppercase tracking-[0.14em] text-on-surface-muted">003 / DETERMINISTIC OUTCOMES</span>
            <h2 id="verdicts-heading" class="font-title font-semibold text-[32px] sm:text-[42px] leading-[1.08] tracking-[-0.035em] text-on-surface">
              Judge Verdict <span class="font-editorial font-normal text-[38px] sm:text-[48px]">Index.</span>
            </h2>
          </div>
          <span class="font-code text-[11.5px] uppercase tracking-wider text-on-surface-muted">
            First failing test determines verdict
          </span>
        </div>

        <div class="divide-y divide-outline border-b border-outline">
          @for (v of verdicts; track v.code) {
            <div class="ca-editorial-row py-6 px-3 sm:px-5 grid grid-cols-1 md:grid-cols-12 gap-4 items-center cursor-default">
              <div class="md:col-span-2 flex items-center gap-3">
                <span class="font-code font-semibold text-[16px] tracking-tight">{{ v.code }}</span>
              </div>
              <div class="md:col-span-3 font-title font-semibold text-[18px] tracking-[-0.02em]">
                {{ v.label }}
              </div>
              <div class="md:col-span-5 font-body text-[14.5px] ca-editorial-muted text-on-surface-muted">
                {{ v.meaning }}
              </div>
              <div class="md:col-span-2 flex items-center md:justify-end gap-3 font-code text-[12px] ca-editorial-muted text-on-surface-muted">
                <span>{{ v.signal }}</span>
                <span class="ca-editorial-arrow transition-transform duration-200" aria-hidden="true">↗</span>
              </div>
            </div>
          }
        </div>
      </section>

      <!-- ==================== FINAL MONOCHROME EDITORIAL CTA ==================== -->
      <section class="w-full border-t border-outline bg-surface-subtle">
        <div class="max-w-[1440px] mx-auto px-page-x py-20 lg:py-24 flex flex-col lg:flex-row items-start lg:items-end justify-between gap-10 ca-reveal">
          <div class="flex flex-col gap-3 max-w-2xl">
            <span class="font-code text-[11px] uppercase tracking-[0.14em] text-on-surface-muted">004 / ACCESS</span>
            <h2 class="font-title font-semibold text-[38px] sm:text-[54px] leading-[1.02] tracking-[-0.04em] text-on-surface">
              Ready to <span class="font-editorial font-normal text-[46px] sm:text-[64px]">begin?</span>
            </h2>
            <p class="font-body text-[15.5px] text-on-surface-muted">
              Join your ENSIASD class with your instructor's code, open the split-pane editor, and ship verified solutions.
            </p>
          </div>
          <div class="flex flex-wrap items-center gap-3 shrink-0">
            <a routerLink="/register" class="group inline-flex items-center gap-2.5 px-7 py-3.5 rounded ca-btn-primary font-label text-label-md">
              <span>Create Student Account</span>
              <span class="transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true">↗</span>
            </a>
            <a routerLink="/login" class="inline-flex items-center gap-2 px-6 py-3.5 rounded ca-btn-secondary font-label text-label-md">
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
  readonly theme = inject(ThemeService);
  private readonly router = inject(Router);
  private readonly el = inject(ElementRef<HTMLElement>);

  activeChapter = signal(0);
  scrollProgressRatio = signal(0);
  statProblems = signal(0);
  statTests = signal(0);

  readonly supportsScrollTimeline =
    typeof CSS !== 'undefined' && typeof CSS.supports === 'function' && CSS.supports('animation-timeline', 'scroll()');

  private observer?: IntersectionObserver;
  private rafId?: number;

  readonly chapters: readonly ArchitectureChapter[] = [
    {
      index: '01',
      title: 'Curated Problem Catalog',
      subtitle: 'Teacher authoring & admin quality gate',
      description:
        'Instructors author Markdown statements, limits, and visible/hidden test cases. Every exercise passes an Admin review workflow before entering class catalogs.',
      specTitle: 'Problem Lifecycle & DTO Policy',
      specMeta: 'JPA · DATABASE FIRST',
      specLines: [
        { key: 'schema.strategy', value: 'Database First (hbm2ddl.auto = none)' },
        { key: 'lifecycle.states', value: 'DRAFT → PENDING → PUBLISHED / RETIRED' },
        { key: 'hidden.tests', value: 'Strictly stripped at DTO boundary' },
        { key: 'deletion.rule', value: '409 Conflict if submissions exist' },
      ],
      diagramSteps: ['Author Draft', '1+ Sample & 1+ Hidden', 'Admin Publish', 'Assign to Class'],
    },
    {
      index: '02',
      title: 'Zero-Trust Docker Sandbox',
      subtitle: 'Short-lived non-root execution containers',
      description:
        'Each submission compiles once and executes every test with an individual timeout inside a disposable container with zero network access and read-only rootfs.',
      specTitle: 'Container Hardening Profile',
      specMeta: 'DOCKER ENGINE',
      specLines: [
        { key: 'network.mode', value: '--network=none (fully offline)' },
        { key: 'filesystem', value: '--read-only (tmpfs /tmp only)' },
        { key: 'resource.caps', value: '--memory=256m · --cpus=0.5 · --pids-limit=64' },
        { key: 'runtime.user', value: 'non-root judge (uid 1000)' },
      ],
      diagramSteps: ['Mount Source', 'Compile Once', 'Run per-test Timeout', 'Destroy Container'],
    },
    {
      index: '03',
      title: 'Bounded Async Worker',
      subtitle: 'Post-commit JTA dispatch & crash recovery',
      description:
        'Submissions commit as PENDING before triggering a bounded ManagedExecutorService protected by a fair Semaphore. Server restarts automatically resume unfinished jobs.',
      specTitle: 'Concurrency & Transaction Boundaries',
      specMeta: 'JAKARTA EE 10',
      specLines: [
        { key: 'dispatch.hook', value: 'TransactionSynchronizationRegistry (COMMIT)' },
        { key: 'concurrency.cap', value: 'Fair Semaphore(max(1, cores / 2))' },
        { key: 'tx.isolation', value: 'REQUIRES_NEW outside Docker wait' },
        { key: 'crash.recovery', value: 'StartupBean resumes PENDING / RUNNING' },
      ],
      diagramSteps: ['Commit PENDING', 'Acquire Permit', 'Judge in Docker', 'Save Verdict & Release'],
    },
    {
      index: '04',
      title: 'Class Standings & Security',
      subtitle: 'Session cookies, CSRF & per-class leaderboards',
      description:
        'PBKDF2-HMAC-SHA512 hashing, HttpOnly sessions, double-submit CSRF tokens, and per-class leaderboards where Easy/Medium/Hard points count once at first Accepted.',
      specTitle: 'Security & Scoring Invariants',
      specMeta: 'JAKARTA SECURITY',
      specLines: [
        { key: 'password.hash', value: 'PBKDF2WithHmacSHA512 (210,000 iters)' },
        { key: 'csrf.guard', value: 'Constant-time X-XSRF-TOKEN + Origin check' },
        { key: 'endpoint.policy', value: 'DenyByDefaultFeature (@RolesAllowed)' },
        { key: 'scoring.points', value: 'Easy 1 · Medium 2 · Hard 3 (first AC)' },
      ],
      diagramSteps: ['Session Auth', 'Class Scope Check', 'Record First AC', 'Rank Update'],
    },
  ];

  readonly verdicts: readonly VerdictIndexRow[] = [
    { code: 'AC', label: 'Accepted', signal: 'exit 0', meaning: 'All visible and hidden test cases passed within CPU and memory limits.' },
    { code: 'WA', label: 'Wrong Answer', signal: 'diff ≠ 0', meaning: 'Program exited normally, but stdout differed on one or more test cases.' },
    { code: 'TLE', label: 'Time Limit Exceeded', signal: 'exit 124', meaning: 'Execution exceeded the per-test CPU timeout inside the container.' },
    { code: 'CE', label: 'Compilation Error', signal: 'javac ≠ 0', meaning: 'Source failed to compile; truncated compiler diagnostics are returned.' },
    { code: 'RE', label: 'Runtime Error', signal: 'exit ≠ 0', meaning: 'Uncaught exception or abnormal process exit during execution.' },
    { code: 'MLE', label: 'Memory Limit Exceeded', signal: 'exit 137', meaning: 'Process exceeded container RAM cap and was terminated by OOM killer.' },
  ];

  @HostListener('window:scroll')
  onScroll() {
    if (this.supportsScrollTimeline) return;
    const y = window.scrollY || 0;
    const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    this.scrollProgressRatio.set(Math.min(1, Math.max(0, y / max)));
  }

  onChapterKeydown(event: KeyboardEvent) {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      this.activeChapter.update((idx) => (idx + 1) % this.chapters.length);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      this.activeChapter.update((idx) => (idx - 1 + this.chapters.length) % this.chapters.length);
    }
  }

  ngOnInit() {
    this.auth.ensureSessionLoaded().subscribe((user) => {
      const destination = user ? this.auth.landingPath() : null;
      if (destination) {
        this.router.navigateByUrl(destination);
      }
    });
    this.animateCounters();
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
      { threshold: 0.1 }
    );
    nodes.forEach((node: Element) => this.observer?.observe(node));
  }

  ngOnDestroy() {
    this.observer?.disconnect();
    if (this.rafId) cancelAnimationFrame(this.rafId);
  }

  currentChapter(): ArchitectureChapter {
    return this.chapters[this.activeChapter()] ?? this.chapters[0];
  }

  private animateCounters() {
    const start = performance.now();
    const duration = 900;
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - p, 4);
      this.statProblems.set(Math.round(12 * eased));
      this.statTests.set(Math.round(124 * eased));
      if (p < 1) {
        this.rafId = requestAnimationFrame(tick);
      }
    };
    this.rafId = requestAnimationFrame(tick);
  }
}
