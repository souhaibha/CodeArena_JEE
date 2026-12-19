import { CommonModule, DatePipe, DecimalPipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { AuthService } from '../../core/auth.service';
import { AdminDashboard, TeacherDashboard } from '../../core/models';
import { RoleIconComponent } from '../../shared/role-icon.component';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, DatePipe, DecimalPipe, RouterLink, RoleIconComponent],
  template: `
    <main class="mx-auto flex w-full max-w-[1360px] flex-col gap-2xl px-page-x py-2xl ca-animate-in">
      <!-- Editorial Header with Role Icon -->
      <header class="flex flex-wrap items-end justify-between gap-lg pb-lg border-b border-outline">
        <div class="flex flex-col gap-xs">
          <div class="flex items-center gap-2 font-code text-[11px] uppercase tracking-[0.14em] text-on-surface-muted">
            <app-role-icon [role]="auth.role()" size="sm" [framed]="false" />
            <span>{{ auth.role() === 'ADMIN' ? 'Administration Portal' : 'Instructor Portal' }}</span>
          </div>
          <h1 class="font-title font-semibold text-[32px] sm:text-[38px] leading-[1.08] tracking-[-0.035em] text-on-surface">
            {{ auth.role() === 'ADMIN' ? 'Administration' : 'Teaching' }}
            <span class="font-editorial font-normal text-[38px] sm:text-[44px]">Dashboard.</span>
          </h1>
          <p class="font-body text-body-sm text-on-surface-muted">
            Monitor class performance, acceptance trends, and problem review status.
          </p>
        </div>
        @if (auth.role() === 'ADMIN') {
          <a routerLink="/admin/problems" class="inline-flex items-center justify-center px-xl py-sm rounded ca-btn-primary font-label text-label-md">
            Open review queue
          </a>
        } @else {
          <a routerLink="/creator/problems/new" class="inline-flex items-center justify-center px-xl py-sm rounded ca-btn-primary font-label text-label-md">
            + New Problem
          </a>
        }
      </header>

      @if (loading()) {
        <section aria-busy="true" class="grid gap-lg sm:grid-cols-2 xl:grid-cols-4">
          <span class="sr-only">Loading dashboard…</span>
          @for (s of [1, 2, 3, 4]; track s) {
            <div class="ca-card p-xl flex flex-col gap-md">
              <div class="h-4 w-24 rounded bg-surface-subtle animate-pulse"></div>
              <div class="h-9 w-20 rounded bg-surface-subtle animate-pulse"></div>
            </div>
          }
        </section>
      } @else if (error()) {
        <p role="alert" class="rounded-md border border-verdict-wa bg-verdict-wa-bg p-lg font-body text-body-sm text-on-verdict-wa-bg">
          {{ error() }}
        </p>
      } @else {
        @if (data(); as d) {
          @if (auth.role() === 'TEACHER') {
            <!-- Teacher KPI Row -->
            <section aria-label="Teacher statistics" class="grid gap-lg sm:grid-cols-2 xl:grid-cols-4 ca-stagger">
              <a routerLink="/classes" class="group ca-card ca-card-interactive p-xl flex flex-col justify-between gap-md">
                <div class="flex items-center justify-between gap-sm">
                  <h2 class="font-body text-[13px] font-medium text-on-surface-muted">Active Classes</h2>
                  <span class="inline-flex items-center justify-center w-8 h-8 rounded-md border border-outline bg-surface-subtle text-on-surface-muted group-hover:bg-primary group-hover:text-on-primary group-hover:border-primary transition-colors" aria-hidden="true">
                    <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">
                      <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/>
                    </svg>
                  </span>
                </div>
                <p class="font-title font-semibold text-[34px] leading-none text-on-surface tabular-nums">{{ d.stats.classes }}</p>
                <div class="flex items-center justify-between gap-2 pt-xs border-t border-outline/60">
                  <span class="inline-flex items-center gap-1.5 font-body text-[12px] text-on-surface-muted">
                    <span class="w-1.5 h-1.5 rounded-full bg-on-surface" aria-hidden="true"></span>
                    Managed groups
                  </span>
                  <span class="font-code text-[11px] text-on-surface-muted group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" aria-hidden="true">↗</span>
                </div>
              </a>

              <article class="group ca-card ca-card-interactive p-xl flex flex-col justify-between gap-md">
                <div class="flex items-center justify-between gap-sm">
                  <h2 class="font-body text-[13px] font-medium text-on-surface-muted">Enrolled Students</h2>
                  <span class="inline-flex items-center justify-center w-8 h-8 rounded-md border border-outline bg-surface-subtle text-on-surface-muted group-hover:bg-primary group-hover:text-on-primary group-hover:border-primary transition-colors" aria-hidden="true">
                    <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">
                      <path d="M22 10L12 5 2 10l10 5 10-5Z"/><path d="M6 12v5c2.2 1.8 4.4 2.5 6 2.5s3.8-.7 6-2.5v-5"/>
                    </svg>
                  </span>
                </div>
                <p class="font-title font-semibold text-[34px] leading-none text-on-surface tabular-nums">{{ d.stats.students }}</p>
                <div class="flex items-center gap-2 pt-xs border-t border-outline/60">
                  <span class="inline-flex items-center gap-1.5 font-body text-[12px] text-on-surface-muted">
                    <span class="w-1.5 h-1.5 rounded-full bg-emerald-500" aria-hidden="true"></span>
                    Across active classes
                  </span>
                </div>
              </article>

              <a routerLink="/creator/problems" class="group ca-card ca-card-interactive p-xl flex flex-col justify-between gap-md">
                <div class="flex items-center justify-between gap-sm">
                  <h2 class="font-body text-[13px] font-medium text-on-surface-muted">Published Problems</h2>
                  <span class="inline-flex items-center justify-center w-8 h-8 rounded-md border border-verdict-accepted bg-verdict-accepted-bg text-on-verdict-accepted-bg transition-transform group-hover:scale-105" aria-hidden="true">
                    <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                      <polyline points="20 6 9 17 4 12"/>
                    </svg>
                  </span>
                </div>
                <p class="font-title font-semibold text-[34px] leading-none text-on-surface tabular-nums">{{ d.stats.publishedProblems }}</p>
                <div class="flex items-center justify-between gap-2 pt-xs border-t border-outline/60">
                  <span class="inline-flex items-center gap-1.5 font-body text-[12px] text-on-verdict-accepted-bg">
                    <span class="w-1.5 h-1.5 rounded-full bg-emerald-500" aria-hidden="true"></span>
                    Live in catalog
                  </span>
                  <span class="font-code text-[11px] text-on-surface-muted group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" aria-hidden="true">↗</span>
                </div>
              </a>

              <article class="group ca-card ca-card-interactive p-xl flex flex-col justify-between gap-md">
                <div class="flex items-center justify-between gap-sm">
                  <h2 class="font-body text-[13px] font-medium text-on-surface-muted">7-Day Acceptance</h2>
                  <span class="inline-flex items-center justify-center w-8 h-8 rounded-md border border-verdict-tle bg-verdict-tle-bg text-on-verdict-tle-bg transition-transform group-hover:scale-105" aria-hidden="true">
                    <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                      <polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/><polyline points="16 7 22 7 22 13"/>
                    </svg>
                  </span>
                </div>
                <p class="font-title font-semibold text-[34px] leading-none text-on-surface tabular-nums">
                  {{ d.stats.acceptanceRate7d == null ? '—' : (d.stats.acceptanceRate7d | number:'1.0-1') + '%' }}
                </p>
                <div class="flex items-center gap-2 pt-xs border-t border-outline/60">
                  <span class="inline-flex items-center gap-1.5 font-body text-[12px] text-on-surface-muted">
                    <svg class="w-3.5 h-3.5 opacity-75" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                      <circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15 14"/>
                    </svg>
                    Last 7 days
                  </span>
                </div>
              </article>
            </section>

            <!-- Needs Attention -->
            <section aria-labelledby="attention-heading" class="ca-card p-xl flex flex-col gap-md">
              <div class="flex items-center justify-between">
                <h2 id="attention-heading" class="font-section text-section-heading text-on-surface">Needs attention</h2>
              </div>
              @if (d.needsAttention.changesRequested.length + d.needsAttention.unassignedPublished.length + d.needsAttention.emptyClasses.length === 0) {
                <p class="font-body text-body-sm text-on-surface-muted">Everything looks great — nothing needs attention right now.</p>
              } @else {
                <ul class="flex flex-col gap-sm">
                  @for (p of d.needsAttention.changesRequested; track p.problemId) {
                    <li class="px-lg py-md rounded border border-verdict-tle bg-verdict-tle-bg/60 flex flex-wrap items-center justify-between gap-sm">
                      <div class="font-body text-body-sm text-on-surface">
                        <span class="font-title font-semibold text-on-surface">{{ p.title }}</span>
                        <span class="text-on-verdict-tle-bg font-medium ml-xs">· Changes requested</span>
                        @if (p.reviewComment) {
                          <span class="text-on-surface-muted"> — {{ p.reviewComment }}</span>
                        }
                      </div>
                      <a [routerLink]="['/creator/problems', p.problemId, 'edit']" class="ca-action-btn-primary">
                        <span>Revise</span>
                        <span aria-hidden="true">↗</span>
                      </a>
                    </li>
                  }
                  @for (p of d.needsAttention.unassignedPublished; track p.problemId) {
                    <li class="px-lg py-md rounded border border-outline bg-surface-subtle flex flex-wrap items-center justify-between gap-sm">
                      <div class="font-body text-body-sm text-on-surface">
                        <span class="font-title font-semibold text-on-surface">{{ p.title }}</span>
                        <span class="text-on-surface-muted ml-xs">· Published, not yet assigned to a class</span>
                      </div>
                      <a routerLink="/creator/problems" class="ca-action-btn">
                        <span>Assign</span>
                        <span aria-hidden="true">↗</span>
                      </a>
                    </li>
                  }
                  @for (c of d.needsAttention.emptyClasses; track c.classId) {
                    <li class="px-lg py-md rounded border border-outline bg-surface-subtle flex flex-wrap items-center justify-between gap-sm">
                      <div class="font-body text-body-sm text-on-surface">
                        <span class="font-title font-semibold text-on-surface">{{ c.name }}</span>
                        <span class="text-on-surface-muted ml-xs">· No students enrolled yet</span>
                      </div>
                      <a [routerLink]="['/classes', c.classId]" class="ca-action-btn">
                        <span>Manage</span>
                        <span aria-hidden="true">↗</span>
                      </a>
                    </li>
                  }
                </ul>
              }
            </section>

            <!-- Classes Overview Table -->
            <section aria-labelledby="classes-heading" class="ca-card overflow-hidden">
              <div class="px-xl py-lg border-b border-outline flex items-center justify-between">
                <h2 id="classes-heading" class="font-section text-section-heading text-on-surface">Classes Overview</h2>
                <span class="font-code text-code-sm text-on-surface-muted">{{ d.classes.length }} active</span>
              </div>
              @if (d.classes.length === 0) {
                <p class="p-xl font-body text-body-sm text-on-surface-muted">Create a class to get started.</p>
              } @else {
                <div class="overflow-x-auto">
                  <table class="w-full text-left border-collapse">
                    <thead>
                      <tr class="bg-surface-subtle border-b border-outline">
                        <th class="px-xl py-md font-label text-label-sm text-on-surface-muted uppercase tracking-wider">Class</th>
                        <th class="px-md py-md font-label text-label-sm text-on-surface-muted uppercase tracking-wider">Subject</th>
                        <th class="px-md py-md font-label text-label-sm text-on-surface-muted uppercase tracking-wider">Students</th>
                        <th class="px-md py-md font-label text-label-sm text-on-surface-muted uppercase tracking-wider">Problems</th>
                        <th class="px-md py-md font-label text-label-sm text-on-surface-muted uppercase tracking-wider">7d Subs</th>
                        <th class="px-md py-md font-label text-label-sm text-on-surface-muted uppercase tracking-wider">Acceptance</th>
                        <th class="px-md py-md font-label text-label-sm text-on-surface-muted uppercase tracking-wider">Top student</th>
                        <th class="px-xl py-md font-label text-label-sm text-on-surface-muted uppercase tracking-wider text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody class="divide-y divide-outline/70">
                      @for (c of d.classes; track c.classId) {
                        <tr class="hover:bg-surface-subtle/60 transition-colors">
                          <td class="px-xl py-md font-label text-body-md text-primary">{{ c.name }}</td>
                          <td class="px-md py-md font-body text-body-sm text-on-surface-muted">{{ c.subject }}</td>
                          <td class="px-md py-md font-code text-code-sm text-on-surface tabular-nums">{{ c.students }}</td>
                          <td class="px-md py-md font-code text-code-sm text-on-surface tabular-nums">{{ c.problemsAssigned }}</td>
                          <td class="px-md py-md font-code text-code-sm text-on-surface tabular-nums">{{ c.submissions7d }}</td>
                          <td class="px-md py-md font-code font-semibold text-code-sm text-on-verdict-accepted-bg tabular-nums">
                            {{ c.acceptanceRate == null ? '—' : (c.acceptanceRate | number:'1.0-1') + '%' }}
                          </td>
                          <td class="px-md py-md font-code text-code-sm text-on-surface">{{ c.topStudent || '—' }}</td>
                          <td class="px-xl py-md text-right">
                            <a [routerLink]="['/classes', c.classId]" class="ca-action-btn">
                              <span>Open</span>
                              <span aria-hidden="true">↗</span>
                            </a>
                          </td>
                        </tr>
                      }
                    </tbody>
                  </table>
                </div>
              }
            </section>

            <div class="grid grid-cols-1 lg:grid-cols-2 gap-xl">
              @if (d.lowestAcceptanceProblems.length) {
                <section class="ca-card p-xl flex flex-col gap-md">
                  <h2 class="font-section text-section-heading text-on-surface">Lowest acceptance (5+ submissions)</h2>
                  <ul class="divide-y divide-outline/70">
                    @for (p of d.lowestAcceptanceProblems; track p.problemId) {
                      <li class="py-md flex flex-wrap items-center justify-between gap-md">
                        <div class="flex flex-col gap-0.5">
                          <span class="font-title font-medium text-body-md text-on-surface">{{ p.title }}</span>
                          <span class="font-code text-code-sm text-on-verdict-wa-bg tabular-nums">
                            {{ p.acceptanceRate | number:'1.0-1' }}% ({{ p.submissions }} subs)
                          </span>
                        </div>
                        <a [routerLink]="['/creator/problems', p.problemId, 'edit']" class="ca-action-btn">
                          <span>Edit</span>
                          <span aria-hidden="true">↗</span>
                        </a>
                      </li>
                    }
                  </ul>
                </section>
              }

              @if (d.recentSubmissions.length) {
                <section class="ca-card p-xl flex flex-col gap-md">
                  <h2 class="font-section text-section-heading text-on-surface">Recent submissions</h2>
                  <ul class="divide-y divide-outline/70">
                    @for (s of d.recentSubmissions; track s.submittedAt + s.studentUsername) {
                      <li class="py-md flex flex-wrap items-center justify-between gap-sm text-body-sm">
                        <div class="flex flex-col">
                          <span class="font-label text-on-surface">{{ s.problemTitle }}</span>
                          <span class="font-code text-code-sm text-on-surface-muted">{{ s.studentUsername }} · {{ s.language }}</span>
                        </div>
                        <div class="flex items-center gap-sm font-code text-code-sm">
                          <span class="px-2 py-0.5 rounded-full bg-surface-subtle border border-outline">{{ s.verdict || 'Pending' }}</span>
                          <span class="text-on-surface-muted tabular-nums">{{ s.passedCount }}/{{ s.totalCount }}</span>
                          <span class="text-on-surface-muted hidden sm:inline">{{ s.submittedAt | date:'short' }}</span>
                        </div>
                      </li>
                    }
                  </ul>
                </section>
              }
            </div>
          }
        }

        @if (adminData(); as a) {
          <section aria-label="Administration statistics" class="grid gap-lg sm:grid-cols-2 xl:grid-cols-4 ca-stagger">
            <!-- Pending Review Card -->
            <a routerLink="/admin/problems" class="group ca-card ca-card-interactive p-xl flex flex-col justify-between gap-md">
              <div class="flex items-center justify-between gap-sm">
                <h2 class="font-body text-[13px] font-medium text-on-surface-muted">Pending review</h2>
                <span class="inline-flex items-center justify-center w-8 h-8 rounded-md border border-verdict-tle bg-verdict-tle-bg text-on-verdict-tle-bg transition-transform group-hover:scale-105" aria-hidden="true">
                  <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                    <circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15 14"/>
                  </svg>
                </span>
              </div>
              <p class="font-title font-semibold text-[36px] leading-none text-on-surface tabular-nums">{{ a.stats.pendingReviews }}</p>
              <div class="flex items-center justify-between gap-2 pt-xs border-t border-outline/60">
                @if (a.stats.pendingReviews > 0) {
                  <span class="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full border border-verdict-tle bg-verdict-tle-bg text-on-verdict-tle-bg font-body text-[11.5px] font-medium tabular-nums">
                    <svg class="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                      <circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15 14"/>
                    </svg>
                    Wait: {{ a.stats.oldestWaitingMinutes }} min
                  </span>
                } @else {
                  <span class="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full border border-verdict-accepted bg-verdict-accepted-bg text-on-verdict-accepted-bg font-body text-[11.5px] font-medium">
                    <svg class="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                      <polyline points="20 6 9 17 4 12"/>
                    </svg>
                    Queue clear
                  </span>
                }
                <span class="font-code text-[11px] text-on-surface-muted group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" aria-hidden="true">↗</span>
              </div>
            </a>

            <!-- Users & Banned Card -->
            <a routerLink="/admin/users" class="group ca-card ca-card-interactive p-xl flex flex-col justify-between gap-md">
              <div class="flex items-center justify-between gap-sm">
                <h2 class="font-body text-[13px] font-medium text-on-surface-muted">Users</h2>
                <span class="inline-flex items-center justify-center w-8 h-8 rounded-md border border-outline bg-surface-subtle text-on-surface group-hover:bg-primary group-hover:text-on-primary group-hover:border-primary transition-colors" aria-hidden="true">
                  <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/>
                    <path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>
                  </svg>
                </span>
              </div>
              <p class="font-title font-semibold text-[36px] leading-none text-on-surface tabular-nums">{{ a.stats.users }}</p>
              <div class="flex items-center justify-between gap-2 pt-xs border-t border-outline/60">
                <span
                  class="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full border font-body text-[11.5px] font-medium tabular-nums"
                  [ngClass]="a.stats.bannedUsers > 0
                    ? 'border-verdict-wa bg-verdict-wa-bg text-on-verdict-wa-bg'
                    : 'border-outline bg-surface-subtle text-on-surface-muted'"
                >
                  <svg class="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <circle cx="12" cy="12" r="9"/><line x1="5.6" y1="5.6" x2="18.4" y2="18.4"/>
                  </svg>
                  {{ a.stats.bannedUsers }} banned
                </span>
                <span class="font-code text-[11px] text-on-surface-muted group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" aria-hidden="true">↗</span>
              </div>
            </a>

            <!-- Active & Archived Classes Card -->
            <a routerLink="/admin/classes" class="group ca-card ca-card-interactive p-xl flex flex-col justify-between gap-md">
              <div class="flex items-center justify-between gap-sm">
                <h2 class="font-body text-[13px] font-medium text-on-surface-muted">Active classes</h2>
                <span class="inline-flex items-center justify-center w-8 h-8 rounded-md border border-verdict-accepted bg-verdict-accepted-bg text-on-verdict-accepted-bg transition-transform group-hover:scale-105" aria-hidden="true">
                  <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/>
                  </svg>
                </span>
              </div>
              <p class="font-title font-semibold text-[36px] leading-none text-on-surface tabular-nums">{{ a.stats.activeClasses }}</p>
              <div class="flex items-center justify-between gap-2 pt-xs border-t border-outline/60">
                <span class="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full border border-outline bg-surface-subtle text-on-surface-muted font-body text-[11.5px] font-medium tabular-nums">
                  <svg class="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <polyline points="21 8 21 21 3 21 3 8"/><rect x="1" y="3" width="22" height="5"/>
                  </svg>
                  {{ a.stats.archivedClasses }} archived
                </span>
                <span class="font-code text-[11px] text-on-surface-muted group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" aria-hidden="true">↗</span>
              </div>
            </a>

            <!-- Submissions (24h) Card -->
            <article class="group ca-card ca-card-interactive p-xl flex flex-col justify-between gap-md">
              <div class="flex items-center justify-between gap-sm">
                <h2 class="font-body text-[13px] font-medium text-on-surface-muted">Submissions (24h)</h2>
                <span class="inline-flex items-center justify-center w-8 h-8 rounded-md border border-outline bg-surface-subtle text-on-surface group-hover:bg-primary group-hover:text-on-primary group-hover:border-primary transition-colors" aria-hidden="true">
                  <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                    <polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>
                  </svg>
                </span>
              </div>
              <p class="font-title font-semibold text-[36px] leading-none text-on-surface tabular-nums">{{ a.stats.submissions24h }}</p>
              <div class="flex items-center gap-2 pt-xs border-t border-outline/60">
                <span class="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full border border-outline bg-surface-subtle text-on-surface-muted font-body text-[11.5px] font-medium">
                  <span class="w-1.5 h-1.5 rounded-full bg-emerald-500 ca-breathe-dot" aria-hidden="true"></span>
                  Live evaluation
                </span>
              </div>
            </article>
          </section>

          @if (a.verdictCounts24h.length) {
            <section class="ca-card p-xl flex flex-col gap-md">
              <h2 class="font-section text-section-heading text-on-surface">Verdicts, last 24 hours</h2>
              <ul class="flex flex-wrap gap-md">
                @for (v of a.verdictCounts24h; track v.verdict) {
                  <li class="px-lg py-sm rounded-full bg-surface-subtle border border-outline font-code text-code-sm text-on-surface">
                    <span class="font-bold">{{ v.verdict }}</span>: {{ v.count }}
                  </li>
                }
              </ul>
            </section>
          }

          <div class="grid grid-cols-1 lg:grid-cols-2 gap-xl">
            @if (a.classesNeedingAttention.length) {
              <section class="ca-card p-xl flex flex-col gap-md">
                <h2 class="font-section text-section-heading text-on-surface">Classes needing attention</h2>
                <ul class="divide-y divide-outline/70">
                  @for (c of a.classesNeedingAttention; track c.classId) {
                    <li class="py-md flex flex-wrap items-center justify-between gap-sm text-body-sm">
                      <div class="flex flex-col gap-0.5">
                        <span class="font-title font-medium text-on-surface">{{ c.name }}</span>
                        <span class="font-code text-[11.5px] text-on-surface-muted">
                          {{ c.teacherUsername }}@if (c.noStudents) { · no students }@if (c.noProblems) { · no problems }@if (c.inactiveTeacher) { · inactive teacher }
                        </span>
                      </div>
                      <a [routerLink]="['/classes', c.classId]" class="ca-action-btn">
                        <span>Manage</span>
                        <span aria-hidden="true">↗</span>
                      </a>
                    </li>
                  }
                </ul>
              </section>
            }

            @if (a.newestRegistrations.length) {
              <section class="ca-card p-xl flex flex-col gap-md">
                <div class="flex items-center justify-between gap-sm">
                  <h2 class="font-section text-section-heading text-on-surface">Newest registrations</h2>
                  <a routerLink="/admin/users" class="ca-action-btn">
                    <span>All users</span>
                    <span aria-hidden="true">↗</span>
                  </a>
                </div>
                <ul class="divide-y divide-outline/70">
                  @for (u of a.newestRegistrations; track u.userId) {
                    <li class="py-md flex flex-wrap items-center justify-between gap-sm text-body-sm">
                      <div class="flex items-center gap-2.5">
                        <app-role-icon [role]="u.role" size="sm" />
                        <span class="font-title font-medium text-[14px] text-on-surface">{{ u.username }}</span>
                        <span class="px-2 py-0.5 rounded-full bg-surface-subtle border border-outline text-[11px] font-label text-on-surface-muted">{{ u.role }}</span>
                      </div>
                      <span class="text-on-surface-muted font-body text-[12.5px]">
                        {{ u.createdAt | date:'mediumDate' }} · {{ u.active ? 'Active' : 'Banned' }}
                      </span>
                    </li>
                  }
                </ul>
              </section>
            }
          </div>
        }
      }
    </main>
  `
})
export class DashboardComponent implements OnInit {
  readonly auth = inject(AuthService);
  private readonly api = inject(ApiService);
  data = signal<TeacherDashboard | null>(null);
  adminData = signal<AdminDashboard | null>(null);
  loading = signal(true);
  error = signal('');

  ngOnInit() {
    if (this.auth.role() === 'ADMIN') {
      this.api.getAdminDashboard().subscribe({
        next: (d) => {
          this.adminData.set(d);
          this.loading.set(false);
        },
        error: () => {
          this.error.set('Unable to load dashboard data.');
          this.loading.set(false);
        }
      });
    } else {
      this.api.getTeacherDashboard().subscribe({
        next: (d) => {
          this.data.set(d);
          this.loading.set(false);
        },
        error: () => {
          this.error.set('Unable to load dashboard data.');
          this.loading.set(false);
        }
      });
    }
  }
}
