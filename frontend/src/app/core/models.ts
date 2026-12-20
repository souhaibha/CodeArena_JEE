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
  lastSubmissionAt: string | null;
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
  active?: boolean;
  avatarUrl?: string | null;
  bio?: string | null;
  preferredLanguage?: 'java' | 'python' | null;
}

export interface ProfileUpdatePayload {
  username: string;
  bio: string | null;
  avatarUrl: string | null;
  preferredLanguage: 'java' | 'python';
}

export interface PasswordChangePayload {
  currentPassword: string;
  newPassword: string;
}

export interface ActivityDayDto {
  date: string;
  count: number;
  acceptedCount: number;
}

export interface ProfileActivityResponse {
  totalCount: number;
  acceptedCount: number;
  activeDays: number;
  currentStreak: number;
  longestStreak: number;
  days: ActivityDayDto[];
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
  classes?: { classId: number; className: string }[];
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
  starterCode?: string | null;
  focusThresholdSeconds?: number;
  strictLockMode?: boolean;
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
  starterCode?: string | null;
  focusThresholdSeconds?: number;
  strictLockMode?: boolean;
}

export interface ProblemUpsertPayload {
  title: string;
  statement: string;
  difficulty: Difficulty;
  timeLimitMs: number;
  memoryLimitMb: number;
  tags: string[];
  testCases?: TestCaseDto[];
  starterCode?: string | null;
  focusThresholdSeconds?: number;
  strictLockMode?: boolean;
}

export interface ComputeOutputsPayload {
  languageCode: 'java' | 'python';
  referenceSolution: string;
  inputs: string[];
  timeLimitMs?: number;
  memoryLimitMb?: number;
}

export interface ComputeOutputsResponse {
  outputs: string[];
  runtimeMs: number;
}

export interface CourseSourcePayload {
  title: string;
  content: string;
  kind: 'PDF' | 'MD' | 'TXT' | 'NOTE';
}

export interface ExtractSourcePayload {
  fileName: string;
  mimeType: string;
  base64Content: string;
}

export interface ExtractedSourceDto {
  title: string;
  kind: 'PDF' | 'MD' | 'TXT' | 'NOTE';
  excerpt: string;
  content: string;
  charCount: number;
  pageCount: number;
}

export interface GenerateProblemPayload {
  chapter: string;
  difficulty: Difficulty;
  idea?: string;
  sources?: CourseSourcePayload[];
  feedback?: string;
  previousDraftSummary?: string;
}

export interface GeneratedProblemDto {
  title: string;
  statement: string;
  difficulty: Difficulty;
  timeLimitMs: number;
  memoryLimitMb: number;
  tags: string[];
  starterCode: string;
  referenceSolution: string;
  testCases: TestCaseDto[];
  source: string;
  verifiedByJudge: boolean;
}

export interface AttemptSignalPayload {
  awayMsDelta: number;
  awayCountDelta: number;
  pastedCharsDelta: number;
  typedCharsDelta: number;
  locked: boolean;
}

export interface AttemptSignalDto {
  userId: number;
  problemId: number;
  awayMs: number;
  awayCount: number;
  pastedChars: number;
  typedChars: number;
  locked: boolean;
  flaggedThresholdExceeded: boolean;
}

export interface FlaggedAttemptDto {
  submissionId: number;
  studentId: number;
  studentUsername: string;
  languageCode: string;
  verdict: Verdict | null;
  passedCount: number;
  totalCount: number;
  runtimeMs: number | null;
  createdAt: string;
  reviewStatus: 'CLEAN' | 'FLAGGED' | 'CLEARED' | 'INVALIDATED';
  awayMs: number;
  awayCount: number;
  pastedChars: number;
  typedChars: number;
  pasteRatio: number;
  sourceCode: string;
  flagReason: string;
}

export interface TeacherProgressResponse {
  classes: { id: number; name: string; subjectName: string }[];
  chapters: { name: string; problemCount: number; solvedCells: number; totalCells: number; completionRate: number }[];
  problems: { id: number; title: string; difficulty: Difficulty; chapter: string; tags: string[] }[];
  students: {
    studentId: number;
    username: string;
    classNames: string[];
    solvedCount: number;
    attemptedCount: number;
    totalProblems: number;
    cells: Record<string, 'SOLVED' | 'ATTEMPTED' | 'UNTOUCHED'>;
  }[];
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

export interface TeacherDashboard {
  stats: { classes: number; students: number; draftProblems: number; pendingProblems: number; publishedProblems: number; changesRequestedProblems: number; submissions7d: number; acceptanceRate7d: number | null };
  classes: { classId: number; name: string; subject: string; students: number; problemsAssigned: number; submissions7d: number; acceptanceRate: number | null; topStudent: string | null }[];
  needsAttention: { changesRequested: { problemId: number; title: string; reviewComment: string | null }[]; unassignedPublished: { problemId: number; title: string; reviewComment: string | null }[]; emptyClasses: { classId: number; name: string }[] };
  lowestAcceptanceProblems: { problemId: number; title: string; submissions: number; acceptanceRate: number | null }[];
  recentSubmissions: { studentUsername: string; problemTitle: string; language: string; verdict: Verdict | null; passedCount: number; totalCount: number; submittedAt: string }[];
}

export interface AdminDashboard {
  stats: { pendingReviews: number; oldestPendingCreatedAt: string | null; oldestWaitingMinutes: number; users: number; bannedUsers: number; activeClasses: number; archivedClasses: number; submissions24h: number };
  usersByRole: { role: string; count: number; banned: number }[];
  verdictCounts24h: { verdict: string; count: number }[];
  classesNeedingAttention: { classId: number; name: string; teacherUsername: string; noStudents: boolean; noProblems: boolean; inactiveTeacher: boolean }[];
  newestRegistrations: { userId: number; username: string; email: string; role: string; active: boolean; createdAt: string }[];
}

export interface StudentDashboard {
  classes: { classId: number; className: string; subjectName: string; myRank: number | null; myPoints: number; solvedCount: number; assignedCount: number; nextProblemId: number | null; nextProblemTitle: string | null; nextProblemSlug: string | null }[];
  recentSubmissions: { submissionId: number; problemId: number; problemTitle: string; language: string; verdict: Verdict | null; passedCount: number; totalCount: number; submittedAt: string }[];
}

export interface ClassProblem { problemId: number; title: string; slug: string; difficulty: Difficulty; points: number; assignedAt: string; assignedByUsername: string; submissionCount: number; acceptanceRate: number | null }
export interface ClassActivity { studentUsername: string; problemTitle: string; language: string; verdict: Verdict | null; passedCount: number; totalCount: number; submittedAt: string }
export interface MemberAddResult { username: string; status: 'added' | 'already_member' | 'not_found' | 'not_a_student' | 'inactive' }
export interface AdminStudentSearchResult { items: { studentId: number; username: string; email: string; classes: { classId: number; className: string }[] }[]; page: number; size: number; totalElements: number; totalPages: number }
