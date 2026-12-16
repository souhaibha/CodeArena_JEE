import { CommonModule, DatePipe, DecimalPipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { AuthService } from '../../core/auth.service';
import { AdminDashboard, TeacherDashboard } from '../../core/models';

@Component({
  selector: 'app-dashboard', standalone: true,
  imports: [CommonModule, DatePipe, DecimalPipe, RouterLink],
  template: `
  <main class="mx-auto flex w-full max-w-[1360px] flex-col gap-xl px-page-x py-2xl">
    <header class="flex flex-wrap items-center justify-between gap-md"><div><h1 class="font-title text-page-title">Dashboard</h1><p class="text-on-surface-muted">Your classes and problem activity.</p></div>
      @if(auth.role()==='ADMIN'){<a routerLink="/admin/problems" class="rounded bg-primary px-lg py-sm text-on-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary">Review queue</a>}
    </header>
    @if(loading()){<section aria-busy="true" class="rounded border border-outline bg-surface p-xl"><span class="sr-only">Loading dashboard…</span><div class="h-8 w-48 animate-pulse bg-surface-subtle"></div></section>}
    @else if(error()){<p role="alert" class="rounded border border-verdict-wa bg-verdict-wa-bg p-lg">{{error()}}</p>}
    @else {
    @if(data(); as d){
      @if(auth.role()==='TEACHER'){
        <section aria-label="Teacher statistics" class="grid gap-md sm:grid-cols-2 xl:grid-cols-4">
          <article class="rounded border border-outline bg-surface p-lg"><h2>Classes</h2><p class="font-code text-page-title">{{d.stats.classes}}</p></article>
          <article class="rounded border border-outline bg-surface p-lg"><h2>Students</h2><p class="font-code text-page-title">{{d.stats.students}}</p></article>
          <article class="rounded border border-outline bg-surface p-lg"><h2>Published problems</h2><p class="font-code text-page-title">{{d.stats.publishedProblems}}</p></article>
          <article class="rounded border border-outline bg-surface p-lg"><h2>Acceptance, last 7 days</h2><p class="font-code text-page-title">{{d.stats.acceptanceRate7d == null ? '—' : (d.stats.acceptanceRate7d | number:'1.0-1') + '%'}}</p></article>
        </section>
        <section aria-labelledby="attention-heading" class="rounded border border-outline bg-surface p-lg"><h2 id="attention-heading" class="font-section text-section-heading">Needs attention</h2>
          @if(d.needsAttention.changesRequested.length+d.needsAttention.unassignedPublished.length+d.needsAttention.emptyClasses.length===0){<p class="mt-md text-on-surface-muted">Nothing needs attention.</p>}
          <ul class="mt-md flex flex-col gap-sm">
            @for(p of d.needsAttention.changesRequested;track p.problemId){<li><a [routerLink]="['/creator/problems',p.problemId,'edit']" class="text-primary underline">{{p.title}}</a> — changes requested@if(p.reviewComment){<span>: {{p.reviewComment}}</span>}</li>}
            @for(p of d.needsAttention.unassignedPublished;track p.problemId){<li><a [routerLink]="['/creator/problems',p.problemId,'edit']" class="text-primary underline">{{p.title}}</a> — published, not assigned</li>}
            @for(c of d.needsAttention.emptyClasses;track c.classId){<li><a [routerLink]="['/classes',c.classId]" class="text-primary underline">{{c.name}}</a> — no students</li>}
          </ul>
        </section>
        <section aria-labelledby="classes-heading" class="rounded border border-outline bg-surface p-lg"><h2 id="classes-heading" class="font-section text-section-heading">Classes</h2>
          @if(d.classes.length===0){<p class="mt-md text-on-surface-muted">Create a class to get started.</p>}
          @else {<div class="mt-md overflow-x-auto"><table class="w-full text-left"><thead><tr class="bg-surface-subtle"><th class="p-md">Class</th><th class="p-md">Subject</th><th class="p-md">Students</th><th class="p-md">Problems</th><th class="p-md">Submissions, 7 days</th><th class="p-md">Acceptance</th><th class="p-md">Top student</th><th class="p-md">Action</th></tr></thead><tbody>@for(c of d.classes;track c.classId){<tr class="border-t border-outline"><td class="p-md">{{c.name}}</td><td class="p-md">{{c.subject}}</td><td class="p-md">{{c.students}}</td><td class="p-md">{{c.problemsAssigned}}</td><td class="p-md">{{c.submissions7d}}</td><td class="p-md">{{c.acceptanceRate==null?'—':(c.acceptanceRate|number:'1.0-1')+'%'}}</td><td class="p-md">{{c.topStudent||'—'}}</td><td class="p-md"><a [routerLink]="['/classes',c.classId]" class="text-primary underline">Open</a></td></tr>}</tbody></table></div>}
        </section>
        @if(d.lowestAcceptanceProblems.length){<section class="rounded border border-outline bg-surface p-lg"><h2 class="font-section text-section-heading">Lowest acceptance (5+ submissions)</h2><ul class="mt-md list-disc pl-xl">@for(p of d.lowestAcceptanceProblems;track p.problemId){<li><a [routerLink]="['/creator/problems',p.problemId,'edit']" class="text-primary underline">{{p.title}}</a> — {{p.acceptanceRate|number:'1.0-1'}}% from {{p.submissions}} submissions</li>}</ul></section>}
        @if(d.recentSubmissions.length){<section class="rounded border border-outline bg-surface p-lg"><h2 class="font-section text-section-heading">Recent submissions</h2><ul class="mt-md divide-y divide-outline">@for(s of d.recentSubmissions;track s.submittedAt+s.studentUsername){<li class="py-sm">{{s.studentUsername}} · {{s.problemTitle}} · {{s.language}} · {{s.verdict||'Pending'}} · {{s.passedCount}}/{{s.totalCount}} · {{s.submittedAt|date:'medium'}}</li>}</ul></section>}
      }
    }
    @if(adminData(); as a){
      <section aria-label="Administration statistics" class="grid gap-md sm:grid-cols-2 xl:grid-cols-4">
        <article class="rounded border border-outline bg-surface p-lg"><h2>Pending review</h2><p class="font-code text-page-title">{{a.stats.pendingReviews}}</p><p class="text-on-surface-muted">Oldest waiting: {{a.stats.oldestWaitingMinutes}} minutes</p></article>
        <article class="rounded border border-outline bg-surface p-lg"><h2>Users</h2><p class="font-code text-page-title">{{a.stats.users}}</p><p class="text-on-surface-muted">{{a.stats.bannedUsers}} banned</p></article>
        <article class="rounded border border-outline bg-surface p-lg"><h2>Active classes</h2><p class="font-code text-page-title">{{a.stats.activeClasses}}</p><p class="text-on-surface-muted">{{a.stats.archivedClasses}} archived</p></article>
        <article class="rounded border border-outline bg-surface p-lg"><h2>Submissions, 24 hours</h2><p class="font-code text-page-title">{{a.stats.submissions24h}}</p></article>
      </section>
      @if(a.verdictCounts24h.length){<section class="rounded border border-outline bg-surface p-lg"><h2 class="font-section text-section-heading">Verdicts, last 24 hours</h2><ul class="mt-md flex flex-wrap gap-lg">@for(v of a.verdictCounts24h;track v.verdict){<li>{{v.verdict}}: {{v.count}}</li>}</ul></section>}
      @if(a.classesNeedingAttention.length){<section class="rounded border border-outline bg-surface p-lg"><h2 class="font-section text-section-heading">Classes needing attention</h2><ul class="mt-md divide-y divide-outline">@for(c of a.classesNeedingAttention;track c.classId){<li class="py-sm"><a [routerLink]="['/classes',c.classId]" class="text-primary underline">{{c.name}}</a> · {{c.teacherUsername}}@if(c.noStudents){ · no students}@if(c.noProblems){ · no problems}@if(c.inactiveTeacher){ · inactive teacher}</li>}</ul></section>}
      @if(a.newestRegistrations.length){<section class="rounded border border-outline bg-surface p-lg"><h2 class="font-section text-section-heading">Newest registrations</h2><ul class="mt-md divide-y divide-outline">@for(u of a.newestRegistrations;track u.userId){<li class="py-sm">{{u.username}} · {{u.role}} · {{u.createdAt|date:'mediumDate'}} · {{u.active?'Active':'Banned'}}</li>}</ul></section>}
    }
    }
  </main>`
})
export class DashboardComponent implements OnInit {
  readonly auth=inject(AuthService); private readonly api=inject(ApiService);
  data=signal<TeacherDashboard|null>(null); adminData=signal<AdminDashboard|null>(null); loading=signal(true); error=signal('');
  ngOnInit(){
    if(this.auth.role()==='ADMIN'){
      this.api.getAdminDashboard().subscribe({next:d=>{this.adminData.set(d);this.loading.set(false);},error:()=>{this.error.set('Unable to load dashboard data.');this.loading.set(false);}});
    } else {
      this.api.getTeacherDashboard().subscribe({next:d=>{this.data.set(d);this.loading.set(false);},error:()=>{this.error.set('Unable to load dashboard data.');this.loading.set(false);}});
    }
  }
}
