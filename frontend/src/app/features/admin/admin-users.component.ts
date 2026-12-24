import { Component, HostListener, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { AdminStudentSearchResult, ClassDto, ClassMemberDto, Role } from '../../core/models';
import { ApiService } from '../../core/api.service';
import { I18nService } from '../../core/i18n.service';
import { ToastService } from '../../core/toast.service';
import { RoleIconComponent } from '../../shared/role-icon.component';
import { SpotlightCardDirective } from '../../shared/spotlight-card.directive';
import { forkJoin, Observable } from 'rxjs';

export interface AdminUserRow {
  id: number;
  username: string;
  email: string;
  role: Role;
  active: boolean;
  submissionsCount: number;
  createdAt: string | null;
  classes?: { classId: number; className: string }[];
}

@Component({
  selector: 'app-admin-users',
  standalone: true,
  imports: [CommonModule, FormsModule, RoleIconComponent, SpotlightCardDirective],
  template: `
    <main class="w-full max-w-[1360px] mx-auto px-page-x py-2xl flex flex-col gap-xl ca-animate-in">
      <!-- Editorial Header -->
      <div class="flex flex-wrap items-end justify-between gap-lg pb-lg border-b border-outline">
        <div class="flex flex-col gap-xs">
          <div class="flex items-center gap-2 font-code text-[11px] uppercase tracking-[0.14em] text-on-surface-muted">
            <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/>
              <path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>
            </svg>
            <span>{{ i18n.pick('Administration · Annuaire', 'Administration · Directory') }}</span>
          </div>
          <h1 class="font-title font-semibold text-[32px] sm:text-[38px] leading-[1.08] tracking-[-0.035em] text-on-surface">
            {{ i18n.pick('Gérer les', 'Manage') }} <span class="font-editorial font-normal text-[38px] sm:text-[44px]">{{ i18n.pick('Utilisateurs.', 'Users.') }}</span>
          </h1>
          @if (loading) {
            <span class="inline-block h-4 w-36 rounded-sm ca-skeleton mt-1" aria-hidden="true"></span>
            <span class="sr-only">Loading user count</span>
          } @else {
            <p class="font-body text-body-sm text-on-surface-muted tabular-nums">
              {{ i18n.pick(filteredUsers.length + ' sur ' + users.length + ' comptes inscrits', 'Showing ' + filteredUsers.length + ' of ' + users.length + ' registered account' + (users.length !== 1 ? 's' : '')) }}
            </p>
          }
        </div>
      </div>

      <!-- 4-Column Architectural Summary Strip -->
      <section aria-label="Account summary" class="grid grid-cols-2 lg:grid-cols-4 gap-md ca-stagger">
        <div caSpotlight class="ca-card ca-kpi-card p-lg flex flex-col gap-1.5">
          <div class="flex items-center justify-between text-on-surface-muted">
            <span class="font-code text-[11px] uppercase tracking-wider">{{ i18n.pick('Total comptes', 'Total accounts') }}</span>
            <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/>
              <path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>
            </svg>
          </div>
          <span class="font-title font-semibold text-[28px] leading-none text-on-surface tabular-nums">{{ users.length }}</span>
        </div>

        <div caSpotlight class="ca-card ca-kpi-card p-lg flex flex-col gap-1.5">
          <div class="flex items-center justify-between text-on-surface-muted">
            <span class="font-label text-[12px] text-on-surface-muted">{{ i18n.pick('Étudiants', 'Students') }}</span>
            <app-role-icon role="STUDENT" size="sm" [framed]="false" />
          </div>
          <span class="font-title font-semibold text-[28px] leading-none text-on-surface tabular-nums">{{ countByRole('STUDENT') }}</span>
        </div>

        <div caSpotlight class="ca-card ca-kpi-card p-lg flex flex-col gap-1.5">
          <div class="flex items-center justify-between text-on-surface-muted">
            <span class="font-label text-[12px] text-on-surface-muted">{{ i18n.pick('Enseignants & Admins', 'Teachers & Admins') }}</span>
            <span class="inline-flex items-center gap-1">
              <app-role-icon role="TEACHER" size="sm" [framed]="false" />
              <app-role-icon role="ADMIN" size="sm" [framed]="false" />
            </span>
          </div>
          <span class="font-title font-semibold text-[28px] leading-none text-on-surface tabular-nums">
            {{ countByRole('TEACHER') + countByRole('ADMIN') }}
            <span class="font-body text-[12px] font-normal text-on-surface-muted ml-1">
              ({{ countByRole('TEACHER') }} {{ i18n.pick('profs', 'teachers') }} · {{ countByRole('ADMIN') }} admins)
            </span>
          </span>
        </div>

        <div caSpotlight class="ca-card ca-kpi-card p-lg flex flex-col gap-1.5">
          <div class="flex items-center justify-between text-on-surface-muted">
            <span class="font-code text-[11px] uppercase tracking-wider">{{ i18n.pick('Actifs / Bannis', 'Active / Banned') }}</span>
            <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <polyline points="20 6 9 17 4 12"/>
            </svg>
          </div>
          <div class="flex items-baseline gap-2">
            <span class="font-title font-semibold text-[28px] leading-none text-on-surface tabular-nums">{{ activeCount }}</span>
            <span class="font-code text-[12px] text-on-surface-muted tabular-nums">/ {{ bannedCount }} {{ i18n.pick('bannis', 'banned') }}</span>
          </div>
        </div>
      </section>

      <!-- Two-Row Overflow-Safe Filter Bar -->
      <div class="ca-card p-md flex flex-col gap-md">
        <div class="flex flex-col md:flex-row items-stretch md:items-center gap-sm">
          <!-- Search Box -->
          <div class="relative flex-1 min-w-0 flex items-center">
            <span class="absolute left-3 text-on-surface-muted pointer-events-none" aria-hidden="true">
              <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">
                <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
              </svg>
            </span>
            <input
              type="search"
              [(ngModel)]="searchQuery"
              aria-label="Search by username or email"
              [placeholder]="i18n.pick('Rechercher…', 'Search name, email, class…')"
              class="w-full pl-9 pr-8 py-2 rounded border border-outline bg-surface-subtle text-body-sm text-on-surface placeholder:text-on-surface-muted focus:bg-surface focus:border-on-surface focus:outline-none transition-colors"
            />
            @if (searchQuery) {
              <button
                type="button"
                (click)="searchQuery = ''"
                aria-label="Clear search"
                class="absolute right-2 inline-flex items-center justify-center w-6 h-6 rounded-sm text-on-surface-muted hover:text-on-surface transition-colors"
              >
                <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
                </svg>
              </button>
            }
          </div>

          <!-- Role Segmented Switcher -->
          <div role="group" aria-label="Filter by role" class="inline-flex items-center p-0.5 rounded border border-outline bg-surface-subtle shrink-0 overflow-x-auto">
            @for (r of roleOptions; track r.value) {
              <button
                type="button"
                (click)="roleFilter = r.value"
                [attr.aria-pressed]="roleFilter === r.value"
                class="px-3 py-1.5 rounded-sm font-label text-[12px] whitespace-nowrap transition-all duration-150"
                [ngClass]="roleFilter === r.value
                  ? 'bg-primary text-on-primary shadow-sm'
                  : 'text-on-surface-muted hover:text-on-surface'"
              >
                {{ i18n.pick(r.labelFr, r.labelEn) }}
              </button>
            }
          </div>

          <!-- Status Segmented Switcher -->
          <div role="group" aria-label="Filter by status" class="inline-flex items-center p-0.5 rounded border border-outline bg-surface-subtle shrink-0">
            @for (st of statusOptions; track st.value) {
              <button
                type="button"
                (click)="statusFilter = st.value"
                [attr.aria-pressed]="statusFilter === st.value"
                class="px-2.5 py-1.5 rounded-sm font-label text-[12px] whitespace-nowrap transition-all duration-150"
                [ngClass]="statusFilter === st.value
                  ? 'bg-surface text-on-surface shadow-sm font-semibold border border-outline'
                  : 'text-on-surface-muted hover:text-on-surface border border-transparent'"
              >
                {{ i18n.pick(st.labelFr, st.labelEn) }}
              </button>
            }
          </div>
        </div>
      </div>

      @if (actionSuccessMessage) {
        <div role="status" class="rounded-md border border-verdict-accepted bg-verdict-accepted-bg px-lg py-md flex items-center justify-between gap-md font-body text-body-sm text-on-verdict-accepted-bg ca-animate-in">
          <span>{{ actionSuccessMessage }}</span>
          <button type="button" (click)="actionSuccessMessage = ''" aria-label="Dismiss message" class="opacity-70 hover:opacity-100 font-code text-[12px]">✕</button>
        </div>
      }
      @if (actionErrorMessage && !userToBan) {
        <div role="alert" class="rounded-md border border-verdict-wa bg-verdict-wa-bg px-lg py-md flex items-center justify-between gap-md font-body text-body-sm text-on-verdict-wa-bg ca-animate-in">
          <span>{{ actionErrorMessage }}</span>
          <button type="button" (click)="actionErrorMessage = ''" aria-label="Dismiss error" class="opacity-70 hover:opacity-100 font-code text-[12px]">✕</button>
        </div>
      }

      @if (loading) {
        <div aria-busy="true" class="w-full overflow-x-auto ca-card overflow-hidden">
          <span class="sr-only">Loading users...</span>
          <table class="w-full text-left border-collapse">
            <thead>
              <tr class="bg-surface-subtle border-b border-outline">
                <th scope="col" class="px-lg py-3 font-code text-[11px] uppercase tracking-wider text-on-surface-muted">User</th>
                <th scope="col" class="px-md py-3 font-code text-[11px] uppercase tracking-wider text-on-surface-muted">Classes</th>
                <th scope="col" class="px-md py-3 font-code text-[11px] uppercase tracking-wider text-on-surface-muted">Role</th>
                <th scope="col" class="px-md py-3 font-code text-[11px] uppercase tracking-wider text-on-surface-muted">Status</th>
                <th scope="col" class="px-md py-3 hidden sm:table-cell font-code text-[11px] uppercase tracking-wider text-on-surface-muted text-right">Subs</th>
                <th scope="col" class="px-md py-3 hidden md:table-cell font-code text-[11px] uppercase tracking-wider text-on-surface-muted text-right">Joined</th>
                <th scope="col" class="px-lg py-3 font-code text-[11px] uppercase tracking-wider text-on-surface-muted text-right">Actions</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-outline">
              @for (row of skeletonRows; track row) {
                <tr class="h-16">
                  @for (cell of skeletonCells; track cell) {
                    <td [ngClass]="skeletonColumnClass(cell)" class="px-lg py-md">
                      <span class="block h-4 rounded-sm ca-skeleton" [class.w-40]="cell === 0" [class.w-16]="cell !== 0"></span>
                    </td>
                  }
                </tr>
              }
            </tbody>
          </table>
        </div>
      } @else if (loadErrorMessage) {
        <div role="alert" class="min-h-40 rounded-md border border-verdict-wa bg-verdict-wa-bg px-lg py-md flex items-center font-body text-body-sm text-on-verdict-wa-bg">
          {{ loadErrorMessage }}
        </div>
      } @else if (filteredUsers.length === 0) {
        <div class="ca-card py-section px-xl flex flex-col items-center text-center gap-md">
          <span class="inline-flex items-center justify-center w-10 h-10 rounded-full border border-outline bg-surface-subtle text-on-surface-muted" aria-hidden="true">
            <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
              <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
            </svg>
          </span>
          <p class="font-body text-body-md text-on-surface-muted">No users match your current filters.</p>
          <button
            type="button"
            (click)="resetFilters()"
            class="inline-flex items-center justify-center px-lg py-sm rounded ca-btn-secondary font-label text-label-md"
          >
            Reset filters
          </button>
        </div>
      } @else {
        <!-- Users Table -->
        <div class="w-full ca-card overflow-hidden">
          <div class="w-full overflow-x-auto">
          <table class="w-full text-left border-collapse">
            <thead>
              <tr class="bg-surface-subtle border-b border-outline">
                <th scope="col" class="pl-md xl:pl-lg pr-sm py-3 font-label text-[11.5px] uppercase tracking-wider text-on-surface-muted">User</th>
                <th scope="col" class="px-sm py-3 font-label text-[11.5px] uppercase tracking-wider text-on-surface-muted">Classes</th>
                <th scope="col" class="px-sm py-3 w-28 font-label text-[11.5px] uppercase tracking-wider text-on-surface-muted">Role</th>
                <th scope="col" class="px-sm py-3 w-24 font-label text-[11.5px] uppercase tracking-wider text-on-surface-muted">Status</th>
                <th scope="col" class="px-sm py-3 w-16 text-right font-label text-[11.5px] uppercase tracking-wider text-on-surface-muted hidden xl:table-cell">Subs</th>
                <th scope="col" class="px-sm py-3 w-28 text-right font-label text-[11.5px] uppercase tracking-wider text-on-surface-muted hidden xl:table-cell">Joined</th>
                <th scope="col" class="pl-sm pr-md xl:pr-lg py-3 text-right font-label text-[11.5px] uppercase tracking-wider text-on-surface-muted">Actions</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-outline/70 ca-list-stagger">
              @for (u of filteredUsers; track u.id) {
                <tr class="group ca-row-hover transition-colors">
                  <!-- Role Icon Avatar + Username + Email (Clean Geist Typography) -->
                  <td class="pl-lg pr-sm py-3 align-middle">
                    <div class="flex items-center gap-3 min-w-0">
                      <app-role-icon [role]="u.role" size="md" class="group-hover:scale-105 transition-transform" />
                      <div class="flex flex-col min-w-0">
                        <span class="font-title font-medium text-[14.5px] tracking-[-0.01em] truncate" [ngClass]="u.active ? 'text-on-surface' : 'text-on-surface-muted line-through'">
                          {{ u.username }}
                        </span>
                        <span class="font-body text-[12px] text-on-surface-muted truncate">{{ u.email }}</span>
                      </div>
                    </div>
                  </td>

                  <!-- Classes Chips -->
                  <td class="px-sm py-3 align-middle">
                    @if (u.role === 'STUDENT' && (u.classes?.length ?? 0) > 0) {
                      <div class="flex flex-wrap items-center gap-1">
                        @for (c of u.classes ?? []; track c.classId) {
                          <span class="inline-flex items-center px-2 py-0.5 rounded-md border border-outline bg-surface-subtle font-body text-[11.5px] font-medium text-on-surface whitespace-nowrap">
                            {{ c.className }}
                          </span>
                        }
                      </div>
                    } @else {
                      <span class="font-body text-body-sm text-on-surface-muted">—</span>
                    }
                  </td>

                  <!-- Role Selector -->
                  <td class="px-sm py-3 align-middle">
                    <select
                      [ngModel]="u.role"
                      (ngModelChange)="changeRole(u, $event)"
                      [attr.aria-label]="'Role for ' + u.username"
                      class="h-8 px-2.5 rounded border border-outline bg-surface font-body text-[12.5px] font-medium text-on-surface hover:border-outline-strong focus:border-on-surface focus:outline-none transition-colors"
                    >
                      <option value="STUDENT">Student</option>
                      <option value="TEACHER">Teacher</option>
                      <option value="ADMIN">Admin</option>
                    </select>
                  </td>

                  <!-- Status Pill with Indicator Dot -->
                  <td class="px-sm py-3 align-middle">
                    @if (u.active) {
                      <span class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border border-verdict-accepted bg-verdict-accepted-bg text-on-verdict-accepted-bg font-label text-[11.5px] whitespace-nowrap">
                        <span class="w-1.5 h-1.5 rounded-full bg-emerald-500" aria-hidden="true"></span>
                        {{ i18n.pick('Actif', 'Active') }}
                      </span>
                    } @else {
                      <span class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border border-verdict-wa bg-verdict-wa-bg text-on-verdict-wa-bg font-label text-[11.5px] whitespace-nowrap">
                        <span class="w-1.5 h-1.5 rounded-full bg-rose-500" aria-hidden="true"></span>
                        {{ i18n.pick('Banni', 'Banned') }}
                      </span>
                    }
                  </td>

                  <!-- Submissions Count -->
                  <td class="px-sm py-3 align-middle text-right font-code text-[12.5px] tabular-nums hidden xl:table-cell" [ngClass]="u.submissionsCount > 0 ? 'text-on-surface font-semibold' : 'text-on-surface-muted'">
                    {{ u.submissionsCount }}
                  </td>

                  <!-- Joined Date -->
                  <td class="px-sm py-3 align-middle text-right font-body text-[12px] text-on-surface-muted whitespace-nowrap hidden xl:table-cell">
                    {{ u.createdAt ? (u.createdAt | date:'dd MMM yyyy') : '—' }}
                  </td>

                  <!-- Clean Single-Line Action Buttons (fits cleanly without horizontal overflow!) -->
                  <td class="pl-sm pr-md xl:pr-lg py-3 align-middle text-right">
                    <div class="inline-flex items-center justify-end gap-1.5 whitespace-nowrap">
                      @if (u.role === 'STUDENT') {
                        <button
                          type="button"
                          (click)="openManageClasses(u)"
                          class="ca-action-btn"
                          [attr.aria-label]="'Manage classes for ' + u.username"
                        >
                          <svg class="w-3.5 h-3.5 text-on-surface-muted" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                            <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/>
                          </svg>
                          <span>Classes</span>
                        </button>
                      }
                      @if (u.active) {
                        <button
                          type="button"
                          (click)="userToBan = u"
                          class="ca-action-btn-danger"
                        >
                          <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                            <circle cx="12" cy="12" r="9"/><line x1="5.6" y1="5.6" x2="18.4" y2="18.4"/>
                          </svg>
                          <span>{{ i18n.pick('Bannir', 'Ban') }}</span>
                        </button>
                      } @else {
                        <button
                          type="button"
                          (click)="unbanUser(u)"
                          class="ca-action-btn"
                        >
                          <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                            <polyline points="20 6 9 17 4 12"/>
                          </svg>
                          <span>{{ i18n.pick('Débannir', 'Unban') }}</span>
                        </button>
                      }
                    </div>
                  </td>
                </tr>
              }
            </tbody>
          </table>
          </div>
        </div>
      }

      <!-- Confirmation Modal (Ban User) -->
      @if (userToBan; as target) {
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="ban-dialog-title"
          aria-describedby="ban-dialog-copy"
          class="fixed inset-0 z-50 bg-scrim backdrop-blur-sm flex items-center justify-center p-lg sm:p-2xl"
          (click)="onBackdropClick($event, 'ban')"
        >
          <div class="w-full max-w-md rounded-md border border-outline-strong bg-surface shadow-2xl overflow-hidden ca-animate-scale">
            <div class="p-xl flex flex-col gap-md">
              <div class="flex items-start gap-3">
                <span class="inline-flex items-center justify-center w-9 h-9 rounded-full border border-verdict-wa bg-verdict-wa-bg text-on-verdict-wa-bg shrink-0" aria-hidden="true">
                  <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <circle cx="12" cy="12" r="9"/><line x1="5.6" y1="5.6" x2="18.4" y2="18.4"/>
                  </svg>
                </span>
                <div class="flex flex-col gap-1">
                  <h2 id="ban-dialog-title" class="font-title font-semibold text-[18px] text-on-surface">
                    Ban {{ target.username }}?
                  </h2>
                  <p id="ban-dialog-copy" class="font-body text-body-sm text-on-surface-muted">
                    This account will immediately lose access. Existing submissions and class records remain preserved.
                  </p>
                </div>
              </div>

              @if (actionErrorMessage) {
                <p role="alert" class="rounded border border-verdict-wa bg-verdict-wa-bg px-md py-sm font-body text-body-sm text-on-verdict-wa-bg">
                  {{ actionErrorMessage }}
                </p>
              }
            </div>

            <div class="px-xl py-md border-t border-outline bg-surface-subtle flex items-center justify-end gap-sm">
              <button
                type="button"
                (click)="userToBan = null"
                [disabled]="banPending"
                class="inline-flex items-center justify-center px-lg py-sm rounded ca-btn-secondary font-label text-label-md"
              >
                Cancel
              </button>
              <button
                type="button"
                (click)="confirmBan(target)"
                [disabled]="banPending"
                class="inline-flex items-center justify-center px-lg py-sm rounded border border-verdict-wa bg-verdict-wa-bg text-on-verdict-wa-bg hover:opacity-90 font-label text-label-md transition-opacity"
              >
                {{ banPending ? 'Banning...' : 'Confirm ban' }}
              </button>
            </div>
          </div>
        </div>
      }

      <!-- Manage Classes Modal -->
      @if (userToManage; as managed) {
        <div
          class="fixed inset-0 z-50 bg-scrim backdrop-blur-sm flex items-center justify-center p-lg sm:p-2xl"
          (click)="onBackdropClick($event, 'classes')"
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="manage-classes-title"
            class="w-full max-w-lg rounded-md border border-outline-strong bg-surface shadow-2xl overflow-hidden ca-animate-scale"
          >
            <div class="px-xl py-lg border-b border-outline flex items-center justify-between gap-md">
              <div class="flex flex-col gap-0.5">
                <span class="font-code text-[10.5px] uppercase tracking-[0.14em] text-on-surface-muted">Class Enrollment</span>
                <h2 id="manage-classes-title" class="font-title font-semibold text-[18px] text-on-surface">
                  Classes for {{ managed.username }}
                </h2>
              </div>
              <button
                type="button"
                (click)="userToManage = null"
                aria-label="Close modal"
                class="inline-flex items-center justify-center w-8 h-8 rounded border border-outline text-on-surface-muted hover:text-on-surface hover:border-on-surface transition-colors"
              >
                ✕
              </button>
            </div>

            <div class="p-xl">
              @if (manageLoading) {
                <div aria-busy="true" class="flex flex-col gap-sm">
                  <span class="block h-11 w-full rounded ca-skeleton"></span>
                  <span class="block h-11 w-full rounded ca-skeleton"></span>
                </div>
              } @else if (manageError) {
                <p role="alert" class="rounded border border-verdict-wa bg-verdict-wa-bg px-md py-sm font-body text-body-sm text-on-verdict-wa-bg">
                  {{ manageError }}
                </p>
              } @else if (allClasses.length === 0) {
                <p class="font-body text-body-sm text-on-surface-muted text-center py-lg">No classes created yet.</p>
              } @else {
                <fieldset class="flex max-h-80 flex-col gap-sm overflow-y-auto pr-1">
                  <legend class="sr-only">Class membership</legend>
                  @for (c of allClasses; track c.id) {
                    <label
                      class="flex items-center justify-between gap-md px-md py-sm rounded border transition-colors"
                      [ngClass]="c.archived
                        ? 'border-outline bg-surface-subtle opacity-60 cursor-not-allowed'
                        : selectedClassIds.has(c.id)
                          ? 'border-on-surface bg-surface-subtle cursor-pointer'
                          : 'border-outline bg-surface hover:border-outline-strong cursor-pointer'"
                    >
                      <span class="flex items-center gap-3 min-w-0">
                        <input
                          type="checkbox"
                          [checked]="selectedClassIds.has(c.id)"
                          [disabled]="c.archived"
                          (change)="toggleClass(c.id, $any($event.target).checked)"
                          class="w-4 h-4 accent-current rounded"
                        />
                        <span class="flex flex-col min-w-0">
                          <span class="font-title font-medium text-[14px] text-on-surface truncate">{{ c.name }}</span>
                          <span class="font-code text-[11px] text-on-surface-muted truncate">{{ c.subjectName }}</span>
                        </span>
                      </span>
                      @if (c.archived) {
                        <span class="font-code text-[10px] uppercase tracking-wider px-2 py-0.5 rounded border border-outline text-on-surface-muted">
                          Archived
                        </span>
                      }
                    </label>
                  }
                </fieldset>
              }
            </div>

            <div class="px-xl py-md border-t border-outline bg-surface-subtle flex items-center justify-end gap-sm">
              <button
                type="button"
                (click)="userToManage = null"
                class="inline-flex items-center justify-center px-lg py-sm rounded ca-btn-secondary font-label text-label-md"
              >
                Cancel
              </button>
              <button
                type="button"
                (click)="saveClassMembership()"
                [disabled]="manageLoading"
                class="inline-flex items-center justify-center px-lg py-sm rounded ca-btn-primary disabled:opacity-50 font-label text-label-md"
              >
                Save classes
              </button>
            </div>
          </section>
        </div>
      }
    </main>
  `
})
export class AdminUsersComponent implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly api = inject(ApiService);
  readonly i18n = inject(I18nService);
  private readonly toast = inject(ToastService);

  users: AdminUserRow[] = [];
  readonly skeletonRows = Array.from({ length: 8 }, (_, index) => index);
  readonly skeletonCells = Array.from({ length: 7 }, (_, index) => index);

  readonly roleOptions: readonly { labelFr: string; labelEn: string; value: string }[] = [
    { labelFr: 'Tous les rôles', labelEn: 'All roles', value: '' },
    { labelFr: 'Étudiant', labelEn: 'Student', value: 'STUDENT' },
    { labelFr: 'Enseignant', labelEn: 'Teacher', value: 'TEACHER' },
    { labelFr: 'Admin', labelEn: 'Admin', value: 'ADMIN' }
  ];

  readonly statusOptions: readonly { labelFr: string; labelEn: string; value: string }[] = [
    { labelFr: 'Tous', labelEn: 'All', value: '' },
    { labelFr: 'Actifs', labelEn: 'Active', value: 'active' },
    { labelFr: 'Bannis', labelEn: 'Banned', value: 'banned' }
  ];

  loading = true;
  loadErrorMessage = '';
  actionErrorMessage = '';
  actionSuccessMessage = '';
  banPending = false;

  searchQuery = '';
  roleFilter = '';
  statusFilter = '';
  userToBan: AdminUserRow | null = null;
  allClasses: ClassDto[] = [];
  userToManage: AdminUserRow | null = null;
  selectedClassIds = new Set<number>();
  originalClassIds = new Set<number>();
  manageLoading = false;
  manageError = '';

  @HostListener('document:keydown.escape')
  onEscape() {
    if (this.userToBan && !this.banPending) {
      this.userToBan = null;
    } else if (this.userToManage) {
      this.userToManage = null;
    }
  }

  get activeCount(): number {
    return this.users.filter((u) => u.active).length;
  }

  get bannedCount(): number {
    return this.users.filter((u) => !u.active).length;
  }

  countByRole(role: Role): number {
    return this.users.filter((u) => u.role === role).length;
  }

  get filteredUsers(): AdminUserRow[] {
    return this.users.filter((u) => {
      const q = this.searchQuery.trim().toLowerCase();
      if (q) {
        const classMatch = (u.classes ?? []).some((c) => c.className.toLowerCase().includes(q));
        if (!u.username.toLowerCase().includes(q) && !u.email.toLowerCase().includes(q) && !classMatch) {
          return false;
        }
      }
      if (this.roleFilter && u.role !== this.roleFilter) {
        return false;
      }
      if (this.statusFilter === 'active' && !u.active) return false;
      if (this.statusFilter === 'banned' && u.active) return false;
      return true;
    });
  }

  ngOnInit() {
    this.loadUsers();
  }

  resetFilters() {
    this.searchQuery = '';
    this.roleFilter = '';
    this.statusFilter = '';
  }

  initials(username: string): string {
    const parts = username.split(/[._\-\s]+/).filter(Boolean);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return username.slice(0, 2).toUpperCase();
  }

  onBackdropClick(event: MouseEvent, modal: 'ban' | 'classes') {
    if (event.target !== event.currentTarget) return;
    if (modal === 'ban' && !this.banPending) {
      this.userToBan = null;
    } else if (modal === 'classes') {
      this.userToManage = null;
    }
  }

  loadUsers() {
    this.loading = true;
    this.loadErrorMessage = '';
    this.http.get<AdminUserRow[]>('/api/admin/users').subscribe({
      next: (list) => this.loadStudentClassLabels(list),
      error: (err) => {
        this.loading = false;
        this.loadErrorMessage = err?.error?.message || 'Unable to load users.';
      }
    });
  }

  private loadStudentClassLabels(list: AdminUserRow[]) {
    this.api.searchAdminStudents('', undefined, 0).subscribe({
      next: (first) => {
        const pages = Array.from(
          { length: Math.max(0, first.totalPages - 1) },
          (_, i) => this.api.searchAdminStudents('', undefined, i + 1)
        );
        const apply = (results: AdminStudentSearchResult[]) => {
          const all = results.flatMap((r) => r.items);
          const map = new Map(all.map((s) => [s.studentId, s.classes]));
          this.users = list.map((u) => ({ ...u, classes: map.get(u.id) ?? [] }));
          this.loading = false;
        };
        if (pages.length) {
          forkJoin(pages).subscribe({
            next: (rest) => apply([first, ...rest]),
            error: () => apply([first])
          });
        } else {
          apply([first]);
        }
      },
      error: () => {
        this.users = list;
        this.loading = false;
      }
    });
  }

  openManageClasses(user: AdminUserRow) {
    this.userToManage = user;
    this.manageLoading = true;
    this.manageError = '';
    this.api.getClasses().subscribe({
      next: (classes) => {
        this.allClasses = classes;
        if (classes.length === 0) {
          this.originalClassIds = new Set();
          this.selectedClassIds = new Set();
          this.manageLoading = false;
          return;
        }
        const ids: number[] = [];
        const requests: Observable<ClassMemberDto[]>[] = classes.map((c) => this.api.getMembers(c.id));
        forkJoin(requests).subscribe({
          next: (members) => {
            members.forEach((rows, i) => {
              if (rows.some((m) => m.studentId === user.id)) ids.push(classes[i].id);
            });
            this.originalClassIds = new Set(ids);
            this.selectedClassIds = new Set(ids);
            this.manageLoading = false;
          },
          error: () => {
            this.manageLoading = false;
            this.manageError = 'Unable to load class memberships.';
          }
        });
      },
      error: () => {
        this.manageLoading = false;
        this.manageError = 'Unable to load classes.';
      }
    });
  }

  toggleClass(id: number, checked: boolean) {
    const next = new Set(this.selectedClassIds);
    if (checked) {
      next.add(id);
    } else {
      next.delete(id);
    }
    this.selectedClassIds = next;
  }

  saveClassMembership() {
    const user = this.userToManage;
    if (!user) return;
    const add = [...this.selectedClassIds].filter((id) => !this.originalClassIds.has(id));
    const remove = [...this.originalClassIds].filter((id) => !this.selectedClassIds.has(id));
    const requests: Observable<unknown>[] = [
      ...add.map((id) => this.api.addClassMembers(id, [user.username])),
      ...remove.map((id) => this.api.removeMember(id, user.id))
    ];
    if (!requests.length) {
      this.userToManage = null;
      return;
    }
    forkJoin(requests).subscribe({
      next: () => {
        this.userToManage = null;
        const msg = this.i18n.pick(`Classes mises à jour pour ${user.username}.`, `Classes updated for ${user.username}.`);
        this.actionSuccessMessage = msg;
        this.toast.success(this.i18n.pick('Inscriptions mises à jour', 'Classes updated'), msg);
        this.loadUsers();
      },
      error: (err) => {
        const msg = this.toast.extractApiError(err, 'Impossible de mettre à jour les classes.', 'Unable to update class memberships.');
        this.manageError = msg;
        this.toast.error(this.i18n.pick('Erreur', 'Update failed'), msg);
      }
    });
  }

  skeletonColumnClass(column: number): string {
    if (column === 4) return 'hidden sm:table-cell';
    if (column === 5) return 'hidden lg:table-cell';
    return '';
  }

  changeRole(u: AdminUserRow, newRole: Role) {
    this.actionErrorMessage = '';
    this.actionSuccessMessage = '';
    this.http.patch<void>(`/api/admin/users/${u.id}/role`, { role: newRole }).subscribe({
      next: () => {
        u.role = newRole;
        const msg = this.i18n.pick(`Rôle de ${u.username} modifié en ${newRole}.`, `Role updated for ${u.username}.`);
        this.actionSuccessMessage = msg;
        this.toast.success(this.i18n.pick('Rôle mis à jour', 'Role updated'), msg);
      },
      error: (err) => {
        const msg = this.toast.extractApiError(err, 'Impossible de modifier le rôle.', 'Unable to update user role.');
        this.actionErrorMessage = msg;
        this.toast.error(this.i18n.pick('Erreur', 'Role update failed'), msg);
      }
    });
  }

  confirmBan(u: AdminUserRow) {
    this.banPending = true;
    this.actionErrorMessage = '';
    this.actionSuccessMessage = '';
    this.http.post<void>(`/api/admin/users/${u.id}/ban`, {}).subscribe({
      next: () => {
        this.banPending = false;
        u.active = false;
        this.userToBan = null;
        const msg = this.i18n.pick(`Le compte ${u.username} a été banni.`, `${u.username} was banned.`);
        this.actionSuccessMessage = msg;
        this.toast.warning(this.i18n.pick('Compte suspendu', 'User banned'), msg);
      },
      error: (err) => {
        this.banPending = false;
        const msg = this.toast.extractApiError(err, 'Impossible de bannir cet utilisateur.', 'Unable to ban user.');
        this.actionErrorMessage = msg;
        this.toast.error(this.i18n.pick('Erreur', 'Ban failed'), msg);
      }
    });
  }

  unbanUser(u: AdminUserRow) {
    this.actionErrorMessage = '';
    this.actionSuccessMessage = '';
    this.http.post<void>(`/api/admin/users/${u.id}/unban`, {}).subscribe({
      next: () => {
        u.active = true;
        const msg = this.i18n.pick(`Le compte ${u.username} a été réactivé.`, `${u.username} was unbanned.`);
        this.actionSuccessMessage = msg;
        this.toast.success(this.i18n.pick('Compte réactivé', 'User unbanned'), msg);
      },
      error: (err) => {
        const msg = this.toast.extractApiError(err, 'Impossible de débannir cet utilisateur.', 'Unable to unban user.');
        this.actionErrorMessage = msg;
        this.toast.error(this.i18n.pick('Erreur', 'Unban failed'), msg);
      }
    });
  }
}
