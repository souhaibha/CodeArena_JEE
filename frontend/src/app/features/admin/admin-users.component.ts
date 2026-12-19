import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { AdminStudentSearchResult, ClassDto, ClassMemberDto, Role } from '../../core/models';
import { ApiService } from '../../core/api.service';
import { forkJoin, Observable } from 'rxjs';

export interface AdminUserRow {
  id: number;
  username: string;
  email: string;
  role: Role;
  active: boolean;
  submissionsCount: number;
  createdAt: string | null;
  classes?: {classId:number;className:string}[];
}

@Component({
  selector: 'app-admin-users',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <main class="w-full max-w-[1360px] mx-auto px-page-x py-2xl flex flex-col gap-xl ca-animate-in">
      <!-- Page Title + Count -->
      <div class="flex items-baseline gap-md">
        <h1 class="font-title text-page-title text-on-surface">Users</h1>
        @if (loading) {
          <span class="inline-block h-4 w-20 rounded-sm bg-surface-subtle" aria-hidden="true"></span>
          <span class="sr-only">Loading user count</span>
        } @else {
          <span class="font-body text-body-sm text-on-surface-muted tabular-nums">
            {{ filteredUsers.length }} user{{ filteredUsers.length !== 1 ? 's' : '' }}
          </span>
        }
      </div>

      <!-- Filter Bar -->
      <div class="ca-card p-md flex flex-wrap lg:flex-nowrap items-center gap-sm">
        <div class="relative flex-1 min-w-[200px] flex items-center">
          <span class="absolute left-md text-on-surface-muted pointer-events-none" aria-hidden="true">
            <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">
              <circle cx="11" cy="11" r="8"/>
              <line x1="21" y1="21" x2="16.65" y2="16.65"/>
            </svg>
          </span>
          <input
            type="search"
            [(ngModel)]="searchQuery"
            aria-label="Search by username or email"
            placeholder="Search by username or email..."
            class="w-full pl-2xl pr-md py-2 rounded border border-outline bg-surface-subtle text-body-sm text-on-surface placeholder:text-on-surface-muted focus:bg-surface focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-all duration-state-change"
          />
        </div>

        <select
          [(ngModel)]="roleFilter"
          aria-label="Role filter"
          class="px-md py-2 rounded border border-outline bg-surface text-body-sm text-on-surface focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
        >
          <option value="">Role: All</option>
          <option value="STUDENT">Student</option>
          <option value="TEACHER">Teacher</option>
          <option value="ADMIN">Admin</option>
        </select>

        <select
          [(ngModel)]="statusFilter"
          aria-label="Status filter"
          class="px-md py-2 rounded border border-outline bg-surface text-body-sm text-on-surface focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
        >
          <option value="">Status: All</option>
          <option value="active">Active</option>
          <option value="banned">Banned</option>
        </select>
      </div>

      @if (actionSuccessMessage) {
        <div role="status" class="rounded-md border border-verdict-accepted bg-verdict-accepted-bg px-lg py-md font-body text-body-sm text-on-verdict-accepted-bg">
          {{ actionSuccessMessage }}
        </div>
      }
      @if (actionErrorMessage && !userToBan) {
        <div role="alert" class="rounded-md border border-verdict-wa bg-verdict-wa-bg px-lg py-md font-body text-body-sm text-on-verdict-wa-bg">
          {{ actionErrorMessage }}
        </div>
      }

      @if (loading) {
        <div aria-busy="true" class="w-full overflow-x-auto rounded-md border border-outline bg-surface">
          <span class="sr-only">Loading users...</span>
          <table class="w-full text-left border-collapse">
            <thead>
              <tr class="bg-surface-subtle border-b border-outline">
                <th scope="col" class="px-lg py-md">Username</th>
                <th scope="col" class="px-lg py-md">Email</th>
                <th scope="col" class="px-lg py-md">Role</th>
                <th scope="col" class="px-lg py-md">Status</th>
                <th scope="col" class="px-lg py-md hidden sm:table-cell">Submissions</th>
                <th scope="col" class="px-lg py-md hidden md:table-cell">Joined</th>
                <th scope="col" class="px-lg py-md">Action</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-outline">
              @for (row of skeletonRows; track row) {
                <tr class="h-12">
                  @for (cell of skeletonCells; track cell) {
                    <td [ngClass]="skeletonColumnClass(cell)" class="px-lg py-md">
                      <span class="block h-4 rounded-sm bg-surface-subtle" [class.w-24]="cell === 0" [class.w-16]="cell !== 0"></span>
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
        <div class="min-h-64 rounded-md border border-outline bg-surface py-section px-xl sm:px-2xl flex items-center justify-center text-center font-body text-body-sm text-on-surface-muted">
          No users match your filters.
        </div>
      } @else {
        <!-- Users Table -->
        <div class="w-full overflow-x-auto ca-card overflow-hidden">
          <table class="w-full text-left border-collapse">
            <thead>
              <tr class="bg-surface-subtle border-b border-outline">
                <th scope="col" class="px-lg py-md font-label text-label-sm text-on-surface-muted">Username</th>
                <th scope="col" class="px-lg py-md font-label text-label-sm text-on-surface-muted">Email</th>
                <th scope="col" class="px-lg py-md font-label text-label-sm text-on-surface-muted">Classes</th>
                <th scope="col" class="px-lg py-md w-36 font-label text-label-sm text-on-surface-muted">Role</th>
                <th scope="col" class="px-lg py-md w-28 font-label text-label-sm text-on-surface-muted">Status</th>
                <th scope="col" class="px-lg py-md w-28 text-right font-label text-label-sm text-on-surface-muted hidden sm:table-cell">Submissions</th>
                <th scope="col" class="px-lg py-md w-36 text-right font-label text-label-sm text-on-surface-muted hidden md:table-cell">Joined</th>
                <th scope="col" class="px-lg py-md w-32 text-right font-label text-label-sm text-on-surface-muted">Action</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-outline">
              @for (u of filteredUsers; track u.id) {
                <tr class="hover:bg-surface-subtle transition-colors duration-state-change">
                  <td class="px-lg py-md font-code text-code-sm" [ngClass]="u.active ? 'text-on-surface' : 'text-on-surface-muted'">
                    {{ u.username }}
                  </td>
                  <td class="px-lg py-md font-code text-code-sm text-on-surface-muted">{{ u.email }}</td>
                  <td class="px-lg py-md">{{classNames(u)}}</td>
                  <td class="px-lg py-md">
                    <select
                      [ngModel]="u.role"
                      (ngModelChange)="changeRole(u, $event)"
                      [attr.aria-label]="'Role for ' + u.username"
                      class="px-sm py-xs rounded border border-outline bg-surface font-body text-body-sm text-on-surface focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                    >
                      <option value="STUDENT">Student</option>
                      <option value="TEACHER">Teacher</option>
                      <option value="ADMIN">Admin</option>
                    </select>
                  </td>
                  <td class="px-lg py-md">
                    @if (u.active) {
                      <span class="inline-flex items-center px-sm py-xs rounded-sm border border-verdict-accepted bg-surface text-on-verdict-accepted-bg font-label text-label-sm">
                        Active
                      </span>
                    } @else {
                      <span class="inline-flex items-center px-sm py-xs rounded-sm border border-verdict-wa bg-verdict-wa-bg text-on-verdict-wa-bg font-label text-label-sm">
                        Banned
                      </span>
                    }
                  </td>
                  <td class="px-lg py-md text-right font-code text-code-sm text-on-surface tabular-nums hidden sm:table-cell">
                    {{ u.submissionsCount }}
                  </td>
                  <td class="px-lg py-md text-right font-body text-body-sm text-on-surface-muted hidden md:table-cell">
                    {{ u.createdAt ? (u.createdAt | date:'dd MMM yyyy') : '—' }}
                  </td>
                  <td class="px-lg py-md text-right">
                    @if(u.role==='STUDENT'){<button type="button" (click)="openManageClasses(u)" class="mr-sm text-primary underline">Manage classes</button>}
                    @if (u.active) {
                      <button
                        type="button"
                        (click)="userToBan = u"
                        class="inline-flex items-center justify-center px-md py-xs rounded border border-verdict-wa bg-surface text-on-verdict-wa-bg hover:bg-verdict-wa-bg font-label text-label-sm"
                      >
                        Ban
                      </button>
                    } @else {
                      <button
                        type="button"
                        (click)="unbanUser(u)"
                        class="inline-flex items-center justify-center px-md py-xs rounded border border-outline bg-surface text-on-surface hover:bg-surface-subtle font-label text-label-sm"
                      >
                        Unban
                      </button>
                    }
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      }

      <!-- Confirmation Dialog Overlay (Ban User) -->
      @if (userToBan; as target) {
        <div role="dialog" aria-modal="true" aria-labelledby="ban-dialog-title" aria-describedby="ban-dialog-copy" class="fixed inset-0 z-30 bg-scrim flex items-center justify-center p-lg sm:p-2xl">
          <div class="w-full max-w-md rounded-md border border-outline-strong bg-surface p-xl flex flex-col gap-lg">
            <div class="flex flex-col gap-sm">
              <h2 id="ban-dialog-title" class="font-title text-section-heading text-on-surface">
                Ban user {{ target.username }}?
              </h2>
              <p id="ban-dialog-copy" class="font-body text-body-sm text-on-surface-muted text-pretty">
                The account will be disabled. Submissions and history are kept.
              </p>
            </div>
            @if (actionErrorMessage) {
              <p role="alert" class="font-body text-body-sm text-on-verdict-wa-bg">{{ actionErrorMessage }}</p>
            }

            <div class="flex items-center justify-end gap-md pt-sm border-t border-outline">
              <button
                type="button"
                (click)="userToBan = null"
                [disabled]="banPending"
                class="inline-flex items-center justify-center px-lg py-sm rounded bg-surface text-on-surface border border-outline hover:bg-surface-subtle hover:border-outline-strong font-label text-label-md transition-colors duration-state-change"
              >
                Cancel
              </button>
              <button
                type="button"
                (click)="confirmBan(target)"
                [disabled]="banPending"
                class="inline-flex items-center justify-center px-lg py-sm rounded bg-verdict-wa text-on-verdict-wa hover:opacity-90 font-label text-label-md transition-colors duration-state-change"
              >
                {{ banPending ? 'Banning...' : 'Ban user' }}
              </button>
            </div>
          </div>
        </div>
      }
      @if(userToManage){<div class="fixed inset-0 z-40 flex items-center justify-center bg-scrim p-lg"><section role="dialog" aria-modal="true" aria-labelledby="manage-classes-title" class="flex w-full max-w-lg flex-col gap-lg rounded-md border border-outline bg-surface p-xl"><h2 id="manage-classes-title">Manage classes for {{userToManage.username}}</h2>@if(manageLoading){<p aria-busy="true">Loading classes…</p>}@else if(manageError){<p role="alert">{{manageError}}</p>}@else{<fieldset class="flex max-h-80 flex-col gap-sm overflow-auto"><legend class="sr-only">Class membership</legend>@for(c of allClasses;track c.id){<label class="flex items-center gap-sm"><input type="checkbox" [checked]="selectedClassIds.has(c.id)" [disabled]="c.archived" (change)="toggleClass(c.id,$any($event.target).checked)" />{{c.name}} · {{c.subjectName}}@if(c.archived){ (Archived)}</label>}</fieldset>}<div class="flex justify-end gap-sm"><button (click)="userToManage=null" class="rounded border border-outline px-md py-sm">Cancel</button><button (click)="saveClassMembership()" [disabled]="manageLoading" class="rounded bg-primary px-md py-sm text-on-primary">Save classes</button></div></section></div>}
    </main>
  `
})
export class AdminUsersComponent implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly api=inject(ApiService);

  users: AdminUserRow[] = [];
  readonly skeletonRows = Array.from({ length: 10 }, (_, index) => index);
  readonly skeletonCells = Array.from({ length: 7 }, (_, index) => index);
  loading = true;
  loadErrorMessage = '';
  actionErrorMessage = '';
  actionSuccessMessage = '';
  banPending = false;

  searchQuery = '';
  roleFilter = '';
  statusFilter = '';
  userToBan: AdminUserRow | null = null;
  allClasses:ClassDto[]=[];userToManage:AdminUserRow|null=null;selectedClassIds=new Set<number>();originalClassIds=new Set<number>();manageLoading=false;manageError='';

  get filteredUsers(): AdminUserRow[] {
    return this.users.filter((u) => {
      const q = this.searchQuery.trim().toLowerCase();
      if (q && !u.username.toLowerCase().includes(q) && !u.email.toLowerCase().includes(q)) {
        return false;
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

  private loadStudentClassLabels(list:AdminUserRow[]){
    const students=list.filter(u=>u.role==='STUDENT');
    this.api.searchAdminStudents('',undefined,0).subscribe({next:first=>{
      const pages=Array.from({length:Math.max(0,first.totalPages-1)},(_,i)=>this.api.searchAdminStudents('',undefined,i+1));
      const apply=(results:AdminStudentSearchResult[])=>{const all=results.flatMap(r=>r.items);const map=new Map(all.map(s=>[s.studentId,s.classes]));this.users=list.map(u=>({...u,classes:map.get(u.id)??[]}));this.loading=false;};
      pages.length?forkJoin(pages).subscribe({next:rest=>apply([first,...rest]),error:()=>apply([first])}):apply([first]);
    },error:()=>{this.users=list;this.loading=false;}});
  }
  classNames(user:AdminUserRow){return user.role==='STUDENT'?(user.classes??[]).map(c=>c.className).join(', ')||'—':'—';}
  openManageClasses(user:AdminUserRow){this.userToManage=user;this.manageLoading=true;this.manageError='';this.api.getClasses().subscribe({next:classes=>{this.allClasses=classes;const ids: number[]=[];const requests:Observable<ClassMemberDto[]>[]=classes.map(c=>this.api.getMembers(c.id));forkJoin(requests).subscribe({next:members=>{members.forEach((rows,i)=>{if(rows.some(m=>m.studentId===user.id))ids.push(classes[i].id);});this.originalClassIds=new Set(ids);this.selectedClassIds=new Set(ids);this.manageLoading=false;},error:()=>{this.manageLoading=false;this.manageError='Unable to load class memberships.';}});},error:()=>{this.manageLoading=false;this.manageError='Unable to load classes.';}});}
  toggleClass(id:number,checked:boolean){const next=new Set(this.selectedClassIds);checked?next.add(id):next.delete(id);this.selectedClassIds=next;}
  saveClassMembership(){const user=this.userToManage;if(!user)return;const add=[...this.selectedClassIds].filter(id=>!this.originalClassIds.has(id));const remove=[...this.originalClassIds].filter(id=>!this.selectedClassIds.has(id));const requests:Observable<unknown>[]=[...add.map(id=>this.api.addClassMembers(id,[user.username])),...remove.map(id=>this.api.removeMember(id,user.id))];if(!requests.length){this.userToManage=null;return;}forkJoin(requests).subscribe({next:()=>{this.userToManage=null;this.loadUsers();},error:()=>this.manageError='Unable to update class memberships.'});}

  skeletonColumnClass(column: number): string {
    if (column === 4) return 'hidden sm:table-cell';
    if (column === 5) return 'hidden md:table-cell';
    return '';
  }

  changeRole(u: AdminUserRow, newRole: Role) {
    this.actionErrorMessage = '';
    this.actionSuccessMessage = '';
    this.http.patch<void>(`/api/admin/users/${u.id}/role`, { role: newRole }).subscribe({
      next: () => {
        u.role = newRole;
        this.actionSuccessMessage = `Role updated for ${u.username}.`;
      },
      error: (err) => {
        this.actionErrorMessage = err?.error?.message || 'Unable to update user role.';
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
        this.actionSuccessMessage = `${u.username} was banned.`;
      },
      error: (err) => {
        this.banPending = false;
        this.actionErrorMessage = err?.error?.message || 'Unable to ban user.';
      }
    });
  }

  unbanUser(u: AdminUserRow) {
    this.actionErrorMessage = '';
    this.actionSuccessMessage = '';
    this.http.post<void>(`/api/admin/users/${u.id}/unban`, {}).subscribe({
      next: () => {
        u.active = true;
        this.actionSuccessMessage = `${u.username} was unbanned.`;
      },
      error: (err) => {
        this.actionErrorMessage = err?.error?.message || 'Unable to unban user.';
      }
    });
  }
}
