import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

interface MarkdownBlock {
  type: 'h1' | 'h2' | 'h3' | 'p' | 'ul' | 'ol' | 'code';
  text?: string;
  lang?: string;
  items?: string[];
}

@Component({
  selector: 'app-markdown-view',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="ca-markdown flex flex-col gap-3">
      @for (block of blocks; track $index) {
        @switch (block.type) {
          @case ('h1') {
            <h2 class="font-title font-bold text-[20px] leading-[28px] text-on-surface mt-3 first:mt-0 pb-1.5 border-b border-outline" [innerHTML]="block.text"></h2>
          }
          @case ('h2') {
            <h3 class="font-title font-bold text-[17px] leading-[24px] text-on-surface mt-4 first:mt-0 flex items-center gap-2">
              <span class="w-1 h-4 rounded-full bg-primary shrink-0" aria-hidden="true"></span>
              <span [innerHTML]="block.text"></span>
            </h3>
          }
          @case ('h3') {
            <h4 class="font-title font-bold text-[15px] leading-[22px] text-on-surface mt-4 first:mt-0 flex items-center gap-2">
              <span class="w-1 h-4 rounded-full bg-primary shrink-0" aria-hidden="true"></span>
              <span [innerHTML]="block.text"></span>
            </h4>
          }
          @case ('p') {
            <p class="font-body text-[14.5px] leading-[24px] text-on-surface-muted" [innerHTML]="block.text"></p>
          }
          @case ('ul') {
            <ul class="flex flex-col gap-1.5 pl-1">
              @for (item of block.items; track $index) {
                <li class="flex items-start gap-2.5 font-body text-[14.5px] leading-[23px] text-on-surface-muted">
                  <span class="mt-2 w-1.5 h-1.5 rounded-full bg-on-surface shrink-0" aria-hidden="true"></span>
                  <span [innerHTML]="item"></span>
                </li>
              }
            </ul>
          }
          @case ('ol') {
            <ol class="flex flex-col gap-1.5 pl-5 list-decimal marker:font-code marker:text-on-surface marker:font-semibold">
              @for (item of block.items; track $index) {
                <li class="font-body text-[14.5px] leading-[23px] text-on-surface-muted pl-1" [innerHTML]="item"></li>
              }
            </ol>
          }
          @case ('code') {
            <div class="rounded overflow-hidden border border-outline bg-surface-subtle my-1">
              @if (block.lang) {
                <div class="px-3.5 py-1.5 bg-surface border-b border-outline font-code text-[11px] uppercase tracking-wider text-on-surface-muted">
                  {{ block.lang }}
                </div>
              }
              <pre class="p-4 font-code text-[13px] leading-[20px] text-on-surface overflow-x-auto"><code>{{ block.text }}</code></pre>
            </div>
          }
        }
      }
    </div>
  `
})
export class MarkdownViewComponent {
  blocks: MarkdownBlock[] = [];

  @Input() set content(value: string | null | undefined) {
    this.blocks = this.parse(value ?? '');
  }

  private parse(raw: string): MarkdownBlock[] {
    const lines = raw.replace(/\r\n/g, '\n').split('\n');
    const result: MarkdownBlock[] = [];
    let i = 0;

    while (i < lines.length) {
      const line = lines[i];
      const trimmed = line.trim();

      if (!trimmed) {
        i++;
        continue;
      }

      // Fenced code block
      if (trimmed.startsWith('```')) {
        const lang = trimmed.slice(3).trim();
        const codeLines: string[] = [];
        i++;
        while (i < lines.length && !lines[i].trim().startsWith('```')) {
          codeLines.push(lines[i]);
          i++;
        }
        if (i < lines.length) i++;
        result.push({ type: 'code', lang, text: codeLines.join('\n') });
        continue;
      }

      // Headings
      if (trimmed.startsWith('### ')) {
        result.push({ type: 'h3', text: this.formatInline(trimmed.slice(4).trim()) });
        i++;
        continue;
      }
      if (trimmed.startsWith('## ')) {
        result.push({ type: 'h2', text: this.formatInline(trimmed.slice(3).trim()) });
        i++;
        continue;
      }
      if (trimmed.startsWith('# ')) {
        result.push({ type: 'h1', text: this.formatInline(trimmed.slice(2).trim()) });
        i++;
        continue;
      }

      // Unordered list
      if (/^[-*]\s+/.test(trimmed)) {
        const items: string[] = [];
        while (i < lines.length && /^[-*]\s+/.test(lines[i].trim())) {
          items.push(this.formatInline(lines[i].trim().replace(/^[-*]\s+/, '')));
          i++;
        }
        result.push({ type: 'ul', items });
        continue;
      }

      // Ordered list
      if (/^\d+\.\s+/.test(trimmed)) {
        const items: string[] = [];
        while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
          items.push(this.formatInline(lines[i].trim().replace(/^\d+\.\s+/, '')));
          i++;
        }
        result.push({ type: 'ol', items });
        continue;
      }

      // Paragraph (join consecutive non-special lines)
      const paraLines: string[] = [];
      while (
        i < lines.length &&
        lines[i].trim() &&
        !lines[i].trim().startsWith('#') &&
        !lines[i].trim().startsWith('```') &&
        !/^[-*]\s+/.test(lines[i].trim()) &&
        !/^\d+\.\s+/.test(lines[i].trim())
      ) {
        paraLines.push(lines[i].trim());
        i++;
      }
      result.push({ type: 'p', text: this.formatInline(paraLines.join(' ')) });
    }

    return result;
  }

  private formatInline(text: string): string {
    const escaped = text
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');

    return escaped
      // Inline code chips (`a + b`, `-10^9 <= a, b <= 10^9`)
      .replace(
        /`([^`]+)`/g,
        '<code class="ca-inline-code">$1</code>'
      )
      // Bold (**text**)
      .replace(/\*\*([^*]+)\*\*/g, '<strong class="font-semibold text-on-surface">$1</strong>')
      // Italic (*text*)
      .replace(/(^|[^*])\*([^*]+)\*(?!\*)/g, '$1<em class="italic">$2</em>');
  }
}
