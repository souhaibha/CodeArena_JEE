import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-pagination',
  standalone: true,
  imports: [CommonModule],
  template: `
    @if (totalPages > 1) {
      <div class="flex items-center justify-between border-t border-zinc-800/80 pt-4 mt-6 text-sm text-zinc-400">
        <div>
          Page <span class="font-medium text-zinc-200">{{ page + 1 }}</span> sur
          <span class="font-medium text-zinc-200">{{ totalPages }}</span>
          <span class="hidden sm:inline"> ({{ totalElements }} éléments)</span>
        </div>
        <div class="flex items-center gap-2">
          <button
            type="button"
            (click)="changePage(page - 1)"
            [disabled]="page <= 0"
            class="rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-200 hover:bg-zinc-800 disabled:opacity-40 disabled:cursor-not-allowed transition"
          >
            ← Précédent
          </button>
          <button
            type="button"
            (click)="changePage(page + 1)"
            [disabled]="page + 1 >= totalPages"
            class="rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-200 hover:bg-zinc-800 disabled:opacity-40 disabled:cursor-not-allowed transition"
          >
            Suivant →
          </button>
        </div>
      </div>
    }
  `
})
export class PaginationComponent {
  @Input() page = 0;
  @Input() totalPages = 0;
  @Input() totalElements = 0;
  @Output() pageChange = new EventEmitter<number>();

  changePage(next: number) {
    if (next >= 0 && next < this.totalPages) {
      this.pageChange.emit(next);
    }
  }
}
