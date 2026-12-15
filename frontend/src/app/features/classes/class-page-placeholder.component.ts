import { Component, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';

@Component({
  selector: 'app-class-page-placeholder',
  standalone: true,
  template: `
    <main class="w-full max-w-[1360px] mx-auto px-page-x py-2xl min-h-[calc(100vh-7rem)]">
      <h1 class="font-title text-page-title text-on-surface">{{ title }}</h1>
      <p class="mt-md text-body-sm text-on-surface-muted">Loading class management…</p>
    </main>
  `
})
export class ClassPagePlaceholderComponent {
  private readonly route = inject(ActivatedRoute);
  readonly title = this.route.snapshot.data['title'] as string;
}
