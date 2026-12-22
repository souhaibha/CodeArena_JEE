import { Component, HostListener, OnDestroy, computed, effect, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { StudentOnboardingService } from '../core/student-onboarding.service';

type BotMood = 'wave' | 'code' | 'classes' | 'trophy' | 'profile' | 'celebrate';

interface GuideStep {
  id: string;
  badge: string;
  title: string;
  editorialWord: string;
  body: string;
  highlights: string[];
  route?: string;
  mood: BotMood;
}

const HOLD_TO_SKIP_MS = 1000;

const STUDENT_GUIDE_STEPS: readonly GuideStep[] = [
  {
    id: 'welcome',
    badge: 'Bienvenue',
    title: 'Salut, je suis',
    editorialWord: 'ArenaBot.',
    body: 'Ton guide personnel sur CodeArena. Je peux te faire découvrir ton espace étudiant en 5 étapes rapides, ou maintiens le bouton pour passer directement au code.',
    highlights: ['Exercices Java 21 & Python 3', 'Classes & Classement', 'Profil personnalisable'],
    mood: 'wave'
  },
  {
    id: 'problems',
    badge: 'Catalogue & Code',
    title: 'Résous tes',
    editorialWord: 'exercices.',
    body: 'Parcours les problèmes par difficulté ou chapitre, écris ta solution dans l’éditeur avec coloration syntaxique et sauvegarde automatique, puis soumets-la au juge Docker pour obtenir ton verdict instantané (AC, WA, TLE).',
    highlights: ['Sauvegarde auto du code', 'Tests visibles + cachés', 'Indicateur résolu / non touché'],
    route: '/problems',
    mood: 'code'
  },
  {
    id: 'classes',
    badge: 'Mes Classes',
    title: 'Rejoins tes',
    editorialWord: 'classes.',
    body: 'Entre le code d’accès communiqué par ton professeur pour rejoindre tes cours et retrouver tous les exercices assignés à ta promotion.',
    highlights: ['Code d’accès rapide', 'Exercices par chapitre', 'Suivi de progression'],
    route: '/classes',
    mood: 'classes'
  },
  {
    id: 'ranking',
    badge: 'Classement & Soumissions',
    title: 'Grimpe dans le',
    editorialWord: 'classement.',
    body: 'Chaque exercice validé te rapporte des points selon sa difficulté (Easy 1pt · Med 2pts · Hard 3pts) et met à jour ton rang en temps réel dans le leaderboard.',
    highlights: ['Leaderboard en temps réel', 'Historique des soumissions', 'Points par difficulté'],
    route: '/ranking',
    mood: 'trophy'
  },
  {
    id: 'profile',
    badge: 'Personnalisation',
    title: 'Personnalise ton',
    editorialWord: 'profil.',
    body: 'Ajoute ta photo de profil, modifie ton pseudo ou ta bio, choisis ton langage favori et consulte ta heatmap d’activité façon GitHub, tes séries (Streak) et ta citation du jour. Tu peux même réorganiser l’ordre des sections !',
    highlights: ['Photo, pseudo & bio', 'Heatmap GitHub & Streak', 'Réorganisation des blocs'],
    route: '/profile',
    mood: 'profile'
  },
  {
    id: 'ready',
    badge: 'C’est parti',
    title: 'Tu es prêt à',
    editorialWord: 'coder.',
    body: 'Astuce bonus : utilise Ctrl+K pour naviguer instantanément n’importe où, et personnalise ton thème Clair/Sombre ou l’ambiance saisonnière en haut à droite. Tu peux relancer ce guide à tout moment depuis ton menu Profil.',
    highlights: ['Raccourci Ctrl+K', 'Thème Clair & Sombre', 'Rejouable depuis le profil'],
    route: '/problems',
    mood: 'celebrate'
  }
];

@Component({
  selector: 'app-robot-mascot-guide',
  standalone: true,
  imports: [CommonModule],
  template: `
    @if (visible()) {
      <!-- STEP 0: Centered Welcome Modal (clean header without badge + Hold-to-Skip) -->
      @if (stepIndex() === 0) {
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="arenabot-title"
          (click)="onBackdropClick($event)"
          class="ca-bot-backdrop fixed inset-0 z-[90] flex items-center justify-center p-lg"
        >
          <div class="relative ca-bot-card ca-card w-full max-w-[490px] p-xl sm:p-2xl flex flex-col items-center text-center gap-lg shadow-2xl border-outline-strong">
            <!-- Top-right Close Button (opens exit confirmation window) -->
            <button
              type="button"
              (click)="requestQuit()"
              aria-label="Quitter le tutoriel ArenaBot"
              title="Quitter le tutoriel"
              class="absolute top-3.5 right-3.5 inline-flex items-center justify-center w-8 h-8 rounded-full border border-outline bg-surface-subtle text-on-surface-muted hover:text-on-surface hover:border-outline-strong hover:bg-surface transition-all duration-200 active:scale-95"
            >
              <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <line x1="18" y1="6" x2="6" y2="18"/>
                <line x1="6" y1="6" x2="18" y2="18"/>
              </svg>
            </button>
            <!-- Animated SVG Robot Mascot (Large Hero) -->
            <div class="relative flex flex-col items-center justify-center pt-1 pb-2" aria-hidden="true">
              <div class="ca-bot-float">
                <svg class="w-28 h-28 drop-shadow-lg" viewBox="0 0 120 120" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <!-- Antenna -->
                  <line x1="60" y1="22" x2="60" y2="11" stroke="var(--color-on-surface)" stroke-width="2.6" stroke-linecap="round"/>
                  <circle class="ca-bot-antenna" cx="60" cy="9" r="4.5" fill="#10B981"/>
                  <circle cx="60" cy="9" r="8" fill="#10B981" fill-opacity="0.22"/>

                  <!-- Ears / Side Pods -->
                  <rect x="19" y="40" width="7" height="18" rx="3.5" fill="var(--color-surface-subtle)" stroke="var(--color-outline-strong)" stroke-width="2"/>
                  <rect x="94" y="40" width="7" height="18" rx="3.5" fill="var(--color-surface-subtle)" stroke="var(--color-outline-strong)" stroke-width="2"/>

                  <!-- Head Chassis -->
                  <rect x="25" y="22" width="70" height="50" rx="18" fill="var(--color-surface)" stroke="var(--color-on-surface)" stroke-width="2.4"/>

                  <!-- OLED Visor Screen -->
                  <rect x="33" y="31" width="54" height="32" rx="11" fill="#0B0F17" stroke="var(--color-outline-strong)" stroke-width="1.5"/>

                  <!-- Happy Smiling Eyes (^ ^) -->
                  <g class="ca-bot-eyes">
                    <path d="M43 48 C45.5 42.5, 51.5 42.5, 54 48" stroke="#10B981" stroke-width="3.2" stroke-linecap="round" fill="none"/>
                    <path d="M66 48 C68.5 42.5, 74.5 42.5, 77 48" stroke="#10B981" stroke-width="3.2" stroke-linecap="round" fill="none"/>
                    <path d="M55 54 Q60 58 65 54" stroke="#34D399" stroke-width="2.2" stroke-linecap="round" fill="none" opacity="0.9"/>
                  </g>

                  <!-- Neck & Torso -->
                  <rect x="52" y="72" width="16" height="6" rx="3" fill="var(--color-outline-strong)"/>
                  <rect x="35" y="77" width="50" height="30" rx="13" fill="var(--color-surface)" stroke="var(--color-on-surface)" stroke-width="2.4"/>
                  <!-- Chest Code Emblem -->
                  <rect x="47" y="85" width="26" height="14" rx="5" fill="var(--color-surface-subtle)" stroke="var(--color-outline-strong)" stroke-width="1.5"/>
                  <path d="M55 89 L52 92 L55 95" stroke="#10B981" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
                  <path d="M65 89 L68 92 L65 95" stroke="#10B981" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
                  <circle cx="60" cy="92" r="1.4" fill="var(--color-on-surface)"/>

                  <!-- Left Resting Arm -->
                  <path d="M35 86 C27 89, 25 96, 28 102" stroke="var(--color-on-surface)" stroke-width="4.5" stroke-linecap="round"/>

                  <!-- Right Waving Arm -->
                  <g class="ca-bot-wave">
                    <path d="M85 85 C96 80, 102 70, 104 59" stroke="var(--color-on-surface)" stroke-width="4.5" stroke-linecap="round"/>
                    <circle cx="104" cy="57" r="4" fill="#10B981"/>
                  </g>
                </svg>
              </div>
              <div class="ca-bot-shadow w-16 h-2.5 rounded-full blur-[2px] -mt-1"></div>
            </div>

            <!-- Copy -->
            <div class="flex flex-col gap-2">
              <p class="font-code text-[11.5px] text-on-surface-muted">
                Bienvenue <span class="text-on-surface font-semibold">{{ username() }}</span> 👋
              </p>
              <h2 id="arenabot-title" class="font-title text-[26px] sm:text-[30px] leading-[1.1] font-semibold tracking-[-0.03em] text-on-surface">
                {{ currentStep().title }}
                <span class="font-editorial font-normal text-[32px] sm:text-[36px]">{{ currentStep().editorialWord }}</span>
              </h2>
              <p class="font-body text-[14px] leading-relaxed text-on-surface-muted max-w-md mx-auto">
                {{ currentStep().body }}
              </p>
            </div>

            <!-- Feature Chips -->
            <div class="flex flex-wrap items-center justify-center gap-2">
              @for (item of currentStep().highlights; track item) {
                <span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-outline bg-surface-subtle font-code text-[11px] text-on-surface-muted">
                  <span class="w-1.5 h-1.5 rounded-full bg-emerald-500" aria-hidden="true"></span>
                  <span>{{ item }}</span>
                </span>
              }
            </div>

            <!-- Actions: Hold-to-Skip OR Start Tutorial -->
            <div class="w-full pt-md border-t border-outline flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
              <button
                type="button"
                (pointerdown)="startHoldSkip($event)"
                (pointerup)="cancelHoldSkip()"
                (pointerleave)="cancelHoldSkip()"
                (pointercancel)="cancelHoldSkip()"
                (keydown.space)="startHoldSkip($event)"
                (keydown.enter)="startHoldSkip($event)"
                (keyup.space)="cancelHoldSkip()"
                (keyup.enter)="cancelHoldSkip()"
                class="relative overflow-hidden select-none touch-none ca-action-btn !h-10 !px-4 justify-center"
                [class.scale-[0.98]]="holdingSkip()"
                title="Maintenir enfoncé pour passer le tutoriel"
              >
                <span
                  aria-hidden="true"
                  class="pointer-events-none absolute inset-0 origin-left"
                  style="background: color-mix(in srgb, var(--color-on-surface) 14%, transparent)"
                  [style.transform]="'scaleX(' + (skipHoldProgress() / 100) + ')'"
                ></span>
                <svg class="relative z-10 w-3.5 h-3.5 -rotate-90 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <circle cx="12" cy="12" r="9" fill="none" stroke="var(--color-outline-strong)" stroke-width="2.5"/>
                  <circle
                    cx="12"
                    cy="12"
                    r="9"
                    fill="none"
                    stroke="var(--color-on-surface)"
                    stroke-width="2.5"
                    stroke-linecap="round"
                    pathLength="100"
                    stroke-dasharray="100"
                    [attr.stroke-dashoffset]="100 - skipHoldProgress()"
                  />
                </svg>
                <span class="relative z-10">
                  {{ holdingSkip() ? 'Maintenir…' : (skipHintActive() ? 'Maintiens 1s pour passer' : 'Maintenir pour passer') }}
                </span>
              </button>

              <button
                type="button"
                (click)="next()"
                class="ca-action-btn-primary !h-10 !px-5 justify-center"
              >
                <span>Démarrer le tuto</span>
                <span aria-hidden="true">→</span>
              </button>
            </div>
          </div>
        </div>
      } @else {
        <!-- STEPS 1..5: Sleek Floating Companion Dock (keeps live pages visible while touring!) -->
        <aside
          role="dialog"
          aria-modal="false"
          aria-labelledby="arenabot-dock-title"
          class="ca-bot-dock ca-card fixed bottom-5 right-5 z-[90] w-[calc(100vw-2.5rem)] max-w-[430px] p-lg flex flex-col gap-md shadow-2xl border-outline-strong"
        >
          <!-- Header with Mini Animated Robot + Hold-to-Skip -->
          <div class="flex items-start justify-between gap-sm">
            <div class="flex items-center gap-3 min-w-0">
              <div class="ca-bot-float shrink-0 w-14 h-14 rounded-2xl border border-outline-strong bg-surface-subtle flex items-center justify-center" aria-hidden="true">
                <svg class="w-12 h-12" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <line x1="50" y1="22" x2="50" y2="12" stroke="var(--color-on-surface)" stroke-width="2.5" stroke-linecap="round"/>
                  <circle class="ca-bot-antenna" cx="50" cy="10" r="4" fill="#10B981"/>
                  <rect x="18" y="22" width="64" height="48" rx="16" fill="var(--color-surface)" stroke="var(--color-on-surface)" stroke-width="2.4"/>
                  <rect x="25" y="30" width="50" height="32" rx="10" fill="#0B0F17" stroke="var(--color-outline-strong)" stroke-width="1.4"/>

                  @switch (currentStep().mood) {
                    @case ('code') {
                      <g class="ca-bot-blink">
                        <rect x="35" y="40" width="9" height="11" rx="4.5" fill="#10B981"/>
                        <rect x="56" y="40" width="9" height="11" rx="4.5" fill="#10B981"/>
                      </g>
                    }
                    @case ('classes') {
                      <g class="ca-bot-blink">
                        <circle cx="40" cy="45" r="5.5" fill="#38BDF8"/>
                        <circle cx="60" cy="45" r="5.5" fill="#38BDF8"/>
                        <circle cx="41.5" cy="43.5" r="1.8" fill="#FFFFFF"/>
                        <circle cx="61.5" cy="43.5" r="1.8" fill="#FFFFFF"/>
                      </g>
                    }
                    @case ('trophy') {
                      <g class="ca-bot-eyes">
                        <path d="M40 39 L42 44 L47 45 L42 47 L40 52 L38 47 L33 45 L38 44 Z" fill="#F59E0B"/>
                        <path d="M60 39 L62 44 L67 45 L62 47 L60 52 L58 47 L53 45 L58 44 Z" fill="#F59E0B"/>
                      </g>
                    }
                    @case ('profile') {
                      <!-- Stylish custom visor glasses for Profile Personalization -->
                      <g class="ca-bot-blink">
                        <rect x="32" y="40" width="15" height="11" rx="4" stroke="#A78BFA" stroke-width="2.2" fill="#A78BFA" fill-opacity="0.18"/>
                        <rect x="53" y="40" width="15" height="11" rx="4" stroke="#A78BFA" stroke-width="2.2" fill="#A78BFA" fill-opacity="0.18"/>
                        <line x1="47" y1="45" x2="53" y2="45" stroke="#A78BFA" stroke-width="2"/>
                        <circle cx="39.5" cy="45.5" r="2.2" fill="#E9D5FF"/>
                        <circle cx="60.5" cy="45.5" r="2.2" fill="#E9D5FF"/>
                      </g>
                    }
                    @default {
                      <g class="ca-bot-eyes">
                        <path d="M34 47 C36.5 41.5, 42.5 41.5, 45 47" stroke="#10B981" stroke-width="3" stroke-linecap="round"/>
                        <path d="M55 47 C57.5 41.5, 63.5 41.5, 66 47" stroke="#10B981" stroke-width="3" stroke-linecap="round"/>
                        <path d="M45 53 Q50 57 55 53" stroke="#34D399" stroke-width="2" stroke-linecap="round"/>
                      </g>
                    }
                  }

                  <path d="M32 76 C36 72, 64 72, 68 76 L72 86 C60 90, 40 90, 28 86 Z" fill="var(--color-surface)" stroke="var(--color-on-surface)" stroke-width="2.2"/>
                </svg>
              </div>

              <div class="flex flex-col gap-0.5 min-w-0">
                <span class="font-code text-[10.5px] uppercase tracking-[0.14em] text-emerald-500 font-semibold">
                  ArenaBot
                </span>
                <span class="font-code text-[11px] text-on-surface-muted truncate">
                  {{ currentStep().badge }}
                </span>
              </div>
            </div>

            <!-- Compact Hold-to-Skip Pill + Close Button -->
            <div class="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                (pointerdown)="startHoldSkip($event)"
                (pointerup)="cancelHoldSkip()"
                (pointerleave)="cancelHoldSkip()"
                (pointercancel)="cancelHoldSkip()"
                (keydown.space)="startHoldSkip($event)"
                (keydown.enter)="startHoldSkip($event)"
                (keyup.space)="cancelHoldSkip()"
                (keyup.enter)="cancelHoldSkip()"
                class="relative overflow-hidden select-none touch-none inline-flex items-center gap-1.5 h-7 px-2.5 rounded-full border border-outline bg-surface-subtle hover:border-outline-strong font-code text-[10.5px] text-on-surface-muted hover:text-on-surface transition-all shrink-0"
                [class.scale-95]="holdingSkip()"
                title="Maintenir enfoncé 1 seconde pour passer le tutoriel"
              >
                <span
                  aria-hidden="true"
                  class="pointer-events-none absolute inset-0 origin-left"
                  style="background: color-mix(in srgb, var(--color-on-surface) 16%, transparent)"
                  [style.transform]="'scaleX(' + (skipHoldProgress() / 100) + ')'"
                ></span>
                <svg class="relative z-10 w-3 h-3 -rotate-90 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <circle cx="12" cy="12" r="9" fill="none" stroke="var(--color-outline-strong)" stroke-width="2.8"/>
                  <circle
                    cx="12"
                    cy="12"
                    r="9"
                    fill="none"
                    stroke="var(--color-on-surface)"
                    stroke-width="2.8"
                    stroke-linecap="round"
                    pathLength="100"
                    stroke-dasharray="100"
                    [attr.stroke-dashoffset]="100 - skipHoldProgress()"
                  />
                </svg>
                <span class="relative z-10">{{ holdingSkip() ? 'Maintenir…' : 'Maintenir skip' }}</span>
              </button>

              <button
                type="button"
                (click)="requestQuit()"
                aria-label="Quitter le tutoriel ArenaBot"
                title="Quitter le tutoriel"
                class="inline-flex items-center justify-center w-7 h-7 rounded-full border border-outline bg-surface-subtle text-on-surface-muted hover:text-on-surface hover:border-outline-strong hover:bg-surface transition-all duration-200 active:scale-95"
              >
                <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <line x1="18" y1="6" x2="6" y2="18"/>
                  <line x1="6" y1="6" x2="18" y2="18"/>
                </svg>
              </button>
            </div>
          </div>

          <!-- Progress Hairline Bar -->
          <div class="w-full h-1 rounded-full bg-surface-subtle overflow-hidden" aria-hidden="true">
            <div
              class="h-full rounded-full bg-emerald-500 transition-all duration-300 ease-out"
              [style.width.%]="((stepIndex() + 1) / steps.length) * 100"
            ></div>
          </div>

          <!-- Step Content -->
          <div class="flex flex-col gap-2">
            <h2 id="arenabot-dock-title" class="font-title text-[21px] leading-tight font-semibold tracking-[-0.02em] text-on-surface">
              {{ currentStep().title }}
              <span class="font-editorial font-normal text-[25px]">{{ currentStep().editorialWord }}</span>
            </h2>
            <p class="font-body text-[13.5px] leading-relaxed text-on-surface-muted">
              {{ currentStep().body }}
            </p>
          </div>

          <!-- Step Highlight Pills -->
          <div class="flex flex-wrap gap-1.5">
            @for (item of currentStep().highlights; track item) {
              <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-outline bg-surface-subtle font-code text-[10.5px] text-on-surface-muted">
                <span class="w-1.5 h-1.5 rounded-full bg-emerald-500" aria-hidden="true"></span>
                <span>{{ item }}</span>
              </span>
            }
          </div>

          <!-- Footer Navigation Controls -->
          <div class="pt-sm border-t border-outline flex items-center justify-between gap-2">
            <button
              type="button"
              (click)="prev()"
              class="ca-action-btn !h-9 !px-3 !text-[12px]"
            >
              <span aria-hidden="true">←</span>
              <span>Retour</span>
            </button>

            <!-- Clickable Step Dots -->
            <div class="flex items-center gap-1.5" role="tablist" aria-label="Étapes du guide">
              @for (s of steps; track s.id; let idx = $index) {
                <button
                  type="button"
                  (click)="jumpTo(idx)"
                  [attr.aria-label]="'Étape ' + (idx + 1)"
                  [attr.aria-selected]="idx === stepIndex()"
                  [ngClass]="idx === stepIndex() ? 'w-5 bg-on-surface' : 'w-1.5 bg-outline-strong hover:bg-on-surface-muted'"
                  class="h-1.5 rounded-full transition-all duration-200"
                ></button>
              }
            </div>

            @if (isLastStep()) {
              <button
                type="button"
                (click)="finish()"
                class="ca-action-btn-primary !h-9 !px-4 !text-[12px]"
              >
                <span>Commencer</span>
                <span aria-hidden="true">↗</span>
              </button>
            } @else {
              <button
                type="button"
                (click)="next()"
                class="ca-action-btn-primary !h-9 !px-4 !text-[12px]"
              >
                <span>Suivant</span>
                <span aria-hidden="true">→</span>
              </button>
            }
          </div>
        </aside>
      }

      <!-- Confirmation Window to Exit Tutorial -->
      @if (confirmQuitOpen()) {
        <div
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="arenabot-quit-title"
          aria-describedby="arenabot-quit-desc"
          (click)="onQuitBackdropClick($event)"
          class="ca-bot-backdrop fixed inset-0 z-[100] flex items-center justify-center p-lg"
        >
          <div class="ca-bot-card ca-card w-full max-w-[400px] p-xl flex flex-col gap-md shadow-2xl border-outline-strong">
            <div class="flex items-start justify-between gap-md">
              <div class="flex items-center gap-3">
                <span class="inline-flex items-center justify-center w-10 h-10 rounded-full border border-outline bg-surface-subtle text-on-surface shrink-0" aria-hidden="true">
                  <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
                    <polyline points="16 17 21 12 16 7"/>
                    <line x1="21" y1="12" x2="9" y2="12"/>
                  </svg>
                </span>
                <div class="flex flex-col">
                  <h3 id="arenabot-quit-title" class="font-title text-[18px] font-semibold tracking-[-0.02em] text-on-surface">
                    Quitter le tutoriel ?
                  </h3>
                  <span class="font-code text-[11px] text-on-surface-muted">Guide ArenaBot</span>
                </div>
              </div>
              <button
                type="button"
                (click)="cancelQuit()"
                aria-label="Fermer la fenêtre de confirmation"
                class="inline-flex items-center justify-center w-7 h-7 rounded-full border border-outline bg-surface-subtle text-on-surface-muted hover:text-on-surface hover:border-outline-strong transition-colors"
              >
                <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <line x1="18" y1="6" x2="6" y2="18"/>
                  <line x1="6" y1="6" x2="18" y2="18"/>
                </svg>
              </button>
            </div>

            <p id="arenabot-quit-desc" class="font-body text-[13.5px] leading-relaxed text-on-surface-muted">
              Tu peux quitter le guide maintenant et passer directement au code. Tu pourras relancer <strong class="text-on-surface font-medium">ArenaBot</strong> à tout moment depuis ton menu Profil.
            </p>

            <div class="pt-sm border-t border-outline flex items-center justify-end gap-2">
              <button
                type="button"
                (click)="cancelQuit()"
                class="ca-action-btn !h-9 !px-4 !text-[12.5px]"
              >
                Continuer le tuto
              </button>
              <button
                type="button"
                (click)="confirmQuit()"
                class="ca-action-btn-primary !h-9 !px-4 !text-[12.5px]"
              >
                Quitter le tuto
              </button>
            </div>
          </div>
        </div>
      }
    }
  `
})
export class RobotMascotGuideComponent implements OnDestroy {
  readonly auth = inject(AuthService);
  readonly onboarding = inject(StudentOnboardingService);
  private readonly router = inject(Router);

  readonly steps = STUDENT_GUIDE_STEPS;
  readonly stepIndex = computed(() => this.onboarding.stepIndex());
  readonly currentStep = computed(() => this.steps[this.stepIndex()] ?? this.steps[0]);
  readonly isLastStep = computed(() => this.stepIndex() >= this.steps.length - 1);
  readonly username = computed(() => this.auth.user()?.username ?? 'Étudiant');
  readonly visible = computed(() => this.onboarding.active() && this.auth.role() === 'STUDENT');

  // Hold-to-Skip reactive state
  readonly holdingSkip = signal<boolean>(false);
  readonly skipHoldProgress = signal<number>(0);
  readonly skipHintActive = signal<boolean>(false);
  readonly confirmQuitOpen = signal<boolean>(false);
  private holdRafId: number | null = null;
  private holdStartTs = 0;
  private hintTimer: number | null = null;

  @HostListener('document:keydown.escape')
  onEscapeKey() {
    if (!this.visible()) return;
    if (this.confirmQuitOpen()) {
      this.cancelQuit();
    } else {
      this.requestQuit();
    }
  }

  constructor() {
    effect(() => {
      const user = this.auth.user();
      if (user && user.role === 'STUDENT' && user.username) {
        this.onboarding.maybeLaunchForStudent(user.username);
      }
    });
  }

  ngOnDestroy() {
    this.stopHoldLoop();
    if (this.hintTimer !== null) window.clearTimeout(this.hintTimer);
  }

  startHoldSkip(event: Event) {
    event.preventDefault();
    if (this.holdingSkip()) return;
    this.holdingSkip.set(true);
    this.skipHintActive.set(false);
    this.holdStartTs = performance.now();

    const tick = (now: number) => {
      if (!this.holdingSkip()) return;
      const pct = Math.min(100, ((now - this.holdStartTs) / HOLD_TO_SKIP_MS) * 100);
      this.skipHoldProgress.set(pct);
      if (pct >= 100) {
        this.stopHoldLoop();
        this.holdingSkip.set(false);
        this.skipHoldProgress.set(0);
        this.skip();
        return;
      }
      this.holdRafId = window.requestAnimationFrame(tick);
    };
    this.holdRafId = window.requestAnimationFrame(tick);
  }

  cancelHoldSkip() {
    if (!this.holdingSkip()) return;
    const progress = this.skipHoldProgress();
    this.stopHoldLoop();
    this.holdingSkip.set(false);
    this.skipHoldProgress.set(0);

    // Gentle hint if user tapped quickly instead of holding
    if (progress > 0 && progress < 100) {
      this.skipHintActive.set(true);
      if (this.hintTimer !== null) window.clearTimeout(this.hintTimer);
      this.hintTimer = window.setTimeout(() => this.skipHintActive.set(false), 1800);
    }
  }

  private stopHoldLoop() {
    if (this.holdRafId !== null) {
      window.cancelAnimationFrame(this.holdRafId);
      this.holdRafId = null;
    }
  }

  next() {
    this.cancelHoldSkip();
    const nextIdx = this.stepIndex() + 1;
    if (nextIdx >= this.steps.length) {
      this.finish();
      return;
    }
    this.jumpTo(nextIdx);
  }

  prev() {
    this.cancelHoldSkip();
    const prevIdx = Math.max(0, this.stepIndex() - 1);
    this.jumpTo(prevIdx);
  }

  jumpTo(idx: number) {
    if (idx < 0 || idx >= this.steps.length) return;
    this.onboarding.goToStep(idx);
    const targetRoute = this.steps[idx]?.route;
    if (targetRoute && this.router.url !== targetRoute) {
      this.router.navigateByUrl(targetRoute);
    }
  }

  requestQuit() {
    this.cancelHoldSkip();
    this.confirmQuitOpen.set(true);
  }

  cancelQuit() {
    this.confirmQuitOpen.set(false);
  }

  confirmQuit() {
    this.confirmQuitOpen.set(false);
    this.skip();
  }

  onBackdropClick(event: MouseEvent) {
    if (event.target === event.currentTarget) {
      this.requestQuit();
    }
  }

  onQuitBackdropClick(event: MouseEvent) {
    if (event.target === event.currentTarget) {
      this.cancelQuit();
    }
  }

  skip() {
    this.stopHoldLoop();
    this.holdingSkip.set(false);
    this.skipHoldProgress.set(0);
    this.confirmQuitOpen.set(false);
    this.onboarding.completeOrSkip(this.auth.user()?.username);
  }

  finish() {
    this.stopHoldLoop();
    this.onboarding.completeOrSkip(this.auth.user()?.username);
    if (this.router.url !== '/problems') {
      this.router.navigateByUrl('/problems');
    }
  }
}
