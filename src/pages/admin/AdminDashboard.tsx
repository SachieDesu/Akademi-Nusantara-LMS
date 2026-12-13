import { useMemo } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowRight, BookOpen, GraduationCap, School, Users } from 'lucide-react';
import { useLMS } from '../../context/LMSContext';
import { ACTION_TYPE_LABELS, formatRelativeTimeID, ROLE_LABELS } from '../../utils/lmsHelpers';

interface AdminDashboardProps {
  onNavigate: (tab: string) => void;
}

export function AdminDashboard({ onNavigate }: AdminDashboardProps) {
  const { state } = useLMS();

  const totalDosen = state.users.filter((u) => u.role === 'dosen').length;
  const activeDosen = state.users.filter((u) => u.role === 'dosen' && u.status === 'aktif').length;
  const totalMahasiswa = state.users.filter((u) => u.role === 'mahasiswa').length;
  const activeMahasiswa = state.users.filter((u) => u.role === 'mahasiswa' && u.status === 'aktif').length;
  const totalCourses = state.courses.length;
  const activeClasses = state.classes.filter((c) => c.status === 'aktif').length;

  const activityTrend = useMemo(() => {
    const days: { key: string; label: string; total: number; mahasiswa: number; dosen: number }[] = [];
    const now = new Date();
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      const label = new Intl.DateTimeFormat('id-ID', { weekday: 'short', day: 'numeric' }).format(d);
      days.push({ key, label, total: 0, mahasiswa: 0, dosen: 0 });
    }
    state.activityLogs.forEach((log) => {
      const dayKey = log.timestamp.slice(0, 10);
      const bucket = days.find((d) => d.key === dayKey);
      if (bucket) {
        bucket.total += 1;
        if (log.userRole === 'mahasiswa') bucket.mahasiswa += 1;
        if (log.userRole === 'dosen') bucket.dosen += 1;
      }
    });
    return days;
  }, [state.activityLogs]);

  const kpiItems = [
    {
      label: 'Total Dosen',
      value: totalDosen,
      meta: `${activeDosen} aktif`,
      icon: GraduationCap,
      target: 'dosen',
    },
    {
      label: 'Total Mahasiswa',
      value: totalMahasiswa,
      meta: `${activeMahasiswa} aktif`,
      icon: Users,
      target: 'mahasiswa',
    },
    {
      label: 'Mata Kuliah',
      value: totalCourses,
      meta: 'Program kursus aktif',
      icon: BookOpen,
      target: 'courses',
    },
    {
      label: 'Kelas Aktif',
      value: activeClasses,
      meta: `${state.classes.length} total kelas`,
      icon: School,
      target: 'classes',
    },
  ];

  const recentLogs = state.activityLogs.slice(0, 7);

  return (
    <div className="space-y-8">
      <div>
        <h2 className="font-display text-2xl font-bold text-slate-900">Dashboard Administrator</h2>
        <p className="mt-1 text-sm text-slate-500">
          Ikhtisar populasi pengguna, program kursus, kelas aktif, dan tren aktivitas harian sistem.
        </p>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {kpiItems.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.label}
              type="button"
              onClick={() => onNavigate(item.target)}
              className="group text-left bg-white border border-slate-200 rounded-xl p-5 hover:border-indigo-300 transition-colors"
            >
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-slate-500">{item.label}</span>
                <Icon className="w-4 h-4 text-slate-400 group-hover:text-indigo-600 transition-colors" />
              </div>
              <p className="mt-3 font-mono text-3xl font-semibold text-slate-900 tabular-nums">
                {item.value}
              </p>
              <div className="mt-2 flex items-center justify-between text-xs text-slate-500">
                <span>{item.meta}</span>
                <span className="inline-flex items-center gap-1 text-indigo-600 font-medium opacity-80 group-hover:opacity-100">
                  Kelola <ArrowRight className="w-3 h-3" />
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Chart + Recent Activity */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <section className="xl:col-span-7 bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex flex-wrap items-baseline justify-between gap-2 mb-6">
            <div>
              <h3 className="font-display text-base font-semibold text-slate-900">
                Tren Keaktifan Pengguna (7 Hari Terakhir)
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Jumlah seluruh interaksi tercatat secara otomatis (login, materi, tugas, kuis, penilaian)
              </p>
            </div>
            <span className="font-mono text-xs text-slate-500 tabular-nums">
              {state.activityLogs.length} total log
            </span>
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={activityTrend} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                <defs>
                  <linearGradient id="adminActivityGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="#4f46e5" stopOpacity={0.01} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 12, fill: '#64748b' }}
                  axisLine={{ stroke: '#e2e8f0' }}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fontSize: 12, fill: '#64748b' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: '10px',
                    border: '1px solid #e2e8f0',
                    boxShadow: '0 4px 12px rgba(15,23,42,0.08)',
                    fontSize: '12px',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="total"
                  name="Total Aktivitas"
                  stroke="#4f46e5"
                  strokeWidth={2.2}
                  fill="url(#adminActivityGrad)"
                />
                <Area
                  type="monotone"
                  dataKey="mahasiswa"
                  name="Aktivitas Mahasiswa"
                  stroke="#0284c7"
                  strokeWidth={1.8}
                  fillOpacity={0}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="xl:col-span-5 bg-white border border-slate-200 rounded-xl p-6 flex flex-col">
          <div className="flex items-center justify-between gap-2 mb-4">
            <h3 className="font-display text-base font-semibold text-slate-900">
              Aktivitas Terbaru Sistem
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('activity')}
              className="text-xs font-medium text-indigo-600 hover:text-indigo-800 whitespace-nowrap"
            >
              Lihat semua
            </button>
          </div>

          <div className="divide-y divide-slate-100 flex-1">
            {recentLogs.map((log) => (
              <div key={log.id} className="py-3 first:pt-0 last:pb-0">
                <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                  <span className="font-medium text-slate-800 truncate">
                    {log.userName} · {ROLE_LABELS[log.userRole]}
                  </span>
                  <span className="tabular-nums shrink-0">{formatRelativeTimeID(log.timestamp)}</span>
                </div>
                <p className="mt-1 text-sm text-slate-700 leading-snug">{log.description}</p>
                <p className="mt-0.5 text-xs text-slate-400">
                  {ACTION_TYPE_LABELS[log.actionType]}
                  {log.targetName ? ` · ${log.targetName}` : ''}
                </p>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Ringkasan Kelas Aktif */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <h3 className="font-display text-base font-semibold text-slate-900">
            Ringkasan Kelas Berjalan
          </h3>
          <button
            type="button"
            onClick={() => onNavigate('classes')}
            className="text-xs font-medium text-indigo-600 hover:text-indigo-800 whitespace-nowrap"
          >
            Kelola kelas
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                <th className="py-3 px-6">Kelas & Mata Kuliah</th>
                <th className="py-3 px-4">Kode Akses</th>
                <th className="py-3 px-4">Dosen Pengampu</th>
                <th className="py-3 px-4 text-right">Mahasiswa</th>
                <th className="py-3 px-6 text-right">Konten</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {state.classes.map((cls) => {
                const course = state.courses.find((c) => c.id === cls.courseId);
                const dosen = state.users.find((u) => u.id === cls.dosenId);
                const matCount = state.materials.filter((m) => m.classId === cls.id).length;
                const asgCount = state.assignments.filter((a) => a.classId === cls.id).length;
                const quizCount = state.quizzes.filter((q) => q.classId === cls.id).length;
                return (
                  <tr key={cls.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-3.5 px-6">
                      <p className="font-medium text-slate-900">{cls.name}</p>
                      <p className="text-xs text-slate-500">
                        {course?.code} · {course?.name}
                      </p>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs font-semibold text-indigo-700">
                      {cls.code}
                    </td>
                    <td className="py-3.5 px-4 text-slate-700">{dosen?.name || '-'}</td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-700">
                      {cls.studentIds.length}/{cls.maxStudents}
                    </td>
                    <td className="py-3.5 px-6 text-right text-xs text-slate-500 tabular-nums whitespace-nowrap">
                      {matCount} materi · {asgCount} tugas · {quizCount} kuis
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
