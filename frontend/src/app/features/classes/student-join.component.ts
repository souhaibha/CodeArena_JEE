import { CommonModule } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { ClassDto } from '../../core/models';

@Component({selector:'app-student-join',standalone:true,imports:[CommonModule,FormsModule,RouterLink],template:`
<main class="w-full max-w-3xl mx-auto px-page-x py-2xl flex flex-col gap-xl min-h-[calc(100vh-7rem)]">
 <section class="mx-auto w-full max-w-xl rounded-md border border-outline bg-surface p-xl flex flex-col gap-lg">
  <div><h1 class="font-title text-page-title">Join a class</h1><p class="text-body-sm text-on-surface-muted">Enter the code shared by your teacher.</p></div>
  <form (ngSubmit)="join()" class="flex flex-col gap-md"><label for="join-code">Class code</label><input id="join-code" name="code" [(ngModel)]="code" (ngModelChange)="uppercase()" autocomplete="off" class="rounded border border-outline-strong px-md py-sm font-code uppercase" /><button class="rounded bg-primary px-lg py-sm text-on-primary" [disabled]="joining()">{{joining()?'Joining…':'Join class'}}</button></form>
  @if(error()) {<p role="alert" class="rounded border border-verdict-wa bg-verdict-wa-bg p-md">{{error()}}</p>}
 </section>
 <section class="flex flex-col gap-md"><h2 class="font-section text-section-heading">My classes</h2>
  @if(loading()) {<div aria-busy="true" class="min-h-32 rounded border border-outline bg-surface p-lg"><span class="sr-only">Loading your classes…</span></div>}
  @else if(classes().length===0) {<p class="rounded border border-outline bg-surface p-xl">You have not joined any classes yet.</p>}
  @else {<div class="rounded border border-outline bg-surface divide-y divide-outline">@for(c of classes();track c.id){<article class="p-lg flex flex-wrap items-center justify-between gap-md"><div><h3 class="font-label text-label-md">{{c.name}}</h3><p class="text-body-sm text-on-surface-muted">{{c.subjectName}} · {{c.teacherUsername}} · My rank: {{ranks()[c.id] ?? '—'}}</p></div><div class="flex gap-md"><a [routerLink]="['/problems']" [queryParams]="{classId:c.id}" class="text-primary underline">View problems</a><a [routerLink]="['/ranking']" [queryParams]="{classId:c.id}" class="text-primary underline">View ranking</a></div></article>}</div>}
 </section>
</main>`})
export class StudentJoinComponent implements OnInit {
 private api=inject(ApiService); code=''; loading=signal(true); joining=signal(false); error=signal(''); classes=signal<ClassDto[]>([]); ranks=signal<Record<number,number|null>>({});
 ngOnInit(){this.load();}
 uppercase(){this.code=this.code.toUpperCase();}
 load(){this.loading.set(true);this.api.getMyClasses().subscribe({next:list=>{this.classes.set(list);this.loading.set(false);this.api.getStudentDashboard().subscribe({next:d=>this.ranks.set(Object.fromEntries(d.classes.map(c=>[c.classId,c.myRank]))),error:()=>this.ranks.set({})});},error:()=>this.loading.set(false)});}
 join(){this.error.set('');this.joining.set(true);this.api.joinClass(this.code.trim()).subscribe({next:()=>{this.joining.set(false);this.code='';this.load();},error:e=>{this.joining.set(false);this.error.set(e.status===429?'Too many attempts. Try again in a few minutes.':'Invalid or unavailable code');}});}
}
