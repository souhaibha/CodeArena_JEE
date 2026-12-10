import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-not-found',
  standalone: true,
  imports: [RouterLink],
  template: `
    <div class="mx-auto max-w-lg px-4 py-24 text-center">
      <div class="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-zinc-800 border border-zinc-700 text-zinc-300 font-mono font-bold mb-4">
        404
      </div>
      <h1 class="text-2xl font-bold text-zinc-100">Page introuvable</h1>
      <p class="mt-2 text-sm text-zinc-400">
        La ressource ou l'adresse demandée n'existe pas sur CodeArena.
      </p>
      <div class="mt-6 flex justify-center gap-3">
        <a routerLink="/problems" class="rounded-lg bg-emerald-500 px-4 py-2 text-sm font-semibold text-zinc-950 hover:bg-emerald-400 transition">
          Catalogue des problèmes
        </a>
        <a routerLink="/" class="rounded-lg border border-zinc-800 bg-zinc-900 px-4 py-2 text-sm text-zinc-200 hover:bg-zinc-800 transition">
          Accueil
        </a>
      </div>
    </div>
  `
})
export class NotFoundComponent {}
