import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-pagination',
  standalone: true,
  imports: [CommonModule],
  template: `
    @if (totalPages > 1) {
      <div class="flex items-center justify-between pt-md border-t border-outline mt-md">
        <span class="font-body text-body-sm text-on-surface-muted tabular-nums">
          Page <span class="font-medium text-on-surface">{{ page + 1 }}</span> of
          <span class="font-medium text-on-surface">{{ totalPages }}</span>
          <span class="hidden sm:inline"> ({{ totalElements }} items)</span>
        </span>
        <div class="flex items-center gap-sm">
          <button
            type="button"
            (click)="changePage(page - 1)"
            [disabled]="page <= 0"
            class="inline-flex items-center gap-xs px-md py-sm rounded border border-outline bg-surface text-on-surface hover:bg-surface-subtle disabled:opacity-40 disabled:cursor-not-allowed font-label text-label-md transition-colors duration-state-change ease-state-change"
          >
            Previous
          </button>
          <button
            type="button"
            (click)="changePage(page + 1)"
            [disabled]="page + 1 >= totalPages"
            class="inline-flex items-center gap-xs px-md py-sm rounded border border-outline bg-surface text-on-surface hover:bg-surface-subtle disabled:opacity-40 disabled:cursor-not-allowed font-label text-label-md transition-colors duration-state-change ease-state-change"
          >
            Next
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
