import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import {
  CreatorProblemDetail,
  CreatorStats,
  AdminStats,
  Difficulty,
  LanguageDto,
  PageResponse,
  ProblemDetail,
  ProblemSummary,
  ProblemUpsertPayload,
  RankingResponse,
  RunResultDto,
  SubmissionCreateResponse,
  SubmissionDetail,
  SubmissionHistoryItem,
  TagDto,
  TestCaseDto
} from './models';

@Injectable({ providedIn: 'root' })
export class ApiService {
  constructor(private http: HttpClient) {}

  // Problems & Tags (B4)
  getProblems(filters: {
    difficulty?: Difficulty | '';
    tag?: string;
    q?: string;
    page?: number;
    size?: number;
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
    return this.http.get<PageResponse<ProblemSummary>>('/api/problems', { params });
  }

  getProblem(id: number): Observable<ProblemDetail> {
    return this.http.get<ProblemDetail>(`/api/problems/${id}`);
  }

  getTags(): Observable<TagDto[]> {
    return this.http.get<TagDto[]>('/api/tags');
  }

  getRanking(): Observable<RankingResponse> {
    return this.http.get<RankingResponse>('/api/ranking');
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
