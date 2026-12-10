import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-landing',
  standalone: true,
  imports: [RouterLink],
  template: `
    <section class="relative overflow-hidden">
      <div class="mx-auto max-w-6xl px-4 py-20 sm:px-6 lg:px-8">
        <div class="max-w-3xl">
          <div class="inline-flex items-center gap-2 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-300 mb-6">
            <span class="h-1.5 w-1.5 rounded-full bg-emerald-400"></span>
            Plateforme académique d'entraînement algorithmique
          </div>

          <h1 class="text-4xl sm:text-5xl font-bold tracking-tight text-zinc-50 leading-tight">
            Pratiquez l'algorithmique alignée sur vos chapitres de cours, avec retour instantané.
          </h1>

          <p class="mt-6 text-lg text-zinc-400 leading-relaxed">
            CodeArena permet aux enseignants de publier des problèmes progressifs (Easy à Hard) reliés à chaque chapitre étudié, et aux étudiants de soumettre leurs solutions évaluées automatiquement dans un environnement Docker isolé.
          </p>

          <div class="mt-9 flex flex-wrap items-center gap-4">
            <a
              routerLink="/problems"
              class="inline-flex items-center gap-2 rounded-lg bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-zinc-950 hover:bg-emerald-400 transition shadow-lg shadow-emerald-500/10"
            >
              Explorer le catalogue →
            </a>
            <a
              routerLink="/submissions"
              class="inline-flex items-center gap-2 rounded-lg border border-zinc-800 bg-zinc-900 px-5 py-2.5 text-sm font-medium text-zinc-200 hover:bg-zinc-800 transition"
            >
              Voir mes soumissions
            </a>
          </div>
        </div>

        <div class="mt-16 grid gap-6 sm:grid-cols-3">
          <div class="rounded-xl border border-zinc-800/90 bg-zinc-900/50 p-6">
            <div class="text-xs font-mono uppercase tracking-wider text-emerald-400 mb-2">01 · Progression guidée</div>
            <h3 class="text-base font-semibold text-zinc-100">Aligné sur vos cours</h3>
            <p class="mt-2 text-sm text-zinc-400">
              Filtrez les exercices par chapitre (Entrées-Sorties, Tableaux, Piles, Tri, Graphes) et progressez de 1 à 3 points par problème résolu.
            </p>
          </div>

          <div class="rounded-xl border border-zinc-800/90 bg-zinc-900/50 p-6">
            <div class="text-xs font-mono uppercase tracking-wider text-emerald-400 mb-2">02 · Sandbox Docker</div>
            <h3 class="text-base font-semibold text-zinc-100">Verdicts précis & isolés</h3>
            <p class="mt-2 text-sm text-zinc-400">
              Testez vos exemples visibles avec <span class="text-zinc-200 font-mono">Run</span> puis soumettez sur les cas cachés avec verdicts <span class="text-zinc-200 font-mono">AC, WA, TLE, CE, RE</span>.
            </p>
          </div>

          <div class="rounded-xl border border-zinc-800/90 bg-zinc-900/50 p-6">
            <div class="text-xs font-mono uppercase tracking-wider text-emerald-400 mb-2">03 · Qualité vérifiée</div>
            <h3 class="text-base font-semibold text-zinc-100">Validation Enseignant & Admin</h3>
            <p class="mt-2 text-sm text-zinc-400">
              Chaque énoncé créé par un enseignant passe par une revue qualité avant sa publication dans le catalogue étudiant.
            </p>
          </div>
        </div>
      </div>
    </section>
  `
})
export class LandingComponent {}
