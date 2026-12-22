import { Component, Input, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { SubmissionStatus, Verdict } from '../core/models';
import { I18nService } from '../core/i18n.service';

@Component({
  selector: 'app-verdict-badge',
  standalone: true,
  imports: [CommonModule],
  template: `
    @if (status && status !== 'DONE') {
      <span
        role="status"
        class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border border-blue-200 bg-primary-tint text-on-primary-tint font-label text-label-sm"
      >
        <span class="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" aria-hidden="true"></span>
        {{ status === 'PENDING' ? i18n.pick('En attente', 'Pending') : i18n.pick('Exécution', 'Running') }}
      </span>
    } @else if (verdict) {
      <span
        role="status"
        class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border font-label text-label-sm"
        [ngClass]="verdictClass"
        [title]="verdictDescription"
      >
        @if (verdict === 'AC') {
          <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <polyline points="20 6 9 17 4 12"/>
          </svg>
        } @else if (verdict === 'WA') {
          <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <line x1="18" y1="6" x2="6" y2="18"/>
            <line x1="6" y1="6" x2="18" y2="18"/>
          </svg>
        } @else if (verdict === 'TLE' || verdict === 'MLE') {
          <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <circle cx="12" cy="12" r="10"/>
            <polyline points="12 6 12 12 16 14"/>
          </svg>
        } @else {
          <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <circle cx="12" cy="12" r="10"/>
            <line x1="12" y1="8" x2="12" y2="12"/>
            <line x1="12" y1="16" x2="12.01" y2="16"/>
          </svg>
        }
        {{ verdictShort }}
      </span>
    } @else {
      <span class="text-body-sm text-on-surface-muted">—</span>
    }
  `
})
export class VerdictBadgeComponent {
  readonly i18n = inject(I18nService);
  @Input() verdict?: Verdict | null;
  @Input() status?: SubmissionStatus | null;

  get verdictShort(): string {
    switch (this.verdict) {
      case 'AC': return this.i18n.pick('Accepté', 'Accepted');
      case 'WA': return this.i18n.pick('Mauvaise réponse', 'Wrong Answer');
      case 'TLE': return this.i18n.pick('Temps dépassé', 'Time Limit');
      case 'CE': return this.i18n.pick('Erreur compil.', 'Compile Error');
      case 'RE': return this.i18n.pick('Erreur exéc.', 'Runtime Error');
      case 'MLE': return this.i18n.pick('Mémoire dépassée', 'Memory Limit');
      case 'IE': return this.i18n.pick('Juge indisponible', 'Judge Unavailable');
      default: return '';
    }
  }

  get verdictDescription(): string {
    switch (this.verdict) {
      case 'AC': return this.i18n.pick('Tous les tests publics et cachés sont passés dans les limites.', 'All hidden and sample test cases passed within the time and memory limits.');
      case 'WA': return this.i18n.pick('La sortie ne correspond pas au résultat attendu sur un ou plusieurs tests.', 'Program output did not match the expected output on one or more test cases.');
      case 'TLE': return this.i18n.pick('L’exécution a dépassé la limite de temps CPU.', 'Execution exceeded the CPU time limit configured for the exercise.');
      case 'CE': return this.i18n.pick('Le code source n’a pas pu être compilé.', 'Source code failed to compile; compiler diagnostics are shown in the submission log.');
      case 'RE': return this.i18n.pick('Le programme s’est arrêté anormalement pendant l’exécution.', 'Program terminated abnormally during execution (uncaught exception or non-zero exit code).');
      case 'MLE': return this.i18n.pick('Le programme a dépassé la limite de mémoire autorisée.', 'Execution exceeded the memory limit configured for the exercise.');
      case 'IE': return this.i18n.pick('Le service de juge est temporairement indisponible.', 'Judge service is temporarily unavailable.');
      default: return '';
    }
  }

  get verdictClass(): string {
    switch (this.verdict) {
      case 'AC':
        return 'border-verdict-accepted bg-verdict-accepted-bg text-on-verdict-accepted-bg';
      case 'WA':
        return 'border-verdict-wa bg-verdict-wa-bg text-on-verdict-wa-bg';
      case 'TLE':
      case 'MLE':
        return 'border-verdict-tle bg-verdict-tle-bg text-on-verdict-tle-bg';
      case 'CE':
      case 'RE':
      case 'IE':
      default:
        return 'border-outline-strong bg-verdict-neutral-bg text-on-verdict-neutral-bg';
    }
  }
}
