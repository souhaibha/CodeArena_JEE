import {
  AfterViewInit,
  Component,
  ElementRef,
  HostListener,
  OnDestroy,
  OnInit,
  inject,
  signal
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { ThemeService } from '../../core/theme.service';
import { I18nService } from '../../core/i18n.service';

interface FeatureChapter {
  index: string;
  title: string;
  description: string;
  panelTitle: string;
  panelBadge: string;
  highlights: readonly { label: string; detail: string }[];
  journeySteps: readonly string[];
}

interface VerdictIndexRow {
  code: string;
  label: string;
  category: string;
  meaning: string;
}

@Component({
  selector: 'app-landing',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <!-- GPU-Composited Scroll Progress Hairline (pinned flush to viewport top edge) -->
    <div class="fixed top-0 left-0 right-0 z-50 h-[2px] bg-transparent pointer-events-none" aria-hidden="true">
      <div
        class="h-full w-full bg-on-surface ca-scroll-progress-bar"
        [style.--scroll-progress]="supportsScrollTimeline ? null : scrollProgressRatio()"
      ></div>
    </div>

    <div class="w-full bg-surface text-on-surface">
      <!-- ==================== EDITORIAL MONUMENTAL HERO ==================== -->
      <section aria-labelledby="hero-title" class="relative w-full border-b border-outline overflow-hidden">
        <div class="relative z-10 max-w-[1440px] mx-auto px-page-x">
          <!-- Monumental Headline -->
          <div class="pt-20 sm:pt-28 lg:pt-32 pb-20 sm:pb-28 grid grid-cols-1 lg:grid-cols-12 gap-12 items-end">
            <div class="lg:col-span-8 flex flex-col gap-5">
              <div class="inline-flex items-center gap-2.5 w-fit px-3 py-1 rounded-full border border-outline bg-surface-subtle font-body text-[12px] font-medium text-on-surface-muted ca-animate-in">
                <span class="w-1.5 h-1.5 rounded-full bg-on-surface ca-breathe-dot" aria-hidden="true"></span>
                <span>{{ i18n.pick('Plateforme Académique de Code', 'Academic Coding Platform') }}</span>
              </div>
              <h1 id="hero-title" class="font-title font-semibold text-[48px] sm:text-[68px] lg:text-[84px] leading-[0.98] tracking-[-0.04em] text-on-surface">
                <span class="ca-mask"><span class="ca-mask-line ca-mask-delay-1">{{ i18n.pick('Écrivez du code propre.', 'Write clean code.') }}</span></span>
                <span class="ca-mask">
                  <span class="ca-mask-line ca-mask-delay-2">
                    {{ i18n.pick('Obtenez des', 'Earn honest') }} <span class="font-editorial font-normal tracking-[-0.01em] text-[56px] sm:text-[78px] lg:text-[96px]">{{ i18n.pick('verdicts justes.', 'verdicts.') }}</span>
                  </span>
                </span>
              </h1>
            </div>

            <div class="lg:col-span-4 flex flex-col gap-6 pb-2 ca-mask">
              <div class="ca-mask-line ca-mask-delay-3 flex flex-col gap-6">
                <p class="font-body text-[15.5px] leading-[26px] text-on-surface-muted">
                  {{ i18n.pick('Une plateforme de programmation conçue pour les cours universitaires. Les enseignants rédigent les énoncés et tests cachés ; les étudiants codent, exécutent et suivent leur classement en temps réel.', 'A focused coding platform built for university courses. Instructors author exercises and hidden test suites; students code, run sample cases, and track their class standing in one workspace.') }}
                </p>

                <div class="flex flex-wrap items-center gap-3">
                  @if (auth.isLoggedIn()) {
                    <a
                      [routerLink]="auth.landingPath() ?? '/login'"
                      class="group inline-flex items-center gap-2.5 px-6 py-3 rounded ca-btn-primary font-label text-label-md"
                    >
                      <span>{{ i18n.pick('Accéder à l’espace', 'Enter Workspace') }}</span>
                      <span class="transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true">↗</span>
                    </a>
                    <a
                      routerLink="/submissions"
                      class="inline-flex items-center gap-2 px-5 py-3 rounded ca-btn-secondary font-label text-label-md"
                    >
                      {{ i18n.pick('Soumissions', 'Submissions') }}
                    </a>
                  } @else {
                    <a
                      routerLink="/register"
                      class="group inline-flex items-center gap-2.5 px-6 py-3 rounded ca-btn-primary font-label text-label-md"
                    >
                      <span>{{ i18n.pick('Créer un compte', 'Create Account') }}</span>
                      <span class="transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true">↗</span>
                    </a>
                    <a
                      routerLink="/login"
                      class="inline-flex items-center gap-2 px-5 py-3 rounded ca-btn-secondary font-label text-label-md"
                    >
                      {{ i18n.pick('Connexion', 'Sign In') }}
                    </a>
                  }
                </div>
              </div>
            </div>
          </div>

          <!-- 4-Column Product Highlights Strip -->
          <div class="grid grid-cols-2 lg:grid-cols-4 border-t border-outline">
            <div class="py-7 pr-6 border-b lg:border-b-0 border-r border-outline flex flex-col gap-1.5">
              <span class="font-body text-[12px] font-medium text-on-surface-muted">{{ i18n.pick('01 · Catalogue', '01 · Catalog') }}</span>
              <span class="font-title font-semibold text-[34px] sm:text-[42px] leading-none tracking-[-0.04em] tabular-nums">{{ statProblems() }}+</span>
              <span class="font-body text-body-sm text-on-surface-muted">{{ i18n.pick('Exercices académiques structurés', 'Curated course exercises') }}</span>
            </div>

            <div class="py-7 px-6 border-b lg:border-b-0 lg:border-r border-outline flex flex-col gap-1.5">
              <span class="font-body text-[12px] font-medium text-on-surface-muted">{{ i18n.pick('02 · Espace', '02 · Workspace') }}</span>
              <span class="font-title font-semibold text-[34px] sm:text-[42px] leading-none tracking-[-0.04em]">{{ i18n.pick('Direct', 'Live') }}</span>
              <span class="font-body text-body-sm text-on-surface-muted">{{ i18n.pick('Éditeur split-pane & exécution', 'Split-pane code editor & runs') }}</span>
            </div>

            <div class="py-7 pr-6 lg:px-6 border-r border-outline flex flex-col gap-1.5">
              <span class="font-body text-[12px] font-medium text-on-surface-muted">{{ i18n.pick('03 · Langages', '03 · Languages') }}</span>
              <span class="font-title font-semibold text-[34px] sm:text-[42px] leading-none tracking-[-0.04em] tabular-nums">{{ statLanguages() }}</span>
              <span class="font-body text-body-sm text-on-surface-muted">{{ i18n.pick('Support Java 21 & Python 3', 'Java & Python support') }}</span>
            </div>

            <div class="py-7 pl-6 flex flex-col gap-1.5">
              <span class="font-body text-[12px] font-medium text-on-surface-muted">{{ i18n.pick('04 · Portails', '04 · Portals') }}</span>
              <span class="font-title font-semibold text-[34px] sm:text-[42px] leading-none tracking-[-0.04em] tabular-nums">{{ statPortals() }}</span>
              <span class="font-body text-body-sm text-on-surface-muted">{{ i18n.pick('Vues Étudiant, Enseignant & Admin', 'Student, Teacher & Admin views') }}</span>
            </div>
          </div>
        </div>
      </section>

      <!-- ==================== ANIMATED 4-STEP USER JOURNEY ==================== -->
      <section [attr.aria-label]="i18n.pick('Comment fonctionne CodeArena', 'How CodeArena works')" class="w-full border-b border-outline bg-surface-subtle overflow-hidden">
        <div class="max-w-[1440px] mx-auto px-page-x py-10 relative">
          <!-- Continuous hairline signal track (desktop) -->
          <div class="hidden md:block absolute left-0 right-0 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true">
            <div class="ca-pipeline-line w-full">
              <span class="ca-pipeline-packet"></span>
            </div>
          </div>

          <div class="relative z-10 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
            <div class="ca-pipeline-node rounded-md border border-outline bg-surface px-4 py-3.5 flex items-center justify-between gap-3">
              <div class="flex items-center gap-3 min-w-0">
                <span class="w-2 h-2 rounded-full bg-on-surface ca-pipeline-dot ca-pipeline-dot-1 shrink-0" aria-hidden="true"></span>
                <div class="flex flex-col min-w-0">
                  <span class="font-title font-semibold text-[14.5px] text-on-surface">{{ i18n.pick('01 · Choisir', '01 · Choose') }}</span>
                  <span class="font-body text-[12px] text-on-surface-muted truncate">{{ i18n.pick('Sélectionner par chapitre', 'Pick an exercise by topic') }}</span>
                </div>
              </div>
              <svg class="w-4 h-4 text-on-surface-muted shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/>
              </svg>
            </div>

            <div class="ca-pipeline-node rounded-md border border-outline bg-surface px-4 py-3.5 flex items-center justify-between gap-3">
              <div class="flex items-center gap-3 min-w-0">
                <span class="w-2 h-2 rounded-full bg-on-surface ca-pipeline-dot ca-pipeline-dot-2 shrink-0" aria-hidden="true"></span>
                <div class="flex flex-col min-w-0">
                  <span class="font-title font-semibold text-[14.5px] text-on-surface">{{ i18n.pick('02 · Coder', '02 · Code') }}</span>
                  <span class="font-body text-[12px] text-on-surface-muted truncate">{{ i18n.pick('Rédiger dans l’éditeur', 'Write in the live editor') }}</span>
                </div>
              </div>
              <svg class="w-4 h-4 text-on-surface-muted shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/>
              </svg>
            </div>

            <div class="ca-pipeline-node rounded-md border border-outline bg-surface px-4 py-3.5 flex items-center justify-between gap-3">
              <div class="flex items-center gap-3 min-w-0">
                <span class="w-2 h-2 rounded-full bg-on-surface ca-pipeline-dot ca-pipeline-dot-3 shrink-0" aria-hidden="true"></span>
                <div class="flex flex-col min-w-0">
                  <span class="font-title font-semibold text-[14.5px] text-on-surface">{{ i18n.pick('03 · Tester', '03 · Test') }}</span>
                  <span class="font-body text-[12px] text-on-surface-muted truncate">{{ i18n.pick('Exécuter les exemples', 'Check sample cases fast') }}</span>
                </div>
              </div>
              <svg class="w-4 h-4 text-on-surface-muted shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <polygon points="5 3 19 12 5 21 5 3"/>
              </svg>
            </div>

            <div class="ca-pipeline-node rounded-md border border-outline bg-surface px-4 py-3.5 flex items-center justify-between gap-3">
              <div class="flex items-center gap-3 min-w-0">
                <span class="w-2 h-2 rounded-full bg-on-surface ca-pipeline-dot ca-pipeline-dot-4 shrink-0" aria-hidden="true"></span>
                <div class="flex flex-col min-w-0">
                  <span class="font-title font-semibold text-[14.5px] text-on-surface">{{ i18n.pick('04 · Progresser', '04 · Rank Up') }}</span>
                  <span class="font-body text-[12px] text-on-surface-muted truncate">{{ i18n.pick('Gagner points & classement', 'Earn points & standings') }}</span>
                </div>
              </div>
              <svg class="w-4 h-4 text-on-surface-muted shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <polyline points="20 6 9 17 4 12"/>
              </svg>
            </div>
          </div>
        </div>
      </section>

      <!-- ==================== INTERACTIVE PLATFORM FEATURES INDEX ==================== -->
      <section aria-labelledby="features-heading" class="max-w-[1440px] mx-auto px-page-x py-20 lg:py-28 ca-reveal">
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 pb-12 border-b border-outline items-end">
          <div class="lg:col-span-7 flex flex-col gap-3">
            <span class="font-body text-[12px] font-medium uppercase tracking-[0.12em] text-on-surface-muted">{{ i18n.pick('01 / Fonctionnalités', '01 / Platform Features') }}</span>
            <h2 id="features-heading" class="font-title font-semibold text-[34px] sm:text-[46px] leading-[1.06] tracking-[-0.035em] text-on-surface">
              {{ i18n.pick('Tout ce dont un cours de code a', 'Everything a coding course') }} <span class="font-editorial font-normal text-[40px] sm:text-[54px]">{{ i18n.pick('besoin.', 'needs.') }}</span>
            </h2>
          </div>
          <p class="lg:col-span-5 font-body text-[15px] leading-[25px] text-on-surface-muted">
            {{ i18n.pick('Découvrez comment CodeArena accompagne étudiants, enseignants et administrateurs à chaque étape du cours et de l’évaluation.', 'Explore how CodeArena supports students, teachers, and administrators across every stage of coursework and evaluation.') }}
          </p>
        </div>

        <div class="grid grid-cols-1 lg:grid-cols-12 border-b border-outline">
          <!-- Left Interactive Feature Accordion -->
          <div class="lg:col-span-6 lg:border-r border-outline divide-y divide-outline" (keydown)="onChapterKeydown($event)">
            @for (chapter of chapters(); track chapter.index; let idx = $index) {
              <button
                type="button"
                (click)="activeChapter.set(idx)"
                (mouseenter)="activeChapter.set(idx)"
                [attr.aria-expanded]="activeChapter() === idx"
                class="w-full text-left py-7 pr-6 flex flex-col gap-2 transition-colors duration-200 group"
                [ngClass]="activeChapter() === idx ? 'text-on-surface' : 'text-on-surface-muted hover:text-on-surface'"
              >
                <div class="flex items-center justify-between gap-4">
                  <div class="flex items-baseline gap-4">
                    <span class="font-code text-[12px] tracking-wider" [ngClass]="activeChapter() === idx ? 'text-on-surface font-semibold' : 'text-on-surface-muted'">
                      {{ chapter.index }}
                    </span>
                    <span class="font-title font-semibold text-[20px] sm:text-[23px] tracking-[-0.025em]">
                      {{ chapter.title }}
                    </span>
                  </div>
                  <span
                    class="font-code text-[14px] transition-transform duration-300"
                    [ngClass]="activeChapter() === idx ? 'translate-x-0 opacity-100' : '-translate-x-2 opacity-30'"
                    aria-hidden="true"
                  >
                    {{ activeChapter() === idx ? '—' : '+' }}
                  </span>
                </div>

                <div class="ca-accordion-body pl-9" [class.is-open]="activeChapter() === idx">
                  <div class="ca-accordion-inner">
                    <p class="pt-2 font-body text-[14.5px] leading-[24px] text-on-surface-muted max-w-lg">
                      {{ chapter.description }}
                    </p>
                  </div>
                </div>
              </button>
            }
          </div>

          <!-- Right Interactive Feature Showcase Panel -->
          <div class="lg:col-span-6 py-8 lg:py-10 lg:pl-12 flex flex-col justify-between gap-8">
            @for (ch of [currentChapter()]; track ch.index) {
              <div class="flex flex-col gap-6 ca-specimen-enter">
                <div class="flex items-center justify-between border-b border-outline pb-4">
                  <div class="flex flex-col gap-1">
                    <span class="font-body text-[11.5px] font-medium uppercase tracking-[0.12em] text-on-surface-muted">{{ i18n.pick('Module', 'Feature') }} {{ ch.index }}</span>
                    <h3 class="font-title font-semibold text-[21px] tracking-[-0.02em] text-on-surface">{{ ch.panelTitle }}</h3>
                  </div>
                  <span class="px-2.5 py-1 rounded border border-outline bg-surface-subtle font-body text-[11.5px] font-medium text-on-surface-muted">
                    {{ ch.panelBadge }}
                  </span>
                </div>

                <!-- Clean Feature Highlights Sheet -->
                <div class="border border-outline rounded-md bg-surface-subtle divide-y divide-outline">
                  @for (row of ch.highlights; track row.label) {
                    <div class="px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
                      <span class="font-body text-[13px] font-medium text-on-surface">{{ row.label }}</span>
                      <span class="font-body text-[13px] text-on-surface-muted">{{ row.detail }}</span>
                    </div>
                  }
                </div>

                <!-- User Flow Strip -->
                <div class="flex flex-col gap-2.5">
                  <span class="font-body text-[11.5px] font-medium uppercase tracking-[0.12em] text-on-surface-muted">{{ i18n.pick('Parcours', 'Workflow') }}</span>
                  <div class="flex flex-wrap items-center gap-2">
                    @for (step of ch.journeySteps; track step; let last = $last) {
                      <span class="px-3 py-1.5 rounded border border-outline bg-surface font-body text-[12.5px] font-medium text-on-surface">
                        {{ step }}
                      </span>
                      @if (!last) {
                        <span class="font-body text-on-surface-muted" aria-hidden="true">→</span>
                      }
                    }
                  </div>
                </div>
              </div>
            }
          </div>
        </div>
      </section>

      <!-- ==================== CLEAR VERDICT FEEDBACK INDEX ==================== -->
      <section aria-labelledby="verdicts-heading" class="max-w-[1440px] mx-auto px-page-x pb-24 ca-reveal">
        <div class="flex flex-wrap items-end justify-between gap-6 pb-8 border-b border-outline">
          <div class="flex flex-col gap-2">
            <span class="font-body text-[12px] font-medium uppercase tracking-[0.12em] text-on-surface-muted">{{ i18n.pick('02 / Retour instantané', '02 / Instant Feedback') }}</span>
            <h2 id="verdicts-heading" class="font-title font-semibold text-[32px] sm:text-[42px] leading-[1.08] tracking-[-0.035em] text-on-surface">
              {{ i18n.pick('Des verdicts', 'Clear Submission') }} <span class="font-editorial font-normal text-[38px] sm:text-[48px]">{{ i18n.pick('précis.', 'Verdicts.') }}</span>
            </h2>
          </div>
          <span class="font-body text-[13px] text-on-surface-muted">
            {{ i18n.pick('Retour immédiat et transparent à chaque soumission', 'Immediate, transparent feedback on every attempt') }}
          </span>
        </div>

        <div class="divide-y divide-outline border-b border-outline">
          @for (v of verdicts(); track v.code) {
            <div class="ca-editorial-row py-6 px-3 sm:px-5 grid grid-cols-1 md:grid-cols-12 gap-4 items-center cursor-default">
              <div class="md:col-span-2 flex items-center gap-3">
                <span class="font-code font-semibold text-[16px] tracking-tight">{{ v.code }}</span>
              </div>
              <div class="md:col-span-3 font-title font-semibold text-[18px] tracking-[-0.02em]">
                {{ v.label }}
              </div>
              <div class="md:col-span-5 font-body text-[14.5px] ca-editorial-muted text-on-surface-muted">
                {{ v.meaning }}
              </div>
              <div class="md:col-span-2 flex items-center md:justify-end gap-3 font-body text-[12.5px] font-medium ca-editorial-muted text-on-surface-muted">
                <span>{{ v.category }}</span>
                <span class="ca-editorial-arrow transition-transform duration-200" aria-hidden="true">↗</span>
              </div>
            </div>
          }
        </div>
      </section>

      <!-- ==================== FINAL MONOCHROME EDITORIAL CTA ==================== -->
      <section class="w-full border-t border-outline bg-surface-subtle">
        <div class="max-w-[1440px] mx-auto px-page-x py-20 lg:py-24 flex flex-col lg:flex-row items-start lg:items-end justify-between gap-10 ca-reveal">
          <div class="flex flex-col gap-3 max-w-2xl">
            <span class="font-body text-[12px] font-medium uppercase tracking-[0.12em] text-on-surface-muted">{{ i18n.pick('03 / Démarrer', '03 / Get Started') }}</span>
            <h2 class="font-title font-semibold text-[38px] sm:text-[54px] leading-[1.02] tracking-[-0.04em] text-on-surface">
              {{ i18n.pick('Prêt à', 'Ready to') }} <span class="font-editorial font-normal text-[46px] sm:text-[64px]">{{ i18n.pick('commencer ?', 'begin?') }}</span>
            </h2>
            <p class="font-body text-[15.5px] text-on-surface-muted">
              {{ i18n.pick('Rejoignez votre classe avec le code de votre enseignant, ouvrez l’éditeur et soumettez vos solutions vérifiées par Docker.', 'Join your class with your instructor’s code, open the split-pane editor, and ship verified solutions.') }}
            </p>
          </div>
          <div class="flex flex-wrap items-center gap-3 shrink-0">
            <a routerLink="/register" class="group inline-flex items-center gap-2.5 px-7 py-3.5 rounded ca-btn-primary font-label text-label-md">
              <span>{{ i18n.pick('Créer un compte étudiant', 'Create Student Account') }}</span>
              <span class="transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true">↗</span>
            </a>
            <a routerLink="/login" class="inline-flex items-center gap-2 px-6 py-3.5 rounded ca-btn-secondary font-label text-label-md">
              {{ i18n.pick('Connexion', 'Sign In') }}
            </a>
          </div>
        </div>
      </section>
    </div>
  `
})
export class LandingComponent implements OnInit, AfterViewInit, OnDestroy {
  readonly auth = inject(AuthService);
  readonly theme = inject(ThemeService);
  readonly i18n = inject(I18nService);
  private readonly router = inject(Router);
  private readonly el = inject(ElementRef<HTMLElement>);

  activeChapter = signal(0);
  scrollProgressRatio = signal(0);
  statProblems = signal(0);
  statLanguages = signal(0);
  statPortals = signal(0);

  readonly supportsScrollTimeline =
    typeof CSS !== 'undefined' && typeof CSS.supports === 'function' && CSS.supports('animation-timeline', 'scroll()');

  private observer?: IntersectionObserver;
  private rafId?: number;

  chapters(): readonly FeatureChapter[] {
    if (this.i18n.isFr()) {
      return [
        {
          index: '01',
          title: 'Espace de Code Interactif',
          description:
            'Lisez des énoncés structurés à côté d’un éditeur redimensionnable avec coloration syntaxique, testez votre code sur les exemples en un clic et soumettez rapidement.',
          panelTitle: 'Conçu pour coder sans distraction',
          panelBadge: 'Espace Étudiant',
          highlights: [
            { label: 'Écran partagé redimensionnable', detail: 'Énoncé et éditeur côte à côte' },
            { label: 'Coloration syntaxique', detail: 'Thèmes clair & sombre pour Java et Python' },
            { label: 'Exécution instantanée', detail: 'Comparez sortie attendue et obtenue en direct' },
            { label: 'Raccourcis clavier', detail: 'Exécutez, soumettez et naviguez rapidement' }
          ],
          journeySteps: ['Lire l’énoncé', 'Coder', 'Tester les exemples', 'Soumettre']
        },
        {
          index: '02',
          title: 'Classes Guidées & Progression',
          description:
            'Rejoignez vos cours avec un simple code d’accès, filtrez les exercices par chapitre, difficulté ou statut, et consultez tout votre historique de soumissions.',
          panelTitle: 'Apprentissage structuré par cours',
          panelBadge: 'Classes',
          highlights: [
            { label: 'Inscription par code', detail: 'Rejoignez une classe en quelques secondes' },
            { label: 'Suivi en 3 états', detail: 'Distinction claire : Résolu, Tenté, Nouveau' },
            { label: 'Filtres par chapitre', detail: 'Recherche instantanée par titre et thème' },
            { label: 'Historique complet', detail: 'Code soumis, verdicts et temps d’exécution' }
          ],
          journeySteps: ['Rejoindre', 'Filtrer', 'Progresser', 'Historique']
        },
        {
          index: '03',
          title: 'Studio Enseignant & Validation',
          description:
            'Créez des énoncés Markdown enrichis, joignez des tests publics et cachés vérifiés par Docker, prévisualisez l’exercice et assignez-le à vos classes.',
          panelTitle: 'Boîte à outils pédagogique complète',
          panelBadge: 'Portail Enseignant',
          highlights: [
            { label: 'Énoncés Markdown', detail: 'Titres, blocs de code et exemples clairs' },
            { label: 'Tests publics & cachés', detail: 'Cas de notation confidentiels côté serveur' },
            { label: 'Aperçu en direct', detail: 'Vérifiez chaque exercice avant publication' },
            { label: 'Circuit de validation', detail: 'Relecture admin avant mise en ligne' }
          ],
          journeySteps: ['Rédiger', 'Ajouter tests', 'Valider & Publier', 'Assigner']
        },
        {
          index: '04',
          title: 'Classements & Tableaux de Bord',
          description:
            'Un barème pondéré par difficulté récompense la première solution acceptée, tandis que les tableaux de bord offrent un suivi complet aux enseignants et admins.',
          panelTitle: 'Notation équitable & visibilité',
          panelBadge: 'Classements & Analyses',
          highlights: [
            { label: 'Points par difficulté', detail: 'Facile 1 pt · Moyen 2 pts · Difficile 3 pts' },
            { label: 'Classement par classe', detail: 'Podium temps réel pour chaque cours' },
            { label: 'Tableau de bord prof', detail: 'Taux d’acceptation et activité récente' },
            { label: 'Gouvernance admin', detail: 'Utilisateurs, rôles, classes et validation' }
          ],
          journeySteps: ['Résoudre', 'Gagner points', 'Classement', 'Suivi']
        }
      ];
    }
    return [
      {
        index: '01',
        title: 'Interactive Coding Workspace',
        description:
          'Read structured problem statements beside a resizable syntax-highlighted editor, test your code on visible samples in one click, and submit directly with keyboard shortcuts.',
        panelTitle: 'Built for Focused Coding',
        panelBadge: 'Student Workspace',
        highlights: [
          { label: 'Resizable Split-Pane', detail: 'Statement & editor side-by-side' },
          { label: 'Syntax Highlighting', detail: 'Light & Dark IDE themes for Java & Python' },
          { label: 'Instant Sample Runs', detail: 'Compare expected vs actual output live' },
          { label: 'Keyboard Shortcuts', detail: 'Run, submit, and jump across pages fast' }
        ],
        journeySteps: ['Read Statement', 'Write Solution', 'Run Samples', 'Submit']
      },
      {
        index: '02',
        title: 'Guided Classrooms & Progress',
        description:
          'Enroll in your courses with a single class code, filter exercises by chapter, topic, difficulty, or completion status, and revisit your full submission history anytime.',
        panelTitle: 'Course-Organized Learning',
        panelBadge: 'Classrooms',
        highlights: [
          { label: 'One-Code Enrollment', detail: 'Join instructor courses in seconds' },
          { label: '3-State Status Tracking', detail: 'Clearly see Done, Tried, and New exercises' },
          { label: 'Topic & Chapter Filters', detail: 'Find exact assignments with live search' },
          { label: 'Submission History', detail: 'Inspect past attempts, code & timings' }
        ],
        journeySteps: ['Join Class', 'Filter Catalog', 'Track Progress', 'Review History']
      },
      {
        index: '03',
        title: 'Teacher Authoring & Review',
        description:
          'Instructors draft rich formatted statements, attach visible examples and private grading tests, preview exercises before release, and assign published problems to classes.',
        panelTitle: 'Complete Teaching Toolkit',
        panelBadge: 'Instructor Portal',
        highlights: [
          { label: 'Formatted Statements', detail: 'Clean headings, code blocks & examples' },
          { label: 'Public & Hidden Tests', detail: 'Keep grading test cases confidential' },
          { label: 'Live Preview Mode', detail: 'Verify every problem before students see it' },
          { label: 'Quality Review Flow', detail: 'Admin review ensures clean exercises' }
        ],
        journeySteps: ['Author Draft', 'Add Tests', 'Review & Publish', 'Assign to Class']
      },
      {
        index: '04',
        title: 'Class Leaderboards & Dashboards',
        description:
          'Fair difficulty-weighted scoring rewards first accepted solutions, while dedicated dashboards help instructors and admins track class participation and review queues.',
        panelTitle: 'Fair Scoring & Visibility',
        panelBadge: 'Rankings & Insights',
        highlights: [
          { label: 'Difficulty Points', detail: 'Easy 1 pt · Medium 2 pts · Hard 3 pts' },
          { label: 'Per-Class Standings', detail: 'Live leaderboards tailored to each course' },
          { label: 'Teacher Dashboard', detail: 'Acceptance rates & recent student activity' },
          { label: 'Admin Oversight', detail: 'Manage users, roles, classes & reviews' }
        ],
        journeySteps: ['Solve Exercise', 'Earn Points', 'Update Standing', 'Track Insights']
      }
    ];
  }

  verdicts(): readonly VerdictIndexRow[] {
    if (this.i18n.isFr()) {
      return [
        { code: 'AC', label: 'Accepté', category: 'Tous réussis', meaning: 'Tous les tests publics et cachés ont réussi dans les limites configurées.' },
        { code: 'WA', label: 'Mauvaise réponse', category: 'Sortie différente', meaning: 'Le programme s’est terminé normalement, mais la sortie diffère du résultat attendu.' },
        { code: 'TLE', label: 'Temps dépassé', category: 'Trop lent', meaning: 'Votre solution a dépassé la limite de temps — optez pour un algorithme plus rapide.' },
        { code: 'CE', label: 'Erreur de compilation', category: 'Syntaxe', meaning: 'Le code n’a pas pu compiler ; les diagnostics détaillés indiquent la ligne exacte.' },
        { code: 'RE', label: 'Erreur d’exécution', category: 'Exception', meaning: 'Une exception ou erreur fatale s’est produite pendant l’exécution.' },
        { code: 'MLE', label: 'Mémoire dépassée', category: 'Plafond RAM', meaning: 'Votre programme a dépassé la limite mémoire autorisée pour cet exercice.' }
      ];
    }
    return [
      { code: 'AC', label: 'Accepted', category: 'All passed', meaning: 'Every visible and hidden test case passed within the exercise limits.' },
      { code: 'WA', label: 'Wrong Answer', category: 'Output mismatch', meaning: 'Your program finished normally, but its output did not match the expected result.' },
      { code: 'TLE', label: 'Time Limit Exceeded', category: 'Too slow', meaning: 'Your solution took longer than the allowed time limit — consider a faster algorithm.' },
      { code: 'CE', label: 'Compilation Error', category: 'Syntax issue', meaning: 'The code could not compile; detailed diagnostics help you locate the error quickly.' },
      { code: 'RE', label: 'Runtime Error', category: 'Execution crash', meaning: 'An unexpected error or unhandled exception occurred while running your code.' },
      { code: 'MLE', label: 'Memory Limit Exceeded', category: 'Memory cap', meaning: 'Your program used more memory than allowed for this exercise.' }
    ];
  }

  @HostListener('window:scroll')
  onScroll() {
    if (this.supportsScrollTimeline) return;
    const y = window.scrollY || 0;
    const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    this.scrollProgressRatio.set(Math.min(1, Math.max(0, y / max)));
  }

  onChapterKeydown(event: KeyboardEvent) {
    const len = this.chapters().length;
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      this.activeChapter.update((idx) => (idx + 1) % len);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      this.activeChapter.update((idx) => (idx - 1 + len) % len);
    }
  }

  ngOnInit() {
    this.auth.ensureSessionLoaded().subscribe((user) => {
      const destination = user ? this.auth.landingPath() : null;
      if (destination) {
        this.router.navigateByUrl(destination);
      }
    });
    this.animateCounters();
  }

  ngAfterViewInit() {
    const nodes: NodeListOf<Element> = this.el.nativeElement.querySelectorAll('.ca-reveal');
    if (typeof IntersectionObserver === 'undefined') {
      nodes.forEach((node: Element) => node.classList.add('is-visible'));
      return;
    }
    this.observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            this.observer?.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.1 }
    );
    nodes.forEach((node: Element) => this.observer?.observe(node));
  }

  ngOnDestroy() {
    this.observer?.disconnect();
    if (this.rafId) cancelAnimationFrame(this.rafId);
  }

  currentChapter(): FeatureChapter {
    const list = this.chapters();
    return list[this.activeChapter()] ?? list[0];
  }

  private animateCounters() {
    const start = performance.now();
    const duration = 850;
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - p, 4);
      this.statProblems.set(Math.round(12 * eased));
      this.statLanguages.set(Math.round(2 * eased));
      this.statPortals.set(Math.round(3 * eased));
      if (p < 1) {
        this.rafId = requestAnimationFrame(tick);
      }
    };
    this.rafId = requestAnimationFrame(tick);
  }
}
