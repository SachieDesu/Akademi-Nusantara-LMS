import { AssignmentSubmission, LMSState, QuizAttempt } from '../types/lms';

export const ROLE_LABELS: Record<string, string> = {
  admin: 'Administrator',
  dosen: 'Dosen',
  mahasiswa: 'Mahasiswa',
  pimpinan: 'Pimpinan',
};

export const ACTION_TYPE_LABELS: Record<string, string> = {
  login: 'Autentikasi',
  materi: 'Materi Belajar',
  tugas: 'Tugas',
  kuis: 'Kuis',
  nilai: 'Penilaian',
  kelas: 'Kelas',
  sistem: 'Manajemen Sistem',
};

export function generateId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export function generateClassCode(courseCode: string): string {
  const cleanPrefix = courseCode.replace(/[^A-Za-z]/g, '').toUpperCase().slice(0, 3) || 'KLS';
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 4; i++) {
    suffix += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return `${cleanPrefix}-${suffix}`;
}

export function formatDateID(isoString: string): string {
  if (!isoString) return '-';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export function formatDateTimeID(isoString: string): string {
  if (!isoString) return '-';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function formatRelativeTimeID(isoString: string): string {
  const date = new Date(isoString);
  const diffMs = Date.now() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  if (diffMins < 1) return 'Baru saja';
  if (diffMins < 60) return `${diffMins} menit lalu`;
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours} jam lalu`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays} hari lalu`;
  return formatDateID(isoString);
}

export function getDaysUntil(isoString: string): number {
  const target = new Date(isoString).getTime();
  const now = Date.now();
  return Math.ceil((target - now) / (1000 * 60 * 60 * 24));
}

export function getYouTubeEmbedUrl(url?: string): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  const regExp = /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/;
  const match = trimmed.match(regExp);
  if (match && match[1]) {
    return `https://www.youtube.com/embed/${match[1]}`;
  }
  return null;
}

export function getLetterGrade(score: number | null): string {
  if (score === null) return '-';
  if (score >= 85) return 'A';
  if (score >= 80) return 'A-';
  if (score >= 75) return 'B+';
  if (score >= 70) return 'B';
  if (score >= 65) return 'B-';
  if (score >= 60) return 'C+';
  if (score >= 55) return 'C';
  if (score >= 45) return 'D';
  return 'E';
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function calculateStudentClassMetrics(
  state: LMSState,
  classId: string,
  studentId: string
): {
  completedMaterials: number;
  totalMaterials: number;
  materialPercent: number;
  submittedAssignments: number;
  totalAssignments: number;
  gradedAssignmentAvg: number | null;
  completedQuizzes: number;
  totalQuizzes: number;
  quizAvg: number | null;
  overallAvg: number | null;
} {
  const classMaterials = state.materials.filter((m) => m.classId === classId);
  const completedMaterials = state.materialProgress.filter(
    (p) => p.classId === classId && p.studentId === studentId && classMaterials.some((m) => m.id === p.materialId)
  ).length;
  const totalMaterials = classMaterials.length;
  const materialPercent = totalMaterials > 0 ? Math.round((completedMaterials / totalMaterials) * 100) : 0;

  const classAssignments = state.assignments.filter((a) => a.classId === classId);
  const studentSubs = state.submissions.filter(
    (s) => s.classId === classId && s.studentId === studentId && classAssignments.some((a) => a.id === s.assignmentId)
  );
  const gradedSubs = studentSubs.filter((s): s is AssignmentSubmission & { score: number } => typeof s.score === 'number');
  const gradedAssignmentAvg =
    gradedSubs.length > 0
      ? Math.round((gradedSubs.reduce((sum, s) => sum + s.score, 0) / gradedSubs.length) * 10) / 10
      : null;

  const classQuizzes = state.quizzes.filter((q) => q.classId === classId);
  const studentAttempts = classQuizzes
    .map((q) => {
      const attempts = state.quizAttempts
        .filter((a) => a.quizId === q.id && a.studentId === studentId)
        .sort((a, b) => b.score - a.score);
      return attempts[0];
    })
    .filter((a): a is QuizAttempt => Boolean(a));

  const quizAvg =
    studentAttempts.length > 0
      ? Math.round((studentAttempts.reduce((sum, a) => sum + a.score, 0) / studentAttempts.length) * 10) / 10
      : null;

  const scores: number[] = [];
  if (gradedAssignmentAvg !== null) scores.push(gradedAssignmentAvg);
  if (quizAvg !== null) scores.push(quizAvg);
  const overallAvg =
    scores.length > 0 ? Math.round((scores.reduce((sum, v) => sum + v, 0) / scores.length) * 10) / 10 : null;

  return {
    completedMaterials,
    totalMaterials,
    materialPercent,
    submittedAssignments: studentSubs.length,
    totalAssignments: classAssignments.length,
    gradedAssignmentAvg,
    completedQuizzes: studentAttempts.length,
    totalQuizzes: classQuizzes.length,
    quizAvg,
    overallAvg,
  };
}

export function downloadCSV(filename: string, headers: string[], rows: (string | number)[][]): void {
  const escapeCell = (val: string | number) => {
    const str = String(val ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const csvContent =
    '\uFEFF' +
    [headers.map(escapeCell).join(','), ...rows.map((r) => r.map(escapeCell).join(','))].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function downloadSimulatedMaterial(fileName: string, title: string, summary?: string): void {
  const content = [
    'AKADEMI NUSANTARA — BAHAN AJAR RESMI',
    '==================================================',
    `Judul Modul : ${title}`,
    `Nama Berkas : ${fileName}`,
    `Diunduh Pada: ${formatDateTimeID(new Date().toISOString())}`,
    '',
    'RINGKASAN MATERI:',
    summary || 'Dokumen bahan ajar pendukung perkuliahan dan praktikum mandiri mahasiswa Akademi Nusantara.',
    '',
    'Catatan: Simpan dokumen ini sebagai referensi pengerjaan tugas dan evaluasi kuis.',
  ].join('\n');

  const blob = new Blob([content], { type: 'text/plain;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const safeName = fileName.replace(/\.(pdf|pptx|docx|zip)$/i, '') + '-ringkasan.txt';
  link.href = url;
  link.setAttribute('download', safeName);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
