export type Role = 'STUDENT' | 'TEACHER' | 'ADMIN';
export type Difficulty = 'EASY' | 'MEDIUM' | 'HARD';
export type ProblemStatus = 'DRAFT' | 'PENDING' | 'PUBLISHED' | 'RETIRED' | 'CHANGES_REQUESTED';
export type SubmissionStatus = 'PENDING' | 'RUNNING' | 'DONE';
export type Verdict = 'AC' | 'WA' | 'TLE' | 'CE' | 'RE' | 'MLE' | 'IE';

export interface PageResponse<T> {
  items: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

export interface RankingEntry {
  rank: number;
  username: string;
  points: number;
  solvedCount: number;
  lastAcceptedAt: string | null;
}

export interface RankingResponse {
  entries: RankingEntry[];
  myRank: number | null;
  totalUsers: number;
  myPoints: number;
  mySolvedCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface SubjectDto {
  id: number;
  name: string;
}

export interface ClassDto {
  id: number;
  name: string;
  subjectId: number;
  subjectName: string;
  teacherId: number;
  teacherUsername: string;
  joinCode: string | null;
  archived: boolean;
  studentCount: number;
  createdAt: string;
}

export interface ClassMemberDto {
  studentId: number;
  username: string;
  email: string;
  solvedCount: number;
  joinedAt: string;
}

export interface ClassCreatePayload {
  name: string;
  subjectId: number;
  teacherId?: number | null;
}

export interface ClassUpdatePayload {
  name?: string | null;
  archived?: boolean | null;
  regenerateCode?: boolean | null;
}

export interface JoinClassPayload {
  code: string;
}

export interface ReassignTeacherPayload {
  teacherId: number;
}

export interface AdminUserDto {
  id: number;
  username: string;
  email: string;
  role: string;
  active: boolean;
  submissionsCount: number;
  createdAt: string;
}

export interface CreatorStats {
  totalSubmissions: number;
  averageAcceptance: number | null;
  changesRequested: number;
}

export interface AdminStats {
  pending: number;
  users: number;
  bannedUsers: number;
  submissionsLast24h: number;
  verdictCountsLast24h: Record<string, number>;
}

export interface TagDto {
  id: number;
  name: string;
}

export interface LanguageDto {
  id: number;
  code: string;
  name: string;
  fileName: string;
}

export interface UserSummary {
  id?: number;
  username: string;
  email?: string;
  role: Role;
  active: boolean;
}

export interface ProblemSummary {
  id: number;
  title: string;
  slug: string;
  difficulty: Difficulty;
  points: number;
  status: ProblemStatus;
  authorUsername: string;
  tags: string[];
  timeLimitMs: number;
  memoryLimitMb: number;
  solved: boolean;
  createdAt: string;
  publishedAt?: string;
  submissionCount?: number | null;
  acceptanceRate?: number | null;
  reviewComment?: string | null;
  reviewedAt?: string | null;
  submittedAt?: string | null;
}

export interface SampleTestCase {
  id: number;
  position: number;
  input: string;
  expectedOutput: string;
}

export interface TestCaseDto {
  id?: number;
  position?: number;
  input: string;
  expectedOutput: string;
  visible: boolean;
}

export interface ProblemDetail {
  id: number;
  title: string;
  slug: string;
  statement: string;
  difficulty: Difficulty;
  points: number;
  status: ProblemStatus;
  timeLimitMs: number;
  memoryLimitMb: number;
  authorId: number;
  authorUsername: string;
  tags: string[];
  sampleTests: SampleTestCase[];
  totalTestsCount: number;
  solved: boolean;
  createdAt: string;
  publishedAt?: string;
}

export interface CreatorProblemDetail {
  id: number;
  title: string;
  slug: string;
  statement: string;
  difficulty: Difficulty;
  points: number;
  status: ProblemStatus;
  timeLimitMs: number;
  memoryLimitMb: number;
  authorId: number;
  authorUsername: string;
  tags: string[];
  testCases: TestCaseDto[];
  hasSubmissions: boolean;
  createdAt: string;
  publishedAt?: string;
  reviewComment?: string | null;
  reviewedAt?: string | null;
  submittedAt?: string | null;
}

export interface ProblemUpsertPayload {
  title: string;
  statement: string;
  difficulty: Difficulty;
  timeLimitMs: number;
  memoryLimitMb: number;
  tags: string[];
  testCases?: TestCaseDto[];
}

export interface TestResultDto {
  testNumber: number;
  visible: boolean;
  verdict: Verdict;
  runtimeMs?: number;
  input?: string | null;
  expectedOutput?: string | null;
  actualOutput?: string | null;
}

export interface RunResultDto {
  verdict: Verdict;
  passedCount: number;
  totalCount: number;
  runtimeMs: number;
  compileOutput?: string | null;
  tests: TestResultDto[];
}

export interface SubmissionCreateResponse {
  id: number;
  status: SubmissionStatus;
  createdAt: string;
}

export interface SubmissionDetail {
  id: number;
  problemId: number;
  problemTitle: string;
  problemSlug: string;
  userId: number;
  username: string;
  languageCode: string;
  languageName: string;
  sourceCode: string;
  status: SubmissionStatus;
  verdict?: Verdict | null;
  passedCount: number;
  totalCount: number;
  runtimeMs?: number | null;
  memoryKb?: number | null;
  compileOutput?: string | null;
  createdAt: string;
  finishedAt?: string | null;
  testResults: TestResultDto[];
}

export interface SubmissionHistoryItem {
  id: number;
  problemId: number;
  problemTitle: string;
  problemDifficulty: Difficulty;
  languageCode: string;
  languageName: string;
  status: SubmissionStatus;
  verdict?: Verdict | null;
  passedCount: number;
  totalCount: number;
  runtimeMs?: number | null;
  createdAt: string;
}
