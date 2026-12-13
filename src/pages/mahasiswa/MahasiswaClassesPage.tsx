import React, { useState } from 'react';
import { ArrowRight, BookOpen, KeyRound, PlusCircle, Users } from 'lucide-react';
import { useLMS } from '../../context/LMSContext';
import { calculateStudentClassMetrics } from '../../utils/lmsHelpers';

interface MahasiswaClassesPageProps {
  onOpenClass: (classId: string, initialTab?: 'materi' | 'tugas' | 'kuis') => void;
}

export function MahasiswaClassesPage({ onOpenClass }: MahasiswaClassesPageProps) {
  const { state, currentUser, joinClassByCode, joinClassById } = useLMS();
  const [classCode, setClassCode] = useState('');
  const [joinFeedback, setJoinFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  if (!currentUser) return null;

  const enrolledClasses = state.classes.filter((c) => c.studentIds.includes(currentUser.id));
  const availableClasses = state.classes.filter(
    (c) => c.status === 'aktif' && !c.studentIds.includes(currentUser.id)
  );

  const handleJoinByCode = (e: React.FormEvent) => {
    e.preventDefault();
    if (!classCode.trim()) return;
    const res = joinClassByCode(classCode);
    setJoinFeedback({ ok: res.ok, text: res.message });
    if (res.ok) {
      setClassCode('');
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h2 className="font-display text-2xl font-bold text-slate-900">Kelas Saya & Katalog</h2>
        <p className="mt-1 text-sm text-slate-500">
          Masuk ke ruang kelas untuk menonton video pembelajaran, mengumpulkan tugas, atau bergabung ke kelas baru.
        </p>
      </div>

      {/* Join by Code Bar */}
      <section className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h3 className="font-display text-base font-semibold text-slate-900">
              Gabung Kelas dengan Kode Akses
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              Masukkan kode kelas dari dosen pengampu (contoh tersedia:{' '}
              {availableClasses.length > 0 ? (
                <span className="font-mono font-semibold text-indigo-700">
                  {availableClasses.map((c) => c.code).join(', ')}
                </span>
              ) : (
                'Anda telah mengikuti semua kelas aktif'
              )}
              ).
            </p>
          </div>

          <form onSubmit={handleJoinByCode} className="flex flex-col sm:flex-row gap-2.5 w-full lg:w-auto">
            <div className="relative sm:w-60">
              <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={classCode}
                onChange={(e) => {
                  setClassCode(e.target.value.toUpperCase());
                  setJoinFeedback(null);
                }}
                placeholder="Masukkan kode kelas..."
                className="w-full pl-10 pr-4 py-2 text-sm font-mono uppercase border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600/20 focus:border-indigo-600"
              />
            </div>
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors whitespace-nowrap"
            >
              <PlusCircle className="w-4 h-4" />
              <span>Gabung Kelas</span>
            </button>
          </form>
        </div>

        {joinFeedback && (
          <p
            className={`mt-3 text-xs font-medium ${
              joinFeedback.ok ? 'text-emerald-700' : 'text-red-600'
            }`}
          >
            {joinFeedback.text}
          </p>
        )}
      </section>

      {/* Enrolled Classes */}
      <section className="space-y-4">
        <h3 className="font-display text-lg font-semibold text-slate-900">
          Kelas yang Diikuti ({enrolledClasses.length})
        </h3>
        {enrolledClasses.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-500">
            Anda belum bergabung ke kelas mana pun. Gunakan kode kelas atau pilih dari katalog di bawah.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {enrolledClasses.map((cls) => {
              const course = state.courses.find((c) => c.id === cls.courseId);
              const dosen = state.users.find((u) => u.id === cls.dosenId);
              const metrics = calculateStudentClassMetrics(state, cls.id, currentUser.id);

              return (
                <article
                  key={cls.id}
                  className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col"
                >
                  <div className="h-32 bg-slate-100 overflow-hidden">
                    {course?.coverImage ? (
                      <img
                        src={course.coverImage}
                        alt={cls.name}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-slate-400">
                        <BookOpen className="w-7 h-7" />
                      </div>
                    )}
                  </div>
                  <div className="p-5 flex-1 flex flex-col">
                    <p className="text-xs text-slate-500">
                      <span className="font-mono font-semibold text-indigo-700">{cls.code}</span> ·{' '}
                      {course?.creditsOrDuration}
                    </p>
                    <h4 className="mt-1.5 font-display text-base font-semibold text-slate-900">
                      {cls.name}
                    </h4>
                    <p className="mt-1 text-xs text-slate-600">
                      Dosen: {dosen?.name || '-'} · {cls.schedule}
                    </p>

                    <div className="mt-4 pt-4 border-t border-slate-100 space-y-2">
                      <div className="flex items-center justify-between text-xs text-slate-600 tabular-nums">
                        <span>
                          Progress Modul: {metrics.completedMaterials}/{metrics.totalMaterials}
                        </span>
                        <span className="font-mono font-semibold">{metrics.materialPercent}%</span>
                      </div>
                      <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-indigo-600 rounded-full"
                          style={{ width: `${metrics.materialPercent}%` }}
                        />
                      </div>
                    </div>

                    <div className="mt-4 flex items-center justify-between gap-3">
                      <span className="text-xs text-slate-500 tabular-nums">
                        Tugas {metrics.submittedAssignments}/{metrics.totalAssignments} · Kuis{' '}
                        {metrics.completedQuizzes}/{metrics.totalQuizzes}
                      </span>
                      <button
                        type="button"
                        onClick={() => onOpenClass(cls.id, 'materi')}
                        className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors whitespace-nowrap"
                      >
                        <span>Masuk Kelas</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Catalog of Available Classes */}
      <section className="space-y-4">
        <div>
          <h3 className="font-display text-lg font-semibold text-slate-900">
            Katalog Kelas Tersedia ({availableClasses.length})
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Daftar kelas aktif yang dapat langsung Anda ikuti pada semester ini.
          </p>
        </div>

        {availableClasses.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-sm text-slate-500">
            Anda sudah terdaftar pada seluruh kelas aktif yang tersedia saat ini.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {availableClasses.map((cls) => {
              const course = state.courses.find((c) => c.id === cls.courseId);
              const dosen = state.users.find((u) => u.id === cls.dosenId);
              const isFull = cls.studentIds.length >= cls.maxStudents;
              return (
                <article
                  key={cls.id}
                  className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                      <span className="font-mono font-semibold text-indigo-700">{cls.code}</span>
                      <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                        <Users className="w-3.5 h-3.5" /> {cls.studentIds.length}/{cls.maxStudents}
                      </span>
                    </div>
                    <h4 className="mt-1.5 font-display text-base font-semibold text-slate-900">
                      {cls.name}
                    </h4>
                    <p className="mt-1 text-xs text-slate-500">
                      {dosen?.name || 'Dosen'} · {cls.schedule}
                    </p>
                    {course?.description && (
                      <p className="mt-2 text-xs text-slate-600 leading-relaxed line-clamp-2">
                        {course.description}
                      </p>
                    )}
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                    <span className="text-xs text-slate-500">{course?.creditsOrDuration}</span>
                    <button
                      type="button"
                      disabled={isFull}
                      onClick={() => joinClassById(cls.id)}
                      className="px-4 py-2 text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap"
                    >
                      {isFull ? 'Kuota Penuh' : 'Gabung Kelas'}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
