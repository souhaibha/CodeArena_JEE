import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import {
  CreatorProblemDetail,
  CreatorStats,
  AdminStats,
  AdminUserDto,
  ClassCreatePayload,
  ClassDto,
  ClassMemberDto,
  ClassUpdatePayload,
  Difficulty,
  LanguageDto,
  JoinClassPayload,
  PageResponse,
  ProblemDetail,
  ProblemSummary,
  ProblemUpsertPayload,
  ReassignTeacherPayload,
  RankingResponse,
  RunResultDto,
  SubmissionCreateResponse,
  SubmissionDetail,
  SubmissionHistoryItem,
  SubjectDto,
  TagDto,
  TestCaseDto,
  TeacherDashboard,
  AdminDashboard,
  StudentDashboard,
  ClassProblem,
  ClassActivity,
  MemberAddResult,
  AdminStudentSearchResult,
  UserSummary,
  ProfileUpdatePayload,
  PasswordChangePayload,
  ProfileActivityResponse,
  ComputeOutputsPayload,
  ComputeOutputsResponse,
  ExtractSourcePayload,
  ExtractedSourceDto,
  GenerateProblemPayload,
  GeneratedProblemDto,
  AttemptSignalPayload,
  AttemptSignalDto,
  FlaggedAttemptDto,
  TeacherProgressResponse
} from './models';

@Injectable({ providedIn: 'root' })
export class ApiService {
  constructor(private http: HttpClient) {}

  getTeacherDashboard(): Observable<TeacherDashboard> { return this.http.get<TeacherDashboard>('/api/dashboard/teacher'); }
  getAdminDashboard(): Observable<AdminDashboard> { return this.http.get<AdminDashboard>('/api/dashboard/admin'); }
  getStudentDashboard(): Observable<StudentDashboard> { return this.http.get<StudentDashboard>('/api/dashboard/student'); }

  // Profile Personalization (STUDENT & TEACHER only)
  getMyProfile(): Observable<UserSummary> {
    return this.http.get<UserSummary>('/api/me/profile');
  }

  updateMyProfile(payload: ProfileUpdatePayload): Observable<UserSummary> {
    return this.http.patch<UserSummary>('/api/me/profile', payload);
  }

  changeMyPassword(payload: PasswordChangePayload): Observable<void> {
    return this.http.post<void>('/api/me/profile/password', payload);
  }

  getMyProfileActivity(): Observable<ProfileActivityResponse> {
    return this.http.get<ProfileActivityResponse>('/api/me/profile/activity');
  }

  // Problems & Tags (B4)
  getProblems(filters: {
    difficulty?: Difficulty | '';
    tag?: string;
    q?: string;
    page?: number;
    size?: number;
    classId?: number;
  }): Observable<PageResponse<ProblemSummary>> {
    let params = new HttpParams()
      .set('page', String(filters.page ?? 0))
      .set('size', String(filters.size ?? 10));

    if (filters.difficulty) {
      params = params.set('difficulty', filters.difficulty);
    }
    if (filters.tag) {
      params = params.set('tag', filters.tag);
    }
    if (filters.q && filters.q.trim()) {
      params = params.set('q', filters.q.trim());
    }
    if (filters.classId !== undefined) params = params.set('classId', String(filters.classId));
    return this.http.get<PageResponse<ProblemSummary>>('/api/problems', { params });
  }

  getProblem(id: number): Observable<ProblemDetail> {
    return this.http.get<ProblemDetail>(`/api/problems/${id}`);
  }

  getTags(): Observable<TagDto[]> {
    return this.http.get<TagDto[]>('/api/tags');
  }

  getRanking(classId?: number, page?: number, query?: string): Observable<RankingResponse> {
    let params = new HttpParams();
    if (classId !== undefined) params = params.set('classId', String(classId));
    if (page !== undefined) params = params.set('page', String(page));
    if (query !== undefined && query.trim()) params = params.set('query', query.trim());
    return this.http.get<RankingResponse>('/api/ranking', { params });
  }

  getSubjects(): Observable<SubjectDto[]> {
    return this.http.get<SubjectDto[]>('/api/subjects');
  }

  createSubject(name: string): Observable<SubjectDto> {
    return this.http.post<SubjectDto>('/api/subjects', { name });
  }

  getMyClasses(): Observable<ClassDto[]> {
    return this.http.get<ClassDto[]>('/api/me/classes');
  }

  getClasses(): Observable<ClassDto[]> {
    return this.http.get<ClassDto[]>('/api/classes');
  }

  createClass(payload: ClassCreatePayload): Observable<ClassDto> {
    return this.http.post<ClassDto>('/api/classes', payload);
  }

  getClass(id: number): Observable<ClassDto> {
    return this.http.get<ClassDto>(`/api/classes/${id}`);
  }

  updateClass(id: number, payload: ClassUpdatePayload): Observable<ClassDto> {
    return this.http.patch<ClassDto>(`/api/classes/${id}`, payload);
  }

  getMembers(id: number): Observable<ClassMemberDto[]> {
    return this.http.get<ClassMemberDto[]>(`/api/classes/${id}/members`);
  }

  getClassProblems(id: number): Observable<ClassProblem[]> { return this.http.get<ClassProblem[]>(`/api/classes/${id}/problems`); }
  assignClassProblem(classId: number, problemId: number): Observable<ClassProblem> { return this.http.put<ClassProblem>(`/api/classes/${classId}/problems/${problemId}`, {}); }
  unassignClassProblem(classId: number, problemId: number): Observable<void> { return this.http.delete<void>(`/api/classes/${classId}/problems/${problemId}`); }
  addClassMembers(classId: number, usernames: string[]): Observable<MemberAddResult[]> { return this.http.post<MemberAddResult[]>(`/api/classes/${classId}/members`, { usernames }); }
  getClassActivity(classId: number, page = 0, filters: {problemId?: number; studentId?: number; verdict?: string} = {}): Observable<PageResponse<ClassActivity>> {
    let params = new HttpParams().set('page', String(page));
    if (filters.problemId) params = params.set('problemId', String(filters.problemId));
    if (filters.studentId) params = params.set('studentId', String(filters.studentId));
    if (filters.verdict) params = params.set('verdict', filters.verdict);
    return this.http.get<PageResponse<ClassActivity>>(`/api/classes/${classId}/submissions`, {params});
  }
  searchAdminStudents(query = '', classId?: number, page = 0): Observable<AdminStudentSearchResult> {
    let params = new HttpParams().set('page', String(page));
    if (query.trim()) params = params.set('query', query.trim());
    if (classId !== undefined) params = params.set('classId', String(classId));
    return this.http.get<AdminStudentSearchResult>('/api/admin/students', {params});
  }

  removeMember(classId: number, studentId: number): Observable<void> {
    return this.http.delete<void>(`/api/classes/${classId}/members/${studentId}`);
  }

  joinClass(code: string): Observable<ClassDto> {
    const payload: JoinClassPayload = { code };
    return this.http.post<ClassDto>('/api/classes/join', payload);
  }

  adminReassignTeacher(classId: number, payload: ReassignTeacherPayload): Observable<ClassDto> {
    return this.http.patch<ClassDto>(`/api/admin/classes/${classId}/teacher`, payload);
  }

  getAdminUsers(): Observable<AdminUserDto[]> {
    return this.http.get<AdminUserDto[]>('/api/admin/users');
  }

  getCreatorStats(): Observable<CreatorStats> {
    return this.http.get<CreatorStats>('/api/creator/stats');
  }

  getAdminStats(): Observable<AdminStats> {
    return this.http.get<AdminStats>('/api/admin/stats');
  }

  getLanguages(): Observable<LanguageDto[]> {
    return this.http.get<LanguageDto[]>('/api/problems/languages');
  }

  // Run & Submissions (B7)
  runSampleTests(problemId: number, languageCode: string, sourceCode: string): Observable<RunResultDto> {
    return this.http.post<RunResultDto>(`/api/problems/${problemId}/run`, {
      languageCode,
      sourceCode
    });
  }

  submitSolution(problemId: number, languageCode: string, sourceCode: string): Observable<SubmissionCreateResponse> {
    return this.http.post<SubmissionCreateResponse>(`/api/problems/${problemId}/submissions`, {
      languageCode,
      sourceCode
    });
  }

  getSubmission(id: number): Observable<SubmissionDetail> {
    return this.http.get<SubmissionDetail>(`/api/submissions/${id}`);
  }

  // Submission History (B10)
  getMySubmissions(problemId?: number | null, page = 0, size = 15): Observable<PageResponse<SubmissionHistoryItem>> {
    let params = new HttpParams()
      .set('page', String(page))
      .set('size', String(size));
    if (problemId) {
      params = params.set('problemId', String(problemId));
    }
    return this.http.get<PageResponse<SubmissionHistoryItem>>('/api/me/submissions', { params });
  }

  // Teacher / Creator Workflow (B11)
  getCreatorProblems(): Observable<ProblemSummary[]> {
    return this.http.get<ProblemSummary[]>('/api/creator/problems');
  }

  getCreatorProblem(id: number): Observable<CreatorProblemDetail> {
    return this.http.get<CreatorProblemDetail>(`/api/creator/problems/${id}`);
  }

  createProblem(payload: ProblemUpsertPayload): Observable<CreatorProblemDetail> {
    return this.http.post<CreatorProblemDetail>('/api/creator/problems', payload);
  }

  updateProblem(id: number, payload: ProblemUpsertPayload): Observable<CreatorProblemDetail> {
    return this.http.put<CreatorProblemDetail>(`/api/creator/problems/${id}`, payload);
  }

  deleteDraftProblem(id: number): Observable<void> {
    return this.http.delete<void>(`/api/creator/problems/${id}`);
  }

  addTestCase(problemId: number, tc: TestCaseDto): Observable<TestCaseDto> {
    return this.http.post<TestCaseDto>(`/api/creator/problems/${problemId}/test-cases`, tc);
  }

  updateTestCase(problemId: number, tcId: number, tc: TestCaseDto): Observable<TestCaseDto> {
    return this.http.put<TestCaseDto>(`/api/creator/problems/${problemId}/test-cases/${tcId}`, tc);
  }

  deleteTestCase(problemId: number, tcId: number): Observable<void> {
    return this.http.delete<void>(`/api/creator/problems/${problemId}/test-cases/${tcId}`);
  }

  submitForValidation(problemId: number): Observable<CreatorProblemDetail> {
    return this.http.post<CreatorProblemDetail>(`/api/creator/problems/${problemId}/submit-for-validation`, {});
  }

  // Post-MVP Teacher Tools: Reference-solution judge execution & AI drafting (Section 9)
  computeExpectedOutputs(payload: ComputeOutputsPayload): Observable<ComputeOutputsResponse> {
    return this.http.post<ComputeOutputsResponse>('/api/creator/problems/compute-outputs', payload);
  }

  extractCourseSource(payload: ExtractSourcePayload): Observable<ExtractedSourceDto> {
    return this.http.post<ExtractedSourceDto>('/api/creator/problems/sources/extract', payload);
  }

  generateProblemWithAi(payload: GenerateProblemPayload): Observable<GeneratedProblemDto> {
    return this.http.post<GeneratedProblemDto>('/api/creator/problems/generate', payload);
  }

  // Post-MVP Integrity Signals & Flagged Attempts Review (Section 10)
  recordProblemSignals(problemId: number, payload: AttemptSignalPayload): Observable<AttemptSignalDto> {
    return this.http.post<AttemptSignalDto>(`/api/problems/${problemId}/signals`, payload);
  }

  getMyProblemSignals(problemId: number): Observable<AttemptSignalDto> {
    return this.http.get<AttemptSignalDto>(`/api/problems/${problemId}/signals/me`);
  }

  getFlaggedAttempts(problemId: number): Observable<FlaggedAttemptDto[]> {
    return this.http.get<FlaggedAttemptDto[]>(`/api/creator/problems/${problemId}/flags`);
  }

  reviewFlaggedSubmission(submissionId: number, action: 'CLEAR' | 'INVALIDATE'): Observable<void> {
    return this.http.post<void>(`/api/creator/submissions/${submissionId}/review`, { action });
  }

  // Post-MVP Teacher Chapter Progress Matrix (Section 4.1 & 11.4)
  getTeacherProgress(classId?: number | null, chapter?: string | null): Observable<TeacherProgressResponse> {
    let params = new HttpParams();
    if (classId != null) params = params.set('classId', String(classId));
    if (chapter && chapter.trim()) params = params.set('chapter', chapter.trim());
    return this.http.get<TeacherProgressResponse>('/api/creator/progress', { params });
  }

  // Admin Validation (B11)
  getAdminProblems(status = 'PENDING'): Observable<ProblemSummary[]> {
    const params = new HttpParams().set('status', status);
    return this.http.get<ProblemSummary[]>('/api/admin/problems', { params });
  }

  getAdminProblemDetail(id: number): Observable<CreatorProblemDetail> {
    return this.http.get<CreatorProblemDetail>(`/api/admin/problems/${id}`);
  }

  publishProblem(id: number): Observable<CreatorProblemDetail> {
    return this.http.post<CreatorProblemDetail>(`/api/admin/problems/${id}/publish`, {});
  }

  rejectProblem(id: number, reason: string): Observable<CreatorProblemDetail> {
    return this.http.post<CreatorProblemDetail>(`/api/admin/problems/${id}/reject`, { reason });
  }

  retireProblem(id: number): Observable<CreatorProblemDetail> {
    return this.http.post<CreatorProblemDetail>(`/api/admin/problems/${id}/retire`, {});
  }
}
