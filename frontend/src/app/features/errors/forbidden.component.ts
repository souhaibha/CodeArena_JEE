import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-forbidden',
  standalone: true,
  imports: [RouterLink],
  template: `
    <div class="mx-auto max-w-lg px-4 py-24 text-center">
      <div class="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-rose-500/10 border border-rose-500/25 text-rose-400 font-mono font-bold mb-4">
        403
      </div>
      <h1 class="text-2xl font-bold text-zinc-100">Accès refusé</h1>
      <p class="mt-2 text-sm text-zinc-400">
        Votre rôle actuel ne vous autorise pas à consulter cette page.
      </p>
      <div class="mt-6 flex justify-center gap-3">
        <a routerLink="/problems" class="rounded-lg bg-emerald-500 px-4 py-2 text-sm font-semibold text-zinc-950 hover:bg-emerald-400 transition">
          Retour aux problèmes
        </a>
        <a routerLink="/" class="rounded-lg border border-zinc-800 bg-zinc-900 px-4 py-2 text-sm text-zinc-200 hover:bg-zinc-800 transition">
          Accueil
        </a>
      </div>
    </div>
  `
})
export class ForbiddenComponent {}
