import React, { useState } from 'react';
import { ArrowRight, BookOpen, Copy, Plus, RefreshCw, Users } from 'lucide-react';
import { Modal } from '../../components/ui/Modal';
import { useLMS } from '../../context/LMSContext';
import { generateClassCode } from '../../utils/lmsHelpers';

interface DosenClassesPageProps {
  onOpenClass: (classId: string) => void;
}

export function DosenClassesPage({ onOpenClass }: DosenClassesPageProps) {
  const { state, currentUser, createClass, addToast } = useLMS();
  const [modalOpen, setModalOpen] = useState(false);

  const firstCourse = state.courses[0];
  const [name, setName] = useState('');
  const [courseId, setCourseId] = useState(firstCourse?.id || '');
  const [code, setCode] = useState(() => generateClassCode(firstCourse?.code || 'KLS'));
  const [schedule, setSchedule] = useState('Selasa & Kamis · 10.00 – 12.00 WIB');
  const [semester, setSemester] = useState('Ganjil 2026/2027');
  const [maxStudents, setMaxStudents] = useState(30);

  if (!currentUser) return null;

  const myClasses = state.classes.filter((c) => c.dosenId === currentUser.id);

  const openCreateModal = () => {
    const crs = state.courses[0];
    setName('');
    setCourseId(crs?.id || '');
    setCode(generateClassCode(crs?.code || 'KLS'));
    setSchedule('Selasa & Kamis · 10.00 – 12.00 WIB');
    setSemester('Ganjil 2026/2027');
    setMaxStudents(30);
    setModalOpen(true);
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !courseId) return;
    const created = createClass({
      name: name.trim(),
      courseId,
      dosenId: currentUser.id,
      code: code.trim().toUpperCase(),
      schedule: schedule.trim(),
      semester: semester.trim(),
      maxStudents: Number(maxStudents) || 30,
      status: 'aktif',
    });
    setModalOpen(false);
    onOpenClass(created.id);
  };

  const handleCopyCode = (classCode: string) => {
    navigator.clipboard?.writeText(classCode).catch(() => {});
    addToast(`Kode kelas ${classCode} disalin. Bagikan ke mahasiswa untuk bergabung.`, 'info');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-900">
            Kelas yang Diampu
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Buat kelas baru dengan kode akses otomatis, lalu kelola materi video, tugas, kuis, dan aktivitas mahasiswa.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Buat Kelas Baru</span>
        </button>
      </div>

      {myClasses.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center">
          <p className="text-sm font-medium text-slate-700">Anda belum memiliki kelas aktif.</p>
          <p className="mt-1 text-xs text-slate-500">
            Klik tombol "Buat Kelas Baru" untuk membuka ruang pembelajaran dan menghasilkan kode kelas.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {myClasses.map((cls) => {
            const course = state.courses.find((c) => c.id === cls.courseId);
            const matCount = state.materials.filter((m) => m.classId === cls.id).length;
            const asgCount = state.assignments.filter((a) => a.classId === cls.id).length;
            const quizCount = state.quizzes.filter((q) => q.classId === cls.id).length;
            const pendingCount = state.submissions.filter(
              (s) => s.classId === cls.id && typeof s.score !== 'number'
            ).length;

            return (
              <article
                key={cls.id}
                className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col"
              >
                <div className="h-32 bg-slate-100 relative overflow-hidden">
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
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                    <span>
                      {course?.code} · {cls.semester}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopyCode(cls.code)}
                      className="inline-flex items-center gap-1 font-mono font-semibold text-indigo-700 hover:text-indigo-900"
                      title="Salin kode kelas"
                    >
                      <span>{cls.code}</span>
                      <Copy className="w-3.5 h-3.5 text-slate-400" />
                    </button>
                  </div>

                  <h3 className="mt-2 font-display text-base font-semibold text-slate-900">
                    {cls.name}
                  </h3>
                  <p className="mt-1 text-xs text-slate-500">{cls.schedule}</p>

                  <div className="mt-4 pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600 tabular-nums">
                    <span className="inline-flex items-center gap-1.5">
                      <Users className="w-3.5 h-3.5 text-slate-400" />
                      {cls.studentIds.length}/{cls.maxStudents} mahasiswa
                    </span>
                    <span>
                      {matCount} materi · {asgCount} tugas · {quizCount} kuis
                    </span>
                  </div>

                  <div className="mt-4 flex items-center justify-between gap-3">
                    <span className="text-xs font-medium text-amber-700 tabular-nums">
                      {pendingCount > 0 ? `${pendingCount} tugas belum dinilai` : 'Semua tugas ternilai'}
                    </span>
                    <button
                      type="button"
                      onClick={() => onOpenClass(cls.id)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors whitespace-nowrap"
                    >
                      <span>Kelola Kelas</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Buat Kelas Baru"
        subtitle="Kode kelas dihasilkan otomatis dan langsung dapat digunakan mahasiswa untuk bergabung."
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Mata Kuliah</label>
            <select
              required
              value={courseId}
              onChange={(e) => {
                const cid = e.target.value;
                const crs = state.courses.find((c) => c.id === cid);
                setCourseId(cid);
                setCode(generateClassCode(crs?.code || 'KLS'));
              }}
              className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-indigo-600/20 focus:border-indigo-600"
            >
              {state.courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.code} — {c.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Nama Kelas</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Contoh: Pengembangan Web Modern — Kelas Sore"
              className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600/20 focus:border-indigo-600"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Kode Akses Otomatis</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  required
                  value={code}
                  onChange={(e) => setCode(e.target.value.toUpperCase())}
                  className="flex-1 px-3.5 py-2 text-sm font-mono uppercase border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600/20 focus:border-indigo-600"
                />
                <button
                  type="button"
                  onClick={() => {
                    const crs = state.courses.find((c) => c.id === courseId);
                    setCode(generateClassCode(crs?.code || 'KLS'));
                  }}
                  className="px-3 py-2 border border-slate-200 rounded-lg text-slate-600 hover:bg-slate-50"
                  title="Hasilkan kode baru"
                >
                  <RefreshCw className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Kuota Mahasiswa</label>
              <input
                type="number"
                min={5}
                max={200}
                value={maxStudents}
                onChange={(e) => setMaxStudents(Number(e.target.value))}
                className="w-full px-3.5 py-2 text-sm font-mono border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600/20 focus:border-indigo-600"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Jadwal Perkuliahan</label>
              <input
                type="text"
                required
                value={schedule}
                onChange={(e) => setSchedule(e.target.value)}
                className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600/20 focus:border-indigo-600"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Semester</label>
              <input
                type="text"
                required
                value={semester}
                onChange={(e) => setSemester(e.target.value)}
                className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600/20 focus:border-indigo-600"
              />
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg"
            >
              Buat & Buka Kelas
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
