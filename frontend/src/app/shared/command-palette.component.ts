import {
  Component,
  ElementRef,
  HostListener,
  OnDestroy,
  OnInit,
  ViewChild,
  computed,
  inject,
  signal
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { Subscription } from 'rxjs';
import { AuthService } from '../core/auth.service';
import { ApiService } from '../core/api.service';
import { ThemeService } from '../core/theme.service';
import { I18nService } from '../core/i18n.service';
import { ProblemSummary } from '../core/models';
import { CommandPaletteService } from './command-palette.service';

interface PaletteAction {
  id: string;
  group: 'Navigation' | 'Problems' | 'Preferences';
  label: string;
  hint: string;
  keywords: string;
  run: () => void;
}

@Component({
  selector: 'app-command-palette',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <dialog
      #paletteDialog
      class="ca-dialog"
      closedby="any"
      aria-labelledby="cmd-palette-title"
      (pointerdown)="onDialogPointerDown($event)"
      (pointerup)="onDialogPointerUp($event)"
      (close)="onNativeClose()"
    >
      <h2 id="cmd-palette-title" class="sr-only">Command palette</h2>

      <!-- Search Header -->
      <div class="flex items-center gap-3 px-4 py-3.5 border-b border-outline bg-surface">
        <svg class="w-4 h-4 shrink-0 text-on-surface-muted" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <circle cx="11" cy="11" r="8"/>
          <path d="m21 21-4.3-4.3"/>
        </svg>
        <input
          #searchInput
          type="search"
          autofocus
          autocomplete="off"
          spellcheck="false"
          [ngModel]="query()"
          (ngModelChange)="onQueryChange($event)"
          (keydown)="onInputKeydown($event)"
          [placeholder]="i18n.pick('Aller à une page, chercher un exercice, changer de langue ou thème…', 'Jump to page, search problems, switch language or theme...')"
          [attr.aria-label]="i18n.pick('Rechercher des commandes et exercices', 'Search commands and problems')"
          class="w-full bg-transparent text-on-surface placeholder:text-on-surface-muted font-body text-[14.5px] focus:outline-none"
        />
        <button
          type="button"
          (click)="closePalette()"
          aria-label="Close command palette"
          class="ca-kbd hover:text-on-surface hover:border-on-surface transition-colors shrink-0"
        >
          ESC
        </button>
      </div>

      <!-- Command List -->
      <div class="flex-1 overflow-y-auto py-2 px-2 max-h-[380px]">
        @if (filteredActions().length === 0) {
          <div class="py-12 px-6 text-center flex flex-col items-center gap-2">
            <span class="font-code text-[11px] uppercase tracking-[0.14em] text-on-surface-muted">{{ i18n.pick('0 RÉSULTAT', '0 MATCHES') }}</span>
            <p class="font-body text-body-sm text-on-surface-muted">
              {{ i18n.pick('Aucune commande ou exercice pour « ' + query() + ' ».', 'No commands or problems match "' + query() + '".') }}
            </p>
          </div>
        } @else {
          @for (group of groupedActions(); track group.name) {
            <div class="mb-2 last:mb-0">
              <div class="px-2.5 pt-2 pb-1.5 font-code text-[10.5px] uppercase tracking-[0.14em] text-on-surface-muted">
                {{ groupLabel(group.name) }}
              </div>
              <div class="flex flex-col gap-0.5" role="listbox" [attr.aria-label]="group.name">
                @for (item of group.items; track item.action.id) {
                  <button
                    type="button"
                    role="option"
                    [attr.aria-selected]="activeIndex() === item.flatIndex"
                    (mouseenter)="activeIndex.set(item.flatIndex)"
                    (click)="execute(item.action)"
                    class="w-full px-3 py-2.5 rounded text-left flex items-center justify-between gap-4 transition-colors duration-150"
                    [ngClass]="activeIndex() === item.flatIndex
                      ? 'bg-primary text-on-primary'
                      : 'text-on-surface hover:bg-surface-subtle'"
                  >
                    <span class="font-body text-[14px] font-medium truncate">{{ item.action.label }}</span>
                    <span
                      class="font-code text-[11px] shrink-0"
                      [ngClass]="activeIndex() === item.flatIndex ? 'text-on-primary/75' : 'text-on-surface-muted'"
                    >
                      {{ item.action.hint }}
                    </span>
                  </button>
                }
              </div>
            </div>
          }
        }
      </div>

      <!-- Minimal Swiss Footer Bar -->
      <div class="px-4 py-2.5 border-t border-outline bg-surface-subtle flex items-center justify-between gap-4 font-code text-[11px] text-on-surface-muted">
        <div class="flex items-center gap-3">
          <span class="inline-flex items-center gap-1"><kbd class="ca-kbd">↑</kbd><kbd class="ca-kbd">↓</kbd> {{ i18n.pick('Naviguer', 'Navigate') }}</span>
          <span class="inline-flex items-center gap-1"><kbd class="ca-kbd">↵</kbd> {{ i18n.pick('Ouvrir', 'Open') }}</span>
        </div>
        <span class="hidden sm:inline uppercase tracking-[0.12em]">CodeArena Index</span>
      </div>
    </dialog>
  `
})
export class CommandPaletteComponent implements OnInit, OnDestroy {
  private readonly router = inject(Router);
  private readonly auth = inject(AuthService);
  private readonly api = inject(ApiService);
  private readonly theme = inject(ThemeService);
  readonly i18n = inject(I18nService);
  private readonly paletteService = inject(CommandPaletteService);

  @ViewChild('paletteDialog') dialogRef!: ElementRef<HTMLDialogElement>;
  @ViewChild('searchInput') searchInputRef?: ElementRef<HTMLInputElement>;

  readonly query = signal('');
  readonly activeIndex = signal(0);
  private readonly cachedProblems = signal<ProblemSummary[]>([]);
  private problemsLoadedForUser: string | null = null;
  private pointerDownOnBackdrop = false;
  private sub?: Subscription;

  private readonly supportsClosedBy =
    typeof HTMLDialogElement !== 'undefined' && 'closedBy' in HTMLDialogElement.prototype;
  private readonly supportsOverlayTransition =
    typeof CSS !== 'undefined' && typeof CSS.supports === 'function' && CSS.supports('overlay', 'auto');

  readonly allActions = computed<PaletteAction[]>(() => {
    const actions: PaletteAction[] = [];
    const role = this.auth.role();
    const fr = this.i18n.isFr();

    if (!role) {
      actions.push(
        { id: 'nav-home', group: 'Navigation', label: fr ? 'Accueil' : 'Home', hint: '/', keywords: 'landing start accueil home', run: () => this.navigate('/') },
        { id: 'nav-login', group: 'Navigation', label: fr ? 'Se connecter' : 'Sign in', hint: '/login', keywords: 'auth connexion login account', run: () => this.navigate('/login') },
        { id: 'nav-register', group: 'Navigation', label: fr ? 'Créer un compte étudiant' : 'Create student account', hint: '/register', keywords: 'signup inscription register', run: () => this.navigate('/register') }
      );
    } else if (role === 'STUDENT') {
      actions.push(
        { id: 'nav-problems', group: 'Navigation', label: fr ? 'Catalogue d’exercices' : 'Problem catalog', hint: '/problems', keywords: 'exercises algorithms code exercices problemes', run: () => this.navigate('/problems') },
        { id: 'nav-submissions', group: 'Navigation', label: fr ? 'Mes soumissions' : 'My submissions', hint: '/submissions', keywords: 'history verdicts runs soumissions historique', run: () => this.navigate('/submissions') },
        { id: 'nav-ranking', group: 'Navigation', label: fr ? 'Classement de classe' : 'Class ranking', hint: '/ranking', keywords: 'leaderboard standings score classement', run: () => this.navigate('/ranking') },
        { id: 'nav-classes', group: 'Navigation', label: fr ? 'Mes classes' : 'My classes', hint: '/classes', keywords: 'courses groups classes cours', run: () => this.navigate('/classes') },
        { id: 'nav-join', group: 'Navigation', label: fr ? 'Rejoindre une classe' : 'Join a class', hint: '/join', keywords: 'enroll code invite rejoindre classe', run: () => this.navigate('/join') }
      );
    } else if (role === 'TEACHER') {
      actions.push(
        { id: 'nav-dashboard', group: 'Navigation', label: fr ? 'Tableau de bord enseignant' : 'Teacher dashboard', hint: '/dashboard', keywords: 'overview stats analytics tableau bord dashboard', run: () => this.navigate('/dashboard') },
        { id: 'nav-classes', group: 'Navigation', label: fr ? 'Mes classes' : 'My classes', hint: '/classes', keywords: 'students roster classes etudiants', run: () => this.navigate('/classes') },
        { id: 'nav-creator', group: 'Navigation', label: fr ? 'Mes exercices' : 'My problems', hint: '/creator/problems', keywords: 'drafts authored exercises problemes brouillons', run: () => this.navigate('/creator/problems') },
        { id: 'nav-progress', group: 'Navigation', label: fr ? 'Matrice de progression par chapitre' : 'Chapter progress matrix', hint: '/creator/progress', keywords: 'progress chapter matrix students solved progression', run: () => this.navigate('/creator/progress') },
        { id: 'nav-new-problem', group: 'Navigation', label: fr ? 'Créer un nouvel exercice' : 'Author new problem', hint: '/creator/problems/new', keywords: 'create exercise tests ai generate creer exercice', run: () => this.navigate('/creator/problems/new') }
      );
    } else if (role === 'ADMIN') {
      actions.push(
        { id: 'nav-dashboard', group: 'Navigation', label: fr ? 'Tableau de bord admin' : 'Admin dashboard', hint: '/dashboard', keywords: 'overview metrics tableau bord admin', run: () => this.navigate('/dashboard') },
        { id: 'nav-review', group: 'Navigation', label: fr ? 'File de validation' : 'Problem review queue', hint: '/admin/problems', keywords: 'validate publish pending validation publier', run: () => this.navigate('/admin/problems') },
        { id: 'nav-admin-classes', group: 'Navigation', label: fr ? 'Gérer les classes' : 'Manage classes', hint: '/admin/classes', keywords: 'reassign teachers classes', run: () => this.navigate('/admin/classes') },
        { id: 'nav-users', group: 'Navigation', label: fr ? 'Gérer les utilisateurs' : 'Manage users', hint: '/admin/users', keywords: 'accounts roles students utilisateurs comptes', run: () => this.navigate('/admin/users') },
        { id: 'nav-new-problem', group: 'Navigation', label: fr ? 'Créer un exercice' : 'Author new problem', hint: '/creator/problems/new', keywords: 'create exercise creer', run: () => this.navigate('/creator/problems/new') }
      );
    }

    if (role === 'STUDENT') {
      for (const problem of this.cachedProblems()) {
        actions.push({
          id: `problem-${problem.id}`,
          group: 'Problems',
          label: `${problem.id}. ${problem.title}`,
          hint: `${problem.difficulty}${problem.solved ? (fr ? ' · RÉSOLU' : ' · SOLVED') : ''}`,
          keywords: `${problem.id} ${problem.difficulty} ${problem.tags.join(' ')}`,
          run: () => this.navigate(`/problems/${problem.id}`)
        });
      }
    }

    if (role === 'STUDENT' || role === 'TEACHER') {
      actions.push({
        id: 'pref-profile',
        group: 'Preferences',
        label: fr ? 'Profil & Personnalisation' : 'Profile & Personalization',
        hint: '/profile',
        keywords: 'profile avatar photo username rename bio password settings preferences personnalisation',
        run: () => this.navigate('/profile')
      });
    }

    actions.push({
      id: 'pref-lang',
      group: 'Preferences',
      label: fr ? 'Passer l’interface en anglais (English)' : 'Switch interface to French (Français)',
      hint: fr ? 'EN' : 'FR',
      keywords: 'language langue french english francais anglais fr en i18n',
      run: () => this.i18n.toggle()
    });

    actions.push({
      id: 'pref-theme',
      group: 'Preferences',
      label: this.theme.isDark()
        ? (fr ? 'Passer en mode clair' : 'Switch to Light Mode')
        : (fr ? 'Passer en mode sombre' : 'Switch to Dark Mode'),
      hint: this.theme.isDark() ? (fr ? 'CLAIR' : 'WHITE') : (fr ? 'SOMBRE' : 'CARBON'),
      keywords: 'theme dark light white mode appearance color sombre clair',
      run: () => this.theme.toggle()
    });

    if (role) {
      actions.push({
        id: 'pref-logout',
        group: 'Preferences',
        label: fr ? 'Déconnexion' : 'Sign out',
        hint: this.auth.user()?.username ?? 'SESSION',
        keywords: 'logout disconnect exit deconnexion quitter',
        run: () => {
          this.auth.logout().subscribe(() => this.router.navigate(['/login']));
        }
      });
    }

    return actions;
  });

  groupLabel(name: PaletteAction['group']): string {
    switch (name) {
      case 'Navigation': return this.i18n.pick('Navigation', 'Navigation');
      case 'Problems': return this.i18n.pick('Exercices', 'Problems');
      case 'Preferences': return this.i18n.pick('Préférences', 'Preferences');
    }
  }

  readonly filteredActions = computed<PaletteAction[]>(() => {
    const q = this.query().trim().toLowerCase();
    const list = this.allActions();
    if (!q) {
      // Show navigation, preferences, and up to 6 problems by default so the palette stays compact
      let shownProblems = 0;
      return list.filter((item) => {
        if (item.group !== 'Problems') return true;
        shownProblems += 1;
        return shownProblems <= 6;
      });
    }
    return list.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.hint.toLowerCase().includes(q) ||
        item.keywords.toLowerCase().includes(q)
    );
  });

  readonly groupedActions = computed(() => {
    const items = this.filteredActions();
    const order: PaletteAction['group'][] = ['Navigation', 'Problems', 'Preferences'];
    const groups: { name: PaletteAction['group']; items: { action: PaletteAction; flatIndex: number }[] }[] = [];
    let flatIndex = 0;

    for (const groupName of order) {
      const matching = items.filter((a) => a.group === groupName);
      if (matching.length > 0) {
        groups.push({
          name: groupName,
          items: matching.map((action) => ({ action, flatIndex: flatIndex++ }))
        });
      }
    }
    return groups;
  });

  ngOnInit() {
    this.sub = this.paletteService.open$.subscribe(() => this.openPalette());
  }

  ngOnDestroy() {
    this.sub?.unsubscribe();
  }

  @HostListener('window:keydown', ['$event'])
  onGlobalKeydown(event: KeyboardEvent) {
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      this.togglePalette();
    }
  }

  togglePalette() {
    const dialog = this.dialogRef?.nativeElement;
    if (!dialog) return;
    if (dialog.open) {
      this.closePalette();
    } else {
      this.openPalette();
    }
  }

  openPalette() {
    const dialog = this.dialogRef?.nativeElement;
    if (!dialog || dialog.open) return;

    this.query.set('');
    this.activeIndex.set(0);
    this.loadProblemsIfNeeded();
    dialog.showModal();
    requestAnimationFrame(() => this.searchInputRef?.nativeElement.focus());
  }

  closePalette() {
    const dialog = this.dialogRef?.nativeElement;
    if (!dialog || !dialog.open) return;

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (this.supportsOverlayTransition || reducedMotion) {
      dialog.close();
      return;
    }

    dialog.setAttribute('data-closing', '');
    const animations = dialog.getAnimations({ subtree: true });
    Promise.allSettled(animations.map((a) => a.finished)).then(() => {
      dialog.removeAttribute('data-closing');
      if (dialog.open) {
        dialog.close();
      }
    });
  }

  onNativeClose() {
    this.dialogRef?.nativeElement.removeAttribute('data-closing');
    this.query.set('');
    this.activeIndex.set(0);
  }

  onDialogPointerDown(event: PointerEvent) {
    if (this.supportsClosedBy) return;
    this.pointerDownOnBackdrop = event.target === this.dialogRef.nativeElement;
  }

  onDialogPointerUp(event: PointerEvent) {
    if (this.supportsClosedBy) return;
    if (this.pointerDownOnBackdrop && event.target === this.dialogRef.nativeElement) {
      this.closePalette();
    }
    this.pointerDownOnBackdrop = false;
  }

  onQueryChange(value: string) {
    this.query.set(value);
    this.activeIndex.set(0);
  }

  onInputKeydown(event: KeyboardEvent) {
    const total = this.filteredActions().length;
    if (total === 0) return;

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      this.activeIndex.update((i) => (i + 1) % total);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      this.activeIndex.update((i) => (i - 1 + total) % total);
    } else if (event.key === 'Enter') {
      event.preventDefault();
      const target = this.filteredActions()[this.activeIndex()];
      if (target) {
        this.execute(target);
      }
    }
  }

  execute(action: PaletteAction) {
    this.closePalette();
    action.run();
  }

  private navigate(path: string) {
    this.router.navigateByUrl(path);
  }

  private loadProblemsIfNeeded() {
    const user = this.auth.user();
    if (!user || user.role !== 'STUDENT') {
      this.cachedProblems.set([]);
      this.problemsLoadedForUser = null;
      return;
    }
    if (this.problemsLoadedForUser === user.username && this.cachedProblems().length > 0) {
      return;
    }
    this.problemsLoadedForUser = user.username;
    this.api.getProblems({ page: 0, size: 30 }).subscribe({
      next: (res) => this.cachedProblems.set(res.items ?? []),
      error: () => {
        this.problemsLoadedForUser = null;
      }
    });
  }
}
