import { AfterViewInit, Component, ElementRef, NgZone, OnDestroy, ViewChild, inject } from '@angular/core';
import { ThemeService } from '../core/theme.service';

interface BinaryStream {
  x: number;
  y: number;
  dir: 1 | -1; // 1 = falling down, -1 = rising up
  speed: number;
  length: number;
  bits: ('0' | '1')[];
  accent: boolean;
  flipTick: number;
}

/**
 * Bidirectional Matrix-style binary (0/1) rain background for Auth screens.
 * Crisp Retina canvas with alternating rising & falling binary streams,
 * automatic Dark/Light mode palette, and reduced-motion support.
 */
@Component({
  selector: 'app-binary-matrix-bg',
  standalone: true,
  template: `
    <div class="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none" aria-hidden="true">
      <canvas #canvas class="block w-full h-full"></canvas>
      <!-- Soft center focus vignette so the auth card remains crisp and legible -->
      <div
        class="absolute inset-0"
        [style.background]="
          theme.isDark()
            ? 'radial-gradient(ellipse 46% 52% at 50% 50%, rgba(9,9,11,0.82) 0%, rgba(9,9,11,0.22) 68%, rgba(9,9,11,0.52) 100%)'
            : 'radial-gradient(ellipse 46% 52% at 50% 50%, rgba(247,247,245,0.86) 0%, rgba(247,247,245,0.24) 68%, rgba(247,247,245,0.52) 100%)'
        "
      ></div>
    </div>
  `
})
export class BinaryMatrixBgComponent implements AfterViewInit, OnDestroy {
  @ViewChild('canvas', { static: true }) private canvasRef!: ElementRef<HTMLCanvasElement>;

  readonly theme = inject(ThemeService);
  private readonly ngZone = inject(NgZone);

  private rafId: number | null = null;
  private resizeHandler: (() => void) | null = null;
  private streams: BinaryStream[] = [];
  private width = 0;
  private height = 0;
  private readonly colStep = 26;
  private readonly rowStep = 20;

  ngAfterViewInit() {
    if (typeof window === 'undefined') return;
    const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    this.ngZone.runOutsideAngular(() => {
      this.setupCanvas();
      this.resizeHandler = () => this.setupCanvas();
      window.addEventListener('resize', this.resizeHandler, { passive: true });

      if (prefersReduced) {
        this.drawFrame(0);
        return;
      }

      let lastTime = performance.now();
      const loop = (now: number) => {
        const dt = Math.min(0.05, Math.max(0.004, (now - lastTime) / 1000));
        lastTime = now;
        this.drawFrame(dt);
        this.rafId = window.requestAnimationFrame(loop);
      };
      this.rafId = window.requestAnimationFrame(loop);
    });
  }

  ngOnDestroy() {
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.resizeHandler) {
      window.removeEventListener('resize', this.resizeHandler);
      this.resizeHandler = null;
    }
  }

  private setupCanvas() {
    const canvas = this.canvasRef?.nativeElement;
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    canvas.width = Math.floor(this.width * dpr);
    canvas.height = Math.floor(this.height * dpr);
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    const colCount = Math.max(12, Math.ceil(this.width / this.colStep));
    this.streams = Array.from({ length: colCount }, (_, i) => {
      const dir: 1 | -1 = i % 2 === 0 ? 1 : -1;
      const length = 10 + (i % 9) + Math.floor(Math.random() * 5);
      return {
        x: i * this.colStep + this.colStep * 0.5,
        y: Math.random() * (this.height + length * this.rowStep) - (dir === 1 ? length * this.rowStep : 0),
        dir,
        speed: 38 + (i % 6) * 11 + Math.random() * 20,
        length,
        bits: Array.from({ length }, () => (Math.random() > 0.5 ? '1' : '0')),
        accent: i % 5 === 0,
        flipTick: Math.random() * 2
      };
    });
  }

  private drawFrame(dt: number) {
    const canvas = this.canvasRef?.nativeElement;
    const ctx = canvas?.getContext('2d');
    if (!ctx) return;

    const dark = this.theme.isDark();
    ctx.clearRect(0, 0, this.width, this.height);
    ctx.font = '500 13px "JetBrains Mono", ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    for (const s of this.streams) {
      s.y += s.dir * s.speed * dt;
      s.flipTick += dt;

      // Occasional crisp bit-flip inside the stream
      if (s.flipTick > 0.24) {
        s.flipTick = 0;
        const flipIdx = Math.floor(Math.random() * s.bits.length);
        s.bits[flipIdx] = s.bits[flipIdx] === '1' ? '0' : '1';
      }

      const trailSpan = s.length * this.rowStep;
      if (s.dir === 1 && s.y - trailSpan > this.height + 24) {
        s.y = -24;
      } else if (s.dir === -1 && s.y + trailSpan < -24) {
        s.y = this.height + 24;
      }

      for (let k = 0; k < s.length; k++) {
        const bitY = s.y - s.dir * k * this.rowStep;
        if (bitY < -20 || bitY > this.height + 20) continue;

        const progress = 1 - k / s.length; // 1 at leading head -> 0 at tail
        if (k === 0) {
          // Leading head bit
          if (s.accent) {
            ctx.fillStyle = dark ? 'rgba(52, 211, 153, 0.78)' : 'rgba(5, 150, 105, 0.58)';
          } else {
            ctx.fillStyle = dark ? 'rgba(255, 255, 255, 0.62)' : 'rgba(10, 10, 10, 0.42)';
          }
        } else {
          const alpha = progress * progress * (dark ? 0.34 : 0.24);
          if (s.accent) {
            ctx.fillStyle = dark
              ? `rgba(16, 185, 129, ${(alpha * 1.15).toFixed(3)})`
              : `rgba(5, 150, 105, ${(alpha * 1.05).toFixed(3)})`;
          } else {
            ctx.fillStyle = dark
              ? `rgba(228, 228, 231, ${alpha.toFixed(3)})`
              : `rgba(24, 24, 27, ${alpha.toFixed(3)})`;
          }
        }

        ctx.fillText(s.bits[k], s.x, bitY);
      }
    }
  }
}
