export type Role = 'admin' | 'dosen' | 'mahasiswa' | 'pimpinan';

export type UserStatus = 'aktif' | 'nonaktif';

export interface User {
  id: string;
  name: string;
  email: string;
  password: string;
  role: Role;
  status: UserStatus;
  nidn?: string;
  nim?: string;
  department?: string;
  phone?: string;
  createdAt: string;
}

export interface Course {
  id: string;
  code: string;
  name: string;
  description: string;
  creditsOrDuration: string;
  category: string;
  coverImage?: string;
  createdAt: string;
}

export interface Classroom {
  id: string;
  code: string;
  name: string;
  courseId: string;
  dosenId: string;
  schedule: string;
  semester: string;
  maxStudents: number;
  status: 'aktif' | 'arsip';
  studentIds: string[];
  createdAt: string;
}

export interface MaterialAttachment {
  name: string;
  size: string;
  type: 'PDF' | 'PPTX' | 'DOCX' | 'ZIP';
  summary?: string;
}

export interface Material {
  id: string;
  classId: string;
  title: string;
  description: string;
  videoUrl?: string;
  attachment?: MaterialAttachment;
  order: number;
  createdAt: string;
  createdBy: string;
}

export interface MaterialProgress {
  id: string;
  materialId: string;
  classId: string;
  studentId: string;
  completedAt: string;
}

export interface Assignment {
  id: string;
  classId: string;
  title: string;
  instructions: string;
  dueDate: string;
  weight: number;
  maxScore: number;
  createdAt: string;
  createdBy: string;
}

export interface AssignmentSubmission {
  id: string;
  assignmentId: string;
  classId: string;
  studentId: string;
  textAnswer: string;
  fileName?: string;
  fileSize?: string;
  submittedAt: string;
  score?: number;
  feedback?: string;
  gradedAt?: string;
  gradedBy?: string;
}

export interface QuizQuestion {
  id: string;
  text: string;
  options: [string, string, string, string];
  correctIndex: number;
}

export interface Quiz {
  id: string;
  classId: string;
  title: string;
  description: string;
  timeLimitMinutes: number;
  questions: QuizQuestion[];
  createdAt: string;
  createdBy: string;
}

export interface QuizAttempt {
  id: string;
  quizId: string;
  classId: string;
  studentId: string;
  answers: number[];
  score: number;
  correctCount: number;
  totalQuestions: number;
  durationSeconds: number;
  submittedAt: string;
}

export type ActivityActionType =
  | 'login'
  | 'materi'
  | 'tugas'
  | 'kuis'
  | 'nilai'
  | 'kelas'
  | 'sistem';

export interface ActivityLog {
  id: string;
  userId: string;
  userName: string;
  userRole: Role;
  actionType: ActivityActionType;
  description: string;
  targetName?: string;
  timestamp: string;
}

export interface LMSState {
  users: User[];
  courses: Course[];
  classes: Classroom[];
  materials: Material[];
  materialProgress: MaterialProgress[];
  assignments: Assignment[];
  submissions: AssignmentSubmission[];
  quizzes: Quiz[];
  quizAttempts: QuizAttempt[];
  activityLogs: ActivityLog[];
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  message: string;
}
