import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { SeasonService } from '../core/season.service';

interface SnowFlake {
  id: number;
  left: number;
  size: number;
  duration: number;
  delay: number;
  drift: number;
  opacity: number;
  crystal: boolean;
}

interface FallingLeaf {
  id: number;
  left: number;
  size: number;
  duration: number;
  delay: number;
  sway: number;
  spin: number;
  color: string;
  maple: boolean;
}

interface SpringPetal {
  id: number;
  left: number;
  size: number;
  duration: number;
  delay: number;
  sway: number;
  color: string;
  isLeaf: boolean;
}

interface SunMote {
  id: number;
  left: number;
  bottom: number;
  size: number;
  duration: number;
  delay: number;
}

@Component({
  selector: 'app-seasonal-ambience',
  standalone: true,
  imports: [CommonModule],
  template: `
    @if (seasonService.activeSeason(); as season) {
      <div
        class="ca-season-layer pointer-events-none fixed inset-0 z-30 overflow-hidden select-none"
        [attr.data-season]="season"
        aria-hidden="true"
      >
        <!-- ======================== WINTER: GENTLE SNOWFALL ======================== -->
        @if (season === 'winter') {
          <div class="ca-winter-frost"></div>
          @for (flake of snowflakes; track flake.id) {
            <span
              class="ca-snowflake"
              [class.is-crystal]="flake.crystal"
              [style.left.%]="flake.left"
              [style.width.px]="flake.size"
              [style.height.px]="flake.size"
              [style.--dur.s]="flake.duration"
              [style.--delay.s]="flake.delay"
              [style.--drift.px]="flake.drift"
              [style.--alpha]="flake.opacity"
            >
              @if (flake.crystal) {
                <svg class="w-full h-full" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round">
                  <line x1="12" y1="2" x2="12" y2="22"/>
                  <line x1="3.34" y1="7" x2="20.66" y2="17"/>
                  <line x1="20.66" y1="7" x2="3.34" y2="17"/>
                  <polyline points="9.5 4.5 12 7 14.5 4.5"/>
                  <polyline points="9.5 19.5 12 17 14.5 19.5"/>
                </svg>
              } @else {
                <span class="block w-full h-full rounded-full bg-current"></span>
              }
            </span>
          }
        }

        <!-- ======================== SPRING: SWAYING TREES & BLOSSOMS ======================== -->
        @if (season === 'spring') {
          <!-- Subtle Architectural Botanical Tree (Bottom-Left) -->
          <svg
            class="ca-spring-tree ca-spring-tree-left"
            viewBox="0 0 220 260"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <!-- Trunk & Branches -->
            <path
              d="M52 260 C54 214, 58 176, 66 142 C72 116, 86 92, 108 72"
              stroke="var(--season-spring-trunk)"
              stroke-width="5"
              stroke-linecap="round"
            />
            <path
              d="M64 156 C44 136, 30 118, 22 96"
              stroke="var(--season-spring-trunk)"
              stroke-width="3.2"
              stroke-linecap="round"
            />
            <path
              d="M74 128 C98 118, 122 116, 148 122"
              stroke="var(--season-spring-trunk)"
              stroke-width="2.8"
              stroke-linecap="round"
            />
            <path
              d="M84 102 C78 78, 76 58, 86 38"
              stroke="var(--season-spring-trunk)"
              stroke-width="2.4"
              stroke-linecap="round"
            />
            <!-- Layered Soft Foliage Canopy -->
            <g class="ca-spring-canopy">
              <circle cx="88" cy="64" r="38" fill="var(--season-spring-leaf)" opacity="0.28" />
              <circle cx="128" cy="88" r="34" fill="var(--season-spring-leaf-soft)" opacity="0.26" />
              <circle cx="48" cy="96" r="30" fill="var(--season-spring-leaf)" opacity="0.24" />
              <circle cx="152" cy="122" r="24" fill="var(--season-spring-leaf-soft)" opacity="0.24" />
              <circle cx="102" cy="112" r="28" fill="var(--season-spring-leaf)" opacity="0.2" />
              <!-- Delicate Spring Blossom Accents -->
              <circle cx="72" cy="54" r="4.5" fill="var(--season-spring-blossom)" opacity="0.72" />
              <circle cx="116" cy="70" r="5" fill="var(--season-spring-blossom)" opacity="0.68" />
              <circle cx="144" cy="108" r="4" fill="var(--season-spring-blossom)" opacity="0.64" />
              <circle cx="38" cy="88" r="4.2" fill="var(--season-spring-blossom)" opacity="0.65" />
              <circle cx="96" cy="96" r="3.8" fill="var(--season-spring-blossom)" opacity="0.6" />
            </g>
          </svg>

          <!-- Subtle Architectural Botanical Tree (Bottom-Right) -->
          <svg
            class="ca-spring-tree ca-spring-tree-right"
            viewBox="0 0 220 260"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              d="M168 260 C166 218, 160 184, 150 152 C142 126, 128 104, 108 86"
              stroke="var(--season-spring-trunk)"
              stroke-width="4.5"
              stroke-linecap="round"
            />
            <path
              d="M156 168 C176 148, 190 130, 198 108"
              stroke="var(--season-spring-trunk)"
              stroke-width="3"
              stroke-linecap="round"
            />
            <path
              d="M144 138 C120 130, 98 132, 76 140"
              stroke="var(--season-spring-trunk)"
              stroke-width="2.5"
              stroke-linecap="round"
            />
            <g class="ca-spring-canopy">
              <circle cx="130" cy="82" r="36" fill="var(--season-spring-leaf)" opacity="0.26" />
              <circle cx="176" cy="106" r="28" fill="var(--season-spring-leaf-soft)" opacity="0.24" />
              <circle cx="92" cy="118" r="28" fill="var(--season-spring-leaf)" opacity="0.22" />
              <circle cx="142" cy="64" r="4.5" fill="var(--season-spring-blossom)" opacity="0.7" />
              <circle cx="104" cy="104" r="4" fill="var(--season-spring-blossom)" opacity="0.65" />
              <circle cx="182" cy="96" r="4.2" fill="var(--season-spring-blossom)" opacity="0.64" />
            </g>
          </svg>

          <!-- Drifting Spring Petals & Fresh Leaves -->
          @for (petal of springPetals; track petal.id) {
            <span
              class="ca-spring-petal"
              [style.left.%]="petal.left"
              [style.width.px]="petal.size"
              [style.height.px]="petal.size"
              [style.--dur.s]="petal.duration"
              [style.--delay.s]="petal.delay"
              [style.--sway.px]="petal.sway"
              [style.color]="petal.color"
            >
              @if (petal.isLeaf) {
                <svg class="w-full h-full" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M17 8C8 10 5.9 16.17 3.82 21.34L5.71 22l1-2.3A4.49 4.49 0 0 0 8 20C19 20 22 3 22 3c-1 2-8 2.25-13 3.25S2 11.5 2 13.5s1.75 3.75 1.75 3.75C7 8 17 8 17 8Z"/>
                </svg>
              } @else {
                <svg class="w-full h-full" viewBox="0 0 20 20" fill="currentColor">
                  <path d="M10 2C13.5 5 16 9.5 14 14C12.5 17 9 18 6 16C3.5 14 4 9.5 6.5 6C8 3.8 9 2.8 10 2Z"/>
                </svg>
              }
            </span>
          }
        }

        <!-- ======================== SUMMER: SUN + ANIMATED SEA + WARM SAND ======================== -->
        @if (season === 'summer') {
          <!-- Warm Atmospheric Sun (Top-Right) -->
          <div class="ca-summer-sun-wrap">
            <div class="ca-summer-sun-halo"></div>
            <svg class="ca-summer-sun-svg" viewBox="0 0 120 120" fill="none">
              <g class="ca-summer-sun-rays" stroke="var(--season-summer-sun)" stroke-width="2" stroke-linecap="round" opacity="0.55">
                <line x1="60" y1="8" x2="60" y2="20"/>
                <line x1="60" y1="100" x2="60" y2="112"/>
                <line x1="8" y1="60" x2="20" y2="60"/>
                <line x1="100" y1="60" x2="112" y2="60"/>
                <line x1="23.2" y1="23.2" x2="31.7" y2="31.7"/>
                <line x1="88.3" y1="88.3" x2="96.8" y2="96.8"/>
                <line x1="96.8" y1="23.2" x2="88.3" y2="31.7"/>
                <line x1="31.7" y1="88.3" x2="23.2" y2="96.8"/>
              </g>
              <circle cx="60" cy="60" r="24" fill="var(--season-summer-sun)" opacity="0.32"/>
              <circle cx="60" cy="60" r="16" fill="var(--season-summer-sun)" opacity="0.65"/>
            </svg>
          </div>

          <!-- Warm Floating Sun Motes -->
          @for (mote of sunMotes; track mote.id) {
            <span
              class="ca-summer-mote"
              [style.left.%]="mote.left"
              [style.bottom.px]="mote.bottom"
              [style.width.px]="mote.size"
              [style.height.px]="mote.size"
              [style.--dur.s]="mote.duration"
              [style.--delay.s]="mote.delay"
            ></span>
          }

          <!-- Layered Ocean Waves & Golden Sand Shore along Bottom Edge -->
          <div class="ca-summer-shore">
            <!-- Back Sea Wave -->
            <div class="ca-summer-wave ca-summer-wave-back">
              <svg viewBox="0 0 1440 72" preserveAspectRatio="none" class="w-full h-full">
                <path
                  d="M0,34 C180,10 360,54 540,30 C720,8 900,52 1080,28 C1260,6 1350,42 1440,34 L1440,72 L0,72 Z"
                  fill="var(--season-summer-sea-back)"
                />
              </svg>
              <svg viewBox="0 0 1440 72" preserveAspectRatio="none" class="w-full h-full">
                <path
                  d="M0,34 C180,10 360,54 540,30 C720,8 900,52 1080,28 C1260,6 1350,42 1440,34 L1440,72 L0,72 Z"
                  fill="var(--season-summer-sea-back)"
                />
              </svg>
            </div>

            <!-- Front Sea Wave with Subtle Foam Crest -->
            <div class="ca-summer-wave ca-summer-wave-front">
              <svg viewBox="0 0 1440 72" preserveAspectRatio="none" class="w-full h-full">
                <path
                  d="M0,44 C200,24 400,60 600,40 C800,20 1000,58 1200,38 C1320,26 1380,48 1440,44 L1440,72 L0,72 Z"
                  fill="var(--season-summer-sea-front)"
                />
                <path
                  d="M0,44 C200,24 400,60 600,40 C800,20 1000,58 1200,38 C1320,26 1380,48 1440,44"
                  fill="none"
                  stroke="var(--season-summer-foam)"
                  stroke-width="1.5"
                />
              </svg>
              <svg viewBox="0 0 1440 72" preserveAspectRatio="none" class="w-full h-full">
                <path
                  d="M0,44 C200,24 400,60 600,40 C800,20 1000,58 1200,38 C1320,26 1380,48 1440,44 L1440,72 L0,72 Z"
                  fill="var(--season-summer-sea-front)"
                />
                <path
                  d="M0,44 C200,24 400,60 600,40 C800,20 1000,58 1200,38 C1320,26 1380,48 1440,44"
                  fill="none"
                  stroke="var(--season-summer-foam)"
                  stroke-width="1.5"
                />
              </svg>
            </div>

            <!-- Warm Golden Sand Dune Horizon -->
            <svg viewBox="0 0 1440 34" preserveAspectRatio="none" class="ca-summer-sand">
              <path
                d="M0,20 C260,4 520,28 840,14 C1120,2 1300,22 1440,14 L1440,34 L0,34 Z"
                fill="var(--season-summer-sand)"
              />
            </svg>
          </div>
        }

        <!-- ======================== AUTUMN: FALLING MAPLE & OAK LEAVES ======================== -->
        @if (season === 'autumn') {
          @for (leaf of autumnLeaves; track leaf.id) {
            <span
              class="ca-autumn-leaf"
              [style.left.%]="leaf.left"
              [style.width.px]="leaf.size"
              [style.height.px]="leaf.size"
              [style.--dur.s]="leaf.duration"
              [style.--delay.s]="leaf.delay"
              [style.--sway.px]="leaf.sway"
              [style.--spin.deg]="leaf.spin"
              [style.color]="leaf.color"
            >
              @if (leaf.maple) {
                <svg class="w-full h-full" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M12 2L9.8 7.5L5.5 5.8L7.2 10.5L2.5 11.8L6.8 14.8L5.2 18.2L11 16.8V22H13V16.8L18.8 18.2L17.2 14.8L21.5 11.8L16.8 10.5L18.5 5.8L14.2 7.5L12 2Z"/>
                </svg>
              } @else {
                <svg class="w-full h-full" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M12 2C9.5 4.2 7 7.5 6.5 11.2C6.1 14.2 7.8 17 11 18V22H13V18C16.2 17 17.9 14.2 17.5 11.2C17 7.5 14.5 4.2 12 2Z"/>
                </svg>
              }
            </span>
          }
        }
      </div>
    }
  `
})
export class SeasonalAmbienceComponent {
  readonly seasonService = inject(SeasonService);

  readonly snowflakes: readonly SnowFlake[] = Array.from({ length: 28 }, (_, i) => ({
    id: i,
    left: (i * 3.6 + (i % 4) * 1.9) % 98,
    size: i % 5 === 0 ? 13 : 4 + (i % 5) * 1.6,
    duration: 9 + (i % 7) * 2.1,
    delay: -((i * 1.7) % 16),
    drift: (i % 2 === 0 ? 1 : -1) * (18 + (i % 5) * 12),
    opacity: i % 5 === 0 ? 0.62 : 0.32 + (i % 4) * 0.12,
    crystal: i % 5 === 0
  }));

  readonly springPetals: readonly SpringPetal[] = Array.from({ length: 18 }, (_, i) => {
    const palette = ['#86EFAC', '#FBCFE8', '#4ADE80', '#F9A8D4', '#A7F3D0'];
    return {
      id: i,
      left: (i * 5.7 + (i % 3) * 2.3) % 96,
      size: 11 + (i % 4) * 3,
      duration: 11 + (i % 6) * 2.2,
      delay: -((i * 2.1) % 18),
      sway: (i % 2 === 0 ? 1 : -1) * (28 + (i % 4) * 16),
      color: palette[i % palette.length],
      isLeaf: i % 3 === 0
    };
  });

  readonly sunMotes: readonly SunMote[] = Array.from({ length: 14 }, (_, i) => ({
    id: i,
    left: 8 + (i * 6.8) % 86,
    bottom: 24 + (i % 5) * 18,
    size: 3 + (i % 3) * 2,
    duration: 7 + (i % 5) * 2,
    delay: -((i * 1.4) % 10)
  }));

  readonly autumnLeaves: readonly FallingLeaf[] = Array.from({ length: 22 }, (_, i) => {
    const palette = ['#D97706', '#C2410C', '#CA8A04', '#B45309', '#EA580C', '#9A3412'];
    return {
      id: i,
      left: (i * 4.6 + (i % 3) * 2.1) % 97,
      size: 14 + (i % 4) * 3.5,
      duration: 10 + (i % 6) * 2.2,
      delay: -((i * 1.9) % 18),
      sway: (i % 2 === 0 ? 1 : -1) * (36 + (i % 4) * 18),
      spin: (i % 2 === 0 ? 1 : -1) * (220 + (i % 3) * 120),
      color: palette[i % palette.length],
      maple: i % 2 === 0
    };
  });
}
