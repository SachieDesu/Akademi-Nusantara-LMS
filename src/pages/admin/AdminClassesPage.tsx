import React, { useMemo, useState } from 'react';
import { Copy, Edit3, Plus, RefreshCw, Search, Trash2, Users } from 'lucide-react';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { Modal } from '../../components/ui/Modal';
import { useLMS } from '../../context/LMSContext';
import { Classroom } from '../../types/lms';
import { generateClassCode } from '../../utils/lmsHelpers';

interface ClassFormState {
  name: string;
  courseId: string;
  dosenId: string;
  code: string;
  schedule: string;
  semester: string;
  maxStudents: number;
  status: 'aktif' | 'arsip';
}

export function AdminClassesPage() {
  const { state, createClass, updateClass, deleteClass, addToast } = useLMS();
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Classroom | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Classroom | null>(null);
  const [rosterClass, setRosterClass] = useState<Classroom | null>(null);

  const dosenList = state.users.filter((u) => u.role === 'dosen' && u.status === 'aktif');

  const [form, setForm] = useState<ClassFormState>({
    name: '',
    courseId: state.courses[0]?.id || '',
    dosenId: dosenList[0]?.id || '',
    code: '',
    schedule: 'Senin & Rabu · 10.00 – 12.00 WIB',
    semester: 'Ganjil 2026/2027',
    maxStudents: 30,
    status: 'aktif',
  });

  const classes = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return state.classes;
    return state.classes.filter((cls) => {
      const course = state.courses.find((c) => c.id === cls.courseId);
      const dosen = state.users.find((u) => u.id === cls.dosenId);
      return (
        cls.name.toLowerCase().includes(q) ||
        cls.code.toLowerCase().includes(q) ||
        (course?.name.toLowerCase().includes(q) ?? false) ||
        (dosen?.name.toLowerCase().includes(q) ?? false)
      );
    });
  }, [state.classes, state.courses, state.users, search]);

  const openCreate = () => {
    const firstCourse = state.courses[0];
    setEditing(null);
    setForm({
      name: '',
      courseId: firstCourse?.id || '',
      dosenId: dosenList[0]?.id || '',
      code: generateClassCode(firstCourse?.code || 'KLS'),
      schedule: 'Senin & Rabu · 10.00 – 12.00 WIB',
      semester: 'Ganjil 2026/2027',
      maxStudents: 30,
      status: 'aktif',
    });
    setModalOpen(true);
  };

  const openEdit = (cls: Classroom) => {
    setEditing(cls);
    setForm({
      name: cls.name,
      courseId: cls.courseId,
      dosenId: cls.dosenId,
      code: cls.code,
      schedule: cls.schedule,
      semester: cls.semester,
      maxStudents: cls.maxStudents,
      status: cls.status,
    });
    setModalOpen(true);
  };

  const handleCopyCode = (code: string) => {
    navigator.clipboard?.writeText(code).catch(() => {});
    addToast(`Kode akses ${code} disalin ke papan klip.`, 'info');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.courseId || !form.dosenId) return;
    if (editing) {
      updateClass(editing.id, {
        name: form.name.trim(),
        courseId: form.courseId,
        dosenId: form.dosenId,
        code: form.code.trim().toUpperCase(),
        schedule: form.schedule.trim(),
        semester: form.semester.trim(),
        maxStudents: Number(form.maxStudents) || 30,
        status: form.status,
      });
    } else {
      createClass({
        name: form.name.trim(),
        courseId: form.courseId,
        dosenId: form.dosenId,
        code: form.code.trim().toUpperCase(),
        schedule: form.schedule.trim(),
        semester: form.semester.trim(),
        maxStudents: Number(form.maxStudents) || 30,
        status: form.status,
      });
    }
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-900">Manajemen Kelas</h2>
          <p className="mt-1 text-sm text-slate-500">
            Tetapkan mata kuliah, tugaskan dosen pengampu, dan bagikan kode akses kelas kepada mahasiswa.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Buat Kelas Baru</span>
        </button>
      </div>

      <div className="relative max-w-md">
        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Cari nama kelas, kode akses, mata kuliah, atau dosen..."
          className="w-full pl-10 pr-4 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-600/20 focus:border-indigo-600"
        />
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                <th className="py-3 px-6">Nama Kelas & Mata Kuliah</th>
                <th className="py-3 px-4">Kode Akses</th>
                <th className="py-3 px-4">Dosen Pengampu</th>
                <th className="py-3 px-4">Jadwal</th>
                <th className="py-3 px-4 text-right">Peserta</th>
                <th className="py-3 px-6 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {classes.map((cls) => {
                const course = state.courses.find((c) => c.id === cls.courseId);
                const dosen = state.users.find((u) => u.id === cls.dosenId);
                return (
                  <tr key={cls.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-3.5 px-6">
                      <p className="font-medium text-slate-900">{cls.name}</p>
                      <p className="text-xs text-slate-500">
                        {course?.code} · {course?.name} · {cls.semester}
                      </p>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => handleCopyCode(cls.code)}
                        className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-indigo-700 hover:text-indigo-900"
                        title="Salin kode akses"
                      >
                        <span>{cls.code}</span>
                        <Copy className="w-3.5 h-3.5 text-slate-400" />
                      </button>
                    </td>
                    <td className="py-3.5 px-4 text-slate-700">{dosen?.name || 'Belum ditugaskan'}</td>
                    <td className="py-3.5 px-4 text-xs text-slate-600">{cls.schedule}</td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => setRosterClass(cls)}
                        className="inline-flex items-center gap-1.5 font-mono text-xs font-medium text-slate-700 hover:text-indigo-700 tabular-nums"
                      >
                        <Users className="w-3.5 h-3.5 text-slate-400" />
                        <span>
                          {cls.studentIds.length}/{cls.maxStudents}
                        </span>
                      </button>
                    </td>
                    <td className="py-3.5 px-6 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEdit(cls)}
                          className="p-2 rounded-lg text-slate-500 hover:text-indigo-600 hover:bg-indigo-50"
                          title="Edit kelas"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(cls)}
                          className="p-2 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50"
                          title="Hapus kelas"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create / Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Kelas' : 'Buat Kelas Baru'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Nama Kelas</label>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Contoh: Pengembangan Web Modern — Kelas B"
              className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600/20 focus:border-indigo-600"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Mata Kuliah</label>
              <select
                required
                value={form.courseId}
                onChange={(e) => {
                  const cid = e.target.value;
                  const course = state.courses.find((c) => c.id === cid);
                  setForm({
                    ...form,
                    courseId: cid,
                    code: editing ? form.code : generateClassCode(course?.code || 'KLS'),
                  });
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
              <label className="block text-sm font-medium text-slate-700 mb-1">Dosen Pengampu</label>
              <select
                required
                value={form.dosenId}
                onChange={(e) => setForm({ ...form, dosenId: e.target.value })}
                className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-indigo-600/20 focus:border-indigo-600"
              >
                {dosenList.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Kode Akses Kelas</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  required
                  value={form.code}
                  onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
                  className="flex-1 px-3.5 py-2 text-sm font-mono uppercase border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600/20 focus:border-indigo-600"
                />
                <button
                  type="button"
                  onClick={() => {
                    const course = state.courses.find((c) => c.id === form.courseId);
                    setForm({ ...form, code: generateClassCode(course?.code || 'KLS') });
                  }}
                  className="px-3 py-2 border border-slate-200 rounded-lg text-slate-600 hover:bg-slate-50"
                  title="Buat kode acak baru"
                >
                  <RefreshCw className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Kapasitas Maksimal</label>
              <input
                type="number"
                min={5}
                max={200}
                value={form.maxStudents}
                onChange={(e) => setForm({ ...form, maxStudents: Number(e.target.value) })}
                className="w-full px-3.5 py-2 text-sm font-mono border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600/20 focus:border-indigo-600"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Jadwal Pertemuan</label>
              <input
                type="text"
                required
                value={form.schedule}
                onChange={(e) => setForm({ ...form, schedule: e.target.value })}
                className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600/20 focus:border-indigo-600"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Periode / Semester</label>
              <input
                type="text"
                required
                value={form.semester}
                onChange={(e) => setForm({ ...form, semester: e.target.value })}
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
              {editing ? 'Simpan Perubahan' : 'Buat Kelas'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Roster Modal */}
      <Modal
        open={Boolean(rosterClass)}
        onClose={() => setRosterClass(null)}
        title={`Peserta ${rosterClass?.name || ''}`}
        subtitle={`Kode Akses: ${rosterClass?.code || ''} · ${rosterClass?.studentIds.length || 0} mahasiswa terdaftar`}
      >
        {rosterClass && rosterClass.studentIds.length === 0 ? (
          <p className="text-sm text-slate-500 py-4 text-center">
            Belum ada mahasiswa yang bergabung ke kelas ini.
          </p>
        ) : (
          <div className="divide-y divide-slate-100">
            {rosterClass?.studentIds.map((sid) => {
              const student = state.users.find((u) => u.id === sid);
              if (!student) return null;
              return (
                <div key={sid} className="py-3 flex items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-medium text-slate-900">{student.name}</p>
                    <p className="text-xs text-slate-500">{student.email}</p>
                  </div>
                  <span className="font-mono text-xs text-slate-600 tabular-nums">
                    {student.nim || '-'}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteTarget && deleteClass(deleteTarget.id)}
        title="Hapus Kelas?"
        description={`Menghapus kelas "${deleteTarget?.name}" akan menghapus seluruh materi, tugas, kuis, dan riwayat pengumpulan di kelas tersebut.`}
      />
    </div>
  );
}
