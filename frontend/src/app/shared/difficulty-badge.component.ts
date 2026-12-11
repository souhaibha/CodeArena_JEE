import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Difficulty } from '../core/models';

@Component({
  selector: 'app-difficulty-badge',
  standalone: true,
  imports: [CommonModule],
  template: `
    <span
      class="inline-flex items-center gap-xs px-sm py-xs rounded-sm border font-label text-label-sm"
      [ngClass]="badgeClass"
    >
      {{ label }}
      @if (showPoints) {
        <span class="opacity-75 font-code text-code-sm tabular-nums">· {{ points }}pt{{ points > 1 ? 's' : '' }}</span>
      }
    </span>
  `
})
export class DifficultyBadgeComponent {
  @Input({ required: true }) difficulty!: Difficulty;
  @Input() showPoints = false;

  get label(): string {
    switch (this.difficulty) {
      case 'EASY': return 'Easy';
      case 'MEDIUM': return 'Medium';
      case 'HARD': return 'Hard';
      default: return this.difficulty;
    }
  }

  get points(): number {
    switch (this.difficulty) {
      case 'EASY': return 1;
      case 'MEDIUM': return 2;
      case 'HARD': return 3;
      default: return 1;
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
