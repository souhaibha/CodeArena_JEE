import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { SeasonService } from '../core/season.service';

interface SnowDot {
  id: number;
  left: number;
  size: number;
  duration: number;
  delay: number;
  drift: number;
  opacity: number;
}

interface BarPetal {
  id: number;
  left: number;
  size: number;
  duration: number;
  delay: number;
  sway: number;
  color: string;
}

interface BarLeaf {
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

interface BarSparkle {
  id: number;
  left: number;
  top: number;
  size: number;
  duration: number;
  delay: number;
}

/**
 * Compact top-bar seasonal ambience strictly confined inside the sticky Navbar header.
 * Never overlays the code editor or page content.
 */
@Component({
  selector: 'app-seasonal-ambience',
  standalone: true,
  imports: [CommonModule],
  template: `
    @if (seasonService.activeSeason(); as season) {
      <div
        class="ca-season-bar pointer-events-none absolute inset-0 z-0 overflow-hidden select-none"
        [class.is-enabled]="seasonService.ambienceEnabled()"
        [class.is-disabled]="!seasonService.ambienceEnabled()"
        [class.is-bursting]="seasonService.justEnabled()"
        [attr.data-season]="season"
        aria-hidden="true"
      >
        <!-- Soft one-shot seasonal reveal wave when enabled -->
        @if (seasonService.justEnabled()) {
          <span class="ca-season-enable-sweep"></span>
        }
        <!-- ======================== WINTER: CRISP SNOW DOTS + SCULPTED SNOWBANK ======================== -->
        @if (season === 'winter') {
          @for (dot of snowDots; track dot.id) {
            <span
              class="ca-bar-snowdot"
              [style.left.%]="dot.left"
              [style.width.px]="dot.size"
              [style.height.px]="dot.size"
              [style.--dur.s]="dot.duration"
              [style.--delay.s]="dot.delay"
              [style.--drift.px]="dot.drift"
              [style.--alpha]="dot.opacity"
            ></span>
          }

          <!-- Smooth sculpted icy snowbank perched along the bottom lip of the top bar -->
          <svg
            class="ca-bar-ledge ca-bar-snowbank"
            viewBox="0 0 1440 16"
            preserveAspectRatio="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              d="M0,16 L0,10 C52,4 94,7 148,8 C206,9 250,3 318,6 C386,9 434,5 504,7 C572,9 616,3 692,6 C766,9 820,4 892,7 C968,10 1020,3 1096,6 C1172,9 1228,5 1296,7 C1356,9 1404,4 1440,9 L1440,16 Z"
              fill="var(--season-snowbank-back)"
            />
            <path
              d="M0,16 L0,12 C68,7 124,11 196,9 C272,7 330,11 410,9 C488,7 556,11 638,8 C722,5 786,11 870,9 C954,7 1018,11 1104,8 C1190,5 1264,11 1348,9 C1392,8 1418,10 1440,11 L1440,16 Z"
              fill="var(--season-snowbank-front)"
            />
          </svg>
        }

        <!-- ======================== SPRING: MINI TREES & DRIFTING BLOSSOMS ======================== -->
        @if (season === 'spring') {
          @for (petal of springPetals; track petal.id) {
            <span
              class="ca-bar-petal"
              [style.left.%]="petal.left"
              [style.width.px]="petal.size"
              [style.height.px]="petal.size"
              [style.--dur.s]="petal.duration"
              [style.--delay.s]="petal.delay"
              [style.--sway.px]="petal.sway"
              [style.color]="petal.color"
            >
              <svg class="w-full h-full" viewBox="0 0 16 16" fill="currentColor">
                <path d="M8 1.5C11 4 12.8 7.5 11.2 11C10 13.5 7.2 14.3 4.8 12.8C2.8 11.2 3.2 7.5 5.2 4.8C6.4 3 7.2 2.2 8 1.5Z"/>
              </svg>
            </span>
          }

          <!-- Miniature Swaying Spring Trees along Bottom Edge of Top Bar -->
          <div class="ca-bar-spring-grove">
            <svg class="ca-bar-mini-tree" viewBox="0 0 90 48" fill="none">
              <path d="M22 48 L22 28 M22 36 L14 28 M22 33 L30 26" stroke="var(--season-spring-trunk)" stroke-width="2.2" stroke-linecap="round"/>
              <circle cx="22" cy="21" r="11" fill="var(--season-spring-leaf)" opacity="0.32"/>
              <circle cx="13" cy="25" r="7.5" fill="var(--season-spring-leaf-soft)" opacity="0.28"/>
              <circle cx="31" cy="24" r="8" fill="var(--season-spring-leaf)" opacity="0.28"/>
              <circle cx="19" cy="18" r="2" fill="var(--season-spring-blossom)" opacity="0.85"/>
              <circle cx="28" cy="22" r="1.8" fill="var(--season-spring-blossom)" opacity="0.8"/>
              <circle cx="12" cy="24" r="1.6" fill="var(--season-spring-blossom)" opacity="0.75"/>
            </svg>

            <svg class="ca-bar-mini-tree ca-bar-mini-tree-2" viewBox="0 0 90 48" fill="none">
              <path d="M64 48 L64 30 M64 38 L56 31 M64 36 L72 29" stroke="var(--season-spring-trunk)" stroke-width="2" stroke-linecap="round"/>
              <circle cx="64" cy="23" r="10" fill="var(--season-spring-leaf-soft)" opacity="0.3"/>
              <circle cx="55" cy="27" r="7" fill="var(--season-spring-leaf)" opacity="0.26"/>
              <circle cx="72" cy="27" r="7.5" fill="var(--season-spring-leaf)" opacity="0.26"/>
              <circle cx="61" cy="20" r="1.9" fill="var(--season-spring-blossom)" opacity="0.85"/>
              <circle cx="70" cy="25" r="1.7" fill="var(--season-spring-blossom)" opacity="0.8"/>
            </svg>
          </div>

          <!-- Soft Spring Meadow Grass Ledge -->
          <svg class="ca-bar-ledge h-[9px]" viewBox="0 0 1440 12" preserveAspectRatio="none">
            <path
              d="M0,12 L0,7 C180,2 340,9 540,6 C760,2 960,9 1180,5 C1310,3 1390,7 1440,6 L1440,12 Z"
              fill="var(--season-spring-meadow)"
            />
          </svg>
        }

        <!-- ======================== SUMMER: SUN + MINI SEA WAVES + GOLDEN SAND ======================== -->
        @if (season === 'summer') {
          <!-- Subtle Warm Sun Glow nested in Top Bar -->
          <div class="ca-bar-sun">
            <div class="ca-bar-sun-halo"></div>
            <svg class="ca-bar-sun-svg" viewBox="0 0 48 48" fill="none">
              <g class="ca-summer-sun-rays" stroke="var(--season-summer-sun)" stroke-width="1.6" stroke-linecap="round" opacity="0.6">
                <line x1="24" y1="4" x2="24" y2="9"/><line x1="24" y1="39" x2="24" y2="44"/>
                <line x1="4" y1="24" x2="9" y2="24"/><line x1="39" y1="24" x2="44" y2="24"/>
                <line x1="9.8" y1="9.8" x2="13.4" y2="13.4"/><line x1="34.6" y1="34.6" x2="38.2" y2="38.2"/>
                <line x1="38.2" y1="9.8" x2="34.6" y2="13.4"/><line x1="13.4" y1="34.6" x2="9.8" y2="38.2"/>
              </g>
              <circle cx="24" cy="24" r="9.5" fill="var(--season-summer-sun)" opacity="0.28"/>
              <circle cx="24" cy="24" r="6" fill="var(--season-summer-sun)" opacity="0.65"/>
            </svg>
          </div>

          <!-- Warm Sun Sparkles -->
          @for (sp of sunSparkles; track sp.id) {
            <span
              class="ca-bar-sparkle"
              [style.left.%]="sp.left"
              [style.top.px]="sp.top"
              [style.width.px]="sp.size"
              [style.height.px]="sp.size"
              [style.--dur.s]="sp.duration"
              [style.--delay.s]="sp.delay"
            ></span>
          }

          <!-- Compact Animated Sea Waves + Warm Golden Sand Shore along Bottom Edge -->
          <div class="ca-bar-shore">
            <div class="ca-bar-wave ca-bar-wave-back">
              <svg viewBox="0 0 1440 20" preserveAspectRatio="none" class="w-full h-full">
                <path
                  d="M0,10 C180,2 360,16 540,8 C720,1 900,15 1080,8 C1260,2 1350,13 1440,10 L1440,20 L0,20 Z"
                  fill="var(--season-summer-sea-back)"
                />
              </svg>
              <svg viewBox="0 0 1440 20" preserveAspectRatio="none" class="w-full h-full">
                <path
                  d="M0,10 C180,2 360,16 540,8 C720,1 900,15 1080,8 C1260,2 1350,13 1440,10 L1440,20 L0,20 Z"
                  fill="var(--season-summer-sea-back)"
                />
              </svg>
            </div>
            <div class="ca-bar-wave ca-bar-wave-front">
              <svg viewBox="0 0 1440 20" preserveAspectRatio="none" class="w-full h-full">
                <path
                  d="M0,12 C200,5 400,17 600,10 C800,4 1000,16 1200,10 C1320,6 1380,14 1440,12 L1440,20 L0,20 Z"
                  fill="var(--season-summer-sea-front)"
                />
                <path
                  d="M0,12 C200,5 400,17 600,10 C800,4 1000,16 1200,10 C1320,6 1380,14 1440,12"
                  fill="none"
                  stroke="var(--season-summer-foam)"
                  stroke-width="1"
                />
              </svg>
              <svg viewBox="0 0 1440 20" preserveAspectRatio="none" class="w-full h-full">
                <path
                  d="M0,12 C200,5 400,17 600,10 C800,4 1000,16 1200,10 C1320,6 1380,14 1440,12 L1440,20 L0,20 Z"
                  fill="var(--season-summer-sea-front)"
                />
                <path
                  d="M0,12 C200,5 400,17 600,10 C800,4 1000,16 1200,10 C1320,6 1380,14 1440,12"
                  fill="none"
                  stroke="var(--season-summer-foam)"
                  stroke-width="1"
                />
              </svg>
            </div>
            <svg viewBox="0 0 1440 10" preserveAspectRatio="none" class="ca-bar-sand">
              <path
                d="M0,6 C260,1 540,8 840,4 C1120,1 1300,7 1440,4 L1440,10 L0,10 Z"
                fill="var(--season-summer-sand)"
              />
            </svg>
          </div>
        }

        <!-- ======================== AUTUMN: FALLING MINI LEAVES + LEAF DRIFT ======================== -->
        @if (season === 'autumn') {
          @for (leaf of autumnLeaves; track leaf.id) {
            <span
              class="ca-bar-leaf"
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

          <!-- Soft Warm Autumn Leaf Drift along Bottom Edge of Top Bar -->
          <svg class="ca-bar-ledge h-[10px]" viewBox="0 0 1440 12" preserveAspectRatio="none">
            <path
              d="M0,12 L0,8 C130,3 240,10 380,6 C520,2 660,10 820,6 C980,2 1140,9 1300,5 C1370,3 1410,7 1440,6 L1440,12 Z"
              fill="var(--season-autumn-drift)"
            />
          </svg>
        }
      </div>
    }
  `
})
export class SeasonalAmbienceComponent {
  readonly seasonService = inject(SeasonService);

  readonly snowDots: readonly SnowDot[] = Array.from({ length: 34 }, (_, i) => ({
    id: i,
    left: (i * 2.95 + (i % 5) * 1.1) % 99,
    size: 2 + (i % 4) * 1.15,
    duration: 3.4 + (i % 6) * 0.9,
    delay: -((i * 0.65) % 6),
    drift: (i % 2 === 0 ? 1 : -1) * (6 + (i % 4) * 4),
    opacity: 0.4 + (i % 4) * 0.17
  }));

  readonly springPetals: readonly BarPetal[] = Array.from({ length: 16 }, (_, i) => {
    const palette = ['#4ADE80', '#F9A8D4', '#86EFAC', '#FBCFE8', '#34D399'];
    return {
      id: i,
      left: (i * 6.3 + (i % 3) * 1.8) % 97,
      size: 6 + (i % 3) * 2,
      duration: 4.2 + (i % 5) * 0.9,
      delay: -((i * 0.8) % 6),
      sway: (i % 2 === 0 ? 1 : -1) * (10 + (i % 3) * 6),
      color: palette[i % palette.length]
    };
  });

  readonly sunSparkles: readonly BarSparkle[] = Array.from({ length: 12 }, (_, i) => ({
    id: i,
    left: 6 + (i * 8.1) % 88,
    top: 10 + (i % 4) * 10,
    size: 2.5 + (i % 3) * 1,
    duration: 3.2 + (i % 4) * 0.8,
    delay: -((i * 0.7) % 4)
  }));

  readonly autumnLeaves: readonly BarLeaf[] = Array.from({ length: 18 }, (_, i) => {
    const palette = ['#D97706', '#C2410C', '#CA8A04', '#EA580C', '#B45309'];
    return {
      id: i,
      left: (i * 5.6 + (i % 3) * 1.7) % 97,
      size: 8 + (i % 3) * 2.5,
      duration: 4.0 + (i % 5) * 0.9,
      delay: -((i * 0.75) % 6),
      sway: (i % 2 === 0 ? 1 : -1) * (14 + (i % 3) * 7),
      spin: (i % 2 === 0 ? 1 : -1) * (150 + (i % 3) * 70),
      color: palette[i % palette.length],
      maple: i % 2 === 0
    };
  });
}
