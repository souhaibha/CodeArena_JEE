import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { SubmissionStatus, Verdict } from '../core/models';

@Component({
  selector: 'app-verdict-badge',
  standalone: true,
  imports: [CommonModule],
  template: `
    @if (status && status !== 'DONE') {
      <span class="inline-flex items-center gap-1.5 rounded-md px-2.5 py-0.5 text-xs font-medium bg-sky-500/10 text-sky-300 border border-sky-500/25">
        <span class="h-1.5 w-1.5 rounded-full bg-sky-400 animate-pulse"></span>
        {{ status === 'PENDING' ? 'En attente...' : 'Exécution...' }}
      </span>
    } @else if (verdict) {
      <span
        class="inline-flex items-center gap-1 rounded-md px-2.5 py-0.5 text-xs font-semibold border"
        [ngClass]="verdictClass"
        [title]="verdictDescription"
      >
        {{ verdict }} · {{ verdictShort }}
      </span>
    } @else {
      <span class="text-xs text-zinc-500">—</span>
    }
  `
})
export class VerdictBadgeComponent {
  @Input() verdict?: Verdict | null;
  @Input() status?: SubmissionStatus | null;

  get verdictShort(): string {
    switch (this.verdict) {
      case 'AC': return 'Accepted';
      case 'WA': return 'Wrong Answer';
      case 'TLE': return 'Time Limit';
      case 'CE': return 'Compile Error';
      case 'RE': return 'Runtime Error';
      case 'MLE': return 'Memory Limit';
      case 'IE': return 'Judge Unavailable';
      default: return '';
    }
  }

  get verdictDescription(): string {
    switch (this.verdict) {
      case 'AC': return 'Tous les cas de test sont validés dans les limites imparties';
      case 'WA': return 'La sortie produite diffère de la sortie attendue';
      case 'TLE': return 'Dépassement du temps limite autorisé par test';
      case 'CE': return 'Erreur lors de la compilation du code source';
      case 'RE': return 'Exception non gérée ou arrêt anormal pendant l’exécution';
      case 'MLE': return 'Dépassement de la mémoire autorisée';
      case 'IE': return 'Juge temporairement indisponible';
      default: return '';
    }
  }

  get verdictClass(): string {
    switch (this.verdict) {
      case 'AC':
        return 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30';
      case 'WA':
        return 'bg-rose-500/15 text-rose-300 border-rose-500/30';
      case 'TLE':
      case 'MLE':
        return 'bg-amber-500/15 text-amber-300 border-amber-500/30';
      case 'CE':
      case 'RE':
        return 'bg-orange-500/15 text-orange-300 border-orange-500/30';
      case 'IE':
      default:
        return 'bg-zinc-800 text-zinc-300 border-zinc-700';
    }
  }
}
