import {
  ArrowRight,
  Award,
  BookOpen,
  Calendar,
  CheckCircle2,
  ClipboardList,
  TrendingUp,
} from 'lucide-react';
import { useLMS } from '../../context/LMSContext';
import {
  calculateStudentClassMetrics,
  formatDateID,
  getDaysUntil,
  getLetterGrade,
} from '../../utils/lmsHelpers';

interface MahasiswaDashboardProps {
  onOpenClass: (classId: string, initialTab?: 'materi' | 'tugas' | 'kuis') => void;
  onNavigate: (nav: string) => void;
}

export function MahasiswaDashboard({ onOpenClass, onNavigate }: MahasiswaDashboardProps) {
  const { state, currentUser } = useLMS();
  if (!currentUser) return null;

  const enrolledClasses = state.classes.filter((c) => c.studentIds.includes(currentUser.id));
  const enrolledClassIds = enrolledClasses.map((c) => c.id);

  const classMetrics = enrolledClasses.map((cls) => ({
    cls,
    metrics: calculateStudentClassMetrics(state, cls.id, currentUser.id),
  }));

  const avgProgress =
    classMetrics.length > 0
      ? Math.round(
          classMetrics.reduce((sum, item) => sum + item.metrics.materialPercent, 0) /
            classMetrics.length
        )
      : 0;

  const validGrades = classMetrics
    .map((item) => item.metrics.overallAvg)
    .filter((v): v is number => v !== null);
  const overallAvgGrade =
    validGrades.length > 0
      ? Math.round((validGrades.reduce((sum, v) => sum + v, 0) / validGrades.length) * 10) / 10
      : null;

  const upcomingAssignments = state.assignments
    .filter((a) => enrolledClassIds.includes(a.classId))
    .map((a) => {
      const sub = state.submissions.find(
        (s) => s.assignmentId === a.id && s.studentId === currentUser.id
      );
      const cls = state.classes.find((c) => c.id === a.classId);
      return { assignment: a, submission: sub, cls, daysLeft: getDaysUntil(a.dueDate) };
    })
    .filter((item) => !item.submission)
    .sort((a, b) => new Date(a.assignment.dueDate).getTime() - new Date(b.assignment.dueDate).getTime());

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-900">
            Halo, {currentUser.name}
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Pantau kemajuan belajar, tenggat pengumpulan tugas, dan pencapaian nilai akademik Anda.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('classes')}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors whitespace-nowrap shrink-0"
        >
          <span>Gabung / Lihat Kelas</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => onNavigate('classes')}
          className="text-left bg-white border border-slate-200 rounded-xl p-5 hover:border-indigo-300 transition-colors"
        >
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">Kelas Diikuti</span>
            <BookOpen className="w-4 h-4 text-slate-400" />
          </div>
          <p className="mt-3 font-mono text-3xl font-semibold text-slate-900 tabular-nums">
            {enrolledClasses.length}
          </p>
          <p className="mt-2 text-xs text-slate-500">Program kursus aktif</p>
        </button>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">Progress Materi</span>
            <TrendingUp className="w-4 h-4 text-indigo-600" />
          </div>
          <p className="mt-3 font-mono text-3xl font-semibold text-slate-900 tabular-nums">
            {avgProgress}%
          </p>
          <div className="mt-2.5 h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-indigo-600 rounded-full transition-all"
              style={{ width: `${avgProgress}%` }}
            />
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">Tugas Belum Dikumpul</span>
            <ClipboardList
              className={`w-4 h-4 ${upcomingAssignments.length > 0 ? 'text-amber-600' : 'text-emerald-600'}`}
            />
          </div>
          <p
            className={`mt-3 font-mono text-3xl font-semibold tabular-nums ${
              upcomingAssignments.length > 0 ? 'text-amber-600' : 'text-emerald-700'
            }`}
          >
            {upcomingAssignments.length}
          </p>
          <p className="mt-2 text-xs text-slate-500">
            {upcomingAssignments.length > 0 ? 'Segera selesaikan sebelum tenggat' : 'Semua tugas terkumpul'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('grades')}
          className="text-left bg-white border border-slate-200 rounded-xl p-5 hover:border-indigo-300 transition-colors"
        >
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">Rata-Rata Nilai</span>
            <Award className="w-4 h-4 text-indigo-600" />
          </div>
          <p className="mt-3 font-mono text-3xl font-semibold text-slate-900 tabular-nums">
            {overallAvgGrade !== null ? overallAvgGrade : '-'}
          </p>
          <p className="mt-2 text-xs text-slate-500">
            Predikat sementara:{' '}
            <span className="font-mono font-semibold text-indigo-700">
              {getLetterGrade(overallAvgGrade)}
            </span>
          </p>
        </button>
      </div>

      {/* Main Split */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Enrolled Classes */}
        <section className="xl:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
            <h3 className="font-display text-base font-semibold text-slate-900">
              Kelas yang Sedang Diikuti
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('classes')}
              className="text-xs font-medium text-indigo-600 hover:text-indigo-800"
            >
              Jelajahi kelas lain
            </button>
          </div>

          {classMetrics.length === 0 ? (
            <div className="p-10 text-center">
              <p className="text-sm text-slate-600">Anda belum bergabung ke kelas mana pun.</p>
              <button
                type="button"
                onClick={() => onNavigate('classes')}
                className="mt-3 px-4 py-2 text-xs font-medium text-white bg-indigo-600 rounded-lg"
              >
                Gabung Kelas Sekarang
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {classMetrics.map(({ cls, metrics }) => {
                const dosen = state.users.find((u) => u.id === cls.dosenId);
                return (
                  <div
                    key={cls.id}
                    className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors"
                  >
                    <div className="flex-1 min-w-0">
                      <p className="text-xs text-slate-500">
                        <span className="font-mono font-semibold text-indigo-700">{cls.code}</span> ·{' '}
                        {dosen?.name || 'Dosen'}
                      </p>
                      <h4 className="mt-1 font-medium text-slate-900 truncate">{cls.name}</h4>
                      <div className="mt-2.5 flex items-center gap-3 max-w-sm">
                        <div className="flex-1 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-indigo-600 rounded-full"
                            style={{ width: `${metrics.materialPercent}%` }}
                          />
                        </div>
                        <span className="font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                          {metrics.completedMaterials}/{metrics.totalMaterials} modul ({metrics.materialPercent}%)
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onOpenClass(cls.id, 'materi')}
                      className="px-4 py-2 text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-lg transition-colors whitespace-nowrap shrink-0 self-start sm:self-center"
                    >
                      Lanjut Belajar
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Upcoming Deadlines */}
        <section className="xl:col-span-5 bg-white border border-slate-200 rounded-xl p-6">
          <h3 className="font-display text-base font-semibold text-slate-900 mb-4">
            Tugas Mendekati Tenggat
          </h3>

          {upcomingAssignments.length === 0 ? (
            <div className="py-8 text-center">
              <CheckCircle2 className="w-7 h-7 text-emerald-600 mx-auto mb-2" />
              <p className="text-sm font-medium text-slate-700">Tidak ada tugas tertunda.</p>
              <p className="mt-1 text-xs text-slate-500">
                Seluruh tugas pada kelas yang diikuti sudah dikumpulkan.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {upcomingAssignments.map(({ assignment, cls, daysLeft }) => {
                const overdue = daysLeft < 0;
                const urgent = daysLeft >= 0 && daysLeft <= 3;
                return (
                  <div key={assignment.id} className="py-3.5 first:pt-0 last:pb-0">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-xs text-slate-500 truncate">{cls?.name}</p>
                        <h4 className="mt-0.5 text-sm font-medium text-slate-900">
                          {assignment.title}
                        </h4>
                        <p
                          className={`mt-1 text-xs inline-flex items-center gap-1.5 tabular-nums ${
                            overdue
                              ? 'text-red-600 font-medium'
                              : urgent
                                ? 'text-amber-700 font-medium'
                                : 'text-slate-500'
                          }`}
                        >
                          <Calendar className="w-3.5 h-3.5" />
                          <span>
                            Tenggat {formatDateID(assignment.dueDate)} ·{' '}
                            {overdue
                              ? `Terlewat ${Math.abs(daysLeft)} hari`
                              : daysLeft === 0
                                ? 'Hari ini'
                                : `${daysLeft} hari lagi`}
                          </span>
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onOpenClass(assignment.classId, 'tugas')}
                        className="px-3 py-1.5 text-xs font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg whitespace-nowrap shrink-0"
                      >
                        Kerjakan
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
