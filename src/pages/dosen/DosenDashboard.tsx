import { ArrowRight, BookOpen, Calendar, ClipboardCheck, School, Users } from 'lucide-react';
import { useLMS } from '../../context/LMSContext';
import { formatDateTimeID, formatRelativeTimeID } from '../../utils/lmsHelpers';

interface DosenDashboardProps {
  onOpenClass: (classId: string) => void;
  onNavigate: (nav: string) => void;
}

export function DosenDashboard({ onOpenClass, onNavigate }: DosenDashboardProps) {
  const { state, currentUser } = useLMS();
  if (!currentUser) return null;

  const myClasses = state.classes.filter((c) => c.dosenId === currentUser.id);
  const myClassIds = myClasses.map((c) => c.id);

  const uniqueStudents = new Set<string>();
  myClasses.forEach((c) => c.studentIds.forEach((id) => uniqueStudents.add(id)));

  const mySubmissions = state.submissions.filter((s) => myClassIds.includes(s.classId));
  const pendingSubmissions = mySubmissions.filter((s) => typeof s.score !== 'number');
  const myMaterialsCount = state.materials.filter((m) => myClassIds.includes(m.classId)).length;
  const myQuizzesCount = state.quizzes.filter((q) => myClassIds.includes(q.classId)).length;

  const recentClassLogs = state.activityLogs
    .filter((log) => myClasses.some((c) => log.targetName === c.name))
    .slice(0, 6);

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-900">
            Selamat Datang, {currentUser.name}
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Kelola kelas yang diampu, publikasikan materi belajar, dan periksa pengumpulan tugas mahasiswa.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('classes')}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors whitespace-nowrap shrink-0"
        >
          <span>Kelola Kelas</span>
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
            <span className="text-sm font-medium text-slate-500">Kelas Diampu</span>
            <School className="w-4 h-4 text-slate-400" />
          </div>
          <p className="mt-3 font-mono text-3xl font-semibold text-slate-900 tabular-nums">
            {myClasses.length}
          </p>
          <p className="mt-2 text-xs text-slate-500">Semester Ganjil 2026/2027</p>
        </button>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">Total Mahasiswa</span>
            <Users className="w-4 h-4 text-slate-400" />
          </div>
          <p className="mt-3 font-mono text-3xl font-semibold text-slate-900 tabular-nums">
            {uniqueStudents.size}
          </p>
          <p className="mt-2 text-xs text-slate-500">Peserta aktif lintas kelas</p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('grading')}
          className="text-left bg-white border border-slate-200 rounded-xl p-5 hover:border-amber-300 transition-colors"
        >
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">Tugas Belum Dinilai</span>
            <ClipboardCheck
              className={`w-4 h-4 ${pendingSubmissions.length > 0 ? 'text-amber-600' : 'text-slate-400'}`}
            />
          </div>
          <p
            className={`mt-3 font-mono text-3xl font-semibold tabular-nums ${
              pendingSubmissions.length > 0 ? 'text-amber-600' : 'text-slate-900'
            }`}
          >
            {pendingSubmissions.length}
          </p>
          <p className="mt-2 text-xs text-slate-500">
            {pendingSubmissions.length > 0 ? 'Klik untuk memeriksa sekarang' : 'Semua tugas telah dinilai'}
          </p>
        </button>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">Materi & Kuis</span>
            <BookOpen className="w-4 h-4 text-slate-400" />
          </div>
          <p className="mt-3 font-mono text-3xl font-semibold text-slate-900 tabular-nums">
            {myMaterialsCount + myQuizzesCount}
          </p>
          <p className="mt-2 text-xs text-slate-500 tabular-nums">
            {myMaterialsCount} modul · {myQuizzesCount} kuis aktif
          </p>
        </div>
      </div>

      {/* Main Split */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Classes Schedule */}
        <section className="xl:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
            <h3 className="font-display text-base font-semibold text-slate-900">
              Kelas & Jadwal Mengajar
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('classes')}
              className="text-xs font-medium text-indigo-600 hover:text-indigo-800"
            >
              Lihat semua
            </button>
          </div>
          {myClasses.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              Anda belum mengampu kelas. Buat kelas baru dari menu Kelas & Materi.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {myClasses.map((cls) => {
                const course = state.courses.find((c) => c.id === cls.courseId);
                const pendingInClass = state.submissions.filter(
                  (s) => s.classId === cls.id && typeof s.score !== 'number'
                ).length;
                return (
                  <div
                    key={cls.id}
                    className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-xs text-slate-500">
                        <span className="font-mono font-semibold text-indigo-700">{cls.code}</span>
                        <span aria-hidden="true">·</span>
                        <span>{course?.code}</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">{cls.studentIds.length} mahasiswa</span>
                      </div>
                      <h4 className="mt-1 font-medium text-slate-900 truncate">{cls.name}</h4>
                      <p className="mt-1 text-xs text-slate-500 inline-flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-slate-400" />
                        <span>{cls.schedule}</span>
                      </p>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      {pendingInClass > 0 && (
                        <span className="text-xs font-medium text-amber-700 tabular-nums whitespace-nowrap">
                          {pendingInClass} menunggu nilai
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => onOpenClass(cls.id)}
                        className="px-3.5 py-2 text-xs font-medium text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-lg transition-colors whitespace-nowrap"
                      >
                        Buka Ruang Kelas
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Pending Grading & Recent Activity */}
        <div className="xl:col-span-5 space-y-6">
          <section className="bg-white border border-slate-200 rounded-xl p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-display text-base font-semibold text-slate-900">
                Antrean Penilaian Tugas
              </h3>
              <button
                type="button"
                onClick={() => onNavigate('grading')}
                className="text-xs font-medium text-indigo-600 hover:text-indigo-800"
              >
                Buka Penilaian
              </button>
            </div>
            {pendingSubmissions.length === 0 ? (
              <p className="text-sm text-slate-500 py-2">
                Tidak ada tugas yang menunggu pemeriksaan saat ini.
              </p>
            ) : (
              <div className="divide-y divide-slate-100">
                {pendingSubmissions.slice(0, 4).map((sub) => {
                  const student = state.users.find((u) => u.id === sub.studentId);
                  const asg = state.assignments.find((a) => a.id === sub.assignmentId);
                  return (
                    <div key={sub.id} className="py-3 first:pt-0 last:pb-0">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-medium text-slate-900 truncate">
                          {student?.name || 'Mahasiswa'}
                        </p>
                        <span className="text-xs text-slate-400 tabular-nums shrink-0">
                          {formatDateTimeID(sub.submittedAt)}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 mt-0.5 truncate">{asg?.title}</p>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          <section className="bg-white border border-slate-200 rounded-xl p-6">
            <h3 className="font-display text-base font-semibold text-slate-900 mb-4">
              Aktivitas Terbaru di Kelas Anda
            </h3>
            {recentClassLogs.length === 0 ? (
              <p className="text-sm text-slate-500">Belum ada aktivitas mahasiswa tercatat.</p>
            ) : (
              <div className="divide-y divide-slate-100">
                {recentClassLogs.map((log) => (
                  <div key={log.id} className="py-2.5 first:pt-0 last:pb-0">
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                      <span className="font-medium text-slate-800 truncate">{log.userName}</span>
                      <span className="tabular-nums shrink-0">{formatRelativeTimeID(log.timestamp)}</span>
                    </div>
                    <p className="mt-0.5 text-xs text-slate-600 leading-relaxed">{log.description}</p>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
