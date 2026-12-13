import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { useLMS } from '../../context/LMSContext';
import { ActivityActionType, Role } from '../../types/lms';
import { ACTION_TYPE_LABELS, formatDateTimeID, ROLE_LABELS } from '../../utils/lmsHelpers';

export function AdminActivityPage() {
  const { state } = useLMS();
  const [roleFilter, setRoleFilter] = useState<'semua' | Role>('semua');
  const [timeFilter, setTimeFilter] = useState<'semua' | 'hari_ini' | '7_hari' | '30_hari'>('semua');
  const [actionFilter, setActionFilter] = useState<'semua' | ActivityActionType>('semua');
  const [search, setSearch] = useState('');

  const filteredLogs = useMemo(() => {
    const now = Date.now();
    const todayStr = new Date().toISOString().slice(0, 10);
    const q = search.trim().toLowerCase();

    return state.activityLogs.filter((log) => {
      if (roleFilter !== 'semua' && log.userRole !== roleFilter) return false;
      if (actionFilter !== 'semua' && log.actionType !== actionFilter) return false;

      if (timeFilter === 'hari_ini' && !log.timestamp.startsWith(todayStr)) return false;
      if (timeFilter === '7_hari' && now - new Date(log.timestamp).getTime() > 7 * 86400000) return false;
      if (timeFilter === '30_hari' && now - new Date(log.timestamp).getTime() > 30 * 86400000) return false;

      if (!q) return true;
      return (
        log.userName.toLowerCase().includes(q) ||
        log.description.toLowerCase().includes(q) ||
        (log.targetName && log.targetName.toLowerCase().includes(q))
      );
    });
  }, [state.activityLogs, roleFilter, timeFilter, actionFilter, search]);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl font-bold text-slate-900">
          Monitoring Aktivitas Sistem
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          Rekam jejak real-time seluruh aktivitas login, unggah materi, pengumpulan tugas, kuis, dan penilaian.
        </p>
      </div>

      {/* Filters */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama aktor, deskripsi aktivitas, atau kelas..."
              className="w-full pl-10 pr-4 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600/20 focus:border-indigo-600"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <select
              value={timeFilter}
              onChange={(e) => setTimeFilter(e.target.value as typeof timeFilter)}
              className="px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-600"
              aria-label="Filter rentang waktu"
            >
              <option value="semua">Semua Waktu</option>
              <option value="hari_ini">Hari Ini</option>
              <option value="7_hari">7 Hari Terakhir</option>
              <option value="30_hari">30 Hari Terakhir</option>
            </select>

            <select
              value={actionFilter}
              onChange={(e) => setActionFilter(e.target.value as typeof actionFilter)}
              className="px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-600"
              aria-label="Filter jenis aktivitas"
            >
              <option value="semua">Semua Jenis Aksi</option>
              <option value="login">Autentikasi</option>
              <option value="materi">Materi Belajar</option>
              <option value="tugas">Tugas</option>
              <option value="kuis">Kuis</option>
              <option value="nilai">Penilaian</option>
              <option value="kelas">Kelas</option>
              <option value="sistem">Manajemen Sistem</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100">
          <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
            {(['semua', 'admin', 'dosen', 'mahasiswa', 'pimpinan'] as const).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRoleFilter(r)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  roleFilter === r
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {r === 'semua' ? 'Semua Peran' : ROLE_LABELS[r]}
              </button>
            ))}
          </div>

          <span className="text-xs text-slate-500 font-mono tabular-nums">
            Menampilkan {filteredLogs.length} dari {state.activityLogs.length} catatan
          </span>
        </div>
      </div>

      {/* Logs Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {filteredLogs.length === 0 ? (
          <div className="p-12 text-center text-sm text-slate-500">
            Tidak ada aktivitas yang cocok dengan filter yang dipilih.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="py-3 px-6">Waktu</th>
                  <th className="py-3 px-4">Pengguna</th>
                  <th className="py-3 px-4">Kategori</th>
                  <th className="py-3 px-6">Aktivitas & Konteks</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-3.5 px-6 font-mono text-xs text-slate-500 tabular-nums whitespace-nowrap">
                      {formatDateTimeID(log.timestamp)}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <p className="font-medium text-slate-900">{log.userName}</p>
                      <p className="text-xs text-slate-500">{ROLE_LABELS[log.userRole]}</p>
                    </td>
                    <td className="py-3.5 px-4 text-xs font-medium text-indigo-700 whitespace-nowrap">
                      {ACTION_TYPE_LABELS[log.actionType]}
                    </td>
                    <td className="py-3.5 px-6">
                      <p className="text-slate-800">{log.description}</p>
                      {log.targetName && (
                        <p className="text-xs text-slate-400 mt-0.5">{log.targetName}</p>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
