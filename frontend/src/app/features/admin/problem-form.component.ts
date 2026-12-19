import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import {
  CreatorProblemDetail,
  Difficulty,
  ProblemStatus,
  ProblemSummary,
  TestCaseDto
} from '../../core/models';

@Component({
  selector: 'app-problem-form',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <main class="w-full max-w-[1360px] mx-auto px-page-x py-2xl flex flex-col gap-xl">
      <!-- Breadcrumb + Status Badge -->
      <div class="flex flex-wrap items-center justify-between gap-md pb-lg border-b border-outline">
        <div class="flex items-center gap-md">
          <nav aria-label="Breadcrumb" class="flex items-center gap-sm font-body text-body-md text-on-surface-muted">
            <a routerLink="/creator/problems" class="ca-action-btn !h-7">
              <span aria-hidden="true">←</span>
              <span>My problems</span>
            </a>
            <span aria-hidden="true">/</span>
            <span class="font-title text-section-heading text-on-surface">
              {{ editId ? 'Edit: ' + (title || 'Problem #' + editId) : 'New problem' }}
            </span>
          </nav>
          @if (currentStatus) {
            <span
              class="inline-flex items-center px-sm py-xs rounded-sm border font-label text-label-sm"
              [ngClass]="statusClass(currentStatus)"
            >
              {{ statusLabel(currentStatus) }}
            </span>
          }
        </div>

        <div class="flex flex-wrap items-center gap-2">
          @if (editId && currentStatus === 'PUBLISHED') {
            <a [routerLink]="['/creator/problems', editId, 'flags']" class="ca-action-btn !h-9 !px-3.5">
              <svg class="w-3.5 h-3.5 text-amber-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><line x1="4" y1="22" x2="4" y2="15"/>
              </svg>
              <span>Flagged attempts</span>
            </a>
          }
          @if (editId) {
            <a
              routerLink="/creator/problems/new"
              class="ca-action-btn !h-9 !px-3.5"
            >
              + New problem
            </a>
          }
        </div>
      </div>

      @if (successMessage) {
        <div class="rounded border border-verdict-accepted bg-verdict-accepted-bg px-lg py-md font-body text-body-sm text-on-verdict-accepted-bg">
          {{ successMessage }}
        </div>
      }
      @if (errorMessage) {
        <div role="alert" class="rounded-md border border-verdict-wa bg-verdict-wa-bg px-lg py-md font-body text-body-sm text-on-verdict-wa-bg">
          {{ errorMessage }}
        </div>
      }

      <!-- Two-Column Layout -->
      @if (problemLoading) {
        <div aria-busy="true" class="min-h-96 rounded-md border border-outline bg-surface flex items-center justify-center px-xl text-center font-body text-body-sm text-on-surface-muted">
          Loading problem draft...
        </div>
      } @else if (!problemLoadFailed) {
      <div class="flex flex-col lg:flex-row items-start gap-2xl">
        <!-- Left (Wide) Form Sections -->
        <div class="flex-1 min-w-0 w-full flex flex-col gap-2xl">
          <!-- Post-MVP: AI-Assisted Problem Generator Verified by Docker Judge (Section 9.2) -->
          <section aria-labelledby="section-ai-gen" class="ca-card p-lg flex flex-col gap-md">
            <div class="flex flex-wrap items-center justify-between gap-sm">
              <div class="flex items-center gap-2.5">
                <span class="inline-flex items-center justify-center w-8 h-8 rounded-md border border-outline bg-surface-subtle text-on-surface" aria-hidden="true">
                  <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                    <path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z"/>
                  </svg>
                </span>
                <div class="flex flex-col">
                  <h2 id="section-ai-gen" class="font-title text-[15px] font-semibold text-on-surface">
                    AI-Assisted Problem Drafter
                    <span class="ml-1.5 inline-flex items-center px-2 py-0.5 rounded-full border border-verdict-accepted bg-verdict-accepted-bg font-code text-[10px] text-on-verdict-accepted-bg align-middle">
                      Judge-Verified
                    </span>
                  </h2>
                  <p class="font-body text-[12.5px] text-on-surface-muted">
                    Drafts statement, starter code, inputs &amp; reference solution — Docker computes every expected output.
                  </p>
                </div>
              </div>

              <button
                type="button"
                (click)="showAiPanel = !showAiPanel"
                class="ca-action-btn"
              >
                {{ showAiPanel ? 'Hide' : 'Open generator' }}
              </button>
            </div>

            @if (showAiPanel) {
              <div class="pt-md border-t border-outline flex flex-col gap-md">
                <div class="grid grid-cols-1 sm:grid-cols-3 gap-md">
                  <label class="flex flex-col gap-xs">
                    <span class="font-label text-label-sm text-on-surface">Chapter / Topic</span>
                    <input
                      type="text"
                      [(ngModel)]="aiChapter"
                      placeholder="e.g. Chapitre 2: Arrays"
                      class="w-full h-9 px-3 rounded border border-outline bg-surface-subtle text-[13px] text-on-surface focus:bg-surface focus:border-on-surface focus:outline-none"
                    />
                  </label>
                  <label class="flex flex-col gap-xs">
                    <span class="font-label text-label-sm text-on-surface">Difficulty</span>
                    <select
                      [(ngModel)]="aiDifficulty"
                      class="w-full h-9 px-3 rounded border border-outline bg-surface-subtle text-[13px] text-on-surface focus:bg-surface focus:border-on-surface focus:outline-none"
                    >
                      <option value="EASY">Easy (1 pt)</option>
                      <option value="MEDIUM">Medium (2 pts)</option>
                      <option value="HARD">Hard (3 pts)</option>
                    </select>
                  </label>
                  <label class="flex flex-col gap-xs">
                    <span class="font-label text-label-sm text-on-surface">Short idea (optional)</span>
                    <input
                      type="text"
                      [(ngModel)]="aiIdea"
                      placeholder="e.g. sliding window or vowel count"
                      class="w-full h-9 px-3 rounded border border-outline bg-surface-subtle text-[13px] text-on-surface focus:bg-surface focus:border-on-surface focus:outline-none"
                    />
                  </label>
                </div>

                <div class="flex flex-wrap items-center justify-between gap-sm">
                  <span class="font-code text-[11px] text-on-surface-muted">
                    Expected outputs are never invented by AI — always executed in Docker sandbox.
                  </span>
                  <button
                    type="button"
                    (click)="generateWithAi()"
                    [disabled]="generatingAi"
                    class="ca-action-btn-primary !h-9 !px-4"
                  >
                    {{ generatingAi ? 'Drafting & verifying in Docker…' : 'Generate & verify draft' }}
                  </button>
                </div>
              </div>
            }
          </section>

          <!-- 1 General -->
          <section aria-labelledby="section-general" class="flex flex-col gap-lg">
            <h2 id="section-general" class="font-title text-card-title text-on-surface pb-sm border-b border-outline">
              General
            </h2>

            <label class="flex flex-col gap-xs">
              <span class="font-label text-label-md text-on-surface">Title</span>
              <input
                type="text"
                [(ngModel)]="title"
                placeholder="e.g. Matrix Transpose"
                class="w-full px-md py-sm rounded border border-outline bg-surface text-body-md text-on-surface placeholder:text-on-surface-muted focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
              />
            </label>

            <div class="flex flex-col gap-xs">
              <span class="font-label text-label-md text-on-surface">Difficulty</span>
              <div class="flex flex-wrap items-center gap-md">
                <div role="radiogroup" aria-label="Difficulty" class="inline-flex rounded border border-outline bg-surface-subtle p-xs gap-xs">
                  <button
                    type="button"
                    (click)="difficulty = 'EASY'"
                    [ngClass]="difficulty === 'EASY' ? 'border border-outline bg-surface text-on-surface' : 'text-on-surface-muted hover:text-on-surface'"
                    class="px-md py-xs rounded-sm font-label text-label-sm transition-colors"
                  >
                    Easy
                  </button>
                  <button
                    type="button"
                    (click)="difficulty = 'MEDIUM'"
                    [ngClass]="difficulty === 'MEDIUM' ? 'border border-outline bg-surface text-on-surface' : 'text-on-surface-muted hover:text-on-surface'"
                    class="px-md py-xs rounded-sm font-label text-label-sm transition-colors"
                  >
                    Medium
                  </button>
                  <button
                    type="button"
                    (click)="difficulty = 'HARD'"
                    [ngClass]="difficulty === 'HARD' ? 'border border-outline bg-surface text-on-surface' : 'text-on-surface-muted hover:text-on-surface'"
                    class="px-md py-xs rounded-sm font-label text-label-sm transition-colors"
                  >
                    Hard
                  </button>
                </div>
                <span class="font-code text-code-sm text-on-surface-muted tabular-nums">
                  {{ difficulty === 'EASY' ? '1 point' : difficulty === 'MEDIUM' ? '2 points' : '3 points' }}
                </span>
              </div>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-3 gap-md">
              <label class="flex flex-col gap-xs">
                <span class="font-label text-label-md text-on-surface">Tags (comma-separated)</span>
                <input
                  type="text"
                  [(ngModel)]="tagsInput"
                  placeholder="Arrays, Math"
                  class="w-full px-md py-sm rounded border border-outline bg-surface text-body-sm text-on-surface placeholder:text-on-surface-muted focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                />
              </label>
              <label class="flex flex-col gap-xs">
                <span class="font-label text-label-md text-on-surface">Time limit (ms)</span>
                <input
                  type="number"
                  [(ngModel)]="timeLimitMs"
                  min="100"
                  max="10000"
                  class="w-full px-md py-sm rounded border border-outline bg-surface font-code text-code-sm text-on-surface focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                />
              </label>
              <label class="flex flex-col gap-xs">
                <span class="font-label text-label-md text-on-surface">Memory limit (MB)</span>
                <input
                  type="number"
                  [(ngModel)]="memoryLimitMb"
                  min="16"
                  max="1024"
                  class="w-full px-md py-sm rounded border border-outline bg-surface font-code text-code-sm text-on-surface focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                />
              </label>
            </div>

            <!-- Integrity Settings (Section 10) -->
            <div class="p-md rounded-md border border-outline bg-surface-subtle grid grid-cols-1 sm:grid-cols-2 gap-md items-center">
              <label class="flex flex-col gap-xs">
                <span class="font-label text-label-sm text-on-surface">Focus flag threshold (seconds away)</span>
                <input
                  type="number"
                  [(ngModel)]="focusThresholdSeconds"
                  min="10"
                  max="3600"
                  class="w-full h-9 px-3 rounded border border-outline bg-surface font-code text-code-sm text-on-surface focus:border-on-surface focus:outline-none"
                />
              </label>
              <label class="inline-flex items-start gap-2.5 cursor-pointer pt-2 sm:pt-4">
                <input
                  type="checkbox"
                  [(ngModel)]="strictLockMode"
                  class="mt-0.5 rounded-sm border-outline-strong text-primary focus:ring-primary"
                />
                <span class="flex flex-col">
                  <span class="font-label text-label-sm text-on-surface">Strict lock mode (supervised lab)</span>
                  <span class="font-body text-[12px] text-on-surface-muted">Locks student submission if they switch tabs.</span>
                </span>
              </label>
            </div>
          </section>

          <!-- 2 Statement -->
          <section aria-labelledby="section-statement" class="flex flex-col gap-lg">
            <h2 id="section-statement" class="font-title text-card-title text-on-surface pb-sm border-b border-outline">
              Problem statement
            </h2>

            <div class="rounded-md border border-outline bg-surface overflow-hidden">
              <div class="px-md py-sm border-b border-outline bg-surface-subtle flex items-center justify-between">
                <div role="tablist" aria-label="Statement editor mode" class="inline-flex rounded border border-outline bg-surface p-xs gap-xs">
                  <button
                    type="button"
                    (click)="statementMode = 'write'"
                    [ngClass]="statementMode === 'write' ? 'bg-primary-tint text-primary' : 'text-on-surface-muted hover:text-on-surface'"
                    class="px-md py-xs rounded-sm font-label text-label-sm"
                  >
                    Write
                  </button>
                  <button
                    type="button"
                    (click)="statementMode = 'preview'"
                    [ngClass]="statementMode === 'preview' ? 'bg-primary-tint text-primary' : 'text-on-surface-muted hover:text-on-surface'"
                    class="px-md py-xs rounded-sm font-label text-label-sm"
                  >
                    Preview
                  </button>
                </div>
              </div>

              @if (statementMode === 'write') {
                <textarea
                  [(ngModel)]="statement"
                  aria-label="Problem statement"
                  rows="10"
                  placeholder="Describe the problem statement, input format, output format, and constraints..."
                  class="w-full p-lg border-0 bg-surface font-code text-code-sm text-on-surface focus:ring-0 focus:outline-none"
                ></textarea>
              } @else {
                <div class="p-lg font-body text-body-md text-on-surface whitespace-pre-line min-h-[220px]">
                  {{ statement || 'Nothing to preview yet.' }}
                </div>
              }
            </div>
          </section>

          <!-- 2b Starter Code per Problem (Section 5.5) -->
          <section aria-labelledby="section-starter" class="flex flex-col gap-md">
            <div class="flex items-center justify-between pb-sm border-b border-outline">
              <h2 id="section-starter" class="font-title text-card-title text-on-surface">
                Starter code <span class="font-body text-[13px] font-normal text-on-surface-muted">(optional · Java 21)</span>
              </h2>
              @if (starterCode.trim()) {
                <button type="button" (click)="starterCode = ''" class="ca-action-btn !h-7">Clear</button>
              }
            </div>
            <p class="font-body text-[12.5px] text-on-surface-muted -mt-2">
              Pre-fills the student editor with input-reading boilerplate so beginners focus on the algorithm.
            </p>
            <textarea
              [(ngModel)]="starterCode"
              aria-label="Optional Java starter code"
              rows="6"
              placeholder="import java.util.*;&#10;&#10;public class Main {&#10;    public static void main(String[] args) {&#10;        Scanner sc = new Scanner(System.in);&#10;        // Starter code for students...&#10;    }&#10;}"
              class="w-full p-md rounded-md border border-outline bg-surface font-code text-code-sm text-on-surface focus:border-on-surface focus:outline-none"
            ></textarea>
          </section>

          <!-- 3 Test Cases -->
          <section aria-labelledby="section-tests" class="flex flex-col gap-lg">
            <div class="flex flex-wrap items-center justify-between gap-sm pb-sm border-b border-outline">
              <h2 id="section-tests" class="font-title text-card-title text-on-surface">
                Test cases ({{ testCases.length }})
              </h2>
              <div class="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  (click)="showJsonImport = !showJsonImport; showRefSolution = false"
                  class="ca-action-btn"
                >
                  <span>Import JSON</span>
                </button>
                <button
                  type="button"
                  (click)="showRefSolution = !showRefSolution; showJsonImport = false"
                  class="ca-action-btn"
                >
                  <span>Reference solution → Outputs</span>
                </button>
                <button
                  type="button"
                  (click)="addTestCaseRow()"
                  class="ca-action-btn-primary"
                >
                  + Add test case
                </button>
              </div>
            </div>

            <!-- Post-MVP Level 2: Bulk JSON Test Case Import (Section 9.1) -->
            @if (showJsonImport) {
              <div class="rounded-md border border-outline-strong bg-surface-subtle p-lg flex flex-col gap-md">
                <div class="flex flex-wrap items-center justify-between gap-sm">
                  <span class="font-title text-[14px] font-semibold text-on-surface">Bulk JSON import</span>
                  <label class="ca-action-btn cursor-pointer">
                    <input type="file" accept=".json,application/json" (change)="onJsonFileSelected($event)" class="sr-only" />
                    <span>Upload .json file</span>
                  </label>
                </div>
                <p class="font-code text-[11.5px] text-on-surface-muted">
                  Format: [&#123; "input": "2 3", "expectedOutput": "5", "visible": true &#125;, ...]
                </p>
                <textarea
                  [(ngModel)]="jsonImportText"
                  rows="5"
                  placeholder='[{"input": "2 3", "expectedOutput": "5", "visible": true}, {"input": "10 20", "expectedOutput": "30", "visible": false}]'
                  class="w-full p-sm rounded border border-outline bg-surface font-code text-code-sm text-on-surface focus:border-on-surface focus:outline-none"
                ></textarea>
                @if (jsonImportError) {
                  <p role="alert" class="font-body text-[12.5px] text-on-verdict-wa-bg">{{ jsonImportError }}</p>
                }
                <div class="flex items-center justify-end gap-2">
                  <button type="button" (click)="showJsonImport = false" class="ca-action-btn">Cancel</button>
                  <button type="button" (click)="applyJsonImport(false)" class="ca-action-btn">Append</button>
                  <button type="button" (click)="applyJsonImport(true)" class="ca-action-btn-primary">Replace all tests</button>
                </div>
              </div>
            }

            <!-- Post-MVP Level 3: Reference Solution -> Docker Judge Outputs (Section 9.1) -->
            @if (showRefSolution) {
              <div class="rounded-md border border-outline-strong bg-surface-subtle p-lg flex flex-col gap-md">
                <div class="flex flex-wrap items-center justify-between gap-sm">
                  <div class="flex flex-col">
                    <span class="font-title text-[14px] font-semibold text-on-surface">Compute expected outputs via Docker Judge</span>
                    <span class="font-body text-[12px] text-on-surface-muted">
                      Enter your test inputs below, paste one correct solution here, and Docker fills every Expected Output automatically.
                    </span>
                  </div>
                  <select
                    [(ngModel)]="refLanguage"
                    class="h-8 px-2.5 rounded border border-outline bg-surface font-code text-[12px] text-on-surface"
                  >
                    <option value="java">Java 21 (Main.java)</option>
                    <option value="python">Python 3 (solution.py)</option>
                  </select>
                </div>
                <textarea
                  [(ngModel)]="referenceSolution"
                  rows="8"
                  placeholder="Paste a working Java 21 (public class Main) or Python 3 solution..."
                  class="w-full p-sm rounded border border-outline bg-surface font-code text-code-sm text-on-surface focus:border-on-surface focus:outline-none"
                ></textarea>
                <div class="flex items-center justify-end gap-2">
                  <button type="button" (click)="showRefSolution = false" class="ca-action-btn">Close</button>
                  <button
                    type="button"
                    (click)="computeOutputsFromReference()"
                    [disabled]="computingOutputs"
                    class="ca-action-btn-primary"
                  >
                    {{ computingOutputs ? 'Running in Docker…' : 'Run in Docker & fill outputs' }}
                  </button>
                </div>
              </div>
            }

            <div class="flex flex-col gap-md">
              @for (tc of testCases; track $index) {
                <div class="rounded-md border border-outline bg-surface p-lg flex flex-col gap-md">
                  <div class="flex items-center justify-between">
                    <div class="flex items-center gap-md">
                      <span class="font-code text-code-sm text-on-surface-muted tabular-nums">#{{ $index + 1 }}</span>
                      <label class="inline-flex items-center gap-xs cursor-pointer">
                        <input
                          type="checkbox"
                          [(ngModel)]="tc.visible"
                          class="rounded-sm border-outline-strong text-primary focus:ring-primary"
                        />
                        <span class="font-label text-label-sm text-on-surface">
                          {{ tc.visible ? 'Visible sample' : 'Hidden test' }}
                        </span>
                      </label>
                    </div>

                    @if (testCases.length > 1) {
                      <button
                        type="button"
                        (click)="removeTestCaseRow($index)"
                        class="ca-action-btn-danger !h-7"
                      >
                        Remove
                      </button>
                    }
                  </div>

                  <div class="grid grid-cols-1 md:grid-cols-2 gap-md">
                    <label class="flex flex-col gap-xs">
                      <span class="font-label text-label-sm text-on-surface-muted">Input (stdin)</span>
                      <textarea
                        [(ngModel)]="tc.input"
                        rows="3"
                        class="w-full p-sm rounded border border-outline bg-surface-subtle font-code text-code-sm text-on-surface focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                      ></textarea>
                    </label>
                    <label class="flex flex-col gap-xs">
                      <span class="font-label text-label-sm text-on-surface-muted">Expected output (stdout)</span>
                      <textarea
                        [(ngModel)]="tc.expectedOutput"
                        rows="3"
                        class="w-full p-sm rounded border border-outline bg-surface-subtle font-code text-code-sm text-on-surface focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                      ></textarea>
                    </label>
                  </div>
                </div>
              }
            </div>
          </section>

          <!-- Action Bar -->
          <div class="flex flex-wrap items-center justify-between gap-md pt-lg border-t border-outline">
            <div>
              @if (editId && !hasSubmissions) {
                <button
                  type="button"
                  (click)="deleteDraft()"
                  [disabled]="saving"
                  class="inline-flex items-center justify-center px-lg py-sm rounded border border-verdict-wa bg-surface text-on-verdict-wa-bg hover:bg-verdict-wa-bg disabled:opacity-50 font-label text-label-md transition-colors"
                >
                  Delete draft
                </button>
              }
            </div>

            <div class="flex flex-wrap items-center gap-md">
              <button
                type="button"
                (click)="saveProblem(false)"
                [disabled]="saving"
                class="inline-flex items-center justify-center px-lg py-sm rounded border border-outline bg-surface text-on-surface hover:bg-surface-subtle hover:border-outline-strong disabled:opacity-50 font-label text-label-md transition-colors"
              >
                {{ saving ? 'Saving...' : 'Save draft' }}
              </button>

              @if (!currentStatus || currentStatus === 'DRAFT' || currentStatus === 'CHANGES_REQUESTED' || currentStatus === 'RETIRED') {
                <button
                  type="button"
                  (click)="saveProblem(true)"
                  [disabled]="saving"
                  class="inline-flex items-center justify-center px-lg py-sm rounded bg-primary text-on-primary hover:bg-primary-hover disabled:opacity-50 font-label text-label-md transition-colors"
                >
                  Save & submit for review
                </button>
              }
            </div>
          </div>
        </div>

        <!-- Right Sidebar: My Problems quick list -->
        <aside class="w-full lg:w-[280px] lg:shrink-0">
          <div class="min-h-40 rounded-md border border-outline bg-surface p-xl flex flex-col gap-md">
            <h2 class="font-title text-card-title text-on-surface">
              My problems
              @if (!myProblemsLoading && !myProblemsError) {
                <span class="font-code text-code-sm text-on-surface-muted">({{ myProblems.length }})</span>
              }
            </h2>
            @if (myProblemsLoading) {
              <p aria-live="polite" class="font-body text-body-sm text-on-surface-muted">Loading your problems...</p>
            } @else if (myProblemsError) {
              <p role="alert" class="font-body text-body-sm text-on-verdict-wa-bg">{{ myProblemsError }}</p>
            } @else if (myProblems.length === 0) {
              <p class="font-body text-body-sm text-on-surface-muted">No problems created yet.</p>
            } @else {
              <div class="flex flex-col divide-y divide-outline max-h-[480px] overflow-y-auto">
                @for (p of myProblems; track p.id) {
                  <a
                    [routerLink]="['/creator/problems', p.id, 'edit']"
                    [ngClass]="editId === p.id ? 'text-primary font-semibold' : 'text-on-surface hover:text-primary'"
                    class="py-sm flex items-center justify-between gap-sm font-body text-body-sm transition-colors"
                  >
                    <span class="truncate">{{ p.title }}</span>
                    <span class="font-label text-label-sm text-on-surface-muted shrink-0">{{ statusLabel(p.status) }}</span>
                  </a>
                }
              </div>
            }
          </div>
        </aside>
      </div>
      }
    </main>
  `
})
export class ProblemFormComponent implements OnInit {
  private readonly api = inject(ApiService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  myProblems: ProblemSummary[] = [];
  myProblemsLoading = true;
  myProblemsError = '';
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

  // Post-MVP Tooling state
  showAiPanel = false;
  aiChapter = 'Chapitre 2: Arrays';
  aiDifficulty: Difficulty = 'EASY';
  aiIdea = '';
  generatingAi = false;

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
    this.loadMyProblems();
    this.route.paramMap.subscribe((params) => {
      const idParam = params.get('id');
      this.successMessage = '';
      this.errorMessage = '';
      if (idParam && !Number.isNaN(Number(idParam))) {
        this.editId = Number(idParam);
        this.currentStatus = null;
        this.problemLoading = true;
        this.problemLoadFailed = false;
        this.loadProblemForEdit(this.editId);
      } else {
        this.problemLoading = false;
        this.problemLoadFailed = false;
        this.resetForm();
      }
    });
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
      this.successMessage = `Imported ${imported.length} test case${imported.length === 1 ? '' : 's'} from JSON.`;
    } catch {
      this.jsonImportError = 'Invalid JSON syntax. Expecting an array of {"input", "expectedOutput", "visible"}.';
    }
  }

  computeOutputsFromReference() {
    this.errorMessage = '';
    this.successMessage = '';
    if (!this.referenceSolution.trim()) {
      this.errorMessage = 'Please paste a reference solution first.';
      return;
    }
    if (this.testCases.length === 0) {
      this.errorMessage = 'Add at least one test case input before computing outputs.';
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
          this.successMessage = `Computed ${res.outputs.length} verified expected outputs via Docker Judge (${res.runtimeMs} ms max).`;
        },
        error: (err) => {
          this.computingOutputs = false;
          this.errorMessage = err?.error?.message || 'Reference solution failed in Docker Judge.';
        }
      });
  }

  generateWithAi() {
    this.errorMessage = '';
    this.successMessage = '';
    if (!this.aiChapter.trim()) {
      this.errorMessage = 'Enter a chapter or topic for generation.';
      return;
    }
    this.generatingAi = true;
    this.api
      .generateProblemWithAi({
        chapter: this.aiChapter.trim(),
        difficulty: this.aiDifficulty,
        idea: this.aiIdea.trim() || undefined
      })
      .subscribe({
        next: (draft) => {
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
          this.generatingAi = false;
          this.showAiPanel = false;
          this.successMessage = `Generated "${draft.title}" with ${draft.testCases.length} test cases verified by Docker Judge. Review and save when ready.`;
        },
        error: (err) => {
          this.generatingAi = false;
          this.errorMessage = err?.error?.message || 'Unable to generate problem draft.';
        }
      });
  }

  saveProblem(submitForValidationAfter: boolean) {
    this.errorMessage = '';
    this.successMessage = '';

    if (!this.title.trim() || this.title.trim().length < 3) {
      this.errorMessage = 'Title must be at least 3 characters.';
      return;
    }
    if (!this.statement.trim() || this.statement.trim().length < 10) {
      this.errorMessage = 'Statement must be at least 10 characters.';
      return;
    }

    const tags = this.tagsInput
      .split(',')
      .map((t) => t.trim())
      .filter((t) => t.length > 0);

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
              this.successMessage = 'Problem saved and submitted for admin review.';
              if (!this.editId) {
                this.router.navigate(['/creator/problems', submitted.id, 'edit']);
              }
            },
            error: (err) => {
              this.saving = false;
              this.loadMyProblems();
              this.errorMessage =
                err?.error?.message || 'Saved as draft, but submission for review failed.';
              if (!this.editId) {
                this.router.navigate(['/creator/problems', saved.id, 'edit']);
              }
            }
          });
        } else {
          this.saving = false;
          this.currentStatus = saved.status;
          this.loadMyProblems();
          this.successMessage = 'Problem saved successfully.';
          if (!this.editId) {
            this.router.navigate(['/creator/problems', saved.id, 'edit']);
          }
        }
      },
      error: (err) => {
        this.saving = false;
        this.errorMessage = err?.error?.message || 'Error saving problem.';
      }
    });
  }

  deleteDraft() {
    if (!this.editId) return;
    this.saving = true;
    this.api.deleteDraftProblem(this.editId).subscribe({
      next: () => {
        this.saving = false;
        this.loadMyProblems();
        this.router.navigate(['/creator/problems/new']);
      },
      error: (err) => {
        this.saving = false;
        this.errorMessage = err?.error?.message || 'Unable to delete draft.';
      }
    });
  }

  statusLabel(status: ProblemStatus): string {
    switch (status) {
      case 'DRAFT': return 'Draft';
      case 'CHANGES_REQUESTED': return 'Changes requested';
      case 'PENDING': return 'Pending review';
      case 'PUBLISHED': return 'Published';
      case 'RETIRED': return 'Retired';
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
