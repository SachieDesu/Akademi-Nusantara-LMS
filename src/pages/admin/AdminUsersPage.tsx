import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Edit3,
  Plus,
  Power,
  Search,
  Trash2,
  XCircle,
} from 'lucide-react';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { Modal } from '../../components/ui/Modal';
import { useLMS } from '../../context/LMSContext';
import { User, UserStatus } from '../../types/lms';

interface AdminUsersPageProps {
  targetRole: 'dosen' | 'mahasiswa';
}

interface UserFormState {
  name: string;
  email: string;
  password: string;
  nidn: string;
  nim: string;
  department: string;
  phone: string;
  status: UserStatus;
  enrolledClassIds: string[];
}

const EMPTY_FORM: UserFormState = {
  name: '',
  email: '',
  password: 'password123',
  nidn: '',
  nim: '',
  department: '',
  phone: '',
  status: 'aktif',
  enrolledClassIds: [],
};

export function AdminUsersPage({ targetRole }: AdminUsersPageProps) {
  const { state, createUser, updateUser, deleteUser, toggleUserStatus } = useLMS();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'semua' | UserStatus>('semua');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [form, setForm] = useState<UserFormState>(EMPTY_FORM);
  const [deleteTarget, setDeleteTarget] = useState<User | null>(null);

  const isDosen = targetRole === 'dosen';
  const roleTitle = isDosen ? 'Dosen / Pengajar' : 'Mahasiswa / Peserta';

  const users = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.users.filter((u) => {
      if (u.role !== targetRole) return false;
      if (statusFilter !== 'semua' && u.status !== statusFilter) return false;
      if (!q) return true;
      return (
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        (u.nidn && u.nidn.toLowerCase().includes(q)) ||
        (u.nim && u.nim.toLowerCase().includes(q)) ||
        (u.department && u.department.toLowerCase().includes(q))
      );
    });
  }, [state.users, targetRole, search, statusFilter]);

  const openCreateModal = () => {
    setEditingUser(null);
    setForm({
      ...EMPTY_FORM,
      department: isDosen ? 'Rekayasa Perangkat Lunak' : 'Teknik Informatika',
    });
    setModalOpen(true);
  };

  const openEditModal = (user: User) => {
    setEditingUser(user);
    const enrolled = state.classes
      .filter((c) => c.studentIds.includes(user.id))
      .map((c) => c.id);
    setForm({
      name: user.name,
      email: user.email,
      password: user.password,
      nidn: user.nidn || '',
      nim: user.nim || '',
      department: user.department || '',
      phone: user.phone || '',
      status: user.status,
      enrolledClassIds: enrolled,
    });
    setModalOpen(true);
  };

  const handleToggleClassSelection = (classId: string) => {
    setForm((prev) => ({
      ...prev,
      enrolledClassIds: prev.enrolledClassIds.includes(classId)
        ? prev.enrolledClassIds.filter((id) => id !== classId)
        : [...prev.enrolledClassIds, classId],
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.email.trim()) return;

    const payload = {
      name: form.name.trim(),
      email: form.email.trim().toLowerCase(),
      password: form.password.trim() || 'password123',
      role: targetRole,
      status: form.status,
      department: form.department.trim(),
      phone: form.phone.trim(),
      ...(isDosen ? { nidn: form.nidn.trim() } : { nim: form.nim.trim() }),
    };

    if (editingUser) {
      updateUser(
        editingUser.id,
        payload,
        isDosen ? undefined : form.enrolledClassIds
      );
    } else {
      createUser(payload, isDosen ? undefined : form.enrolledClassIds);
    }
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-900">
            Manajemen {roleTitle}
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            {isDosen
              ? 'Kelola data tenaga pengajar, status keaktifan akun, dan penugasan kelas.'
              : 'Kelola data peserta didik, nomor induk mahasiswa (NIM), serta keanggotaan kelas.'}
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Tambah {isDosen ? 'Dosen' : 'Mahasiswa'}</span>
        </button>
      </div>

      {/* Filter Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={isDosen ? 'Cari nama, NIDN, email, atau bidang...' : 'Cari nama, NIM, email, atau prodi...'}
            className="w-full pl-10 pr-4 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-600/20 focus:border-indigo-600"
          />
        </div>

        <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start">
          {(['semua', 'aktif', 'nonaktif'] as const).map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setStatusFilter(status)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                statusFilter === status
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {status === 'semua' ? 'Semua' : status === 'aktif' ? 'Aktif' : 'Nonaktif'}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {users.length === 0 ? (
          <div className="p-12 text-center">
            <p className="text-sm font-medium text-slate-700">
              Tidak ada data {isDosen ? 'dosen' : 'mahasiswa'} yang sesuai filter.
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Ubah kata kunci pencarian atau tambahkan akun baru.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="py-3 px-6">Nama & Email</th>
                  <th className="py-3 px-4">{isDosen ? 'NIDN' : 'NIM'}</th>
                  <th className="py-3 px-4">{isDosen ? 'Bidang Keahlian' : 'Program Studi'}</th>
                  <th className="py-3 px-4">{isDosen ? 'Kelas Diampu' : 'Kelas Diikuti'}</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-6 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map((user) => {
                  const relatedClasses = isDosen
                    ? state.classes.filter((c) => c.dosenId === user.id)
                    : state.classes.filter((c) => c.studentIds.includes(user.id));

                  return (
                    <tr key={user.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="py-3.5 px-6">
                        <p className="font-medium text-slate-900">{user.name}</p>
                        <p className="text-xs text-slate-500">{user.email}</p>
                      </td>
                      <td className="py-3.5 px-4 font-mono text-xs text-slate-700 tabular-nums whitespace-nowrap">
                        {isDosen ? user.nidn || '-' : user.nim || '-'}
                      </td>
                      <td className="py-3.5 px-4 text-slate-600">{user.department || '-'}</td>
                      <td className="py-3.5 px-4 max-w-xs">
                        {relatedClasses.length === 0 ? (
                          <span className="text-xs text-slate-400">Belum ada kelas</span>
                        ) : (
                          <p className="text-xs text-slate-700 leading-relaxed">
                            {relatedClasses.map((c) => c.code).join(' · ')}
                          </p>
                        )}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        {user.status === 'aktif' ? (
                          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                            <CheckCircle2 className="w-3.5 h-3.5" /> Aktif
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500">
                            <XCircle className="w-3.5 h-3.5" /> Nonaktif
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-6 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEditModal(user)}
                            className="p-2 rounded-lg text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 transition-colors"
                            title="Edit data"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleUserStatus(user.id)}
                            className="p-2 rounded-lg text-slate-500 hover:text-amber-600 hover:bg-amber-50 transition-colors"
                            title={user.status === 'aktif' ? 'Nonaktifkan akun' : 'Aktifkan akun'}
                          >
                            <Power className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(user)}
                            className="p-2 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50 transition-colors"
                            title="Hapus akun"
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
        )}
      </div>

      {/* Create / Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={
          editingUser
            ? `Edit Data ${isDosen ? 'Dosen' : 'Mahasiswa'}`
            : `Tambah ${isDosen ? 'Dosen' : 'Mahasiswa'} Baru`
        }
        subtitle="Perubahan data akun akan langsung berlaku pada akses login dan daftar kelas."
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-slate-700 mb-1">Nama Lengkap</label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder={isDosen ? 'Contoh: Dr. Ratna Dewi, M.Kom.' : 'Contoh: Dimas Pratama'}
                className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600/20 focus:border-indigo-600"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Email</label>
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="email@akademinusantara.ac.id"
                className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600/20 focus:border-indigo-600"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Kata Sandi</label>
              <input
                type="text"
                required
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600/20 focus:border-indigo-600"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                {isDosen ? 'NIDN' : 'NIM'}
              </label>
              <input
                type="text"
                required
                value={isDosen ? form.nidn : form.nim}
                onChange={(e) =>
                  setForm(isDosen ? { ...form, nidn: e.target.value } : { ...form, nim: e.target.value })
                }
                placeholder={isDosen ? '0415098804' : '202401007'}
                className="w-full px-3.5 py-2 text-sm font-mono border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600/20 focus:border-indigo-600"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                {isDosen ? 'Bidang Keahlian' : 'Program Studi'}
              </label>
              <input
                type="text"
                value={form.department}
                onChange={(e) => setForm({ ...form, department: e.target.value })}
                className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600/20 focus:border-indigo-600"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">No. Telepon</label>
              <input
                type="text"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="0812-xxxx-xxxx"
                className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600/20 focus:border-indigo-600"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Status Akun</label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value as UserStatus })}
                className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-indigo-600/20 focus:border-indigo-600"
              >
                <option value="aktif">Aktif</option>
                <option value="nonaktif">Nonaktif</option>
              </select>
            </div>
          </div>

          {!isDosen && (
            <div className="pt-2">
              <label className="block text-sm font-medium text-slate-700 mb-2">
                Kelas yang Diikuti
              </label>
              <div className="space-y-2 max-h-40 overflow-y-auto border border-slate-200 rounded-lg p-3 bg-slate-50/50">
                {state.classes.map((cls) => (
                  <label
                    key={cls.id}
                    className="flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={form.enrolledClassIds.includes(cls.id)}
                      onChange={() => handleToggleClassSelection(cls.id)}
                      className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-600"
                    />
                    <span className="font-mono text-xs text-indigo-700">{cls.code}</span>
                    <span className="truncate">{cls.name}</span>
                  </label>
                ))}
              </div>
            </div>
          )}

          <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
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
              {editingUser ? 'Simpan Perubahan' : 'Tambahkan'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteTarget && deleteUser(deleteTarget.id)}
        title={`Hapus Akun ${isDosen ? 'Dosen' : 'Mahasiswa'}?`}
        description={`Apakah Anda yakin ingin menghapus "${deleteTarget?.name}"? Tindakan ini akan menghapus keanggotaan kelas dan data terkait pengguna tersebut.`}
      />
    </div>
  );
}
