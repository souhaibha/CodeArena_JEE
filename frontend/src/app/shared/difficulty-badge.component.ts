import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Difficulty } from '../core/models';

@Component({
  selector: 'app-difficulty-badge',
  standalone: true,
  imports: [CommonModule],
  template: `
    <span
      class="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-medium border"
      [ngClass]="badgeClass"
    >
      {{ label }}
      @if (showPoints) {
        <span class="opacity-75">· {{ points }}pt{{ points > 1 ? 's' : '' }}</span>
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
        return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/25';
      case 'MEDIUM':
        return 'bg-amber-500/10 text-amber-400 border-amber-500/25';
      case 'HARD':
        return 'bg-rose-500/10 text-rose-400 border-rose-500/25';
      default:
        return 'bg-zinc-800 text-zinc-300 border-zinc-700';
    }
  }
}
