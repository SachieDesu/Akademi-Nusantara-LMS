import React, { useMemo, useState } from 'react';
import { BookOpen, Edit3, Plus, Search, Trash2 } from 'lucide-react';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { Modal } from '../../components/ui/Modal';
import { useLMS } from '../../context/LMSContext';
import { COURSE_IMAGES } from '../../data/seedData';
import { Course } from '../../types/lms';

interface CourseForm {
  code: string;
  name: string;
  description: string;
  creditsOrDuration: string;
  category: string;
  coverImage: string;
}

const COVER_OPTIONS = [
  { label: 'Rekayasa Perangkat Lunak', url: COURSE_IMAGES.web },
  { label: 'Sains Data & Analitik', url: COURSE_IMAGES.data },
  { label: 'Desain Antarmuka & UX', url: COURSE_IMAGES.uiux },
];

export function AdminCoursesPage() {
  const { state, createCourse, updateCourse, deleteCourse } = useLMS();
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Course | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Course | null>(null);
  const [form, setForm] = useState<CourseForm>({
    code: '',
    name: '',
    description: '',
    creditsOrDuration: '3 SKS · 10 Minggu',
    category: 'Rekayasa Perangkat Lunak',
    coverImage: COURSE_IMAGES.web,
  });

  const courses = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return state.courses;
    return state.courses.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.code.toLowerCase().includes(q) ||
        c.category.toLowerCase().includes(q)
    );
  }, [state.courses, search]);

  const openCreate = () => {
    setEditing(null);
    setForm({
      code: '',
      name: '',
      description: '',
      creditsOrDuration: '3 SKS · 10 Minggu',
      category: 'Rekayasa Perangkat Lunak',
      coverImage: COURSE_IMAGES.web,
    });
    setModalOpen(true);
  };

  const openEdit = (course: Course) => {
    setEditing(course);
    setForm({
      code: course.code,
      name: course.name,
      description: course.description,
      creditsOrDuration: course.creditsOrDuration,
      category: course.category,
      coverImage: course.coverImage || COURSE_IMAGES.web,
    });
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.code.trim() || !form.name.trim()) return;
    const payload = {
      code: form.code.trim().toUpperCase(),
      name: form.name.trim(),
      description: form.description.trim(),
      creditsOrDuration: form.creditsOrDuration.trim(),
      category: form.category.trim(),
      coverImage: form.coverImage,
    };
    if (editing) {
      updateCourse(editing.id, payload);
    } else {
      createCourse(payload);
    }
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-900">
            Manajemen Mata Kuliah & Program Kursus
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Susun katalog kurikulum, bobot SKS/durasi pelatihan, dan deskripsi kompetensi lulusan.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Tambah Mata Kuliah</span>
        </button>
      </div>

      <div className="relative max-w-md">
        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Cari kode, nama mata kuliah, atau kategori..."
          className="w-full pl-10 pr-4 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-600/20 focus:border-indigo-600"
        />
      </div>

      {courses.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center">
          <p className="text-sm font-medium text-slate-700">Belum ada mata kuliah yang cocok.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {courses.map((course) => {
            const classCount = state.classes.filter((c) => c.courseId === course.id).length;
            return (
              <article
                key={course.id}
                className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col"
              >
                <div className="h-36 bg-slate-100 relative overflow-hidden">
                  {course.coverImage ? (
                    <img
                      src={course.coverImage}
                      alt={course.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-slate-100 text-slate-400">
                      <BookOpen className="w-8 h-8" />
                    </div>
                  )}
                </div>

                <div className="p-5 flex-1 flex flex-col">
                  <div className="text-xs text-slate-500 flex items-center gap-2">
                    <span className="font-mono font-semibold text-indigo-700">{course.code}</span>
                    <span aria-hidden="true">·</span>
                    <span>{course.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>{course.creditsOrDuration}</span>
                  </div>

                  <h3 className="mt-2 font-display text-base font-semibold text-slate-900">
                    {course.name}
                  </h3>
                  <p className="mt-1.5 text-sm text-slate-600 leading-relaxed flex-1">
                    {course.description}
                  </p>

                  <div className="mt-4 pt-4 border-t border-slate-100 flex items-center justify-between gap-2">
                    <span className="text-xs text-slate-500 tabular-nums">
                      {classCount} kelas terdaftar
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEdit(course)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 hover:text-indigo-700 hover:bg-indigo-50 rounded-lg transition-colors"
                      >
                        <Edit3 className="w-3.5 h-3.5" /> Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(course)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Hapus
                      </button>
                    </div>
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
        title={editing ? 'Edit Mata Kuliah' : 'Tambah Mata Kuliah Baru'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Kode</label>
              <input
                type="text"
                required
                value={form.code}
                onChange={(e) => setForm({ ...form, code: e.target.value })}
                placeholder="IF-305"
                className="w-full px-3.5 py-2 text-sm font-mono border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600/20 focus:border-indigo-600"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-slate-700 mb-1">Nama Mata Kuliah</label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Keamanan Siber & Jaringan"
                className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600/20 focus:border-indigo-600"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Kategori / Bidang</label>
              <input
                type="text"
                required
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600/20 focus:border-indigo-600"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Bobot / Durasi</label>
              <input
                type="text"
                required
                value={form.creditsOrDuration}
                onChange={(e) => setForm({ ...form, creditsOrDuration: e.target.value })}
                placeholder="3 SKS · 10 Minggu"
                className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600/20 focus:border-indigo-600"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Deskripsi Program</label>
            <textarea
              rows={3}
              required
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Uraikan ruang lingkup pembelajaran dan capaian kompetensi..."
              className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600/20 focus:border-indigo-600"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Tema Sampul</label>
            <div className="grid grid-cols-3 gap-2.5">
              {COVER_OPTIONS.map((opt) => (
                <button
                  key={opt.label}
                  type="button"
                  onClick={() => setForm({ ...form, coverImage: opt.url })}
                  className={`overflow-hidden rounded-lg border text-left transition-colors ${
                    form.coverImage === opt.url
                      ? 'border-indigo-600 ring-2 ring-indigo-600/20'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <img
                    src={opt.url}
                    alt={opt.label}
                    referrerPolicy="no-referrer"
                    className="h-14 w-full object-cover"
                  />
                  <span className="block px-2 py-1 text-[11px] font-medium text-slate-700 truncate">
                    {opt.label}
                  </span>
                </button>
              ))}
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
              {editing ? 'Simpan Perubahan' : 'Tambah Mata Kuliah'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteTarget && deleteCourse(deleteTarget.id)}
        title="Hapus Mata Kuliah?"
        description={`Menghapus "${deleteTarget?.name}" juga akan menghapus kelas dan materi di bawah mata kuliah ini.`}
      />
    </div>
  );
}
