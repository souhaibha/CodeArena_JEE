import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { AuthService } from '../../core/auth.service';
import { ThemeService } from '../../core/theme.service';
import { SeasonService } from '../../core/season.service';
import { I18nService } from '../../core/i18n.service';
import { ToastService } from '../../core/toast.service';
import { ProfileActivityResponse } from '../../core/models';
import { RoleIconComponent } from '../../shared/role-icon.component';
import { ThemeToggleComponent } from '../../shared/theme-toggle.component';
import { LangToggleComponent } from '../../shared/lang-toggle.component';
import { SpotlightCardDirective } from '../../shared/spotlight-card.directive';
import { ActivityHeatmapComponent } from '../../shared/activity-heatmap.component';

const USERNAME_REGEX = /^[A-Za-z0-9._-]{3,30}$/;
const ALLOWED_MIME_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp']);
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB source limit before client resize

interface QuoteItem {
  text: string;
  author: string;
  context: string;
  tag: string;
}

const CS_QUOTES: QuoteItem[] = [
  {
    text: 'Programs must be written for people to read, and only incidentally for machines to execute.',
    author: 'Harold Abelson',
    context: 'Structure and Interpretation of Computer Programs',
    tag: 'Clarity'
  },
  {
    text: 'Simplicity is prerequisite for reliability.',
    author: 'Edsger W. Dijkstra',
    context: 'Turing Award Laureate',
    tag: 'Engineering'
  },
  {
    text: 'First, solve the problem. Then, write the code.',
    author: 'John Johnson',
    context: 'Problem Solving Craft',
    tag: 'Algorithms'
  },
  {
    text: 'Premature optimization is the root of all evil — yet we should not pass up our opportunities in that critical 3%.',
    author: 'Donald Knuth',
    context: 'The Art of Computer Programming',
    tag: 'Performance'
  },
  {
    text: 'Talk is cheap. Show me the code.',
    author: 'Linus Torvalds',
    context: 'Creator of Linux & Git',
    tag: 'Execution'
  },
  {
    text: 'Debugging is twice as hard as writing the code in the first place.',
    author: 'Brian Kernighan',
    context: 'Co-author of The C Programming Language',
    tag: 'Debugging'
  },
  {
    text: 'The best way to predict the future is to invent it.',
    author: 'Alan Kay',
    context: 'Object-Oriented Programming Pioneer',
    tag: 'Innovation'
  },
  {
    text: 'Any fool can write code that a computer can understand. Good programmers write code that humans can understand.',
    author: 'Martin Fowler',
    context: 'Refactoring',
    tag: 'Craft'
  },
  {
    text: 'Controlling complexity is the essence of computer programming.',
    author: 'Brian Kernighan',
    context: 'Software Design',
    tag: 'Architecture'
  },
  {
    text: 'The most dangerous phrase in the language is: we have always done it this way.',
    author: 'Grace Hopper',
    context: 'Compiler Pioneer & Rear Admiral',
    tag: 'Curiosity'
  },
  {
    text: 'We can only see a short distance ahead, but we can see plenty there that needs to be done.',
    author: 'Alan Turing',
    context: 'Computing Machinery and Intelligence',
    tag: 'Vision'
  },
  {
    text: 'Good judgment comes from experience, and experience comes from bad judgment.',
    author: 'Fred Brooks',
    context: 'The Mythical Man-Month',
    tag: 'Growth'
  },
  {
    text: 'Make it work, make it right, make it fast.',
    author: 'Kent Beck',
    context: 'Extreme Programming & TDD',
    tag: 'Discipline'
  },
  {
    text: 'Bad programmers worry about the code. Good programmers worry about data structures and their relationships.',
    author: 'Linus Torvalds',
    context: 'Systems Design',
    tag: 'Data Structures'
  },
  {
    text: 'If you cannot explain something in simple terms, you do not understand it well enough.',
    author: 'Richard Feynman',
    context: 'Physicist & Educator',
    tag: 'Teaching'
  },
  {
    text: 'Testing shows the presence, not the absence of bugs.',
    author: 'Edsger W. Dijkstra',
    context: 'Formal Verification',
    tag: 'Verification'
  },
  {
    text: 'A language that does not affect the way you think about programming is not worth knowing.',
    author: 'Alan Perlis',
    context: 'First Turing Award Laureate',
    tag: 'Learning'
  },
  {
    text: 'Algorithms + Data Structures = Programs.',
    author: 'Niklaus Wirth',
    context: 'Turing Award Laureate',
    tag: 'Foundations'
  }
];

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, RoleIconComponent, ThemeToggleComponent, LangToggleComponent, SpotlightCardDirective, ActivityHeatmapComponent],
  template: `
    <div class="relative min-h-[calc(100vh-4rem)]">
      <!-- Subtle Architectural Grid Backdrop -->
      <div
        class="pointer-events-none absolute inset-x-0 top-0 h-56 ca-swiss-grid opacity-[0.22] [mask-image:linear-gradient(to_bottom,black,transparent)]"
        aria-hidden="true"
      ></div>

      <div class="relative max-w-[1200px] mx-auto px-page-x py-section flex flex-col gap-2xl ca-animate-in">
        <!-- Editorial Header with Monochrome Beam -->
        <header class="relative pb-xl border-b border-outline flex flex-wrap items-end justify-between gap-lg">
          <div class="flex flex-col gap-sm max-w-2xl">
            <div class="flex flex-wrap items-center gap-2.5">
              <div class="inline-flex items-center gap-2">
                @if (auth.user(); as u) {
                  <app-role-icon [role]="u.role" size="sm" />
                  <span class="font-code text-[11px] uppercase tracking-[0.16em] text-on-surface-muted">
                    {{ u.role === 'TEACHER' ? i18n.pick('Personnalisation Enseignant', 'Teacher Personalization') : i18n.pick('Personnalisation Étudiant', 'Student Personalization') }}
                  </span>
                }
              </div>
              <span class="inline-flex items-center gap-1.5 h-5 px-2 rounded-full border border-outline bg-surface font-code text-[10px] uppercase tracking-[0.12em] text-on-surface-muted">
                <span class="w-1.5 h-1.5 rounded-full bg-emerald-500" aria-hidden="true"></span>
                <span>{{ i18n.pick('Synchronisé', 'Synced') }}</span>
              </span>
            </div>

            <h1 class="ca-mask font-title text-[clamp(2rem,3.6vw,2.9rem)] leading-[1.04] tracking-[-0.03em] font-semibold text-on-surface">
              <span class="ca-mask-line">
                {{ i18n.pick('Paramètres du', 'Profile') }} <span class="font-editorial font-normal">{{ i18n.pick('Profil.', 'Settings.') }}</span>
              </span>
            </h1>

            <p class="font-body text-[14.5px] leading-relaxed text-on-surface-muted">
              {{ i18n.pick('Modifiez votre nom d’utilisateur, ajoutez votre photo de profil et sécurisez votre compte.', 'Rename your handle, upload a profile photo, and keep your account secure.') }}
            </p>
          </div>

          <div class="flex flex-wrap items-center gap-sm">
            @if (isStudent()) {
              <button
                type="button"
                (click)="toggleSectionOrder()"
                [title]="i18n.pick('Inverser l’ordre du profil et du graphique d’activité', 'Swap order of Profile Settings and Activity Graph (or drag sections to reorder)')"
                class="ca-action-btn !h-9 !px-3.5"
              >
                <svg class="w-3.5 h-3.5 text-on-surface-muted shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="m7 15 5 5 5-5"/><path d="m7 9 5-5 5 5"/>
                </svg>
                <span>{{ activityOnTop() ? i18n.pick('Activité en haut', 'Activity first') : i18n.pick('Profil en haut', 'Profile first') }}</span>
              </button>
            }
            <a [routerLink]="workspacePath()" class="ca-action-btn !h-9 !px-3.5">
              <span aria-hidden="true">←</span>
              <span>{{ i18n.pick('Retour à l’espace', 'Back to workspace') }}</span>
            </a>
          </div>

        </header>

        @if (loading()) {
          <div class="grid grid-cols-1 lg:grid-cols-12 gap-xl">
            <div class="lg:col-span-4 h-96 rounded-md ca-skeleton"></div>
            <div class="lg:col-span-8 h-96 rounded-md ca-skeleton"></div>
          </div>
          <div class="h-44 rounded-md ca-skeleton"></div>
        } @else {
          <div class="flex flex-col gap-2xl">
            <!-- Section A: Profile Personalization Grid (Students can drag/swap with Activity Graph) -->
            <div
              [style.order]="isStudent() && activityOnTop() ? 2 : 1"
              [attr.draggable]="isStudent() ? 'true' : null"
              (dragstart)="isStudent() && onSectionDragStart('profile', $event)"
              (dragover)="isStudent() && onSectionDragOver('profile', $event)"
              (dragleave)="isStudent() && onSectionDragLeave('profile')"
              (drop)="isStudent() && onSectionDrop('profile', $event)"
              (dragend)="isStudent() && onSectionDragEnd()"
              class="flex flex-col gap-3 rounded-lg transition-all duration-200"
              [ngClass]="dragOverSection() === 'profile' ? 'ring-2 ring-on-surface/50 ring-offset-4 ring-offset-surface-subtle' : ''"
            >
              @if (isStudent()) {
                <div class="flex items-center justify-between gap-2 px-1">
                  <span class="inline-flex items-center gap-2 font-code text-[10.5px] uppercase tracking-[0.14em] text-on-surface-muted cursor-grab active:cursor-grabbing select-none" title="Drag to swap section order">
                    <svg class="w-3.5 h-3.5 opacity-70" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                      <circle cx="9" cy="6" r="1.5"/><circle cx="15" cy="6" r="1.5"/>
                      <circle cx="9" cy="12" r="1.5"/><circle cx="15" cy="12" r="1.5"/>
                      <circle cx="9" cy="18" r="1.5"/><circle cx="15" cy="18" r="1.5"/>
                    </svg>
                    <span>{{ i18n.pick('Personnalisation du profil', 'Profile Personalization') }}</span>
                  </span>
                  <button
                    type="button"
                    (click)="toggleSectionOrder()"
                    class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border border-outline bg-surface text-on-surface-muted hover:text-on-surface hover:border-on-surface font-code text-[10.5px] transition-colors"
                  >
                    <span>{{ activityOnTop() ? i18n.pick('↑ Mettre en haut', '↑ Move to top') : i18n.pick('↓ Mettre en bas', '↓ Move below graph') }}</span>
                  </button>
                </div>
              }
              <div class="grid grid-cols-1 lg:grid-cols-12 gap-xl items-start">
            <!-- LEFT COLUMN: Live Identity Preview & Avatar Studio -->
            <aside class="lg:col-span-4 flex flex-col gap-lg">
              <section
                caSpotlight
                aria-label="Profile preview and photo"
                class="ca-card ca-spotlight p-xl flex flex-col items-center text-center gap-lg"
                [class.border-on-surface]="isDraggingPhoto()"
                [class.bg-surface-subtle]="isDraggingPhoto()"
                (dragover)="onDragOver($event)"
                (dragleave)="onDragLeave($event)"
                (drop)="onDrop($event)"
              >
                <div class="w-full flex items-center justify-between">
                  <span class="font-code text-[10.5px] uppercase tracking-[0.14em] text-on-surface-muted">
                    {{ i18n.pick('Carte d’identité', 'Identity Card') }}
                  </span>
                  @if (auth.user(); as u) {
                    <span class="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full border border-outline bg-surface-subtle font-code text-[10.5px] text-on-surface-muted">
                      {{ u.role === 'TEACHER' ? i18n.pick('Enseignant', 'Teacher') : i18n.pick('Étudiant', 'Student') }}
                    </span>
                  }
                </div>

                <!-- Circular Avatar Frame -->
                <div class="relative group">
                  <div
                    class="w-28 h-28 rounded-full overflow-hidden border-2 border-outline-strong bg-surface-subtle flex items-center justify-center shadow-sm transition-transform duration-300 group-hover:scale-[1.02]"
                  >
                    @if (avatarUrl()) {
                      <img
                        [src]="avatarUrl()"
                        [alt]="(username || 'User') + ' profile photo'"
                        class="w-full h-full object-cover"
                      />
                    } @else {
                      @if (auth.user(); as u) {
                        <div class="scale-150">
                          <app-role-icon [role]="u.role" size="lg" />
                        </div>
                      }
                    }
                  </div>
                  <span
                    class="absolute bottom-1 right-1 w-4 h-4 rounded-full bg-emerald-500 ring-4 ring-surface"
                    title="Active account"
                    aria-hidden="true"
                  ></span>
                </div>

                <!-- Live Preview Identity Text -->
                <div class="w-full flex flex-col items-center gap-1 min-w-0">
                  <h2 class="font-title text-[20px] font-semibold tracking-[-0.02em] text-on-surface truncate max-w-full">
                    {{ username.trim() || auth.user()?.username }}
                  </h2>
                  <p class="font-code text-[12px] text-on-surface-muted truncate max-w-full">
                    {{ email() }}
                  </p>
                  <p class="mt-2 font-body text-[13px] leading-relaxed text-on-surface-muted max-w-[260px] break-words">
                    {{ bio.trim() || i18n.pick('Aucune bio définie. Ajoutez votre filière, spécialité ou matière.', 'No headline set yet. Add your major, track, or teaching focus.') }}
                  </p>
                </div>

                <!-- Photo Upload Controls -->
                <div class="w-full pt-md border-t border-outline flex flex-col gap-sm">
                  <input
                    id="avatar-file-input"
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    (change)="onFileSelected($event)"
                    class="sr-only"
                  />
                  <div class="flex flex-wrap items-center justify-center gap-2">
                    <label
                      for="avatar-file-input"
                      class="ca-action-btn-primary !h-9 !px-3.5 cursor-pointer focus-within:outline focus-within:outline-2 focus-within:outline-primary"
                    >
                      <svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                        <polyline points="17 8 12 3 7 8"/>
                        <line x1="12" y1="3" x2="12" y2="15"/>
                      </svg>
                      <span>{{ avatarUrl() ? i18n.pick('Changer la photo', 'Change photo') : i18n.pick('Importer une photo', 'Upload photo') }}</span>
                    </label>

                    @if (avatarUrl()) {
                      <button
                        type="button"
                        (click)="removePhoto()"
                        class="ca-action-btn-danger !h-9 !px-3"
                      >
                        {{ i18n.pick('Retirer', 'Remove') }}
                      </button>
                    }
                  </div>

                  <p class="font-code text-[10.5px] text-on-surface-muted">
                    {{ isDraggingPhoto() ? i18n.pick('Déposez l’image pour l’appliquer…', 'Drop image to apply…') : i18n.pick('Glissez PNG, JPG ou WebP · Recadrage carré auto', 'Drop PNG, JPG or WebP · Auto-cropped square') }}
                  </p>

                  @if (photoError()) {
                    <p role="alert" class="font-body text-[12.5px] text-on-verdict-wa-bg">
                      {{ photoError() }}
                    </p>
                  }
                </div>
              </section>

              <!-- Quick Appearance, Language & Seasonal Ambience Card -->
              <section caSpotlight aria-label="Appearance preferences" class="ca-card ca-spotlight p-lg flex flex-col gap-md">
                <div class="flex items-center justify-between gap-md">
                  <div class="flex flex-col gap-0.5">
                    <span class="font-title text-[14px] font-semibold text-on-surface">{{ i18n.pick('Langue de l’interface', 'Interface Language') }}</span>
                    <span class="font-body text-[12.5px] text-on-surface-muted">
                      {{ i18n.isFr() ? 'Français (par défaut)' : 'English' }}
                    </span>
                  </div>
                  <app-lang-toggle />
                </div>

                <div class="pt-md border-t border-outline flex items-center justify-between gap-md">
                  <div class="flex flex-col gap-0.5">
                    <span class="font-title text-[14px] font-semibold text-on-surface">{{ i18n.pick('Thème de l’interface', 'Interface Theme') }}</span>
                    <span class="font-body text-[12.5px] text-on-surface-muted">
                      {{ theme.isDark() ? i18n.pick('Mode sombre carbone actif', 'Dark carbon mode active') : i18n.pick('Mode clair studio actif', 'Light studio mode active') }}
                    </span>
                  </div>
                  <app-theme-toggle />
                </div>

                <div class="pt-md border-t border-outline flex items-center justify-between gap-md">
                  <div class="flex flex-col gap-0.5">
                    <span id="profile-season-fx-label" class="font-title text-[14px] font-semibold text-on-surface">
                      {{ i18n.pick('Ambiance saisonnière', 'Seasonal Ambience') }}
                    </span>
                    <span class="font-body text-[12.5px] text-on-surface-muted">
                      {{ i18n.pick('Animation ' + seasonService.seasonLabel(seasonService.activeSeason()), seasonService.seasonLabel(seasonService.activeSeason()) + ' header animation') }} ·
                      {{ seasonService.ambienceEnabled() ? i18n.pick('Activée', 'Enabled') : i18n.pick('Désactivée', 'Disabled') }}
                    </span>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-labelledby="profile-season-fx-label"
                    [attr.aria-checked]="seasonService.ambienceEnabled()"
                    (click)="seasonService.toggleAmbience()"
                    [ngClass]="seasonService.ambienceEnabled() ? 'bg-on-surface' : 'bg-surface-subtle border border-outline-strong'"
                    class="relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors duration-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-on-surface"
                  >
                    <span
                      [ngClass]="seasonService.ambienceEnabled() ? 'translate-x-5 bg-surface' : 'translate-x-1 bg-on-surface-muted'"
                      class="pointer-events-none inline-block h-4 w-4 rounded-full transition-transform duration-200"
                    ></span>
                  </button>
                </div>
              </section>

              <!-- Automatic Quote of the Day Card (rotates automatically at midnight) -->
              <section
                caSpotlight
                aria-label="Daily computer science quote"
                class="ca-card ca-spotlight p-xl flex flex-col justify-between gap-lg relative overflow-hidden"
              >
                <div class="flex items-center justify-between gap-2">
                  <span class="inline-flex items-center gap-1.5 font-code text-[10.5px] uppercase tracking-[0.14em] text-on-surface-muted">
                    <svg class="w-3.5 h-3.5 text-on-surface-muted shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                      <path d="M3 21c3 0 7-1 7-8V5c0-1.25-.756-2.017-2-2H4c-1.25 0-2 .75-2 1.972V11c0 1.25.75 2 2 2 1 0 1 0 1 1v1c0 1-1 2-2 2s-1 .008-1 1.031V20c0 1 0 1 1 1z"/>
                      <path d="M15 21c3 0 7-1 7-8V5c0-1.25-.757-2.017-2-2h-4c-1.25 0-2 .75-2 1.972V11c0 1.25.75 2 2 2h.75c0 2.25.25 4-2.75 4v3c0 1 0 1 1 1z"/>
                    </svg>
                    <span>{{ i18n.pick('Citation du jour', 'Quote of the Day') }}</span>
                  </span>
                  <span class="inline-flex items-center px-2 py-0.5 rounded-full border border-outline bg-surface-subtle font-code text-[10px] uppercase tracking-[0.08em] text-on-surface-muted">
                    {{ currentQuote().tag }}
                  </span>
                </div>

                <blockquote class="flex flex-col gap-3">
                  <p class="font-editorial text-[21px] leading-[1.38] tracking-[-0.01em] text-on-surface">
                    “{{ currentQuote().text }}”
                  </p>
                  <footer class="pt-1">
                    <cite class="not-italic font-title text-[13.5px] font-semibold text-on-surface">
                      — {{ currentQuote().author }}
                    </cite>
                  </footer>
                </blockquote>
              </section>
            </aside>

            <!-- RIGHT COLUMN: Identity Form + Security Form -->
            <div class="lg:col-span-8 flex flex-col gap-xl">
              <!-- Card 1: Profile & Preferences Form -->
              <section caSpotlight class="ca-card ca-spotlight p-xl">
                <div class="pb-lg mb-lg border-b border-outline flex flex-wrap items-center justify-between gap-sm">
                  <div class="flex flex-col gap-0.5">
                    <span class="font-code text-[10.5px] uppercase tracking-[0.14em] text-on-surface-muted">{{ i18n.pick('01 · Identité', '01 · Identity') }}</span>
                    <h2 id="profile-identity-heading" class="font-title text-[18px] font-semibold tracking-[-0.02em] text-on-surface">
                      {{ i18n.pick('Informations personnelles', 'Personal details') }}
                    </h2>
                  </div>
                  @if (hasUnsavedProfileChanges()) {
                    <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-outline-strong bg-surface-subtle font-code text-[10.5px] text-on-surface">
                      <span class="w-1.5 h-1.5 rounded-full bg-amber-500" aria-hidden="true"></span>
                      {{ i18n.pick('Modifications non enregistrées', 'Unsaved changes') }}
                    </span>
                  }
                </div>

                <form
                  aria-labelledby="profile-identity-heading"
                  (ngSubmit)="saveProfile()"
                  novalidate
                  class="flex flex-col gap-lg"
                >
                  <!-- Username -->
                  <div class="flex flex-col gap-1.5">
                    <label for="profile-username" class="font-label text-[13.5px] font-medium text-on-surface">
                      {{ i18n.pick('Nom d’utilisateur', 'Username') }} <span aria-hidden="true" class="text-on-surface-muted">*</span>
                    </label>
                    <span id="profile-username-hint" class="font-body text-[12.5px] text-on-surface-muted">
                      {{ i18n.pick('3 à 30 caractères : lettres, chiffres, points (.), underscores (_) ou tirets (-).', '3–30 characters using letters, digits, dots (.), underscores (_), or hyphens (-).') }}
                    </span>
                    <input
                      id="profile-username"
                      name="username"
                      type="text"
                      [(ngModel)]="username"
                      (blur)="onUsernameBlur()"
                      (input)="onUsernameInput()"
                      required
                      minlength="3"
                      maxlength="30"
                      pattern="[A-Za-z0-9._-]{3,30}"
                      autocomplete="username"
                      autocorrect="off"
                      autocapitalize="none"
                      spellcheck="false"
                      enterkeyhint="next"
                      [attr.aria-invalid]="usernameError() ? 'true' : 'false'"
                      [attr.aria-describedby]="usernameError() ? 'profile-username-hint profile-username-error' : 'profile-username-hint'"
                      class="w-full h-11 px-3.5 rounded border bg-surface font-code text-[14px] text-on-surface placeholder:text-on-surface-muted focus:border-on-surface focus:outline-none transition-colors"
                      [ngClass]="usernameError() ? 'border-verdict-wa' : 'border-outline'"
                    />
                    @if (usernameError()) {
                      <p id="profile-username-error" role="alert" class="font-body text-[12.5px] text-on-verdict-wa-bg">
                        {{ usernameError() }}
                      </p>
                    }
                  </div>

                  <!-- Read-only Email -->
                  <div class="flex flex-col gap-1.5">
                    <div class="flex items-center justify-between gap-2">
                      <label for="profile-email" class="font-label text-[13.5px] font-medium text-on-surface">
                        {{ i18n.pick('Email institutionnel', 'Institutional email') }}
                      </label>
                      <span class="font-code text-[10.5px] uppercase tracking-[0.1em] text-on-surface-muted">{{ i18n.pick('Lecture seule', 'Read-only') }}</span>
                    </div>
                    <input
                      id="profile-email"
                      name="email"
                      type="email"
                      [value]="email()"
                      readonly
                      aria-readonly="true"
                      class="w-full h-11 px-3.5 rounded border border-outline bg-surface-subtle font-code text-[13.5px] text-on-surface-muted cursor-not-allowed"
                    />
                  </div>

                  <!-- Bio / Headline -->
                  <div class="flex flex-col gap-1.5">
                    <div class="flex items-center justify-between gap-2">
                      <label for="profile-bio" class="font-label text-[13.5px] font-medium text-on-surface">
                        {{ i18n.pick('Bio / Titre', 'Bio / Headline') }}
                      </label>
                      <span
                        class="font-code text-[11px] tabular-nums"
                        [ngClass]="bio.length > 180 ? 'text-on-surface font-medium' : 'text-on-surface-muted'"
                      >
                        {{ bio.length }}/200
                      </span>
                    </div>
                    <span id="profile-bio-hint" class="font-body text-[12.5px] text-on-surface-muted">
                      {{ i18n.pick('Courte présentation affichée sur votre carte de profil (filière, spécialité, matières…).', 'Optional short tagline shown on your profile card (e.g. major, specialization, or favorite topic).') }}
                    </span>
                    <textarea
                      id="profile-bio"
                      name="bio"
                      rows="3"
                      maxlength="200"
                      [(ngModel)]="bio"
                      (input)="clearProfileFeedback()"
                      aria-describedby="profile-bio-hint"
                      placeholder="Software Engineering student · Dynamic programming & Java"
                      class="w-full px-3.5 py-2.5 rounded border border-outline bg-surface font-body text-[14px] text-on-surface placeholder:text-on-surface-muted focus:border-on-surface focus:outline-none transition-colors resize-y min-h-[84px]"
                    ></textarea>
                  </div>

                  <!-- Feedback Banner -->
                  @if (profileError()) {
                    <div role="alert" class="rounded border border-verdict-wa bg-verdict-wa-bg px-md py-sm font-body text-[13px] text-on-verdict-wa-bg">
                      {{ profileError() }}
                    </div>
                  }
                  @if (profileSaved()) {
                    <div role="status" aria-live="polite" class="rounded border border-verdict-accepted bg-verdict-accepted-bg px-md py-sm font-body text-[13px] text-on-verdict-accepted-bg flex items-center gap-2">
                      <svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                        <polyline points="20 6 9 17 4 12"/>
                      </svg>
                      <span>{{ i18n.pick('Modifications du profil enregistrées avec succès.', 'Profile changes saved successfully.') }}</span>
                    </div>
                  }

                  <!-- Action Footer -->
                  <div class="pt-md border-t border-outline flex flex-wrap items-center justify-end gap-sm">
                    <button
                      type="button"
                      (click)="resetProfileForm()"
                      [disabled]="savingProfile() || !hasUnsavedProfileChanges()"
                      class="ca-action-btn !h-10 !px-4"
                    >
                      {{ i18n.pick('Annuler', 'Discard changes') }}
                    </button>
                    <button
                      type="submit"
                      [disabled]="savingProfile()"
                      class="ca-action-btn-primary !h-10 !px-5"
                    >
                      {{ savingProfile() ? i18n.pick('Enregistrement…', 'Saving…') : i18n.pick('Enregistrer', 'Save changes') }}
                    </button>
                  </div>
                </form>
              </section>

              <!-- Card 2: Password Security Form -->
              <section caSpotlight class="ca-card ca-spotlight p-xl">
                <div class="pb-lg mb-lg border-b border-outline flex flex-col gap-0.5">
                  <span class="font-code text-[10.5px] uppercase tracking-[0.14em] text-on-surface-muted">{{ i18n.pick('02 · Sécurité du compte', '02 · Account Security') }}</span>
                  <h2 id="profile-security-heading" class="font-title text-[18px] font-semibold tracking-[-0.02em] text-on-surface">
                    {{ i18n.pick('Changer le mot de passe', 'Change password') }}
                  </h2>
                </div>

                <form
                  aria-labelledby="profile-security-heading"
                  (ngSubmit)="changePassword()"
                  novalidate
                  class="flex flex-col gap-lg"
                >
                  <!-- Current Password -->
                  <div class="flex flex-col gap-1.5">
                    <label for="current-password" class="font-label text-[13.5px] font-medium text-on-surface">
                      {{ i18n.pick('Mot de passe actuel', 'Current password') }} <span aria-hidden="true" class="text-on-surface-muted">*</span>
                    </label>
                    <div class="relative">
                      <input
                        id="current-password"
                        name="currentPassword"
                        [type]="showCurrentPassword() ? 'text' : 'password'"
                        [(ngModel)]="currentPassword"
                        (input)="clearPasswordFeedback()"
                        required
                        autocomplete="current-password"
                        enterkeyhint="next"
                        class="w-full h-11 pl-3.5 pr-12 rounded border border-outline bg-surface font-body text-[14px] text-on-surface focus:border-on-surface focus:outline-none transition-colors"
                      />
                      <button
                        type="button"
                        (click)="showCurrentPassword.set(!showCurrentPassword())"
                        [attr.aria-pressed]="showCurrentPassword()"
                        [attr.aria-label]="showCurrentPassword() ? 'Hide current password' : 'Show current password'"
                        class="absolute right-2 top-1/2 -translate-y-1/2 h-8 px-2 rounded text-on-surface-muted hover:text-on-surface font-code text-[11px] transition-colors"
                      >
                        {{ showCurrentPassword() ? i18n.pick('Masquer', 'Hide') : i18n.pick('Afficher', 'Show') }}
                      </button>
                    </div>
                  </div>

                  <div class="grid grid-cols-1 sm:grid-cols-2 gap-lg">
                    <!-- New Password -->
                    <div class="flex flex-col gap-1.5">
                      <label for="new-password" class="font-label text-[13.5px] font-medium text-on-surface">
                        {{ i18n.pick('Nouveau mot de passe', 'New password') }} <span aria-hidden="true" class="text-on-surface-muted">*</span>
                      </label>
                      <span id="new-password-hint" class="font-body text-[12px] text-on-surface-muted">
                        {{ i18n.pick('Minimum 8 caractères.', 'Minimum 8 characters.') }}
                      </span>
                      <div class="relative">
                        <input
                          id="new-password"
                          name="newPassword"
                          [type]="showNewPassword() ? 'text' : 'password'"
                          [(ngModel)]="newPassword"
                          (input)="clearPasswordFeedback()"
                          required
                          minlength="8"
                          maxlength="128"
                          autocomplete="new-password"
                          aria-describedby="new-password-hint"
                          enterkeyhint="next"
                          class="w-full h-11 pl-3.5 pr-12 rounded border border-outline bg-surface font-body text-[14px] text-on-surface focus:border-on-surface focus:outline-none transition-colors"
                        />
                        <button
                          type="button"
                          (click)="showNewPassword.set(!showNewPassword())"
                          [attr.aria-pressed]="showNewPassword()"
                          [attr.aria-label]="showNewPassword() ? 'Hide new password' : 'Show new password'"
                          class="absolute right-2 top-1/2 -translate-y-1/2 h-8 px-2 rounded text-on-surface-muted hover:text-on-surface font-code text-[11px] transition-colors"
                        >
                          {{ showNewPassword() ? i18n.pick('Masquer', 'Hide') : i18n.pick('Afficher', 'Show') }}
                        </button>
                      </div>
                    </div>

                    <!-- Confirm New Password -->
                    <div class="flex flex-col gap-1.5">
                      <label for="confirm-password" class="font-label text-[13.5px] font-medium text-on-surface">
                        {{ i18n.pick('Confirmer le mot de passe', 'Confirm new password') }} <span aria-hidden="true" class="text-on-surface-muted">*</span>
                      </label>
                      <span class="font-body text-[12px] text-on-surface-muted">
                        {{ i18n.pick('Saisissez à nouveau le nouveau mot de passe.', 'Re-enter your new password to confirm.') }}
                      </span>
                      <input
                        id="confirm-password"
                        name="confirmPassword"
                        [type]="showNewPassword() ? 'text' : 'password'"
                        [(ngModel)]="confirmPassword"
                        (input)="clearPasswordFeedback()"
                        required
                        minlength="8"
                        maxlength="128"
                        autocomplete="new-password"
                        enterkeyhint="done"
                        class="w-full h-11 px-3.5 rounded border border-outline bg-surface font-body text-[14px] text-on-surface focus:border-on-surface focus:outline-none transition-colors"
                      />
                    </div>
                  </div>

                  @if (passwordError()) {
                    <div role="alert" class="rounded border border-verdict-wa bg-verdict-wa-bg px-md py-sm font-body text-[13px] text-on-verdict-wa-bg">
                      {{ passwordError() }}
                    </div>
                  }
                  @if (passwordSaved()) {
                    <div role="status" aria-live="polite" class="rounded border border-verdict-accepted bg-verdict-accepted-bg px-md py-sm font-body text-[13px] text-on-verdict-accepted-bg flex items-center gap-2">
                      <svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                        <polyline points="20 6 9 17 4 12"/>
                      </svg>
                      <span>{{ i18n.pick('Mot de passe mis à jour avec succès.', 'Password updated successfully.') }}</span>
                    </div>
                  }

                  <div class="pt-md border-t border-outline flex justify-end">
                    <button
                      type="submit"
                      [disabled]="savingPassword()"
                      class="ca-action-btn-primary !h-10 !px-5"
                    >
                      {{ savingPassword() ? i18n.pick('Mise à jour…', 'Updating…') : i18n.pick('Mettre à jour', 'Update password') }}
                    </button>
                  </div>
                </form>
              </section>
            </div>
              </div>
            </div>

            <!-- Section B: GitHub-Style Exercise Contribution Heatmap (STUDENTS ONLY) -->
            @if (isStudent()) {
              <div
                [style.order]="activityOnTop() ? 1 : 2"
                draggable="true"
                (dragstart)="onSectionDragStart('activity', $event)"
                (dragover)="onSectionDragOver('activity', $event)"
                (dragleave)="onSectionDragLeave('activity')"
                (drop)="onSectionDrop('activity', $event)"
                (dragend)="onSectionDragEnd()"
                class="flex flex-col gap-3 rounded-lg transition-all duration-200"
                [ngClass]="dragOverSection() === 'activity' ? 'ring-2 ring-on-surface/50 ring-offset-4 ring-offset-surface-subtle' : ''"
              >
                <div class="flex items-center justify-between gap-2 px-1">
                  <span class="inline-flex items-center gap-2 font-code text-[10.5px] uppercase tracking-[0.14em] text-on-surface-muted cursor-grab active:cursor-grabbing select-none" title="Drag to swap section order">
                    <svg class="w-3.5 h-3.5 opacity-70" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                      <circle cx="9" cy="6" r="1.5"/><circle cx="15" cy="6" r="1.5"/>
                      <circle cx="9" cy="12" r="1.5"/><circle cx="15" cy="12" r="1.5"/>
                      <circle cx="9" cy="18" r="1.5"/><circle cx="15" cy="18" r="1.5"/>
                    </svg>
                    <span>{{ i18n.pick('Graphique d’activité · Glisser pour réorganiser', 'Activity Heatmap · Drag to reorder') }}</span>
                  </span>
                </div>
                <app-activity-heatmap
                  [data]="activity()"
                  [loading]="activityLoading()"
                  [role]="auth.role()"
                  [position]="activityOnTop() ? 'top' : 'bottom'"
                  [showMoveControl]="true"
                  (togglePosition)="toggleSectionOrder()"
                />
              </div>
            }
          </div>
        }
      </div>
    </div>
  `
})
export class ProfileComponent implements OnInit {
  readonly auth = inject(AuthService);
  readonly theme = inject(ThemeService);
  readonly seasonService = inject(SeasonService);
  readonly i18n = inject(I18nService);
  private readonly toast = inject(ToastService);
  private readonly api = inject(ApiService);

  readonly loading = signal(true);
  readonly activityLoading = signal(true);
  readonly activity = signal<ProfileActivityResponse | null>(null);
  readonly activityOnTop = signal(false);
  readonly dragOverSection = signal<'profile' | 'activity' | null>(null);
  private draggingSection: 'profile' | 'activity' | null = null;
  readonly email = signal('');
  readonly avatarUrl = signal<string | null>(null);
  readonly isDraggingPhoto = signal(false);

  // Editable form model
  username = '';
  bio = '';
  preferredLanguage: 'java' | 'python' = 'java';

  // Saved snapshot for dirty-checking & discard
  private initialUsername = '';
  private initialBio = '';
  private initialAvatarUrl: string | null = null;
  private initialPreferredLanguage: 'java' | 'python' = 'java';

  // Profile form state
  readonly savingProfile = signal(false);
  readonly profileSaved = signal(false);
  readonly profileError = signal('');
  readonly usernameError = signal('');
  readonly photoError = signal('');
  private usernameBlurred = false;

  // Password form state
  currentPassword = '';
  newPassword = '';
  confirmPassword = '';
  readonly showCurrentPassword = signal(false);
  readonly showNewPassword = signal(false);
  readonly savingPassword = signal(false);
  readonly passwordSaved = signal(false);
  readonly passwordError = signal('');

  readonly workspacePath = computed(() =>
    this.auth.role() === 'TEACHER' ? '/dashboard' : '/problems'
  );
  readonly isStudent = computed(() => this.auth.role() === 'STUDENT');

  // Automatic daily quote (rotates automatically every calendar day at midnight)
  readonly currentQuote = computed(() => {
    const idx = Math.abs(this.seasonService.calendarDayIndex()) % CS_QUOTES.length;
    return CS_QUOTES[idx];
  });

  ngOnInit() {
    this.loadSavedLayoutOrder();
    this.api.getMyProfile().subscribe({
      next: (profile) => {
        this.applySnapshot(profile);
        this.auth.updateCurrentUser(profile);
        this.loading.set(false);
      },
      error: () => {
        const fallback = this.auth.user();
        if (fallback) {
          this.applySnapshot(fallback);
        }
        this.loading.set(false);
      }
    });

    if (this.isStudent()) {
      this.api.getMyProfileActivity().subscribe({
        next: (res) => {
          this.activity.set(res);
          this.activityLoading.set(false);
        },
        error: () => {
          this.activity.set({
            totalCount: 0,
            acceptedCount: 0,
            activeDays: 0,
            currentStreak: 0,
            longestStreak: 0,
            days: []
          });
          this.activityLoading.set(false);
        }
      });
    } else {
      this.activityLoading.set(false);
    }
  }

  hasUnsavedProfileChanges(): boolean {
    return (
      this.username.trim() !== this.initialUsername ||
      this.bio.trim() !== this.initialBio ||
      this.avatarUrl() !== this.initialAvatarUrl ||
      this.preferredLanguage !== this.initialPreferredLanguage
    );
  }

  toggleSectionOrder() {
    const next = !this.activityOnTop();
    this.activityOnTop.set(next);
    this.saveLayoutOrder(next);
  }

  onSectionDragStart(section: 'profile' | 'activity', event: DragEvent) {
    this.draggingSection = section;
    event.dataTransfer?.setData('text/plain', section);
    if (event.dataTransfer) {
      event.dataTransfer.effectAllowed = 'move';
    }
  }

  onSectionDragOver(target: 'profile' | 'activity', event: DragEvent) {
    if (!this.draggingSection || this.draggingSection === target) return;
    event.preventDefault();
    this.dragOverSection.set(target);
  }

  onSectionDragLeave(target: 'profile' | 'activity') {
    if (this.dragOverSection() === target) {
      this.dragOverSection.set(null);
    }
  }

  onSectionDrop(target: 'profile' | 'activity', event: DragEvent) {
    if (!this.draggingSection || this.draggingSection === target) return;
    event.preventDefault();
    this.toggleSectionOrder();
    this.dragOverSection.set(null);
    this.draggingSection = null;
  }

  onSectionDragEnd() {
    this.dragOverSection.set(null);
    this.draggingSection = null;
  }

  private layoutStorageKey(): string {
    const uid = this.auth.user()?.id ?? 'user';
    return `codearena.profile.activityOnTop.v1:${uid}`;
  }

  private loadSavedLayoutOrder() {
    try {
      this.activityOnTop.set(localStorage.getItem(this.layoutStorageKey()) === '1');
    } catch {
      this.activityOnTop.set(false);
    }
  }

  private saveLayoutOrder(onTop: boolean) {
    try {
      localStorage.setItem(this.layoutStorageKey(), onTop ? '1' : '0');
    } catch {
      // Ignore storage errors
    }
  }

  onUsernameBlur() {
    this.usernameBlurred = true;
    this.validateUsernameField();
  }

  onUsernameInput() {
    this.clearProfileFeedback();
    if (this.usernameBlurred && this.usernameError()) {
      this.validateUsernameField();
    }
  }

  clearProfileFeedback() {
    this.profileSaved.set(false);
    this.profileError.set('');
  }

  clearPasswordFeedback() {
    this.passwordSaved.set(false);
    this.passwordError.set('');
  }

  resetProfileForm() {
    this.username = this.initialUsername;
    this.bio = this.initialBio;
    this.avatarUrl.set(this.initialAvatarUrl);
    this.preferredLanguage = this.initialPreferredLanguage;
    this.usernameError.set('');
    this.photoError.set('');
    this.clearProfileFeedback();
  }

  onDragOver(event: DragEvent) {
    event.preventDefault();
    this.isDraggingPhoto.set(true);
  }

  onDragLeave(event: DragEvent) {
    event.preventDefault();
    this.isDraggingPhoto.set(false);
  }

  onDrop(event: DragEvent) {
    event.preventDefault();
    this.isDraggingPhoto.set(false);
    const file = event.dataTransfer?.files?.[0];
    if (file) {
      this.processPhotoFile(file);
    }
  }

  onFileSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (file) {
      this.processPhotoFile(file);
    }
    input.value = '';
  }

  removePhoto() {
    this.avatarUrl.set(null);
    this.photoError.set('');
    this.clearProfileFeedback();
    this.toast.info(this.i18n.pick('Photo retirée', 'Photo removed'), this.i18n.pick('Enregistrez pour confirmer.', 'Save changes to apply.'), 2600);
  }

  saveProfile() {
    this.usernameBlurred = true;
    this.clearProfileFeedback();
    if (!this.validateUsernameField()) {
      this.toast.error(this.i18n.pick('Nom d’utilisateur invalide', 'Invalid username'), this.usernameError());
      return;
    }

    const trimmedBio = this.bio.trim();
    if (trimmedBio.length > 200) {
      const msg = this.i18n.pick('La bio doit contenir au maximum 200 caractères.', 'Bio must be at most 200 characters.');
      this.profileError.set(msg);
      this.toast.error(this.i18n.pick('Validation', 'Validation'), msg);
      return;
    }

    this.savingProfile.set(true);
    this.api
      .updateMyProfile({
        username: this.username.trim(),
        bio: trimmedBio.length > 0 ? trimmedBio : null,
        avatarUrl: this.avatarUrl(),
        preferredLanguage: this.preferredLanguage
      })
      .subscribe({
        next: (updated) => {
          this.applySnapshot(updated);
          this.auth.updateCurrentUser(updated);
          this.savingProfile.set(false);
          this.profileSaved.set(true);
          this.toast.success(
            this.i18n.pick('Profil mis à jour !', 'Profile updated!'),
            this.i18n.pick('Vos modifications ont été enregistrées.', 'Your changes have been saved.')
          );
        },
        error: (err) => {
          this.savingProfile.set(false);
          const msg = this.toast.extractApiError(err, 'Impossible d’enregistrer le profil.', 'Unable to save profile changes.');
          this.profileError.set(msg);
          this.toast.error(this.i18n.pick('Enregistrement échoué', 'Save failed'), msg);
        }
      });
  }

  changePassword() {
    this.clearPasswordFeedback();
    if (!this.currentPassword) {
      const msg = this.i18n.pick('Veuillez saisir votre mot de passe actuel.', 'Please enter your current password.');
      this.passwordError.set(msg);
      this.toast.warning(this.i18n.pick('Champ requis', 'Required field'), msg);
      return;
    }
    if (this.newPassword.length < 8 || this.newPassword.length > 128) {
      const msg = this.i18n.pick('Le nouveau mot de passe doit contenir entre 8 et 128 caractères.', 'New password must be between 8 and 128 characters.');
      this.passwordError.set(msg);
      this.toast.warning(this.i18n.pick('Mot de passe invalide', 'Invalid password'), msg);
      return;
    }
    if (this.newPassword !== this.confirmPassword) {
      const msg = this.i18n.pick('Le nouveau mot de passe et sa confirmation ne correspondent pas.', 'New password and confirmation do not match.');
      this.passwordError.set(msg);
      this.toast.warning(this.i18n.pick('Confirmation incorrecte', 'Mismatch'), msg);
      return;
    }
    if (this.newPassword === this.currentPassword) {
      const msg = this.i18n.pick('Le nouveau mot de passe doit être différent de l’actuel.', 'New password must be different from your current password.');
      this.passwordError.set(msg);
      this.toast.warning(this.i18n.pick('Mot de passe inchangé', 'Unchanged password'), msg);
      return;
    }

    this.savingPassword.set(true);
    this.api
      .changeMyPassword({
        currentPassword: this.currentPassword,
        newPassword: this.newPassword
      })
      .subscribe({
        next: () => {
          this.currentPassword = '';
          this.newPassword = '';
          this.confirmPassword = '';
          this.savingPassword.set(false);
          this.passwordSaved.set(true);
          this.toast.success(
            this.i18n.pick('Mot de passe modifié !', 'Password updated!'),
            this.i18n.pick('Votre nouveau mot de passe est actif.', 'Your new password is active.')
          );
        },
        error: (err) => {
          this.savingPassword.set(false);
          const msg = this.toast.extractApiError(err, 'Impossible de modifier le mot de passe.', 'Unable to update password.');
          this.passwordError.set(msg);
          this.toast.error(this.i18n.pick('Échec de la mise à jour', 'Update failed'), msg);
        }
      });
  }

  private validateUsernameField(): boolean {
    const value = this.username.trim();
    if (!USERNAME_REGEX.test(value)) {
      this.usernameError.set(this.i18n.pick('3 à 30 caractères : lettres, chiffres, ., _, ou -.', 'Enter 3–30 characters using only letters, digits, ., _, or -.'));
      return false;
    }
    this.usernameError.set('');
    return true;
  }

  private applySnapshot(user: {
    username: string;
    email?: string;
    bio?: string | null;
    avatarUrl?: string | null;
    preferredLanguage?: 'java' | 'python' | null;
  }) {
    this.username = user.username ?? '';
    this.email.set(user.email ?? '');
    this.bio = user.bio ?? '';
    this.avatarUrl.set(user.avatarUrl ?? null);
    this.preferredLanguage = user.preferredLanguage === 'python' ? 'python' : 'java';

    this.initialUsername = this.username.trim();
    this.initialBio = this.bio.trim();
    this.initialAvatarUrl = this.avatarUrl();
    this.initialPreferredLanguage = this.preferredLanguage;
  }

  private processPhotoFile(file: File) {
    this.photoError.set('');
    this.clearProfileFeedback();

    if (!ALLOWED_MIME_TYPES.has(file.type)) {
      this.photoError.set('Unsupported format. Please choose a PNG, JPEG, or WebP image.');
      return;
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      this.photoError.set('Image exceeds 5 MB. Please choose a smaller photo.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : null;
      if (!dataUrl) {
        this.photoError.set('Could not read the selected image.');
        return;
      }
      this.resizeSquareAvatar(dataUrl);
    };
    reader.onerror = () => {
      this.photoError.set('Could not read the selected image.');
    };
    reader.readAsDataURL(file);
  }

  private resizeSquareAvatar(sourceDataUrl: string) {
    const img = new Image();
    img.onload = () => {
      const size = 256;
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        this.photoError.set('Browser image processing is unavailable.');
        return;
      }

      // Center-crop to square before drawing to 256x256
      const minSide = Math.min(img.width, img.height);
      const sx = Math.floor((img.width - minSide) / 2);
      const sy = Math.floor((img.height - minSide) / 2);

      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, size, size);
      ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);

      const compressed = canvas.toDataURL('image/jpeg', 0.86);
      if (compressed.length > 350_000) {
        this.photoError.set('Compressed image is still too large. Please try another photo.');
        return;
      }
      this.avatarUrl.set(compressed);
      this.toast.info(
        this.i18n.pick('Photo prête', 'Photo ready'),
        this.i18n.pick('Cliquez sur « Enregistrer » pour valider votre nouvelle photo.', 'Click “Save changes” to apply your new photo.'),
        3200
      );
    };
    img.onerror = () => {
      this.photoError.set('Invalid image file.');
    };
    img.src = sourceDataUrl;
  }
}
