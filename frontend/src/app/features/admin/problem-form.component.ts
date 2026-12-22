import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { I18nService } from '../../core/i18n.service';
import { ToastService } from '../../core/toast.service';
import { SpotlightCardDirective } from '../../shared/spotlight-card.directive';
import { RoleIconComponent } from '../../shared/role-icon.component';
import {
  CourseSourcePayload,
  CreatorProblemDetail,
  Difficulty,
  GeneratedProblemDto,
  ProblemStatus,
  ProblemSummary,
  TestCaseDto
} from '../../core/models';

interface DraftHistoryEntry {
  version: number;
  draft: GeneratedProblemDto;
  note: string;
}

interface AttachedCourseSource {
  id: string;
  title: string;
  kind: 'PDF' | 'MD' | 'TXT' | 'NOTE';
  excerpt: string;
  content: string;
  charCount: number;
  pageCount: number;
  selected: boolean;
  expanded: boolean;
}

const DEFAULT_CHAPTER_PRESETS = [
  'Chapitre 1 : Entrées-Sorties',
  'Chapitre 2 : Arrays',
  'Chapitre 3 : Strings',
  'Chapitre 4 : Récursivité',
  'Chapitre 5 : Graphes & BFS'
];

const CUSTOM_PRESETS_STORAGE_KEY = 'codearena.teacher.topicPresets.v1';

const JAVA_SCANNER_TEMPLATE = `import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        // Write your solution here
    }
}
`;

@Component({
  selector: 'app-problem-form',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, SpotlightCardDirective, RoleIconComponent],
  template: `
    <div class="relative min-h-[calc(100vh-4rem)]">
      <!-- Subtle Architectural Grid Backdrop -->
      <div
        class="pointer-events-none absolute inset-x-0 top-0 h-56 ca-swiss-grid opacity-[0.22] [mask-image:linear-gradient(to_bottom,black,transparent)]"
        aria-hidden="true"
      ></div>

      <main
        class="relative w-full mx-auto flex flex-col ca-animate-in transition-all duration-300"
        [ngClass]="authoringMode === 'ai' ? 'max-w-none px-4 sm:px-6 lg:px-8 py-4 gap-md' : 'max-w-[1360px] px-page-x py-section gap-2xl'"
      >
        <!-- Editorial Studio Header (hidden in AI Studio so the studio fills the entire screen) -->
        @if (authoringMode !== 'ai') {
        <header class="relative pb-xl border-b border-outline flex flex-wrap items-end justify-between gap-lg">
          <div class="flex flex-col gap-sm max-w-2xl">
            <div class="flex flex-wrap items-center gap-2.5">
              <div class="inline-flex items-center gap-2">
                <app-role-icon role="TEACHER" size="sm" />
                <span class="font-code text-[11px] uppercase tracking-[0.16em] text-on-surface-muted">
                  {{ i18n.pick('Studio Enseignant · Rédaction d’exercice', 'Teacher Studio · Problem Authoring') }}
                </span>
              </div>
              @if (currentStatus) {
                <span
                  class="inline-flex items-center gap-1.5 h-5 px-2.5 rounded-full border font-code text-[10px] uppercase tracking-[0.1em]"
                  [ngClass]="statusClass(currentStatus)"
                >
                  <span class="w-1.5 h-1.5 rounded-full" [ngClass]="statusDotClass(currentStatus)" aria-hidden="true"></span>
                  <span>{{ statusLabel(currentStatus) }}</span>
                </span>
              } @else {
                <span class="inline-flex items-center gap-1.5 h-5 px-2.5 rounded-full border border-outline bg-surface font-code text-[10px] uppercase tracking-[0.1em] text-on-surface-muted">
                  <span class="w-1.5 h-1.5 rounded-full bg-on-surface-muted" aria-hidden="true"></span>
                  <span>{{ i18n.pick('Nouveau brouillon', 'New Draft') }}</span>
                </span>
              }
            </div>

            <h1 class="ca-mask font-title text-[clamp(1.9rem,3.4vw,2.75rem)] leading-[1.06] tracking-[-0.03em] font-semibold text-on-surface">
              <span class="ca-mask-line">
                @if (editId) {
                  {{ i18n.pick('Modifier', 'Edit') }} <span class="font-editorial font-normal">{{ i18n.pick('l’exercice.', 'Problem.') }}</span>
                } @else {
                  {{ i18n.pick('Créer un', 'Create a') }} <span class="font-editorial font-normal">{{ i18n.pick('exercice.', 'Problem.') }}</span>
                }
              </span>
            </h1>

            <p class="font-body text-[14.5px] leading-relaxed text-on-surface-muted">
              {{ i18n.pick('Rédigez des énoncés clairs, modèles de départ, règles de surveillance et jeux de tests vérifiés par Docker.', 'Author clear statements, starter templates, proctoring rules, and Docker-verified test suites.') }}
            </p>
          </div>

          <div class="flex flex-wrap items-center gap-2.5">
            @if (!editId && authoringMode === 'manual') {
              <button type="button" (click)="switchAuthoringMode('choose')" class="ca-action-btn !h-9 !px-3.5">
                <span aria-hidden="true">←</span>
                <span>{{ i18n.pick('Changer de mode', 'Change mode') }}</span>
              </button>
            }
            <a routerLink="/creator/problems" class="ca-action-btn !h-9 !px-3.5">
              <span aria-hidden="true">←</span>
              <span>{{ i18n.pick('Mes exercices', 'My problems') }}</span>
            </a>
            @if (editId && currentStatus === 'PUBLISHED') {
              <a [routerLink]="['/creator/problems', editId, 'flags']" class="ca-action-btn !h-9 !px-3.5">
                <svg class="w-3.5 h-3.5 text-amber-500 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><line x1="4" y1="22" x2="4" y2="15"/>
                </svg>
                <span>{{ i18n.pick('Tentatives signalées', 'Flagged attempts') }}</span>
              </a>
            }
            @if (editId) {
              <a routerLink="/creator/problems/new" class="ca-action-btn-primary !h-9 !px-3.5">
                <svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
                </svg>
                <span>{{ i18n.pick('Nouvel exercice', 'New problem') }}</span>
              </a>
            }
          </div>

        </header>
        }

        <!-- Status Feedback Banners -->
        @if (successMessage) {
          <div role="status" aria-live="polite" class="rounded-lg border border-verdict-accepted bg-verdict-accepted-bg px-lg py-md font-body text-[13.5px] text-on-verdict-accepted-bg flex items-center justify-between gap-md ca-animate-scale">
            <div class="flex items-center gap-2.5">
              <svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/>
              </svg>
              <span>{{ successMessage }}</span>
            </div>
            <button type="button" (click)="successMessage = ''" class="opacity-70 hover:opacity-100 font-code text-[11px]" aria-label="Dismiss notice">✕</button>
          </div>
        }
        @if (errorMessage) {
          <div role="alert" class="rounded-lg border border-verdict-wa bg-verdict-wa-bg px-lg py-md font-body text-[13.5px] text-on-verdict-wa-bg flex items-center justify-between gap-md ca-animate-scale">
            <div class="flex items-center gap-2.5">
              <svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
              </svg>
              <span class="whitespace-pre-line">{{ errorMessage }}</span>
            </div>
            <button type="button" (click)="errorMessage = ''" class="opacity-70 hover:opacity-100 font-code text-[11px]" aria-label="Dismiss error">✕</button>
          </div>
        }

        <!-- Two-Column Studio Workspace -->
        @if (problemLoading) {
          <div class="grid grid-cols-1 lg:grid-cols-12 gap-xl" aria-busy="true">
            <div class="lg:col-span-9 flex flex-col gap-lg">
              <div class="h-28 rounded-lg ca-skeleton"></div>
              <div class="h-72 rounded-lg ca-skeleton"></div>
              <div class="h-64 rounded-lg ca-skeleton"></div>
            </div>
            <div class="lg:col-span-3 h-96 rounded-lg ca-skeleton"></div>
          </div>
        } @else if (!problemLoadFailed) {
          <div class="flex flex-col lg:flex-row items-start gap-2xl">
            <!-- Left Main Authoring Column -->
            <div class="flex-1 min-w-0 w-full flex flex-col gap-xl">

              <!-- STAGE 0: Animated 2-Choice Mode Selector on New Problem (Centered & Popped) -->
              @if (authoringMode === 'choose') {
                <section aria-label="Choose how to create this problem" class="ca-mode-stage w-full max-w-[980px] mx-auto py-lg flex flex-col gap-2xl">
                  <div class="flex flex-col items-center text-center gap-2">
                    <span class="inline-flex items-center px-3 py-1 rounded-full border border-outline bg-surface font-code text-[10.5px] uppercase tracking-[0.16em] text-on-surface-muted">
                      {{ i18n.pick('Choisissez votre mode', 'Choose your workflow') }}
                    </span>
                    <h2 class="font-title text-[28px] sm:text-[34px] font-semibold tracking-[-0.03em] text-on-surface leading-tight">
                      {{ i18n.pick('Comment souhaitez-vous', 'How would you like to') }} <span class="font-editorial font-normal text-[34px] sm:text-[42px]">{{ i18n.pick('créer cet exercice ?', 'create this exercise?') }}</span>
                    </h2>
                    <p class="font-body text-[14px] text-on-surface-muted max-w-lg">
                      {{ i18n.pick('Démarrez dans l’éditeur manuel ou importez vos PDF de cours dans l’AI Course Studio.', 'Start with a clean manual workspace or upload your course PDFs into the AI Course Studio.') }}
                    </p>
                  </div>

                  <div class="grid grid-cols-1 md:grid-cols-2 gap-xl">
                    <!-- Choice 1: Manual Authoring -->
                    <button
                      type="button"
                      caSpotlight
                      (click)="switchAuthoringMode('manual')"
                      class="ca-choice-card ca-pop-card-1 ca-card ca-spotlight group p-2xl text-left flex flex-col justify-between gap-2xl min-h-[300px] border-outline-strong/70 hover:border-on-surface focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-on-surface"
                    >
                      <div class="flex flex-col gap-xl">
                        <div class="flex items-center justify-between gap-md">
                          <span class="inline-flex items-center justify-center w-14 h-14 rounded-2xl border border-outline-strong bg-surface-subtle text-on-surface shadow-sm transition-all duration-300 group-hover:scale-110 group-hover:bg-on-surface group-hover:text-surface" aria-hidden="true">
                            <svg class="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                              <path d="M12 20h9"/>
                              <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/>
                            </svg>
                          </span>
                          <span class="inline-flex items-center px-2.5 py-1 rounded-full border border-outline bg-surface-subtle font-code text-[10.5px] uppercase tracking-[0.14em] text-on-surface-muted">
                            {{ i18n.pick('01 · Manuel', '01 · Manual') }}
                          </span>
                        </div>

                        <div class="flex flex-col gap-2.5">
                          <h3 class="font-title text-[25px] font-semibold tracking-[-0.025em] text-on-surface">
                            {{ i18n.pick('Créer', 'Create') }} <span class="font-editorial font-normal text-[30px]">{{ i18n.pick('Manuellement.', 'Manually.') }}</span>
                          </h3>
                          <p class="font-body text-[14px] leading-relaxed text-on-surface-muted">
                            {{ i18n.pick('Rédigez l’énoncé, le modèle Java 21, les règles anti-triche et les tests de A à Z.', 'Author the statement, Java 21 starter code, proctoring rules, and test suite from scratch with full control.') }}
                          </p>
                        </div>
                      </div>

                      <div class="pt-lg border-t border-outline flex items-center justify-between gap-md">
                        <span class="font-code text-[11px] text-on-surface-muted">Markdown · Starter Code · JSON / Docker</span>
                        <span class="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-outline-strong bg-surface-subtle group-hover:bg-on-surface group-hover:text-surface group-hover:border-on-surface font-label text-[12.5px] font-semibold text-on-surface transition-all duration-200">
                          <span>{{ i18n.pick('Commencer', 'Start') }}</span>
                          <span class="transition-transform duration-200 group-hover:translate-x-0.5" aria-hidden="true">→</span>
                        </span>
                      </div>
                    </button>

                    <!-- Choice 2: AI-Assisted Course Studio -->
                    <button
                      type="button"
                      caSpotlight
                      (click)="switchAuthoringMode('ai')"
                      class="ca-choice-card ca-pop-card-2 ca-card ca-spotlight group p-2xl text-left flex flex-col justify-between gap-2xl min-h-[300px] border-outline-strong/70 hover:border-on-surface focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-on-surface"
                    >
                      <div class="flex flex-col gap-xl">
                        <div class="flex items-center justify-between gap-md">
                          <span class="inline-flex items-center justify-center w-14 h-14 rounded-2xl border border-outline-strong bg-surface-subtle text-on-surface shadow-sm transition-all duration-300 group-hover:scale-110 group-hover:rotate-6 group-hover:bg-on-surface group-hover:text-surface" aria-hidden="true">
                            <svg class="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                              <path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z"/>
                            </svg>
                          </span>
                          <span class="inline-flex items-center px-2.5 py-1 rounded-full border border-outline bg-surface-subtle font-code text-[10.5px] uppercase tracking-[0.14em] text-on-surface-muted">
                            02 · AI Studio
                          </span>
                        </div>

                        <div class="flex flex-col gap-2.5">
                          <h3 class="font-title text-[25px] font-semibold tracking-[-0.025em] text-on-surface">
                            AI Course <span class="font-editorial font-normal text-[30px]">Studio.</span>
                          </h3>
                          <p class="font-body text-[14px] leading-relaxed text-on-surface-muted">
                            {{ i18n.pick('Déposez vos PDF de cours ou notes, choisissez un chapitre et générez un brouillon complet vérifié par Docker.', 'Drop your lecture PDFs or course notes, pick a topic and difficulty, and generate a complete draft verified by Docker.') }}
                          </p>
                        </div>
                      </div>

                      <div class="pt-lg border-t border-outline flex items-center justify-between gap-md">
                        <span class="font-code text-[11px] text-on-surface-muted">{{ i18n.pick('Sources de cours · Tests auto · Éditable', 'Course Sources · Auto Tests · Editable') }}</span>
                        <span class="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-outline-strong bg-surface-subtle group-hover:bg-on-surface group-hover:text-surface group-hover:border-on-surface font-label text-[12.5px] font-semibold text-on-surface transition-all duration-200">
                          <span>{{ i18n.pick('Ouvrir le studio', 'Open studio') }}</span>
                          <span class="transition-transform duration-200 group-hover:translate-x-0.5" aria-hidden="true">→</span>
                        </span>
                      </div>
                    </button>
                  </div>
                </section>
              }

              <!-- STAGE 1: Full-Screen Course Sources & Interactive AI Studio -->
              @if (authoringMode === 'ai') {
              <section caSpotlight aria-labelledby="section-ai-gen" class="ca-mode-stage ca-card ca-spotlight p-5 sm:p-7 min-h-[calc(100vh-5.5rem)] flex flex-col gap-5">
                <div class="flex flex-wrap items-center justify-between gap-md">
                  <div class="flex items-center gap-3.5 min-w-0">
                    <span class="inline-flex items-center justify-center w-11 h-11 rounded-xl border border-outline-strong bg-surface-subtle text-on-surface shrink-0" aria-hidden="true">
                      <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                        <path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z"/>
                      </svg>
                    </span>
                    <div class="flex flex-col gap-0.5 min-w-0">
                      <div class="flex flex-wrap items-center gap-2">
                        <h2 id="section-ai-gen" class="font-title text-[22px] sm:text-[24px] font-semibold tracking-[-0.025em] text-on-surface leading-tight">
                          AI Course <span class="font-editorial font-normal text-[27px] sm:text-[29px]">Studio.</span>
                        </h2>
                        @if (selectedSources().length > 0) {
                          <span class="inline-flex items-center px-2.5 py-0.5 rounded-full border border-outline-strong bg-surface-subtle font-code text-[11px] text-on-surface tabular-nums">
                            {{ selectedSources().length }} source{{ selectedSources().length === 1 ? '' : 's' }} active
                          </span>
                        }
                        @if (draftHistory.length > 0) {
                          <span class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border border-emerald-500/35 bg-emerald-500/10 font-code text-[11px] text-emerald-500 tabular-nums">
                            <span class="w-1.5 h-1.5 rounded-full bg-emerald-500" aria-hidden="true"></span>
                            <span>{{ draftHistory.length }} draft{{ draftHistory.length === 1 ? '' : 's' }} ready</span>
                          </span>
                        }
                      </div>
                      <p class="font-body text-[13.5px] text-on-surface-muted">
                        Drop your course PDFs or notes, preview the generated exercise, clarify or reject until it fits your class.
                      </p>
                    </div>
                  </div>

                  <div class="flex flex-wrap items-center gap-2 shrink-0">
                    @if (!editId) {
                      <button
                        type="button"
                        (click)="switchAuthoringMode('choose')"
                        class="ca-action-btn !h-9 !px-3.5"
                      >
                        <span aria-hidden="true">←</span>
                        <span>Change mode</span>
                      </button>
                    }
                    <a routerLink="/creator/problems" class="ca-action-btn !h-9 !px-3.5">
                      <span aria-hidden="true">←</span>
                      <span>My problems</span>
                    </a>
                  </div>
                </div>

                <div id="ai-drafter-panel" class="flex-1 pt-5 border-t border-outline grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
                    <!-- LEFT PANE: Compact Full-Height Course Sources Manager -->
                    <div class="lg:col-span-4 xl:col-span-3 rounded-2xl border border-outline bg-surface-subtle p-5 flex flex-col gap-4">
                      <div class="flex items-center justify-between gap-2">
                        <div class="flex items-center gap-2">
                          <span class="font-title text-[15px] font-semibold text-on-surface">Sources</span>
                          @if (courseSources.length > 0) {
                            <span class="inline-flex items-center justify-center h-5 min-w-5 px-1.5 rounded-full border border-outline bg-surface font-code text-[10.5px] text-on-surface-muted tabular-nums">
                              {{ courseSources.length }}
                            </span>
                          }
                        </div>
                        @if (courseSources.length > 0) {
                          <button
                            type="button"
                            (click)="toggleAllSources()"
                            class="font-code text-[10.5px] text-on-surface-muted hover:text-on-surface transition-colors"
                          >
                            {{ allSourcesSelected() ? 'Deselect all' : 'Select all' }}
                          </button>
                        }
                      </div>

                      <!-- Dual Source Action Buttons -->
                      <div class="grid grid-cols-2 gap-2">
                        <label class="ca-action-btn !h-9 !px-3 !rounded-full justify-center cursor-pointer">
                          <input
                            id="ai-source-file-input"
                            type="file"
                            multiple
                            accept=".pdf,.md,.txt,.java,.py,.csv,application/pdf,text/plain,text/markdown"
                            (change)="onCourseSourceFilesSelected($event)"
                            class="sr-only"
                          />
                          <svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                            <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
                          </svg>
                          <span>Add sources</span>
                        </label>
                        <button
                          type="button"
                          (click)="showNoteEditor = !showNoteEditor"
                          [ngClass]="showNoteEditor ? '!border-on-surface !text-on-surface' : ''"
                          class="ca-action-btn !h-9 !px-3 !rounded-full justify-center"
                        >
                          <svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                            <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
                          </svg>
                          <span>Create note</span>
                        </button>
                      </div>

                      <!-- Inline Course Note Composer -->
                      @if (showNoteEditor) {
                        <div class="rounded-lg border border-outline-strong bg-surface p-md flex flex-col gap-2.5 ca-animate-scale">
                          <input
                            type="text"
                            [(ngModel)]="draftNoteTitle"
                            placeholder="Note title (e.g. Chapter 4 Recursion rules)"
                            class="w-full h-9 px-3 rounded-md border border-outline bg-surface-subtle font-body text-[12.5px] text-on-surface placeholder:text-on-surface-muted focus:bg-surface focus:border-on-surface focus:outline-none"
                          />
                          <textarea
                            [(ngModel)]="draftNoteContent"
                            rows="4"
                            placeholder="Paste lecture concepts, formulas, constraints, or examples from your class..."
                            class="w-full p-2.5 rounded-md border border-outline bg-surface-subtle font-body text-[12.5px] leading-relaxed text-on-surface placeholder:text-on-surface-muted focus:bg-surface focus:border-on-surface focus:outline-none resize-y"
                          ></textarea>
                          <div class="flex items-center justify-end gap-2">
                            <button type="button" (click)="showNoteEditor = false" class="ca-action-btn !h-7 !px-2.5 !text-[11px]">Cancel</button>
                            <button type="button" (click)="addCourseNote()" class="ca-action-btn-primary !h-7 !px-3 !text-[11px]">Save note</button>
                          </div>
                        </div>
                      }

                      @if (sourceUploadError) {
                        <p role="alert" class="rounded-md border border-verdict-wa bg-verdict-wa-bg px-3 py-2 font-body text-[12px] text-on-verdict-wa-bg">
                          {{ sourceUploadError }}
                        </p>
                      }

                      @if (extractingSources) {
                        <div class="rounded-lg border border-outline bg-surface px-3 py-2.5 flex items-center gap-2.5 font-code text-[11.5px] text-on-surface-muted">
                          <svg class="w-3.5 h-3.5 animate-spin shrink-0 text-on-surface" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                            <path d="M21 12a9 9 0 1 1-6.219-8.56"/>
                          </svg>
                          <span>Extracting text from uploaded source…</span>
                        </div>
                      }

                      <!-- Source List OR Empty Upload Dropzone -->
                      @if (courseSources.length === 0) {
                        <div
                          (dragover)="onSourceDragOver($event)"
                          (dragleave)="onSourceDragLeave($event)"
                          (drop)="onSourceDrop($event)"
                          [ngClass]="isDraggingSource ? 'border-on-surface bg-surface' : 'border-outline bg-surface/60'"
                          class="flex-1 min-h-[420px] rounded-2xl border border-dashed p-2xl flex flex-col items-center justify-center text-center gap-3.5 transition-colors"
                        >
                          <span class="inline-flex items-center justify-center w-10 h-10 rounded-xl border border-outline bg-surface text-on-surface-muted" aria-hidden="true">
                            <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
                              <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/>
                            </svg>
                          </span>
                          <p class="font-title text-[14px] font-semibold text-on-surface">
                            {{ isDraggingSource ? 'Release to attach source' : 'Drop sources here' }}
                          </p>
                          <p class="font-body text-[12.5px] text-on-surface-muted max-w-[240px] leading-relaxed">
                            Add lecture PDFs, Markdown, or text notes so the exercise is grounded in your exact course.
                          </p>
                          <label for="ai-source-file-input" class="mt-1 font-body text-[12.5px] font-medium text-on-surface underline underline-offset-4 decoration-dotted cursor-pointer hover:opacity-80">
                            Add a source
                          </label>
                        </div>
                      } @else {
                        <div
                          (dragover)="onSourceDragOver($event)"
                          (dragleave)="onSourceDragLeave($event)"
                          (drop)="onSourceDrop($event)"
                          [ngClass]="isDraggingSource ? 'ring-2 ring-on-surface/40' : ''"
                          class="flex flex-col gap-2 max-h-[260px] overflow-y-auto pr-0.5 rounded-lg transition-all"
                        >
                          @for (src of courseSources; track src.id) {
                            <div class="rounded-lg border border-outline bg-surface p-2.5 flex flex-col gap-2">
                              <div class="flex items-start justify-between gap-2">
                                <label class="flex items-start gap-2.5 min-w-0 cursor-pointer flex-1">
                                  <input
                                    type="checkbox"
                                    [(ngModel)]="src.selected"
                                    class="mt-1 rounded-sm border-outline-strong accent-on-surface shrink-0"
                                  />
                                  <div class="flex flex-col min-w-0">
                                    <div class="flex items-center gap-1.5 min-w-0">
                                      <span
                                        class="inline-flex items-center px-1.5 py-0.5 rounded font-code text-[9.5px] uppercase tracking-[0.06em] shrink-0 border"
                                        [ngClass]="sourceKindClass(src.kind)"
                                      >
                                        {{ src.kind }}
                                      </span>
                                      <span class="font-body text-[13px] font-medium text-on-surface truncate">{{ src.title }}</span>
                                    </div>
                                    <span class="font-code text-[10.5px] text-on-surface-muted tabular-nums">
                                      @if (src.kind === 'PDF') {
                                        {{ src.pageCount }} page{{ src.pageCount === 1 ? '' : 's' }} ·
                                      }
                                      {{ formatChars(src.charCount) }} chars
                                    </span>
                                  </div>
                                </label>

                                <div class="flex items-center gap-1 shrink-0">
                                  <button
                                    type="button"
                                    (click)="src.expanded = !src.expanded"
                                    [attr.aria-label]="src.expanded ? 'Hide excerpt' : 'Preview excerpt'"
                                    class="w-6 h-6 rounded inline-flex items-center justify-center text-on-surface-muted hover:text-on-surface hover:bg-surface-subtle transition-colors"
                                  >
                                    <svg class="w-3.5 h-3.5 transition-transform duration-200" [ngClass]="src.expanded ? 'rotate-180' : ''" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                                      <polyline points="6 9 12 15 18 9"/>
                                    </svg>
                                  </button>
                                  <button
                                    type="button"
                                    (click)="removeCourseSource(src.id)"
                                    aria-label="Remove source"
                                    class="w-6 h-6 rounded inline-flex items-center justify-center text-on-surface-muted hover:text-on-verdict-wa-bg hover:bg-verdict-wa-bg transition-colors font-code text-[11px]"
                                  >
                                    ✕
                                  </button>
                                </div>
                              </div>

                              @if (src.expanded) {
                                <p class="pt-2 border-t border-outline font-code text-[11px] leading-relaxed text-on-surface-muted whitespace-pre-line">
                                  {{ src.excerpt }}
                                </p>
                              }
                            </div>
                          }
                        </div>

                        <label
                          for="ai-source-file-input"
                          class="rounded-lg border border-dashed border-outline hover:border-outline-strong bg-surface/50 px-3 py-2 text-center font-code text-[11px] text-on-surface-muted hover:text-on-surface cursor-pointer transition-colors"
                        >
                          + Drop another PDF, Markdown, or text file
                        </label>
                      }
                    </div>

                    <!-- RIGHT PANE: Massive Full-Height Studio Prompt OR Interactive Draft Preview & Refinement Chat -->
                    <div class="lg:col-span-8 xl:col-span-9 flex flex-col justify-between gap-5 min-w-0">
                      @if (studioView === 'prompt' || !activeDraft()) {
                        <div class="flex-1 flex flex-col justify-between gap-5 ca-mode-stage">
                          <div class="flex-1 flex flex-col gap-5">
                            <!-- Topic Presets + Return to Preview pill if a draft already exists -->
                            <div class="flex flex-col gap-2">
                              <div class="flex flex-wrap items-center justify-between gap-2">
                                <div class="flex flex-wrap items-center gap-1.5">
                                  <span class="font-code text-[10.5px] uppercase tracking-[0.12em] text-on-surface-muted mr-1">Topics:</span>
                                  @for (preset of visibleTopicPresets(); track preset) {
                                    <span
                                      class="inline-flex items-center rounded-full border transition-all duration-200 active:scale-95"
                                      [ngClass]="aiChapter === preset ? 'border-on-surface bg-on-surface text-surface' : 'border-outline bg-surface-subtle text-on-surface-muted hover:text-on-surface hover:border-outline-strong'"
                                    >
                                      <button
                                        type="button"
                                        (click)="aiChapter = preset"
                                        class="px-3 py-1 font-code text-[11px]"
                                      >
                                        {{ preset }}
                                      </button>
                                      @if (isCustomPreset(preset)) {
                                        <button
                                          type="button"
                                          (click)="removeCustomPreset(preset)"
                                          [attr.aria-label]="'Remove preset ' + preset"
                                          class="pr-2 py-1 text-[10px] opacity-65 hover:opacity-100"
                                        >
                                          ✕
                                        </button>
                                      }
                                    </span>
                                  }
                                  @if (hiddenPresetCount() > 0 || showAllPresets) {
                                    <button
                                      type="button"
                                      (click)="showAllPresets = !showAllPresets"
                                      class="px-2.5 py-1 rounded-full border border-outline bg-surface text-on-surface-muted hover:text-on-surface hover:border-outline-strong font-code text-[11px] transition-colors active:scale-95"
                                    >
                                      {{ showAllPresets ? 'Show less' : '+' + hiddenPresetCount() + ' more' }}
                                    </button>
                                  }
                                  <button
                                    type="button"
                                    (click)="showAddPreset = !showAddPreset"
                                    class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border border-dashed border-outline-strong bg-surface text-on-surface-muted hover:text-on-surface hover:border-on-surface font-code text-[11px] transition-colors active:scale-95"
                                  >
                                    <span>{{ showAddPreset ? 'Close' : '+ Add' }}</span>
                                  </button>
                                </div>

                                @if (activeDraftEntry(); as currentEntry) {
                                  <button
                                    type="button"
                                    (click)="studioView = 'preview'"
                                    class="ca-action-btn !h-8 !px-3.5 !text-[12px] shrink-0"
                                  >
                                    <span>View draft v{{ currentEntry.version }}</span>
                                    <span aria-hidden="true">→</span>
                                  </button>
                                }
                              </div>

                              @if (showAddPreset) {
                                <div class="flex items-center gap-2 ca-animate-scale">
                                  <input
                                    type="text"
                                    [(ngModel)]="newPresetName"
                                    (keydown.enter)="addCustomPreset(); $event.preventDefault()"
                                    placeholder="e.g. Chapitre 6 : Dynamic Programming"
                                    class="flex-1 h-9 px-3.5 rounded-full border border-outline bg-surface font-code text-[12px] text-on-surface placeholder:text-on-surface-muted focus:border-on-surface focus:outline-none"
                                  />
                                  <button
                                    type="button"
                                    (click)="addCustomPreset()"
                                    class="ca-action-btn-primary !h-9 !px-4 !rounded-full !text-[11.5px]"
                                  >
                                    Save preset
                                  </button>
                                </div>
                              }
                            </div>

                            <div class="grid grid-cols-1 sm:grid-cols-12 gap-5 items-end">
                              <div class="sm:col-span-7 flex flex-col gap-2">
                                <label for="ai-chapter" class="font-label text-[13.5px] font-medium text-on-surface">
                                  Chapter / Topic
                                </label>
                                <input
                                  id="ai-chapter"
                                  name="aiChapter"
                                  type="text"
                                  [(ngModel)]="aiChapter"
                                  placeholder="Auto-filled from source or enter chapter…"
                                  class="w-full h-12 px-4 rounded-xl border border-outline bg-surface-subtle font-body text-[14.5px] text-on-surface placeholder:text-on-surface-muted focus:bg-surface focus:border-on-surface focus:outline-none transition-colors"
                                />
                              </div>

                              <!-- Smooth GPU Sliding Difficulty Switch -->
                              <div class="sm:col-span-5 flex flex-col gap-2">
                                <span class="font-label text-[13.5px] font-medium text-on-surface">Target difficulty</span>
                                <div role="radiogroup" aria-label="Generated problem difficulty" class="relative grid grid-cols-3 h-12 rounded-xl border border-outline bg-surface-subtle p-1 select-none">
                                  <span
                                    aria-hidden="true"
                                    class="ca-seg-thumb pointer-events-none absolute top-1 bottom-1 left-1 w-[calc((100%-8px)/3)] rounded-lg border border-outline-strong bg-surface shadow-sm"
                                    [style.transform]="'translateX(' + (difficultyIndex(aiDifficulty) * 100) + '%)'"
                                  ></span>
                                  <button
                                    type="button"
                                    role="radio"
                                    [attr.aria-checked]="aiDifficulty === 'EASY'"
                                    (click)="aiDifficulty = 'EASY'"
                                    [ngClass]="aiDifficulty === 'EASY' ? 'text-on-surface font-semibold' : 'text-on-surface-muted hover:text-on-surface'"
                                    class="relative z-10 inline-flex items-center justify-center gap-1.5 font-code text-[12px] transition-colors duration-200 active:scale-95"
                                  >
                                    <span class="w-1.5 h-1.5 rounded-full bg-emerald-500 transition-transform duration-200" [ngClass]="aiDifficulty === 'EASY' ? 'scale-125' : 'opacity-60'" aria-hidden="true"></span>
                                    <span>Easy</span>
                                  </button>
                                  <button
                                    type="button"
                                    role="radio"
                                    [attr.aria-checked]="aiDifficulty === 'MEDIUM'"
                                    (click)="aiDifficulty = 'MEDIUM'"
                                    [ngClass]="aiDifficulty === 'MEDIUM' ? 'text-on-surface font-semibold' : 'text-on-surface-muted hover:text-on-surface'"
                                    class="relative z-10 inline-flex items-center justify-center gap-1.5 font-code text-[12px] transition-colors duration-200 active:scale-95"
                                  >
                                    <span class="w-1.5 h-1.5 rounded-full bg-amber-500 transition-transform duration-200" [ngClass]="aiDifficulty === 'MEDIUM' ? 'scale-125' : 'opacity-60'" aria-hidden="true"></span>
                                    <span>Med</span>
                                  </button>
                                  <button
                                    type="button"
                                    role="radio"
                                    [attr.aria-checked]="aiDifficulty === 'HARD'"
                                    (click)="aiDifficulty = 'HARD'"
                                    [ngClass]="aiDifficulty === 'HARD' ? 'text-on-surface font-semibold' : 'text-on-surface-muted hover:text-on-surface'"
                                    class="relative z-10 inline-flex items-center justify-center gap-1.5 font-code text-[12px] transition-colors duration-200 active:scale-95"
                                  >
                                    <span class="w-1.5 h-1.5 rounded-full bg-rose-500 transition-transform duration-200" [ngClass]="aiDifficulty === 'HARD' ? 'scale-125' : 'opacity-60'" aria-hidden="true"></span>
                                    <span>Hard</span>
                                  </button>
                                </div>
                              </div>
                            </div>

                            <!-- Full-Height Studio Instructions Box -->
                            <div class="flex-1 flex flex-col gap-2">
                              <label for="ai-idea" class="font-label text-[13.5px] font-medium text-on-surface">
                                Studio prompt <span class="text-on-surface-muted font-normal">(optional instructions)</span>
                              </label>
                              <textarea
                                id="ai-idea"
                                name="aiIdea"
                                rows="10"
                                [(ngModel)]="aiIdea"
                                placeholder="Describe the exercise you want to build from your sources — e.g. 'Create a medium exercise testing BFS shortest path using an adjacency list from Chapter 5 PDF'…"
                                class="flex-1 min-h-[260px] w-full p-5 rounded-2xl border border-outline bg-surface-subtle font-body text-[14.5px] leading-relaxed text-on-surface placeholder:text-on-surface-muted focus:bg-surface focus:border-on-surface focus:outline-none transition-colors resize-y"
                              ></textarea>
                            </div>
                          </div>

                          <!-- Grounding Status & Generate CTA -->
                          <div class="pt-4 border-t border-outline flex flex-wrap items-center justify-between gap-sm">
                            <span class="inline-flex items-center gap-1.5 font-code text-[11px] text-on-surface-muted">
                              <svg class="w-3.5 h-3.5 text-emerald-500 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
                              </svg>
                              @if (selectedSources().length > 0) {
                                <span>Grounded in {{ selectedSources().length }} source{{ selectedSources().length === 1 ? '' : 's' }} · Live preview before accepting.</span>
                              } @else {
                                <span>Live preview &amp; Docker verification — accept only when it matches what you want.</span>
                              }
                            </span>
                            <button
                              type="button"
                              (click)="generateWithAi()"
                              [disabled]="generatingAi || extractingSources"
                              class="ca-action-btn-primary !h-11 !px-6 !text-[13.5px]"
                            >
                              <svg class="w-3.5 h-3.5 shrink-0" [ngClass]="generatingAi ? 'animate-spin' : ''" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                                @if (generatingAi) {
                                  <path d="M21 12a9 9 0 1 1-6.219-8.56"/>
                                } @else {
                                  <path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z"/>
                                }
                              </svg>
                              <span>{{ generatingAi ? 'Drafting & verifying in Docker…' : 'Generate & preview draft' }}</span>
                            </button>
                          </div>
                        </div>
                      } @else {
                        @if (activeDraft(); as draft) {
                        <!-- LIVE INTERACTIVE DRAFT PREVIEW & CONVERSATIONAL REFINEMENT -->
                        <div class="flex-1 flex flex-col gap-4 min-h-0 ca-mode-stage">
                          <!-- Top Bar: Version History Switcher + Accept CTA -->
                          <div class="flex flex-wrap items-center justify-between gap-3">
                            <div class="flex flex-wrap items-center gap-2">
                              <button
                                type="button"
                                (click)="studioView = 'prompt'"
                                class="ca-action-btn !h-9 !px-3.5 !text-[12px]"
                              >
                                <span aria-hidden="true">←</span>
                                <span>Edit prompt</span>
                              </button>

                              <div class="inline-flex items-center gap-1 p-1 rounded-full border border-outline bg-surface-subtle">
                                @for (entry of draftHistory; track entry.version; let idx = $index) {
                                  <button
                                    type="button"
                                    (click)="selectDraftVersion(idx)"
                                    [ngClass]="idx === activeDraftIndex ? 'bg-on-surface text-surface font-semibold shadow-sm' : 'text-on-surface-muted hover:text-on-surface'"
                                    class="h-7 px-3 rounded-full font-code text-[11px] transition-all duration-200 active:scale-95 tabular-nums"
                                    [attr.title]="entry.draft.title"
                                  >
                                    v{{ entry.version }}
                                  </button>
                                }
                              </div>
                            </div>

                            <button
                              type="button"
                              (click)="acceptActiveDraft()"
                              [disabled]="generatingAi"
                              class="ca-action-btn-primary !h-10 !px-5 !text-[13px]"
                            >
                              <svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                                <polyline points="20 6 9 17 4 12"/>
                              </svg>
                              <span>Accept &amp; open in editor</span>
                              <span aria-hidden="true">↗</span>
                            </button>
                          </div>

                          <!-- Draft Identity Header + Preview Tabs -->
                          <div class="rounded-2xl border border-outline bg-surface-subtle p-5 flex flex-col gap-4 flex-1 min-h-0">
                            <div class="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-outline">
                              <div class="flex flex-col gap-1.5 min-w-0">
                                <div class="flex flex-wrap items-center gap-2">
                                  <span class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border border-outline bg-surface font-code text-[11px] text-on-surface">
                                    <span class="w-1.5 h-1.5 rounded-full" [ngClass]="difficultyDotClass(draft.difficulty)" aria-hidden="true"></span>
                                    <span>{{ draft.difficulty }}</span>
                                  </span>
                                  <span class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border border-emerald-500/35 bg-emerald-500/10 font-code text-[11px] text-emerald-500">
                                    <svg class="w-3 h-3 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true">
                                      <polyline points="20 6 9 17 4 12"/>
                                    </svg>
                                    <span>{{ draft.testCases.length }} tests verified by Docker</span>
                                  </span>
                                  <span class="font-code text-[11px] text-on-surface-muted tabular-nums">
                                    {{ draft.timeLimitMs }} ms · {{ draft.memoryLimitMb }} MB
                                  </span>
                                </div>

                                <h3 class="font-title text-[22px] sm:text-[25px] font-semibold tracking-[-0.025em] text-on-surface leading-snug">
                                  {{ draft.title }}
                                </h3>

                                <div class="flex flex-wrap items-center gap-1.5">
                                  @for (tag of draft.tags; track tag) {
                                    <span class="inline-flex items-center px-2 py-0.5 rounded-full border border-outline bg-surface font-code text-[10.5px] text-on-surface-muted">
                                      #{{ tag }}
                                    </span>
                                  }
                                  @if (activeDraftEntry(); as entry) {
                                    @if (entry.version > 1 && entry.note) {
                                      <span class="inline-flex items-center px-2.5 py-0.5 rounded-full border border-outline-strong bg-surface font-body text-[11.5px] text-on-surface-muted">
                                        Refined: {{ entry.note }}
                                      </span>
                                    }
                                  }
                                </div>
                              </div>

                              <!-- Smooth GPU Sliding 4-Tab Preview Switcher -->
                              <div role="tablist" aria-label="Draft preview sections" class="relative grid grid-cols-4 h-10 w-full sm:w-[440px] rounded-xl border border-outline bg-surface p-1 select-none shrink-0">
                                <span
                                  aria-hidden="true"
                                  class="ca-seg-thumb pointer-events-none absolute top-1 bottom-1 left-1 w-[calc((100%-8px)/4)] rounded-lg border border-outline-strong bg-surface-subtle shadow-sm"
                                  [style.transform]="'translateX(' + (previewTabIndex() * 100) + '%)'"
                                ></span>
                                <button
                                  type="button"
                                  role="tab"
                                  [attr.aria-selected]="previewTab === 'statement'"
                                  (click)="previewTab = 'statement'"
                                  [ngClass]="previewTab === 'statement' ? 'text-on-surface font-semibold' : 'text-on-surface-muted hover:text-on-surface'"
                                  class="relative z-10 font-code text-[11.5px] transition-colors"
                                >
                                  Statement
                                </button>
                                <button
                                  type="button"
                                  role="tab"
                                  [attr.aria-selected]="previewTab === 'starter'"
                                  (click)="previewTab = 'starter'"
                                  [ngClass]="previewTab === 'starter' ? 'text-on-surface font-semibold' : 'text-on-surface-muted hover:text-on-surface'"
                                  class="relative z-10 font-code text-[11.5px] transition-colors"
                                >
                                  Starter
                                </button>
                                <button
                                  type="button"
                                  role="tab"
                                  [attr.aria-selected]="previewTab === 'reference'"
                                  (click)="previewTab = 'reference'"
                                  [ngClass]="previewTab === 'reference' ? 'text-on-surface font-semibold' : 'text-on-surface-muted hover:text-on-surface'"
                                  class="relative z-10 font-code text-[11.5px] transition-colors"
                                >
                                  Solution
                                </button>
                                <button
                                  type="button"
                                  role="tab"
                                  [attr.aria-selected]="previewTab === 'tests'"
                                  (click)="previewTab = 'tests'"
                                  [ngClass]="previewTab === 'tests' ? 'text-on-surface font-semibold' : 'text-on-surface-muted hover:text-on-surface'"
                                  class="relative z-10 font-code text-[11.5px] transition-colors tabular-nums"
                                >
                                  Tests ({{ draft.testCases.length }})
                                </button>
                              </div>
                            </div>

                            <!-- Preview Content Area -->
                            <div class="relative flex-1 min-h-[260px] max-h-[46vh] overflow-y-auto pr-1">
                              @if (generatingAi) {
                                <div
                                  style="background: color-mix(in srgb, var(--color-surface) 88%, transparent)"
                                  class="absolute inset-0 z-20 rounded-xl backdrop-blur-sm flex flex-col items-center justify-center gap-3 ca-animate-scale"
                                >
                                  <svg class="w-6 h-6 animate-spin text-on-surface" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                                    <path d="M21 12a9 9 0 1 1-6.219-8.56"/>
                                  </svg>
                                  <p class="font-title text-[15px] font-semibold text-on-surface">
                                    Generating v{{ draftHistory.length + 1 }} &amp; verifying outputs in Docker…
                                  </p>
                                  <p class="font-code text-[11.5px] text-on-surface-muted">
                                    Compiling Java 21 reference solution and running all test cases
                                  </p>
                                </div>
                              }

                              @if (previewTab === 'statement') {
                                <div class="rounded-xl border border-outline bg-surface p-5 font-body text-[14.5px] leading-relaxed text-on-surface whitespace-pre-line">
                                  {{ draft.statement }}
                                </div>
                              } @else if (previewTab === 'starter') {
                                <div class="rounded-xl border border-outline bg-surface overflow-hidden">
                                  <div class="px-4 py-2 border-b border-outline bg-surface-subtle flex items-center justify-between">
                                    <span class="font-code text-[11px] text-on-surface-muted">Main.java · Student starter template</span>
                                    <span class="font-code text-[10.5px] text-on-surface-muted">Java 21</span>
                                  </div>
                                  <pre class="p-4 font-code text-[13px] leading-relaxed text-on-surface overflow-x-auto whitespace-pre">{{ draft.starterCode }}</pre>
                                </div>
                              } @else if (previewTab === 'reference') {
                                <div class="rounded-xl border border-outline bg-surface overflow-hidden">
                                  <div class="px-4 py-2 border-b border-outline bg-surface-subtle flex items-center justify-between">
                                    <span class="font-code text-[11px] text-on-surface-muted">Main.java · Reference solution</span>
                                    <span class="font-code text-[10.5px] text-emerald-500">Compiled &amp; verified in Docker</span>
                                  </div>
                                  <pre class="p-4 font-code text-[13px] leading-relaxed text-on-surface overflow-x-auto whitespace-pre">{{ draft.referenceSolution }}</pre>
                                </div>
                              } @else {
                                <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
                                  @for (tc of draft.testCases; track $index) {
                                    <div class="rounded-xl border border-outline bg-surface p-3.5 flex flex-col gap-2.5">
                                      <div class="flex items-center justify-between gap-2">
                                        <span class="font-code text-[11px] font-semibold text-on-surface tabular-nums">
                                          Test #{{ $index + 1 < 10 ? '0' + ($index + 1) : $index + 1 }}
                                        </span>
                                        <span
                                          class="inline-flex items-center px-2 py-0.5 rounded-full border font-code text-[10px]"
                                          [ngClass]="tc.visible ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-500' : 'border-outline bg-surface-subtle text-on-surface-muted'"
                                        >
                                          {{ tc.visible ? 'Visible sample' : 'Hidden test' }}
                                        </span>
                                      </div>
                                      <div class="grid grid-cols-2 gap-2">
                                        <div class="flex flex-col gap-1 min-w-0">
                                          <span class="font-code text-[10px] uppercase tracking-[0.08em] text-on-surface-muted">Input</span>
                                          <pre class="p-2.5 rounded-lg border border-outline bg-surface-subtle font-code text-[12px] text-on-surface overflow-x-auto whitespace-pre-wrap break-words">{{ tc.input }}</pre>
                                        </div>
                                        <div class="flex flex-col gap-1 min-w-0">
                                          <span class="font-code text-[10px] uppercase tracking-[0.08em] text-emerald-500">Expected (Docker)</span>
                                          <pre class="p-2.5 rounded-lg border border-outline bg-surface-subtle font-code text-[12px] text-on-surface overflow-x-auto whitespace-pre-wrap break-words">{{ tc.expectedOutput }}</pre>
                                        </div>
                                      </div>
                                    </div>
                                  }
                                </div>
                              }
                            </div>
                          </div>

                          <!-- Conversational Refinement & Rejection Bar -->
                          <div class="rounded-2xl border border-outline-strong bg-surface p-4 flex flex-col gap-3">
                            <div class="flex flex-wrap items-center justify-between gap-2">
                              <span class="font-label text-[13px] font-medium text-on-surface">
                                Not quite right? Clarify what you want or ask for a different exercise
                              </span>
                              <div class="flex flex-wrap items-center gap-1.5">
                                @for (chip of quickRefinements; track chip.label) {
                                  <button
                                    type="button"
                                    (click)="refineActiveDraft(chip.prompt, chip.label)"
                                    [disabled]="generatingAi"
                                    class="px-2.5 py-1 rounded-full border border-outline bg-surface-subtle hover:border-on-surface hover:text-on-surface text-on-surface-muted font-code text-[11px] transition-all active:scale-95 disabled:opacity-50"
                                  >
                                    {{ chip.label }}
                                  </button>
                                }
                              </div>
                            </div>

                            <div class="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                              <input
                                type="text"
                                [(ngModel)]="refinementInput"
                                (keydown.enter)="refineActiveDraft(); $event.preventDefault()"
                                [disabled]="generatingAi"
                                placeholder="Ex: Non c'est pas ça, fais un exercice plus simple sur les piles en français…"
                                class="flex-1 h-11 px-4 rounded-xl border border-outline bg-surface-subtle font-body text-[14px] text-on-surface placeholder:text-on-surface-muted focus:bg-surface focus:border-on-surface focus:outline-none transition-colors"
                              />
                              <div class="flex items-center gap-2 shrink-0">
                                <button
                                  type="button"
                                  (click)="rejectAndRegenerate()"
                                  [disabled]="generatingAi"
                                  class="ca-action-btn-danger !h-11 !px-4 !text-[12.5px]"
                                  title="Reject this draft and generate a completely different exercise"
                                >
                                  <svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                                    <polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/>
                                  </svg>
                                  <span>Non, autre exo</span>
                                </button>
                                <button
                                  type="button"
                                  (click)="refineActiveDraft()"
                                  [disabled]="generatingAi || !refinementInput.trim()"
                                  class="ca-action-btn-primary !h-11 !px-5 !text-[12.5px] disabled:opacity-45"
                                >
                                  <span>Clarifier &amp; régénérer</span>
                                  <span aria-hidden="true">↻</span>
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>
                        }
                      }
                    </div>
                  </div>
              </section>
              }

              <!-- STAGE 2: Manual Authoring Workspace (5 Studio Cards) -->
              @if (authoringMode === 'manual') {
              <div class="ca-mode-stage flex flex-col gap-xl">
              <!-- 01 · General Details -->
              <section caSpotlight aria-labelledby="section-general" class="ca-card ca-spotlight p-xl flex flex-col gap-lg">
                <div class="pb-md border-b border-outline flex items-center justify-between gap-sm">
                  <div class="flex flex-col gap-0.5">
                    <span class="font-code text-[10.5px] uppercase tracking-[0.14em] text-on-surface-muted">{{ i18n.pick('01 · Général', '01 · General') }}</span>
                    <h2 id="section-general" class="font-title text-[18px] font-semibold tracking-[-0.02em] text-on-surface">
                      {{ i18n.pick('Identité & limites d’exécution', 'Identity & runtime limits') }}
                    </h2>
                  </div>
                  <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-outline bg-surface-subtle font-code text-[11px] text-on-surface-muted tabular-nums">
                    <span class="w-1.5 h-1.5 rounded-full" [ngClass]="difficultyDotClass(difficulty)" aria-hidden="true"></span>
                    <span>{{ difficulty === 'EASY' ? '1 pt' : difficulty === 'MEDIUM' ? '2 pts' : '3 pts' }}</span>
                  </span>
                </div>

                <!-- Title -->
                <div class="flex flex-col gap-1.5">
                  <label for="prob-title" class="font-label text-[13.5px] font-medium text-on-surface">
                    {{ i18n.pick('Titre de l’exercice', 'Problem title') }} <span aria-hidden="true" class="text-on-surface-muted">*</span>
                  </label>
                  <input
                    id="prob-title"
                    name="title"
                    type="text"
                    required
                    minlength="3"
                    [(ngModel)]="title"
                    [placeholder]="i18n.pick('ex. Transposée de matrice ou Parenthèses équilibrées', 'e.g. Matrix Transpose or Balanced Parentheses')"
                    class="w-full h-11 px-3.5 rounded-md border border-outline bg-surface-subtle font-body text-[14.5px] text-on-surface placeholder:text-on-surface-muted focus:bg-surface focus:border-on-surface focus:outline-none transition-colors"
                  />
                </div>

                <!-- Difficulty Segmented Picker (Smooth GPU Sliding Indicator) -->
                <div class="flex flex-col gap-1.5">
                  <span class="font-label text-[13.5px] font-medium text-on-surface">{{ i18n.pick('Niveau de difficulté', 'Difficulty tier') }}</span>
                  <div role="radiogroup" aria-label="Problem difficulty" class="relative grid grid-cols-3 h-11 max-w-md rounded-lg border border-outline bg-surface-subtle p-1 select-none">
                    <span
                      aria-hidden="true"
                      class="ca-seg-thumb pointer-events-none absolute top-1 bottom-1 left-1 w-[calc((100%-8px)/3)] rounded-md border border-outline-strong bg-surface shadow-sm"
                      [style.transform]="'translateX(' + (difficultyIndex(difficulty) * 100) + '%)'"
                    ></span>
                    <button
                      type="button"
                      role="radio"
                      [attr.aria-checked]="difficulty === 'EASY'"
                      (click)="difficulty = 'EASY'"
                      [ngClass]="difficulty === 'EASY' ? 'text-on-surface font-semibold' : 'text-on-surface-muted hover:text-on-surface'"
                      class="relative z-10 px-3 flex items-center justify-between transition-colors duration-200"
                    >
                      <span class="inline-flex items-center gap-2 font-label text-[13px]">
                        <span class="w-2 h-2 rounded-full bg-emerald-500 transition-transform duration-200" [ngClass]="difficulty === 'EASY' ? 'scale-125' : 'opacity-65'" aria-hidden="true"></span>
                        {{ i18n.pick('Facile', 'Easy') }}
                      </span>
                      <span class="font-code text-[10.5px] opacity-70">1pt</span>
                    </button>
                    <button
                      type="button"
                      role="radio"
                      [attr.aria-checked]="difficulty === 'MEDIUM'"
                      (click)="difficulty = 'MEDIUM'"
                      [ngClass]="difficulty === 'MEDIUM' ? 'text-on-surface font-semibold' : 'text-on-surface-muted hover:text-on-surface'"
                      class="relative z-10 px-3 flex items-center justify-between transition-colors duration-200"
                    >
                      <span class="inline-flex items-center gap-2 font-label text-[13px]">
                        <span class="w-2 h-2 rounded-full bg-amber-500 transition-transform duration-200" [ngClass]="difficulty === 'MEDIUM' ? 'scale-125' : 'opacity-65'" aria-hidden="true"></span>
                        {{ i18n.pick('Moyen', 'Medium') }}
                      </span>
                      <span class="font-code text-[10.5px] opacity-70">2pts</span>
                    </button>
                    <button
                      type="button"
                      role="radio"
                      [attr.aria-checked]="difficulty === 'HARD'"
                      (click)="difficulty = 'HARD'"
                      [ngClass]="difficulty === 'HARD' ? 'text-on-surface font-semibold' : 'text-on-surface-muted hover:text-on-surface'"
                      class="relative z-10 px-3 flex items-center justify-between transition-colors duration-200"
                    >
                      <span class="inline-flex items-center gap-2 font-label text-[13px]">
                        <span class="w-2 h-2 rounded-full bg-rose-500 transition-transform duration-200" [ngClass]="difficulty === 'HARD' ? 'scale-125' : 'opacity-65'" aria-hidden="true"></span>
                        {{ i18n.pick('Difficile', 'Hard') }}
                      </span>
                      <span class="font-code text-[10.5px] opacity-70">3pts</span>
                    </button>
                  </div>
                </div>

                <!-- Tags + Runtime Limits -->
                <div class="grid grid-cols-1 md:grid-cols-12 gap-md">
                  <div class="md:col-span-6 flex flex-col gap-1.5">
                    <label for="prob-tags" class="font-label text-[13px] font-medium text-on-surface">
                      {{ i18n.pick('Chapitre & tags de thème', 'Chapter & topic tags') }}
                    </label>
                    <input
                      id="prob-tags"
                      name="tagsInput"
                      type="text"
                      [(ngModel)]="tagsInput"
                      placeholder="Chapitre 2 : Arrays, Math"
                      class="w-full h-11 px-3.5 rounded-md border border-outline bg-surface-subtle font-body text-[13.5px] text-on-surface placeholder:text-on-surface-muted focus:bg-surface focus:border-on-surface focus:outline-none transition-colors"
                    />
                    @if (parsedTags().length > 0) {
                      <div class="flex flex-wrap gap-1.5 pt-1">
                        @for (tag of parsedTags(); track tag) {
                          <span class="inline-flex items-center px-2 py-0.5 rounded-full border border-outline bg-surface-subtle font-code text-[10.5px] text-on-surface-muted">
                            #{{ tag }}
                          </span>
                        }
                      </div>
                    }
                  </div>

                  <div class="md:col-span-3 flex flex-col gap-1.5">
                    <label for="prob-time" class="font-label text-[13px] font-medium text-on-surface">
                      {{ i18n.pick('Limite de temps', 'Time limit') }}
                    </label>
                    <div class="relative flex items-center">
                      <input
                        id="prob-time"
                        name="timeLimitMs"
                        type="number"
                        [(ngModel)]="timeLimitMs"
                        min="250"
                        max="15000"
                        class="w-full h-11 pl-3.5 pr-12 rounded-md border border-outline bg-surface-subtle font-code text-[13.5px] text-on-surface focus:bg-surface focus:border-on-surface focus:outline-none transition-colors tabular-nums"
                      />
                      <span class="pointer-events-none absolute right-3 font-code text-[11px] text-on-surface-muted">ms</span>
                    </div>
                  </div>

                  <div class="md:col-span-3 flex flex-col gap-1.5">
                    <label for="prob-mem" class="font-label text-[13px] font-medium text-on-surface">
                      {{ i18n.pick('Limite mémoire', 'Memory limit') }}
                    </label>
                    <div class="relative flex items-center">
                      <input
                        id="prob-mem"
                        name="memoryLimitMb"
                        type="number"
                        [(ngModel)]="memoryLimitMb"
                        min="32"
                        max="256"
                        class="w-full h-11 pl-3.5 pr-12 rounded-md border border-outline bg-surface-subtle font-code text-[13.5px] text-on-surface focus:bg-surface focus:border-on-surface focus:outline-none transition-colors tabular-nums"
                      />
                      <span class="pointer-events-none absolute right-3 font-code text-[11px] text-on-surface-muted">MB</span>
                    </div>
                  </div>
                </div>
              </section>

              <!-- 02 · Academic Integrity & Proctoring -->
              <section caSpotlight aria-labelledby="section-integrity" class="ca-card ca-spotlight p-xl flex flex-col gap-lg">
                <div class="pb-md border-b border-outline flex items-center justify-between gap-sm">
                  <div class="flex flex-col gap-0.5">
                    <span class="font-code text-[10.5px] uppercase tracking-[0.14em] text-on-surface-muted">{{ i18n.pick('02 · Intégrité & Surveillance', '02 · Integrity & Proctoring') }}</span>
                    <h2 id="section-integrity" class="font-title text-[18px] font-semibold tracking-[-0.02em] text-on-surface">
                      {{ i18n.pick('Suivi d’onglet & mode TP surveillé', 'Tab focus & supervised lab rules') }}
                    </h2>
                  </div>
                  <span
                    class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border font-code text-[10.5px]"
                    [ngClass]="strictLockMode ? 'border-amber-500/40 bg-amber-500/10 text-amber-500' : 'border-outline bg-surface-subtle text-on-surface-muted'"
                  >
                    <svg class="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                      <rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>
                    </svg>
                    <span>{{ strictLockMode ? i18n.pick('Verrouillage strict ACTIF', 'Supervised Lock ON') : i18n.pick('Signalement standard', 'Standard Flagging') }}</span>
                  </span>
                </div>

                <div class="grid grid-cols-1 md:grid-cols-2 gap-lg items-stretch">
                  <!-- Threshold Input -->
                  <div class="rounded-lg border border-outline bg-surface-subtle p-lg flex flex-col justify-between gap-3">
                    <div class="flex flex-col gap-1">
                      <label for="prob-focus-threshold" class="font-label text-[13.5px] font-medium text-on-surface">
                        {{ i18n.pick('Seuil de sortie d’onglet', 'Focus flag threshold') }}
                      </label>
                      <p class="font-body text-[12.5px] text-on-surface-muted leading-relaxed">
                        {{ i18n.pick('Signale une tentative pour vérification si l’étudiant quitte l’onglet plus longtemps que cette durée.', 'Flag a student attempt for teacher review if they leave the exercise tab longer than this duration.') }}
                      </p>
                    </div>
                    <div class="relative flex items-center">
                      <input
                        id="prob-focus-threshold"
                        name="focusThresholdSeconds"
                        type="number"
                        [(ngModel)]="focusThresholdSeconds"
                        min="10"
                        max="3600"
                        class="w-full h-10 pl-3.5 pr-20 rounded-md border border-outline bg-surface font-code text-[13.5px] text-on-surface focus:border-on-surface focus:outline-none transition-colors tabular-nums"
                      />
                      <span class="pointer-events-none absolute right-3 font-code text-[11px] text-on-surface-muted">{{ i18n.pick('secondes', 'seconds') }}</span>
                    </div>
                  </div>

                  <!-- Accessible Toggle Switch for Strict Lock Mode -->
                  <div class="rounded-lg border border-outline bg-surface-subtle p-lg flex flex-col justify-between gap-4">
                    <div class="flex items-start justify-between gap-md">
                      <div class="flex flex-col gap-1">
                        <span id="strict-lock-label" class="font-label text-[13.5px] font-medium text-on-surface">
                          {{ i18n.pick('Mode verrouillage strict (TP surveillé)', 'Strict lock mode (supervised lab)') }}
                        </span>
                        <p class="font-body text-[12.5px] text-on-surface-muted leading-relaxed">
                          {{ i18n.pick('Verrouille automatiquement les soumissions dès que l’étudiant quitte l’onglet pendant un examen.', 'Automatically locks student submissions once they switch away from the exercise tab during an exam.') }}
                        </p>
                      </div>

                      <button
                        type="button"
                        role="switch"
                        aria-labelledby="strict-lock-label"
                        [attr.aria-checked]="strictLockMode"
                        (click)="strictLockMode = !strictLockMode"
                        [ngClass]="strictLockMode ? 'bg-on-surface' : 'bg-surface border border-outline-strong'"
                        class="relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors duration-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-on-surface"
                      >
                        <span
                          [ngClass]="strictLockMode ? 'translate-x-5 bg-surface' : 'translate-x-1 bg-on-surface-muted'"
                          class="pointer-events-none inline-block h-4 w-4 rounded-full transition-transform duration-200"
                        ></span>
                      </button>
                    </div>

                    <span class="font-code text-[11px] text-on-surface-muted">
                      {{ strictLockMode ? i18n.pick('Actif · Changer d’onglet verrouille le bouton Soumettre.', 'Active · Switching tabs locks the Submit button.') : i18n.pick('Désactivé · Les sorties d’onglet sont journalisées discrètement.', 'Disabled · Tab leaves are logged silently for review.') }}
                    </span>
                  </div>
                </div>
              </section>

              <!-- 03 · Problem Statement -->
              <section caSpotlight aria-labelledby="section-statement" class="ca-card ca-spotlight p-xl flex flex-col gap-lg">
                <div class="pb-md border-b border-outline flex flex-wrap items-center justify-between gap-sm">
                  <div class="flex flex-col gap-0.5">
                    <span class="font-code text-[10.5px] uppercase tracking-[0.14em] text-on-surface-muted">{{ i18n.pick('03 · Énoncé', '03 · Statement') }}</span>
                    <h2 id="section-statement" class="font-title text-[18px] font-semibold tracking-[-0.02em] text-on-surface">
                      {{ i18n.pick('Description de l’exercice (Markdown)', 'Markdown problem description') }}
                    </h2>
                  </div>

                  <div role="tablist" aria-label="Statement view mode" class="inline-flex rounded-md border border-outline bg-surface-subtle p-1 gap-1">
                    <button
                      type="button"
                      role="tab"
                      [attr.aria-selected]="statementMode === 'write'"
                      (click)="statementMode = 'write'"
                      [ngClass]="statementMode === 'write' ? 'bg-surface text-on-surface shadow-sm border border-outline' : 'text-on-surface-muted hover:text-on-surface'"
                      class="px-3 py-1 rounded font-code text-[11.5px] font-medium transition-all"
                    >
                      {{ i18n.pick('Écrire', 'Write') }}
                    </button>
                    <button
                      type="button"
                      role="tab"
                      [attr.aria-selected]="statementMode === 'preview'"
                      (click)="statementMode = 'preview'"
                      [ngClass]="statementMode === 'preview' ? 'bg-surface text-on-surface shadow-sm border border-outline' : 'text-on-surface-muted hover:text-on-surface'"
                      class="px-3 py-1 rounded font-code text-[11.5px] font-medium transition-all"
                    >
                      {{ i18n.pick('Aperçu', 'Preview') }}
                    </button>
                  </div>
                </div>

                <!-- Quick Markdown Snippets -->
                @if (statementMode === 'write') {
                  <div class="flex flex-wrap items-center justify-between gap-2 -mt-2">
                    <div class="flex flex-wrap items-center gap-1.5">
                      <span class="font-code text-[10.5px] uppercase tracking-[0.1em] text-on-surface-muted mr-1">{{ i18n.pick('Insérer :', 'Insert:') }}</span>
                      <button type="button" (click)="insertStatementSection('input')" class="px-2.5 py-1 rounded-md border border-outline bg-surface-subtle hover:border-outline-strong text-on-surface-muted hover:text-on-surface font-code text-[11px] transition-colors">
                        {{ i18n.pick('+ Format d’entrée', '+ Input Format') }}
                      </button>
                      <button type="button" (click)="insertStatementSection('output')" class="px-2.5 py-1 rounded-md border border-outline bg-surface-subtle hover:border-outline-strong text-on-surface-muted hover:text-on-surface font-code text-[11px] transition-colors">
                        {{ i18n.pick('+ Format de sortie', '+ Output Format') }}
                      </button>
                      <button type="button" (click)="insertStatementSection('constraints')" class="px-2.5 py-1 rounded-md border border-outline bg-surface-subtle hover:border-outline-strong text-on-surface-muted hover:text-on-surface font-code text-[11px] transition-colors">
                        {{ i18n.pick('+ Contraintes', '+ Constraints') }}
                      </button>
                    </div>
                    <span class="font-code text-[11px] text-on-surface-muted tabular-nums">
                      {{ statement.length }} chars
                    </span>
                  </div>
                }

                <div class="rounded-lg border border-outline bg-surface-subtle overflow-hidden">
                  @if (statementMode === 'write') {
                    <textarea
                      id="prob-statement"
                      name="statement"
                      [(ngModel)]="statement"
                      aria-label="Problem statement in Markdown"
                      rows="10"
                      placeholder="### Statement&#10;Describe the task clearly...&#10;&#10;### Input Format&#10;Describe stdin lines...&#10;&#10;### Output Format&#10;Describe expected stdout..."
                      class="w-full p-lg border-0 bg-transparent font-code text-[13px] leading-relaxed text-on-surface placeholder:text-on-surface-muted focus:ring-0 focus:outline-none resize-y min-h-[240px]"
                    ></textarea>
                  } @else {
                    <div class="p-lg font-body text-[14.5px] leading-relaxed text-on-surface whitespace-pre-line min-h-[240px]">
                      {{ statement || 'Nothing to preview yet. Switch to Write or generate a draft above.' }}
                    </div>
                  }
                </div>
              </section>

              <!-- 04 · Starter Code per Problem -->
              <section caSpotlight aria-labelledby="section-starter" class="ca-card ca-spotlight p-xl flex flex-col gap-md">
                <div class="pb-md border-b border-outline flex flex-wrap items-center justify-between gap-sm">
                  <div class="flex flex-col gap-0.5">
                    <span class="font-code text-[10.5px] uppercase tracking-[0.14em] text-on-surface-muted">{{ i18n.pick('04 · Code de départ', '04 · Starter Code') }}</span>
                    <h2 id="section-starter" class="font-title text-[18px] font-semibold tracking-[-0.02em] text-on-surface">
                      {{ i18n.pick('Modèle de l’éditeur étudiant', 'Student editor template') }} <span class="font-body text-[13px] font-normal text-on-surface-muted">{{ i18n.pick('(optionnel)', '(optional)') }}</span>
                    </h2>
                  </div>

                  <div class="flex items-center gap-2">
                    <button type="button" (click)="insertDefaultStarterCode()" class="ca-action-btn !h-8 !px-3 !text-[11.5px]">
                      {{ i18n.pick('Charger modèle Java 21', 'Load Java 21 template') }}
                    </button>
                    @if (starterCode.trim()) {
                      <button type="button" (click)="starterCode = ''" class="ca-action-btn-danger !h-8 !px-3 !text-[11.5px]">
                        {{ i18n.pick('Vider', 'Clear') }}
                      </button>
                    }
                  </div>
                </div>

                <p class="font-body text-[13px] text-on-surface-muted">
                  Pre-fills the student's code workspace with input-reading boilerplate so they can focus straight on the algorithm.
                </p>

                <div class="rounded-lg border border-outline bg-surface-subtle overflow-hidden">
                  <div class="px-md py-2 border-b border-outline bg-surface flex items-center justify-between">
                    <div class="flex items-center gap-2">
                      <span class="flex items-center gap-1.5" aria-hidden="true">
                        <span class="w-2.5 h-2.5 rounded-full bg-outline-strong"></span>
                        <span class="w-2.5 h-2.5 rounded-full bg-outline-strong"></span>
                        <span class="w-2.5 h-2.5 rounded-full bg-outline-strong"></span>
                      </span>
                      <span class="font-code text-[11px] text-on-surface-muted ml-1">Main.java · Java 21</span>
                    </div>
                    <span class="font-code text-[10.5px] text-on-surface-muted">
                      {{ starterCode.trim() ? 'Custom template active' : 'Default global template' }}
                    </span>
                  </div>
                  <textarea
                    id="prob-starter"
                    name="starterCode"
                    [(ngModel)]="starterCode"
                    aria-label="Optional Java starter code"
                    rows="7"
                    placeholder="import java.util.*;&#10;&#10;public class Main {&#10;    public static void main(String[] args) {&#10;        Scanner sc = new Scanner(System.in);&#10;        // Starter boilerplate for students...&#10;    }&#10;}"
                    class="w-full p-lg border-0 bg-transparent font-code text-[13px] leading-relaxed text-on-surface placeholder:text-on-surface-muted focus:ring-0 focus:outline-none resize-y"
                  ></textarea>
                </div>
              </section>

              <!-- 05 · Test Cases & Reliable Tooling -->
              <section caSpotlight aria-labelledby="section-tests" class="ca-card ca-spotlight p-xl flex flex-col gap-lg">
                <div class="pb-md border-b border-outline flex flex-wrap items-center justify-between gap-md">
                  <div class="flex flex-col gap-0.5">
                    <span class="font-code text-[10.5px] uppercase tracking-[0.14em] text-on-surface-muted">{{ i18n.pick('05 · Suite d’évaluation', '05 · Evaluation Suite') }}</span>
                    <div class="flex items-center gap-2.5">
                      <h2 id="section-tests" class="font-title text-[18px] font-semibold tracking-[-0.02em] text-on-surface">
                        {{ i18n.pick('Cas de test', 'Test cases') }}
                      </h2>
                      <span class="inline-flex items-center px-2 py-0.5 rounded-full border border-outline bg-surface-subtle font-code text-[11px] text-on-surface-muted tabular-nums">
                        {{ visibleCount() }} {{ i18n.pick('visible(s)', 'sample') }} · {{ hiddenCount() }} {{ i18n.pick('caché(s)', 'hidden') }}
                      </span>
                    </div>
                  </div>

                  <div class="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      (click)="showJsonImport = !showJsonImport; showRefSolution = false"
                      [attr.aria-expanded]="showJsonImport"
                      [ngClass]="showJsonImport ? '!border-on-surface !text-on-surface' : ''"
                      class="ca-action-btn !h-9 !px-3.5"
                    >
                      <svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/>
                      </svg>
                      <span>{{ i18n.pick('Importer JSON', 'Import JSON') }}</span>
                    </button>
                    <button
                      type="button"
                      (click)="showRefSolution = !showRefSolution; showJsonImport = false"
                      [attr.aria-expanded]="showRefSolution"
                      [ngClass]="showRefSolution ? '!border-on-surface !text-on-surface' : ''"
                      class="ca-action-btn !h-9 !px-3.5"
                    >
                      <svg class="w-3.5 h-3.5 shrink-0 text-emerald-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                        <polygon points="5 3 19 12 5 21 5 3"/>
                      </svg>
                      <span>{{ i18n.pick('Sorties Docker', 'Docker Outputs') }}</span>
                    </button>
                    <button
                      type="button"
                      (click)="addTestCaseRow()"
                      class="ca-action-btn-primary !h-9 !px-3.5"
                    >
                      <svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                        <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
                      </svg>
                      <span>{{ i18n.pick('Ajouter un test', 'Add test') }}</span>
                    </button>
                  </div>
                </div>

                <!-- Drawer A: Bulk JSON Test Case Import -->
                @if (showJsonImport) {
                  <div class="rounded-lg border border-outline-strong bg-surface-subtle p-lg flex flex-col gap-md ca-animate-scale">
                    <div class="flex flex-wrap items-center justify-between gap-sm">
                      <div class="flex flex-col gap-0.5">
                        <span class="font-title text-[14.5px] font-semibold text-on-surface">Bulk JSON import</span>
                        <span class="font-code text-[11px] text-on-surface-muted">
                          Format: [&#123; "input": "2 3", "expectedOutput": "5", "visible": true &#125;, ...]
                        </span>
                      </div>
                      <label class="ca-action-btn !h-8 !px-3 cursor-pointer">
                        <input type="file" accept=".json,application/json" (change)="onJsonFileSelected($event)" class="sr-only" />
                        <span>Upload .json file</span>
                      </label>
                    </div>
                    <textarea
                      [(ngModel)]="jsonImportText"
                      rows="5"
                      placeholder='[{"input": "2 3", "expectedOutput": "5", "visible": true}, {"input": "10 20", "expectedOutput": "30", "visible": false}]'
                      class="w-full p-md rounded-md border border-outline bg-surface font-code text-[12.5px] text-on-surface focus:border-on-surface focus:outline-none"
                    ></textarea>
                    @if (jsonImportError) {
                      <p role="alert" class="font-body text-[12.5px] text-on-verdict-wa-bg">{{ jsonImportError }}</p>
                    }
                    <div class="flex items-center justify-end gap-2">
                      <button type="button" (click)="showJsonImport = false" class="ca-action-btn !h-8">Cancel</button>
                      <button type="button" (click)="applyJsonImport(false)" class="ca-action-btn !h-8">Append</button>
                      <button type="button" (click)="applyJsonImport(true)" class="ca-action-btn-primary !h-8">Replace all tests</button>
                    </div>
                  </div>
                }

                <!-- Drawer B: Reference Solution -> Docker Judge Outputs -->
                @if (showRefSolution) {
                  <div class="rounded-lg border border-outline-strong bg-surface-subtle p-lg flex flex-col gap-md ca-animate-scale">
                    <div class="flex flex-wrap items-center justify-between gap-sm">
                      <div class="flex flex-col gap-0.5">
                        <span class="font-title text-[14.5px] font-semibold text-on-surface">Compute expected outputs via Docker Judge</span>
                        <span class="font-body text-[12.5px] text-on-surface-muted">
                          Fill your test inputs below, paste one verified solution here, and Docker computes every expected output automatically.
                        </span>
                      </div>
                      <div role="radiogroup" aria-label="Reference solution language" class="inline-flex rounded-md border border-outline bg-surface p-1 gap-1">
                        <button
                          type="button"
                          role="radio"
                          [attr.aria-checked]="refLanguage === 'java'"
                          (click)="refLanguage = 'java'"
                          [ngClass]="refLanguage === 'java' ? 'bg-surface-subtle text-on-surface border border-outline' : 'text-on-surface-muted hover:text-on-surface'"
                          class="px-2.5 py-1 rounded font-code text-[11px] transition-colors"
                        >
                          Java 21
                        </button>
                        <button
                          type="button"
                          role="radio"
                          [attr.aria-checked]="refLanguage === 'python'"
                          (click)="refLanguage = 'python'"
                          [ngClass]="refLanguage === 'python' ? 'bg-surface-subtle text-on-surface border border-outline' : 'text-on-surface-muted hover:text-on-surface'"
                          class="px-2.5 py-1 rounded font-code text-[11px] transition-colors"
                        >
                          Python 3
                        </button>
                      </div>
                    </div>
                    <textarea
                      [(ngModel)]="referenceSolution"
                      rows="8"
                      placeholder="Paste a working Java 21 (public class Main) or Python 3 solution..."
                      class="w-full p-md rounded-md border border-outline bg-surface font-code text-[12.5px] leading-relaxed text-on-surface focus:border-on-surface focus:outline-none"
                    ></textarea>
                    <div class="flex items-center justify-end gap-2">
                      <button type="button" (click)="showRefSolution = false" class="ca-action-btn !h-9">Close</button>
                      <button
                        type="button"
                        (click)="computeOutputsFromReference()"
                        [disabled]="computingOutputs"
                        class="ca-action-btn-primary !h-9 !px-4"
                      >
                        {{ computingOutputs ? 'Running in Docker…' : 'Run in Docker & fill outputs' }}
                      </button>
                    </div>
                  </div>
                }

                <!-- Test Case Cards -->
                <div class="flex flex-col gap-md">
                  @for (tc of testCases; track $index) {
                    <div class="rounded-lg border border-outline bg-surface-subtle p-lg flex flex-col gap-md transition-colors hover:border-outline-strong">
                      <div class="flex flex-wrap items-center justify-between gap-sm">
                        <div class="flex items-center gap-3">
                          <span class="inline-flex items-center justify-center h-6 px-2 rounded border border-outline bg-surface font-code text-[11px] font-medium text-on-surface tabular-nums">
                            #{{ $index + 1 < 10 ? '0' + ($index + 1) : $index + 1 }}
                          </span>

                          <!-- Accessible Visibility Switch Pill -->
                          <button
                            type="button"
                            role="switch"
                            [attr.aria-checked]="tc.visible"
                            (click)="tc.visible = !tc.visible"
                            [ngClass]="tc.visible
                              ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-500'
                              : 'border-outline bg-surface text-on-surface-muted hover:text-on-surface'"
                            class="inline-flex items-center gap-1.5 h-7 px-2.5 rounded-full border font-code text-[11px] transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-on-surface"
                          >
                            @if (tc.visible) {
                              <svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                                <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>
                              </svg>
                              <span>{{ i18n.pick('Exemple visible', 'Visible sample') }}</span>
                            } @else {
                              <svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                                <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/><line x1="1" y1="1" x2="23" y2="23"/>
                              </svg>
                              <span>{{ i18n.pick('Test caché', 'Hidden test') }}</span>
                            }
                          </button>
                        </div>

                        @if (testCases.length > 1) {
                          <button
                            type="button"
                            (click)="removeTestCaseRow($index)"
                            class="ca-action-btn-danger !h-7 !px-2.5 !text-[11px]"
                            [attr.aria-label]="i18n.pick('Supprimer le test ', 'Remove test case ') + ($index + 1)"
                          >
                            {{ i18n.pick('Supprimer', 'Remove') }}
                          </button>
                        }
                      </div>

                      <div class="grid grid-cols-1 md:grid-cols-2 gap-md">
                        <div class="flex flex-col gap-1.5">
                          <label [attr.for]="'tc-in-' + $index" class="font-code text-[11px] uppercase tracking-[0.08em] text-on-surface-muted">
                            {{ i18n.pick('Entrée (stdin)', 'Input (stdin)') }}
                          </label>
                          <textarea
                            [id]="'tc-in-' + $index"
                            [(ngModel)]="tc.input"
                            rows="3"
                            placeholder="stdin..."
                            class="w-full p-3 rounded-md border border-outline bg-surface font-code text-[12.5px] text-on-surface placeholder:text-on-surface-muted focus:border-on-surface focus:outline-none transition-colors resize-y"
                          ></textarea>
                        </div>
                        <div class="flex flex-col gap-1.5">
                          <label [attr.for]="'tc-out-' + $index" class="font-code text-[11px] uppercase tracking-[0.08em] text-on-surface-muted">
                            {{ i18n.pick('Sortie attendue (stdout)', 'Expected output (stdout)') }}
                          </label>
                          <textarea
                            [id]="'tc-out-' + $index"
                            [(ngModel)]="tc.expectedOutput"
                            rows="3"
                            placeholder="stdout..."
                            class="w-full p-3 rounded-md border border-outline bg-surface font-code text-[12.5px] text-on-surface placeholder:text-on-surface-muted focus:border-on-surface focus:outline-none transition-colors resize-y"
                          ></textarea>
                        </div>
                      </div>
                    </div>
                  }
                </div>
              </section>

              <!-- Elevated Studio Action Footer -->
              <div class="ca-card p-lg flex flex-wrap items-center justify-between gap-md">
                <div class="flex items-center gap-3">
                  @if (editId && !hasSubmissions) {
                    <button
                      type="button"
                      (click)="deleteDraft()"
                      [disabled]="saving"
                      class="ca-action-btn-danger !h-10 !px-4"
                    >
                      {{ i18n.pick('Supprimer le brouillon', 'Delete draft') }}
                    </button>
                  } @else {
                    <span class="font-code text-[11.5px] text-on-surface-muted tabular-nums">
                      {{ testCases.length }} {{ i18n.pick(testCases.length === 1 ? 'test' : 'tests', testCases.length === 1 ? 'test case' : 'test cases') }} · {{ timeLimitMs }} ms · {{ memoryLimitMb }} MB
                    </span>
                  }
                </div>

                <div class="flex flex-wrap items-center gap-sm">
                  <button
                    type="button"
                    (click)="saveProblem(false)"
                    [disabled]="saving"
                    class="ca-action-btn !h-10 !px-5"
                  >
                    {{ saving ? i18n.pick('Enregistrement…', 'Saving…') : i18n.pick('Enregistrer le brouillon', 'Save draft') }}
                  </button>

                  @if (!currentStatus || currentStatus === 'DRAFT' || currentStatus === 'CHANGES_REQUESTED' || currentStatus === 'RETIRED') {
                    <button
                      type="button"
                      (click)="saveProblem(true)"
                      [disabled]="saving"
                      class="ca-action-btn-primary !h-10 !px-5"
                    >
                      <span>{{ saving ? i18n.pick('Envoi en cours…', 'Submitting…') : i18n.pick('Enregistrer & soumettre pour validation', 'Save & submit for review') }}</span>
                      <span aria-hidden="true">↗</span>
                    </button>
                  }
                </div>
              </div>
              </div>
              }
            </div>

            <!-- Right Sticky Studio Sidebar: My Problems (shown only in Manual Editor so Chooser & AI Studio stay wide and airy) -->
            @if (authoringMode === 'manual') {
            <aside class="w-full lg:w-[310px] lg:shrink-0 lg:sticky lg:top-20 flex flex-col gap-lg ca-mode-stage">
              <div caSpotlight class="ca-card ca-spotlight p-lg flex flex-col gap-md">
                <div class="flex items-center justify-between gap-2 pb-sm border-b border-outline">
                  <div class="flex flex-col">
                    <span class="font-code text-[10px] uppercase tracking-[0.14em] text-on-surface-muted">{{ i18n.pick('Bibliothèque', 'Library') }}</span>
                    <h2 class="font-title text-[16px] font-semibold text-on-surface">
                      {{ i18n.pick('Mes exercices', 'My problems') }}
                    </h2>
                  </div>
                  @if (!myProblemsLoading && !myProblemsError) {
                    <span class="inline-flex items-center justify-center h-6 min-w-6 px-2 rounded-full border border-outline bg-surface-subtle font-code text-[11px] text-on-surface-muted tabular-nums">
                      {{ myProblems.length }}
                    </span>
                  }
                </div>

                @if (!myProblemsLoading && !myProblemsError && myProblems.length > 0) {
                  <search>
                    <label for="sidebar-prob-filter" class="sr-only">{{ i18n.pick('Filtrer vos exercices', 'Filter your problems') }}</label>
                    <input
                      id="sidebar-prob-filter"
                      type="search"
                      [(ngModel)]="sidebarQuery"
                      [placeholder]="i18n.pick('Filtrer vos exercices…', 'Filter your problems…')"
                      class="w-full h-9 px-3 rounded-md border border-outline bg-surface-subtle font-body text-[12.5px] text-on-surface placeholder:text-on-surface-muted focus:bg-surface focus:border-on-surface focus:outline-none transition-colors"
                    />
                  </search>
                }

                @if (myProblemsLoading) {
                  <div class="flex flex-col gap-2" aria-live="polite">
                    <div class="h-10 rounded ca-skeleton"></div>
                    <div class="h-10 rounded ca-skeleton"></div>
                    <div class="h-10 rounded ca-skeleton"></div>
                  </div>
                } @else if (myProblemsError) {
                  <p role="alert" class="font-body text-[13px] text-on-verdict-wa-bg">{{ myProblemsError }}</p>
                } @else if (filteredProblems().length === 0) {
                  <p class="py-md text-center font-body text-[13px] text-on-surface-muted">
                    {{ myProblems.length === 0 ? i18n.pick('Aucun exercice créé pour le moment.', 'No problems created yet.') : i18n.pick('Aucun exercice correspondant.', 'No matching problem.') }}
                  </p>
                } @else {
                  <div class="flex flex-col gap-1 max-h-[520px] overflow-y-auto pr-0.5">
                    @for (p of filteredProblems(); track p.id) {
                      <a
                        [routerLink]="['/creator/problems', p.id, 'edit']"
                        [ngClass]="editId === p.id
                          ? 'border-on-surface bg-surface-subtle text-on-surface font-medium'
                          : 'border-transparent hover:border-outline hover:bg-surface-subtle text-on-surface-muted hover:text-on-surface'"
                        class="px-2.5 py-2 rounded-md border flex items-center justify-between gap-2 transition-all"
                      >
                        <div class="flex items-center gap-2 min-w-0">
                          <span class="w-1.5 h-1.5 rounded-full shrink-0" [ngClass]="statusDotClass(p.status)" aria-hidden="true"></span>
                          <span class="truncate font-body text-[13px]">{{ p.title }}</span>
                        </div>
                        <span class="font-code text-[10px] uppercase tracking-[0.06em] opacity-75 shrink-0">
                          {{ shortStatusLabel(p.status) }}
                        </span>
                      </a>
                    }
                  </div>
                }
              </div>
            </aside>
            }
          </div>
        }
      </main>
    </div>
  `
})
export class ProblemFormComponent implements OnInit {
  private readonly api = inject(ApiService);
  readonly i18n = inject(I18nService);
  private readonly toast = inject(ToastService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private preserveFeedbackOnNextRouteChange = false;

  private dbChapterPresets: string[] = [];
  customTopicPresets: string[] = [];
  showAddPreset = false;
  showAllPresets = false;
  newPresetName = '';

  authoringMode: 'choose' | 'manual' | 'ai' = 'choose';

  myProblems: ProblemSummary[] = [];
  myProblemsLoading = true;
  myProblemsError = '';
  sidebarQuery = '';

  editId: number | null = null;
  problemLoading = false;
  problemLoadFailed = false;
  currentStatus: ProblemStatus | null = null;
  hasSubmissions = false;
  statementMode: 'write' | 'preview' = 'write';

  title = '';
  difficulty: Difficulty = 'EASY';
  timeLimitMs = 2000;
  memoryLimitMb = 256;
  tagsInput = '';
  statement = '';
  starterCode = '';
  focusThresholdSeconds = 60;
  strictLockMode = false;
  testCases: TestCaseDto[] = [
    { input: '', expectedOutput: '', visible: true },
    { input: '', expectedOutput: '', visible: false }
  ];

  // Course Sources Studio & Live Draft Preview state
  aiChapter = '';
  aiDifficulty: Difficulty = 'EASY';
  aiIdea = '';
  generatingAi = false;
  studioView: 'prompt' | 'preview' = 'prompt';
  previewTab: 'statement' | 'starter' | 'reference' | 'tests' = 'statement';
  draftHistory: DraftHistoryEntry[] = [];
  activeDraftIndex = -1;
  refinementInput = '';
  readonly quickRefinements = [
    { label: 'Plus simple', prompt: 'Rends cet exercice plus simple pour les étudiants débutants' },
    { label: 'Plus difficile', prompt: 'Rends cet exercice plus difficile et plus complet' },
    { label: 'En français', prompt: 'Traduis entièrement le titre et l\'énoncé en français' },
    { label: 'Piles (Stack)', prompt: 'Non, propose plutôt un exercice sur les piles (Stack)' },
    { label: 'Graphes (BFS)', prompt: 'Non, propose plutôt un exercice sur les graphes et BFS' }
  ];
  courseSources: AttachedCourseSource[] = [];
  isDraggingSource = false;
  extractingSources = false;
  sourceUploadError = '';
  showNoteEditor = false;
  draftNoteTitle = '';
  draftNoteContent = '';

  showJsonImport = false;
  jsonImportText = '';
  jsonImportError = '';

  showRefSolution = false;
  refLanguage: 'java' | 'python' = 'java';
  referenceSolution = '';
  computingOutputs = false;

  saving = false;
  successMessage = '';
  errorMessage = '';

  ngOnInit() {
    this.loadCustomPresets();
    this.loadDbChapterPresets();
    this.loadMyProblems();
    this.route.paramMap.subscribe((params) => {
      const idParam = params.get('id');
      if (this.preserveFeedbackOnNextRouteChange) {
        this.preserveFeedbackOnNextRouteChange = false;
      } else {
        this.successMessage = '';
        this.errorMessage = '';
      }
      if (idParam && !Number.isNaN(Number(idParam))) {
        this.editId = Number(idParam);
        this.authoringMode = 'manual';
        this.currentStatus = null;
        this.problemLoading = true;
        this.problemLoadFailed = false;
        this.loadProblemForEdit(this.editId);
      } else {
        this.authoringMode = 'choose';
        this.problemLoading = false;
        this.problemLoadFailed = false;
        this.resetForm();
      }
    });
  }

  switchAuthoringMode(mode: 'choose' | 'manual' | 'ai') {
    this.authoringMode = mode;
  }

  difficultyIndex(diff: Difficulty): number {
    switch (diff) {
      case 'EASY': return 0;
      case 'MEDIUM': return 1;
      case 'HARD': return 2;
    }
  }

  allTopicPresets(): string[] {
    const merged = new Set<string>([
      ...(this.dbChapterPresets.length > 0 ? this.dbChapterPresets : DEFAULT_CHAPTER_PRESETS),
      ...this.customTopicPresets
    ]);
    return Array.from(merged);
  }

  visibleTopicPresets(): string[] {
    const all = this.allTopicPresets();
    return this.showAllPresets ? all : all.slice(0, 3);
  }

  hiddenPresetCount(): number {
    return Math.max(0, this.allTopicPresets().length - 3);
  }

  isCustomPreset(name: string): boolean {
    return this.customTopicPresets.includes(name);
  }

  addCustomPreset() {
    const clean = this.newPresetName.trim();
    if (!clean) return;
    if (!this.allTopicPresets().some((p) => p.toLowerCase() === clean.toLowerCase())) {
      this.customTopicPresets = [...this.customTopicPresets, clean];
      this.saveCustomPresets();
    }
    this.aiChapter = clean;
    this.newPresetName = '';
    this.showAddPreset = false;
  }

  removeCustomPreset(name: string) {
    this.customTopicPresets = this.customTopicPresets.filter((p) => p !== name);
    this.saveCustomPresets();
  }

  private loadDbChapterPresets() {
    this.api.getTags().subscribe({
      next: (tags) => {
        const chapters = tags
          .map((t) => t.name.trim())
          .filter((name) => /^(?:chapitre|chapter)/i.test(name));
        if (chapters.length > 0) {
          this.dbChapterPresets = chapters;
        }
      },
      error: () => {
        // Fallback to default chapter presets silently
      }
    });
  }

  private loadCustomPresets() {
    try {
      const raw = localStorage.getItem(CUSTOM_PRESETS_STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        this.customTopicPresets = parsed.filter((x): x is string => typeof x === 'string' && x.trim().length > 0);
      }
    } catch {
      this.customTopicPresets = [];
    }
  }

  private saveCustomPresets() {
    try {
      localStorage.setItem(CUSTOM_PRESETS_STORAGE_KEY, JSON.stringify(this.customTopicPresets));
    } catch {
      // Ignore storage errors
    }
  }

  parsedTags(): string[] {
    return this.tagsInput
      .split(',')
      .map((t) => t.trim())
      .filter((t) => t.length > 0);
  }

  visibleCount(): number {
    return this.testCases.filter((tc) => tc.visible).length;
  }

  hiddenCount(): number {
    return this.testCases.length - this.visibleCount();
  }

  filteredProblems(): ProblemSummary[] {
    const q = this.sidebarQuery.trim().toLowerCase();
    if (!q) return this.myProblems;
    return this.myProblems.filter((p) => p.title.toLowerCase().includes(q));
  }

  insertStatementSection(kind: 'input' | 'output' | 'constraints') {
    const map: Record<'input' | 'output' | 'constraints', string> = {
      input: '\n### Input Format\nDescribe the input lines here.\n',
      output: '\n### Output Format\nDescribe the expected output here.\n',
      constraints: '\n### Constraints\n- `1 <= N <= 10^5`\n'
    };
    this.statement = (this.statement || '').trimEnd() + '\n' + map[kind];
  }

  insertDefaultStarterCode() {
    this.starterCode = JAVA_SCANNER_TEMPLATE;
  }

  loadMyProblems() {
    this.myProblemsLoading = true;
    this.myProblemsError = '';
    this.api.getCreatorProblems().subscribe({
      next: (list) => {
        this.myProblems = list;
        this.myProblemsLoading = false;
      },
      error: (err) => {
        this.myProblemsLoading = false;
        this.myProblemsError = err?.error?.message || 'Unable to load your problems.';
      }
    });
  }

  loadProblemForEdit(id: number) {
    this.problemLoading = true;
    this.problemLoadFailed = false;
    this.api.getCreatorProblem(id).subscribe({
      next: (detail: CreatorProblemDetail) => {
        this.title = detail.title;
        this.difficulty = detail.difficulty;
        this.timeLimitMs = detail.timeLimitMs;
        this.memoryLimitMb = detail.memoryLimitMb;
        this.tagsInput = detail.tags.join(', ');
        this.statement = detail.statement;
        this.starterCode = detail.starterCode ?? '';
        this.focusThresholdSeconds = detail.focusThresholdSeconds ?? 60;
        this.strictLockMode = detail.strictLockMode ?? false;
        this.currentStatus = detail.status;
        this.hasSubmissions = detail.hasSubmissions;
        this.testCases =
          detail.testCases.length > 0
            ? detail.testCases.map((tc) => ({ ...tc }))
            : [
                { input: '', expectedOutput: '', visible: true },
                { input: '', expectedOutput: '', visible: false }
              ];
        this.problemLoading = false;
      },
      error: (err) => {
        this.problemLoading = false;
        this.problemLoadFailed = true;
        this.errorMessage = err?.error?.message || 'Unable to load problem.';
      }
    });
  }

  resetForm() {
    this.editId = null;
    this.currentStatus = null;
    this.hasSubmissions = false;
    this.title = '';
    this.difficulty = 'EASY';
    this.timeLimitMs = 2000;
    this.memoryLimitMb = 256;
    this.tagsInput = '';
    this.statement = '';
    this.starterCode = '';
    this.focusThresholdSeconds = 60;
    this.strictLockMode = false;
    this.referenceSolution = '';
    this.draftHistory = [];
    this.activeDraftIndex = -1;
    this.studioView = 'prompt';
    this.previewTab = 'statement';
    this.refinementInput = '';
    this.testCases = [
      { input: '', expectedOutput: '', visible: true },
      { input: '', expectedOutput: '', visible: false }
    ];
  }

  addTestCaseRow() {
    this.testCases.push({ input: '', expectedOutput: '', visible: false });
  }

  removeTestCaseRow(idx: number) {
    this.testCases.splice(idx, 1);
  }

  onJsonFileSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      this.jsonImportText = typeof reader.result === 'string' ? reader.result : '';
      this.jsonImportError = '';
    };
    reader.readAsText(file);
    input.value = '';
  }

  applyJsonImport(replaceAll: boolean) {
    this.jsonImportError = '';
    try {
      const parsed = JSON.parse(this.jsonImportText);
      if (!Array.isArray(parsed) || parsed.length === 0) {
        this.jsonImportError = 'JSON must be a non-empty array of test cases.';
        return;
      }
      const imported: TestCaseDto[] = parsed.map((row: any) => ({
        input: String(row.input ?? ''),
        expectedOutput: String(row.expectedOutput ?? row.expected ?? ''),
        visible: Boolean(row.visible)
      }));
      this.testCases = replaceAll ? imported : [...this.testCases, ...imported];
      this.showJsonImport = false;
      this.jsonImportText = '';
      const msg = this.i18n.pick(
        `${imported.length} cas de test importé${imported.length > 1 ? 's' : ''} depuis JSON.`,
        `Imported ${imported.length} test case${imported.length === 1 ? '' : 's'} from JSON.`
      );
      this.successMessage = msg;
      this.toast.success(this.i18n.pick('Tests JSON importés', 'JSON tests imported'), msg);
    } catch {
      this.jsonImportError = this.i18n.pick(
        'Syntaxe JSON invalide. Format attendu : tableau de {"input", "expectedOutput", "visible"}.',
        'Invalid JSON syntax. Expecting an array of {"input", "expectedOutput", "visible"}.'
      );
      this.toast.error(this.i18n.pick('JSON invalide', 'Invalid JSON'), this.jsonImportError);
    }
  }

  computeOutputsFromReference() {
    this.errorMessage = '';
    this.successMessage = '';
    if (!this.referenceSolution.trim()) {
      this.errorMessage = this.i18n.pick('Collez d’abord une solution de référence.', 'Please paste a reference solution first.');
      this.toast.warning(this.i18n.pick('Solution manquante', 'Missing reference solution'), this.errorMessage);
      return;
    }
    if (this.testCases.length === 0) {
      this.errorMessage = this.i18n.pick('Ajoutez au moins un cas de test avant de calculer les sorties.', 'Add at least one test case input before computing outputs.');
      this.toast.warning(this.i18n.pick('Aucun test', 'No test cases'), this.errorMessage);
      return;
    }

    this.computingOutputs = true;
    this.api
      .computeExpectedOutputs({
        languageCode: this.refLanguage,
        referenceSolution: this.referenceSolution,
        inputs: this.testCases.map((tc) => tc.input ?? ''),
        timeLimitMs: this.timeLimitMs,
        memoryLimitMb: this.memoryLimitMb
      })
      .subscribe({
        next: (res) => {
          res.outputs.forEach((out, idx) => {
            if (this.testCases[idx]) {
              this.testCases[idx].expectedOutput = out;
            }
          });
          this.computingOutputs = false;
          this.showRefSolution = false;
          const msg = this.i18n.pick(
            `${res.outputs.length} sorties attendues calculées et vérifiées via Docker Judge (${res.runtimeMs} ms max).`,
            `Computed ${res.outputs.length} verified expected outputs via Docker Judge (${res.runtimeMs} ms max).`
          );
          this.successMessage = msg;
          this.toast.success(this.i18n.pick('Sorties Docker calculées !', 'Docker outputs computed!'), msg);
        },
        error: (err) => {
          this.computingOutputs = false;
          const msg = this.toast.extractApiError(err, 'La solution de référence a échoué dans Docker Judge.', 'Reference solution failed in Docker Judge.');
          this.errorMessage = msg;
          this.toast.error(this.i18n.pick('Erreur Docker Judge', 'Docker Judge failed'), msg);
        }
      });
  }

  selectedSources(): AttachedCourseSource[] {
    return this.courseSources.filter((s) => s.selected);
  }

  allSourcesSelected(): boolean {
    return this.courseSources.length > 0 && this.courseSources.every((s) => s.selected);
  }

  toggleAllSources() {
    const next = !this.allSourcesSelected();
    this.courseSources.forEach((s) => (s.selected = next));
  }

  onSourceDragOver(event: DragEvent) {
    event.preventDefault();
    this.isDraggingSource = true;
  }

  onSourceDragLeave(event: DragEvent) {
    event.preventDefault();
    this.isDraggingSource = false;
  }

  onSourceDrop(event: DragEvent) {
    event.preventDefault();
    this.isDraggingSource = false;
    const files = event.dataTransfer?.files;
    if (files && files.length > 0) {
      this.processUploadedSources(Array.from(files));
    }
  }

  onCourseSourceFilesSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files.length > 0) {
      this.processUploadedSources(Array.from(input.files));
    }
    input.value = '';
  }

  private processUploadedSources(files: File[]) {
    this.sourceUploadError = '';
    const remaining = Math.max(0, 8 - this.courseSources.length);
    if (remaining === 0) {
      this.sourceUploadError = 'Maximum 8 sources attached. Remove one to add another.';
      return;
    }

    const batch = files.slice(0, remaining);
    let pending = 0;

    for (const file of batch) {
      if (file.size > 5 * 1024 * 1024) {
        this.sourceUploadError = `${file.name} exceeds the 5 MB limit.`;
        continue;
      }
      pending++;
      this.extractingSources = true;
      const reader = new FileReader();
      reader.onload = () => {
        const dataUrl = typeof reader.result === 'string' ? reader.result : '';
        this.api
          .extractCourseSource({
            fileName: file.name,
            mimeType: file.type || 'application/octet-stream',
            base64Content: dataUrl
          })
          .subscribe({
            next: (extracted) => {
              this.courseSources.push({
                id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
                title: extracted.title,
                kind: extracted.kind,
                excerpt: extracted.excerpt,
                content: extracted.content,
                charCount: extracted.charCount,
                pageCount: extracted.pageCount,
                selected: true,
                expanded: false
              });
              if (!this.aiChapter.trim()) {
                this.aiChapter = extracted.title.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim();
              }
              pending--;
              if (pending <= 0) this.extractingSources = false;
            },
            error: (err) => {
              this.sourceUploadError = err?.error?.message || `Unable to extract text from ${file.name}.`;
              pending--;
              if (pending <= 0) this.extractingSources = false;
            }
          });
      };
      reader.onerror = () => {
        this.sourceUploadError = `Unable to read ${file.name}.`;
        pending--;
        if (pending <= 0) this.extractingSources = false;
      };
      reader.readAsDataURL(file);
    }
  }

  addCourseNote() {
    this.sourceUploadError = '';
    const body = this.draftNoteContent.trim();
    if (!body) {
      this.sourceUploadError = 'Enter some course note text before saving.';
      return;
    }
    if (this.courseSources.length >= 8) {
      this.sourceUploadError = 'Maximum 8 sources attached.';
      return;
    }
    const title = this.draftNoteTitle.trim() || `Course note #${this.courseSources.length + 1}`;
    const excerpt = body.length > 220 ? body.slice(0, 220).trim() + '…' : body;
    this.courseSources.push({
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      title,
      kind: 'NOTE',
      excerpt,
      content: body.slice(0, 20000),
      charCount: Math.min(body.length, 20000),
      pageCount: 1,
      selected: true,
      expanded: false
    });
    if (!this.aiChapter.trim()) {
      this.aiChapter = title;
    }
    this.draftNoteTitle = '';
    this.draftNoteContent = '';
    this.showNoteEditor = false;
  }

  removeCourseSource(id: string) {
    this.courseSources = this.courseSources.filter((s) => s.id !== id);
  }

  formatChars(count: number): string {
    return count >= 1000 ? (count / 1000).toFixed(1) + 'k' : String(count);
  }

  sourceKindClass(kind: 'PDF' | 'MD' | 'TXT' | 'NOTE'): string {
    switch (kind) {
      case 'PDF':
        return 'border-rose-500/35 bg-rose-500/10 text-rose-500';
      case 'NOTE':
        return 'border-sky-500/35 bg-sky-500/10 text-sky-400';
      case 'MD':
        return 'border-amber-500/35 bg-amber-500/10 text-amber-500';
      default:
        return 'border-outline bg-surface-subtle text-on-surface-muted';
    }
  }

  activeDraftEntry(): DraftHistoryEntry | null {
    if (this.activeDraftIndex < 0 || this.activeDraftIndex >= this.draftHistory.length) {
      return null;
    }
    return this.draftHistory[this.activeDraftIndex];
  }

  activeDraft(): GeneratedProblemDto | null {
    return this.activeDraftEntry()?.draft ?? null;
  }

  selectDraftVersion(index: number) {
    if (index >= 0 && index < this.draftHistory.length) {
      this.activeDraftIndex = index;
    }
  }

  previewTabIndex(): number {
    switch (this.previewTab) {
      case 'statement': return 0;
      case 'starter': return 1;
      case 'reference': return 2;
      case 'tests': return 3;
    }
  }

  generateWithAi() {
    this.runAiGeneration(undefined, undefined, this.aiIdea.trim() || this.aiChapter.trim() || 'Initial draft');
  }

  refineActiveDraft(customFeedback?: string, displayLabel?: string) {
    const feedback = (customFeedback ?? this.refinementInput).trim();
    if (!feedback) return;
    const summary = this.buildPreviousDraftsSummary();
    if (!customFeedback) {
      this.refinementInput = '';
    }
    this.runAiGeneration(feedback, summary, displayLabel || feedback);
  }

  rejectAndRegenerate() {
    const summary = this.buildPreviousDraftsSummary();
    this.refinementInput = '';
    this.runAiGeneration(
      'REJECT_AND_TRY_ANOTHER — Non, ce n\'est pas ce que je veux. Propose un exercice complètement différent.',
      summary,
      'Autre exercice demandé'
    );
  }

  private buildPreviousDraftsSummary(): string {
    return this.draftHistory
      .map((entry) => `v${entry.version}: ${entry.draft.title} (${entry.draft.difficulty})`)
      .join(' | ');
  }

  private runAiGeneration(feedback?: string, previousDraftSummary?: string, historyNote?: string) {
    this.errorMessage = '';
    this.successMessage = '';
    const activeSources: CourseSourcePayload[] = this.selectedSources().map((s) => ({
      title: s.title,
      content: s.content,
      kind: s.kind
    }));
    if (!this.aiChapter.trim() && activeSources.length === 0) {
      this.errorMessage = 'Add a course source (PDF/note) or enter a chapter/topic first.';
      return;
    }
    this.generatingAi = true;
    this.api
      .generateProblemWithAi({
        chapter: this.aiChapter.trim(),
        difficulty: this.aiDifficulty,
        idea: this.aiIdea.trim() || undefined,
        sources: activeSources.length > 0 ? activeSources : undefined,
        feedback: feedback || undefined,
        previousDraftSummary: previousDraftSummary || undefined
      })
      .subscribe({
        next: (draft) => {
          const nextVersion = this.draftHistory.length + 1;
          this.draftHistory = [
            ...this.draftHistory,
            {
              version: nextVersion,
              draft,
              note: historyNote || 'Generated draft'
            }
          ];
          this.activeDraftIndex = this.draftHistory.length - 1;
          this.studioView = 'preview';
          this.previewTab = 'statement';
          this.generatingAi = false;
          this.toast.success(
            this.i18n.pick(`Brouillon v${nextVersion} généré !`, `Draft v${nextVersion} ready!`),
            this.i18n.pick(`« ${draft.title} » avec ${draft.testCases.length} tests vérifiés par Docker.`, `"${draft.title}" with ${draft.testCases.length} Docker-verified tests.`)
          );
        },
        error: (err) => {
          this.generatingAi = false;
          const msg = this.toast.extractApiError(err, 'Impossible de générer le brouillon.', 'Unable to generate problem draft.');
          this.errorMessage = msg;
          this.toast.error(this.i18n.pick('Génération échouée', 'Generation failed'), msg);
        }
      });
  }

  acceptActiveDraft() {
    const draft = this.activeDraft();
    if (!draft) return;
    this.title = draft.title;
    this.statement = draft.statement;
    this.difficulty = draft.difficulty;
    this.timeLimitMs = draft.timeLimitMs;
    this.memoryLimitMb = draft.memoryLimitMb;
    this.tagsInput = draft.tags.join(', ');
    this.starterCode = draft.starterCode ?? '';
    this.referenceSolution = draft.referenceSolution ?? '';
    this.testCases = draft.testCases.map((tc) => ({
      input: tc.input,
      expectedOutput: tc.expectedOutput,
      visible: tc.visible
    }));
    this.authoringMode = 'manual';
    const entry = this.activeDraftEntry();
    const versionLabel = entry ? ` (v${entry.version})` : '';
    const msg = this.i18n.pick(
      `« ${draft.title} »${versionLabel} chargé avec ${draft.testCases.length} tests Docker. Ajustez puis enregistrez.`,
      `Accepted "${draft.title}"${versionLabel} with ${draft.testCases.length} Docker-verified test cases. Fine-tune or save when ready.`
    );
    this.successMessage = msg;
    this.toast.success(this.i18n.pick('Brouillon chargé dans l’éditeur', 'Draft loaded into editor'), msg);
  }

  saveProblem(submitForValidationAfter: boolean) {
    this.errorMessage = '';
    this.successMessage = '';

    if (!this.title.trim() || this.title.trim().length < 3) {
      this.errorMessage = this.i18n.pick('Le titre doit contenir au moins 3 caractères.', 'Title must be at least 3 characters.');
      this.toast.error(this.i18n.pick('Titre invalide', 'Invalid title'), this.errorMessage);
      return;
    }
    if (!this.statement.trim() || this.statement.trim().length < 10) {
      this.errorMessage = this.i18n.pick('L’énoncé doit contenir au moins 10 caractères.', 'Statement must be at least 10 characters.');
      this.toast.error(this.i18n.pick('Énoncé trop court', 'Statement too short'), this.errorMessage);
      return;
    }
    if (!Number.isFinite(this.timeLimitMs) || this.timeLimitMs < 250 || this.timeLimitMs > 15000) {
      this.errorMessage = this.i18n.pick('La limite de temps doit être comprise entre 250 ms et 15000 ms.', 'Time limit must be between 250 ms and 15000 ms.');
      this.toast.error(this.i18n.pick('Limite de temps invalide', 'Invalid time limit'), this.errorMessage);
      return;
    }
    if (!Number.isFinite(this.memoryLimitMb) || this.memoryLimitMb < 32 || this.memoryLimitMb > 256) {
      this.errorMessage = this.i18n.pick('La limite mémoire doit être comprise entre 32 MB et 256 MB.', 'Memory limit must be between 32 MB and 256 MB.');
      this.toast.error(this.i18n.pick('Limite mémoire invalide', 'Invalid memory limit'), this.errorMessage);
      return;
    }
    if (submitForValidationAfter && (this.visibleCount() < 1 || this.hiddenCount() < 1)) {
      this.errorMessage = this.i18n.pick(
        `Pour soumettre à la validation, ajoutez au moins 1 test visible et 1 test caché (actuellement : ${this.visibleCount()} visible, ${this.hiddenCount()} caché).`,
        `To submit for validation, add at least 1 visible sample test and 1 hidden test (currently ${this.visibleCount()} visible, ${this.hiddenCount()} hidden).`
      );
      this.toast.error(this.i18n.pick('Jeu de tests incomplet', 'Incomplete test suite'), this.errorMessage);
      return;
    }

    const tags = this.parsedTags();

    const payload = {
      title: this.title.trim(),
      statement: this.statement.trim(),
      difficulty: this.difficulty,
      timeLimitMs: this.timeLimitMs,
      memoryLimitMb: this.memoryLimitMb,
      tags,
      starterCode: this.starterCode.trim() ? this.starterCode : null,
      focusThresholdSeconds: this.focusThresholdSeconds,
      strictLockMode: this.strictLockMode,
      testCases: this.testCases.map((tc, index) => ({
        input: tc.input ?? '',
        expectedOutput: tc.expectedOutput ?? '',
        visible: tc.visible,
        position: index + 1
      }))
    };

    this.saving = true;
    const req$ = this.editId
      ? this.api.updateProblem(this.editId, payload)
      : this.api.createProblem(payload);

    req$.subscribe({
      next: (saved) => {
        if (submitForValidationAfter) {
          this.api.submitForValidation(saved.id).subscribe({
            next: (submitted) => {
              this.saving = false;
              this.currentStatus = submitted.status;
              this.loadMyProblems();
              const msg = this.i18n.pick(
                `« ${submitted.title} » enregistré et envoyé dans la file de validation administrateur.`,
                `"${submitted.title}" saved and submitted for admin review.`
              );
              this.successMessage = msg;
              this.toast.success(
                this.i18n.pick('Exercice soumis pour validation !', 'Problem submitted for review!'),
                msg
              );
              if (!this.editId) {
                this.preserveFeedbackOnNextRouteChange = true;
                this.router.navigate(['/creator/problems', submitted.id, 'edit']);
              }
            },
            error: (err) => {
              this.saving = false;
              this.loadMyProblems();
              const msg = this.toast.extractApiError(
                err,
                'Enregistré en brouillon, mais l’envoi en validation a échoué.',
                'Saved as draft, but submission for review failed.'
              );
              this.errorMessage = msg;
              this.toast.warning(
                this.i18n.pick('Enregistré en brouillon uniquement', 'Saved as draft only'),
                msg
              );
              if (!this.editId) {
                this.preserveFeedbackOnNextRouteChange = true;
                this.router.navigate(['/creator/problems', saved.id, 'edit']);
              }
            }
          });
        } else {
          this.saving = false;
          this.currentStatus = saved.status;
          this.loadMyProblems();
          const msg = this.i18n.pick(
            `Le brouillon « ${saved.title} » a bien été enregistré.`,
            `Draft "${saved.title}" saved successfully.`
          );
          this.successMessage = msg;
          this.toast.success(
            this.i18n.pick('Brouillon enregistré !', 'Draft saved!'),
            msg
          );
          if (!this.editId) {
            this.preserveFeedbackOnNextRouteChange = true;
            this.router.navigate(['/creator/problems', saved.id, 'edit']);
          }
        }
      },
      error: (err) => {
        this.saving = false;
        const msg = this.toast.extractApiError(err, 'Erreur lors de l’enregistrement de l’exercice.', 'Error saving problem.');
        this.errorMessage = msg;
        this.toast.error(this.i18n.pick('Échec de l’enregistrement', 'Save failed'), msg);
      }
    });
  }

  deleteDraft() {
    if (!this.editId) return;
    const deletedTitle = this.title.trim() || `#${this.editId}`;
    this.saving = true;
    this.api.deleteDraftProblem(this.editId).subscribe({
      next: () => {
        this.saving = false;
        this.loadMyProblems();
        this.toast.info(
          this.i18n.pick('Brouillon supprimé', 'Draft deleted'),
          this.i18n.pick(`« ${deletedTitle} » a été supprimé.`, `"${deletedTitle}" has been removed.`)
        );
        this.router.navigate(['/creator/problems/new']);
      },
      error: (err) => {
        this.saving = false;
        const msg = this.toast.extractApiError(err, 'Impossible de supprimer ce brouillon.', 'Unable to delete draft.');
        this.errorMessage = msg;
        this.toast.error(this.i18n.pick('Suppression impossible', 'Delete failed'), msg);
      }
    });
  }

  difficultyDotClass(diff: Difficulty): string {
    switch (diff) {
      case 'EASY': return 'bg-emerald-500';
      case 'MEDIUM': return 'bg-amber-500';
      case 'HARD': return 'bg-rose-500';
    }
  }

  statusDotClass(status: ProblemStatus): string {
    switch (status) {
      case 'PUBLISHED': return 'bg-emerald-500';
      case 'PENDING': return 'bg-amber-500';
      case 'CHANGES_REQUESTED': return 'bg-rose-500';
      case 'RETIRED':
      case 'DRAFT':
      default: return 'bg-on-surface-muted';
    }
  }

  statusLabel(status: ProblemStatus): string {
    switch (status) {
      case 'DRAFT': return this.i18n.pick('Brouillon', 'Draft');
      case 'CHANGES_REQUESTED': return this.i18n.pick('Modifications demandées', 'Changes requested');
      case 'PENDING': return this.i18n.pick('En validation', 'Pending review');
      case 'PUBLISHED': return this.i18n.pick('Publié', 'Published');
      case 'RETIRED': return this.i18n.pick('Retiré', 'Retired');
    }
  }

  shortStatusLabel(status: ProblemStatus): string {
    switch (status) {
      case 'DRAFT': return this.i18n.pick('Brouillon', 'Draft');
      case 'CHANGES_REQUESTED': return this.i18n.pick('À corriger', 'Fix');
      case 'PENDING': return this.i18n.pick('Attente', 'Pending');
      case 'PUBLISHED': return this.i18n.pick('Publié', 'Live');
      case 'RETIRED': return this.i18n.pick('Retiré', 'Retired');
    }
  }

  statusClass(status: ProblemStatus): string {
    switch (status) {
      case 'PUBLISHED':
        return 'border-verdict-accepted bg-verdict-accepted-bg text-on-verdict-accepted-bg';
      case 'PENDING':
        return 'border-verdict-tle bg-surface text-on-verdict-tle-bg';
      case 'CHANGES_REQUESTED':
        return 'border-verdict-wa bg-verdict-wa-bg text-on-verdict-wa-bg';
      case 'RETIRED':
        return 'border-outline-strong bg-verdict-neutral-bg text-on-verdict-neutral-bg';
      case 'DRAFT':
      default:
        return 'border-outline-strong bg-surface text-on-surface-muted';
    }
  }
}
