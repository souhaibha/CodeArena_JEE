import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Difficulty } from '../core/models';

@Component({
  selector: 'app-difficulty-badge',
  standalone: true,
  imports: [CommonModule],
  template: `
    <span
      class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border font-label text-label-sm"
      [ngClass]="badgeClass"
    >
      <span class="w-1.5 h-1.5 rounded-full shrink-0" [ngClass]="dotClass" aria-hidden="true"></span>
      {{ label }}
      @if (showPoints && points != null) {
        <span class="font-code text-code-sm tabular-nums opacity-80">· {{ points }} pt{{ points !== 1 ? 's' : '' }}</span>
      }
    </span>
  `
})
export class DifficultyBadgeComponent {
  @Input({ required: true }) difficulty!: Difficulty;
  @Input() showPoints = false;
  @Input() points: number | null = null;

  get label(): string {
    switch (this.difficulty) {
      case 'EASY': return 'Easy';
      case 'MEDIUM': return 'Medium';
      case 'HARD': return 'Hard';
      default: return this.difficulty;
    }
  }

  get dotClass(): string {
    switch (this.difficulty) {
      case 'EASY': return 'bg-emerald-500';
      case 'MEDIUM': return 'bg-amber-500';
      case 'HARD': return 'bg-rose-500';
      default: return 'bg-slate-400';
    }
  }

  get badgeClass(): string {
    switch (this.difficulty) {
      case 'EASY':
        return 'border-verdict-accepted bg-verdict-accepted-bg text-on-verdict-accepted-bg';
      case 'MEDIUM':
        return 'border-verdict-tle bg-verdict-tle-bg text-on-verdict-tle-bg';
      case 'HARD':
        return 'border-verdict-wa bg-verdict-wa-bg text-on-verdict-wa-bg';
      default:
        return 'border-outline-strong bg-verdict-neutral-bg text-on-verdict-neutral-bg';
    }
  }
}
