import { Directive, ElementRef, NgZone, OnDestroy, OnInit, inject } from '@angular/core';

@Directive({
  selector: '[caSpotlight]',
  standalone: true,
  host: { class: 'ca-spotlight' }
})
export class SpotlightCardDirective implements OnInit, OnDestroy {
  private readonly el = inject(ElementRef<HTMLElement>);
  private readonly zone = inject(NgZone);
  private removeMove?: () => void;

  ngOnInit() {
    this.zone.runOutsideAngular(() => {
      const node = this.el.nativeElement;
      const onPointerMove = (e: PointerEvent) => {
        const rect = node.getBoundingClientRect();
        node.style.setProperty('--mx', `${e.clientX - rect.left}px`);
        node.style.setProperty('--my', `${e.clientY - rect.top}px`);
      };
      node.addEventListener('pointermove', onPointerMove, { passive: true });
      this.removeMove = () => node.removeEventListener('pointermove', onPointerMove);
    });
  }

  ngOnDestroy() {
    this.removeMove?.();
  }
}
