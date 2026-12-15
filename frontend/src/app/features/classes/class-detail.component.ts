import { CommonModule, DatePipe } from '@angular/common';
import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Subscription } from 'rxjs';
import { ApiService } from '../../core/api.service';
import { ClassDto, ClassMemberDto, RankingResponse } from '../../core/models';
import { AuthService } from '../../core/auth.service';
import { AdminUserDto } from '../../core/models';

@Component({ selector: 'app-class-detail', standalone: true, imports: [CommonModule, FormsModule, RouterLink, DatePipe], template: `
<main class="w-full max-w-[1360px] mx-auto px-page-x py-2xl flex flex-col gap-xl min-h-[calc(100vh-7rem)]">
  @if (loading()) { <section aria-busy="true" class="min-h-56 rounded-md border border-outline bg-surface p-xl"><span class="sr-only">Loading class…</span></section> }
  @else if(error()) { <p role="alert" class="rounded-md border border-verdict-wa bg-verdict-wa-bg p-lg">{{error()}}</p> }
  @else if(item()) {
    <p class="font-body text-body-sm"><a routerLink="/classes" class="text-primary underline">My classes</a> / {{item()!.name}}</p>
    <header class="rounded-md border border-outline bg-surface p-xl flex flex-wrap justify-between gap-lg">
      <div><h1 class="font-title text-page-title">{{item()!.name}}</h1><p class="text-on-surface-muted">{{item()!.subjectName}} · {{item()!.studentCount}} students</p></div>
      <div class="flex flex-wrap items-center gap-md"><code class="font-code">{{item()!.joinCode || '—'}}</code><button (click)="copy()" [disabled]="!item()!.joinCode" class="rounded border border-outline px-md py-sm">Copy</button>
        @if(!item()!.archived) { <button (click)="rename()" class="rounded border border-outline px-md py-sm">Rename</button><button (click)="regenerate()" class="rounded border border-outline px-md py-sm">Regenerate code</button><button (click)="archive()" class="rounded border border-outline px-md py-sm">Archive</button> }
        @if(isAdmin && !item()!.archived) { <button (click)="openReassign()" class="rounded border border-outline px-md py-sm">Reassign teacher</button> }
      </div>
    </header>
    <nav class="flex gap-md border-b border-outline" aria-label="Class details"><button (click)="tab.set('ranking')" [attr.aria-current]="tab()==='ranking'?'page':null" class="px-md py-sm focus-visible:outline focus-visible:outline-2">Ranking</button><button (click)="tab.set('students')" [attr.aria-current]="tab()==='students'?'page':null" class="px-md py-sm focus-visible:outline focus-visible:outline-2">Students</button></nav>
    @if(tab()==='ranking') {
      <p class="text-body-sm text-on-surface-muted">Points: Easy 1, Medium 2, Hard 3, counted once per problem at the first accepted submission.</p>
      <label class="flex flex-col gap-xs max-w-sm">Search username<input [(ngModel)]="query" (ngModelChange)="searchChanged()" class="rounded border border-outline-strong px-md py-sm" /></label>
      @if(rankLoading()) { <div aria-busy="true" class="h-40 rounded-md border border-outline bg-surface p-xl"><span class="sr-only">Loading ranking…</span></div> }
      @else if(ranking()) { <div class="overflow-x-auto rounded-md border border-outline bg-surface"><table class="w-full text-left"><thead><tr class="bg-surface-subtle"><th class="p-md">Rank</th><th class="p-md">Username</th><th class="p-md">Points</th><th class="p-md">Solved</th><th class="p-md">Last accepted</th></tr></thead><tbody>@for(row of ranking()!.entries;track row.username){<tr class="border-t border-outline"><td class="p-md">{{row.rank}}</td><td class="p-md">{{row.username}}</td><td class="p-md">{{row.points}}</td><td class="p-md">{{row.solvedCount}}</td><td class="p-md" [attr.title]="row.lastAcceptedAt ? (row.lastAcceptedAt | date:'medium') : null">{{row.lastAcceptedAt ? relativeTime(row.lastAcceptedAt) : '—'}}</td></tr>}</tbody></table></div>
        <div class="flex items-center justify-end gap-md"><button class="rounded border border-outline px-md py-sm" (click)="page(-1)" [disabled]="pageIndex()<=0">Previous</button><span>Page {{pageIndex()+1}} of {{ranking()!.totalPages || 1}}</span><button class="rounded border border-outline px-md py-sm" (click)="page(1)" [disabled]="pageIndex()+1>=ranking()!.totalPages">Next</button></div>
      } @else {<p>No ranked students yet.</p>}
    } @else {
      @if(membersLoading()) {<div aria-busy="true" class="h-40 rounded-md border border-outline bg-surface p-xl"><span class="sr-only">Loading students…</span></div>}
      @else if(members().length===0) {<p class="rounded-md border border-outline bg-surface p-xl">No students in this class yet.</p>}
      @else {<div class="overflow-x-auto rounded-md border border-outline bg-surface"><table class="w-full text-left"><thead><tr class="bg-surface-subtle"><th class="p-md">Username</th><th class="p-md">Email</th><th class="p-md">Solved</th><th class="p-md">Last submission</th><th class="p-md">Actions</th></tr></thead><tbody>@for(m of members();track m.studentId){<tr class="border-t border-outline"><td class="p-md">{{m.username}}</td><td class="p-md">{{m.email}}</td><td class="p-md">{{m.solvedCount}}</td><td class="p-md">—</td><td class="p-md"><button (click)="remove(m)" [disabled]="item()!.archived" class="text-primary underline">Remove</button></td></tr>}</tbody></table></div>}
    }
  }
  <p class="sr-only" aria-live="polite">{{announcement()}}</p>
  @if(reassignOpen()) { <div class="fixed inset-0 z-50 bg-scrim flex items-center justify-center p-lg"><section role="dialog" aria-modal="true" aria-labelledby="detail-reassign-title" class="w-full max-w-md rounded border border-outline bg-surface p-xl flex flex-col gap-lg"><h2 id="detail-reassign-title">Reassign teacher</h2><label class="flex flex-col gap-xs">Teacher<select [(ngModel)]="teacherId" class="rounded border border-outline-strong p-sm">@for(t of teachers();track t.id){<option [ngValue]="t.id">{{t.username}}</option>}</select></label>@if(reassignError()){<p role="alert">{{reassignError()}}</p>}<div class="flex justify-end gap-sm"><button (click)="reassignOpen.set(false)" class="rounded border border-outline px-md py-sm">Cancel</button><button (click)="saveReassign()" class="rounded bg-primary px-md py-sm text-on-primary">Save</button></div></section></div> }
</main>` })
export class ClassDetailComponent implements OnInit, OnDestroy {
 private api=inject(ApiService); private route=inject(ActivatedRoute); private router=inject(Router); private auth=inject(AuthService); private id=0; private timer?:number;
 isAdmin=this.auth.role()==='ADMIN'; teachers=signal<AdminUserDto[]>([]); teacherId:number|null=null; reassignOpen=signal(false); reassignError=signal('');
 private subscriptions=new Subscription(); item=signal<ClassDto|null>(null); members=signal<ClassMemberDto[]>([]); ranking=signal<RankingResponse|null>(null); loading=signal(true);rankLoading=signal(false);membersLoading=signal(false);error=signal('');tab=signal<'ranking'|'students'>('ranking');pageIndex=signal(0);query='';announcement=signal('');
 ngOnInit(){this.id=Number(this.route.snapshot.paramMap.get('id'));this.tab.set(this.route.snapshot.queryParamMap.get('tab')==='students'?'students':'ranking');this.api.getClass(this.id).subscribe({next:x=>{this.item.set(x);this.loading.set(false);this.loadRanking();},error:e=>{this.loading.set(false);if(e.status===404)void this.router.navigate(['/not-found']);else this.error.set('Unable to load this class.');}});this.loadMembers();}
 ngOnDestroy(){if(this.timer)window.clearTimeout(this.timer);this.subscriptions.unsubscribe();}
 loadRanking(){this.rankLoading.set(true);this.api.getRanking(this.id,this.pageIndex(),this.query).subscribe({next:r=>{this.ranking.set(r);this.rankLoading.set(false);},error:()=>this.rankLoading.set(false)});}
 loadMembers(){this.membersLoading.set(true);this.api.getMembers(this.id).subscribe({next:r=>{this.members.set(r);this.membersLoading.set(false);},error:()=>this.membersLoading.set(false)});}
 searchChanged(){if(this.timer)window.clearTimeout(this.timer);this.timer=window.setTimeout(()=>{this.pageIndex.set(0);this.loadRanking();},300);}
 page(n:number){this.pageIndex.update(v=>v+n);this.loadRanking();}
 openReassign(){this.api.getAdminUsers().subscribe({next:users=>{this.teachers.set(users.filter(u=>u.role==='TEACHER'&&u.active));this.teacherId=this.item()?.teacherId??null;this.reassignError.set('');this.reassignOpen.set(true);},error:()=>this.reassignError.set('Unable to load teachers.')});}
 saveReassign(){if(this.teacherId===null)return;this.api.adminReassignTeacher(this.id,{teacherId:this.teacherId}).subscribe({next:item=>{this.item.set(item);this.reassignOpen.set(false);},error:()=>this.reassignError.set('Unable to reassign this class.')});}
 relativeTime(value:string):string {const seconds=Math.max(0,Math.floor((Date.now()-new Date(value).getTime())/1000));if(seconds<60)return 'just now';if(seconds<3600)return `${Math.floor(seconds/60)}m ago`;if(seconds<86400)return `${Math.floor(seconds/3600)}h ago`;return `${Math.floor(seconds/86400)}d ago`;}
 rename(){const name=window.prompt('New class name',this.item()?.name);if(!name?.trim())return;this.api.updateClass(this.id,{name:name.trim()}).subscribe({next:x=>this.item.set(x)});}
 regenerate(){if(!window.confirm('The current join code will stop working. Continue?'))return;this.api.updateClass(this.id,{regenerateCode:true}).subscribe({next:x=>this.item.set(x)});}
 archive(){if(!window.confirm('Archive this class? Students will no longer be able to join.'))return;this.api.updateClass(this.id,{archived:true}).subscribe({next:x=>this.item.set(x)});}
 remove(m:ClassMemberDto){if(!window.confirm(`Remove ${m.username} from this class?`))return;this.api.removeMember(this.id,m.studentId).subscribe({next:()=>{this.loadMembers();this.api.getClass(this.id).subscribe(x=>this.item.set(x));}});}
 async copy(){const code=this.item()?.joinCode;if(!code)return;try{await navigator.clipboard.writeText(code);this.announcement.set('Copied');window.setTimeout(()=>this.announcement.set(''),2000);}catch{this.announcement.set('Copy failed.');}}
}
