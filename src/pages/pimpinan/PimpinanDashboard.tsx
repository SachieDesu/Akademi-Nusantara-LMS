import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Award, CheckCircle2, Download, GraduationCap, Printer, RotateCcw, Users } from 'lucide-react';
import { useLMS } from '../../context/LMSContext';
import {
  calculateStudentClassMetrics,
  downloadCSV,
  formatDateTimeID,
  getLetterGrade,
} from '../../utils/lmsHelpers';

const PIE_COLORS = ['#16a34a', '#d97706', '#94a3b8'];

export function PimpinanDashboard() {
  const { state, addToast } = useLMS();
  const [courseFilter, setCourseFilter] = useState<string>('semua');
  const [classFilter, setClassFilter] = useState<string>('semua');
  const [dosenFilter, setDosenFilter] = useState<string>('semua');

  const dosenUsers = useMemo(
    () => state.users.filter((u) => u.role === 'dosen'),
    [state.users]
  );

  // Filter classes dynamically based on 3 filters
  const filteredClasses = useMemo(() => {
    return state.classes.filter((cls) => {
      if (courseFilter !== 'semua' && cls.courseId !== courseFilter) return false;
      if (classFilter !== 'semua' && cls.id !== classFilter) return false;
      if (dosenFilter !== 'semua' && cls.dosenId !== dosenFilter) return false;
      return true;
    });
  }, [state.classes, courseFilter, classFilter, dosenFilter]);

  const filteredClassIds = useMemo(() => new Set(filteredClasses.map((c) => c.id)), [filteredClasses]);

  // Compute class performance rows
  const classPerformanceRows = useMemo(() => {
    return filteredClasses.map((cls) => {
      const course = state.courses.find((c) => c.id === cls.courseId);
      const dosen = state.users.find((u) => u.id === cls.dosenId);
      const studentMetrics = cls.studentIds.map((sid) =>
        calculateStudentClassMetrics(state, cls.id, sid)
      );

      const avgMaterialPct =
        studentMetrics.length > 0
          ? Math.round(
              studentMetrics.reduce((s, m) => s + m.materialPercent, 0) / studentMetrics.length
            )
          : 0;

      const classAssignments = state.assignments.filter((a) => a.classId === cls.id);
      const expectedSubmissions = cls.studentIds.length * classAssignments.length;
      const actualSubmissions = state.submissions.filter(
        (s) => s.classId === cls.id && cls.studentIds.includes(s.studentId)
      ).length;
      const submissionRate =
        expectedSubmissions > 0 ? Math.round((actualSubmissions / expectedSubmissions) * 100) : 0;

      const validAvgs = studentMetrics
        .map((m) => m.overallAvg)
        .filter((v): v is number => v !== null);
      const avgGrade =
        validAvgs.length > 0
          ? Math.round((validAvgs.reduce((s, v) => s + v, 0) / validAvgs.length) * 10) / 10
          : null;

      const passedCount = validAvgs.filter((v) => v >= 70).length;
      const passRate =
        validAvgs.length > 0 ? Math.round((passedCount / validAvgs.length) * 100) : 0;

      const gradedSubs = state.submissions.filter(
        (s) => s.classId === cls.id && typeof s.score === 'number'
      ).length;
      const totalSubs = state.submissions.filter((s) => s.classId === cls.id).length;
      const gradingSpeedRatio = totalSubs > 0 ? Math.round((gradedSubs / totalSubs) * 100) : 100;

      return {
        cls,
        course,
        dosen,
        studentCount: cls.studentIds.length,
        avgMaterialPct,
        submissionRate,
        avgGrade,
        passRate,
        gradingSpeedRatio,
        materialsCount: state.materials.filter((m) => m.classId === cls.id).length,
      };
    });
  }, [filteredClasses, state]);

  // 4 Executive KPIs
  const kpis = useMemo(() => {
    const completionRate =
      classPerformanceRows.length > 0
        ? Math.round(
            classPerformanceRows.reduce((s, r) => s + r.avgMaterialPct, 0) /
              classPerformanceRows.length
          )
        : 0;

    const grades = classPerformanceRows
      .map((r) => r.avgGrade)
      .filter((v): v is number => v !== null);
    const overallAvgGrade =
      grades.length > 0
        ? Math.round((grades.reduce((s, v) => s + v, 0) / grades.length) * 10) / 10
        : 0;

    const activeStudentSet = new Set<string>();
    const enrolledStudentSet = new Set<string>();
    filteredClasses.forEach((cls) => {
      cls.studentIds.forEach((sid) => enrolledStudentSet.add(sid));
    });
    state.materialProgress.forEach((p) => {
      if (filteredClassIds.has(p.classId)) activeStudentSet.add(p.studentId);
    });
    state.submissions.forEach((s) => {
      if (filteredClassIds.has(s.classId)) activeStudentSet.add(s.studentId);
    });
    state.quizAttempts.forEach((a) => {
      if (filteredClassIds.has(a.classId)) activeStudentSet.add(a.studentId);
    });

    const participationRate =
      enrolledStudentSet.size > 0
        ? Math.min(100, Math.round((activeStudentSet.size / enrolledStudentSet.size) * 100))
        : 0;

    const lecturerPerf =
      classPerformanceRows.length > 0
        ? Math.round(
            classPerformanceRows.reduce((s, r) => s + r.gradingSpeedRatio, 0) /
              classPerformanceRows.length
          )
        : 0;

    return { completionRate, overallAvgGrade, participationRate, lecturerPerf };
  }, [classPerformanceRows, filteredClasses, filteredClassIds, state]);

  // Chart 1: Bar Chart — Rata-rata nilai per mata kuliah
  const courseScoreChartData = useMemo(() => {
    const map = new Map<string, { name: string; code: string; scores: number[] }>();
    classPerformanceRows.forEach((row) => {
      if (!row.course) return;
      const entry = map.get(row.course.id) || {
        name: row.course.code,
        code: row.course.name,
        scores: [],
      };
      if (row.avgGrade !== null) entry.scores.push(row.avgGrade);
      map.set(row.course.id, entry);
    });
    return Array.from(map.values()).map((item) => ({
      kode: item.name,
      mataKuliah: item.code,
      rataRata:
        item.scores.length > 0
          ? Math.round((item.scores.reduce((s, v) => s + v, 0) / item.scores.length) * 10) / 10
          : 0,
    }));
  }, [classPerformanceRows]);

  // Chart 2: Line Chart — Tren aktivitas belajar 7 hari
  const learningTrendData = useMemo(() => {
    const classNames = new Set(filteredClasses.map((c) => c.name));
    const days: { key: string; tanggal: string; aktivitas: number; tugasKuis: number }[] = [];
    const now = new Date();
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      const tanggal = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short' }).format(d);
      days.push({ key, tanggal, aktivitas: 0, tugasKuis: 0 });
    }
    state.activityLogs.forEach((log) => {
      if (
        (courseFilter !== 'semua' || classFilter !== 'semua' || dosenFilter !== 'semua') &&
        log.targetName &&
        !classNames.has(log.targetName)
      ) {
        return;
      }
      const bucket = days.find((d) => d.key === log.timestamp.slice(0, 10));
      if (bucket) {
        bucket.aktivitas += 1;
        if (log.actionType === 'tugas' || log.actionType === 'kuis') {
          bucket.tugasKuis += 1;
        }
      }
    });
    return days;
  }, [state.activityLogs, filteredClasses, courseFilter, classFilter, dosenFilter]);

  // Chart 3: Pie Chart — Distribusi status penyelesaian tugas
  const assignmentDistributionData = useMemo(() => {
    let graded = 0;
    let pending = 0;
    let unsubmitted = 0;

    filteredClasses.forEach((cls) => {
      const asgs = state.assignments.filter((a) => a.classId === cls.id);
      asgs.forEach((asg) => {
        cls.studentIds.forEach((sid) => {
          const sub = state.submissions.find(
            (s) => s.assignmentId === asg.id && s.studentId === sid
          );
          if (!sub) {
            unsubmitted += 1;
          } else if (typeof sub.score === 'number') {
            graded += 1;
          } else {
            pending += 1;
          }
        });
      });
    });

    return [
      { name: 'Sudah Dinilai', value: graded },
      { name: 'Menunggu Dinilai', value: pending },
      { name: 'Belum Dikumpul', value: unsubmitted },
    ];
  }, [filteredClasses, state.assignments, state.submissions]);

  const handleExportCSV = () => {
    const headers = [
      'Kode Kelas',
      'Nama Kelas',
      'Kode MK',
      'Mata Kuliah',
      'Dosen Pengampu',
      'Jumlah Mahasiswa',
      'Progress Materi (%)',
      'Kepatuhan Tugas (%)',
      'Rata-Rata Nilai',
      'Predikat',
      'Rasio Penilaian Dosen (%)',
    ];
    const rows = classPerformanceRows.map((r) => [
      r.cls.code,
      r.cls.name,
      r.course?.code || '-',
      r.course?.name || '-',
      r.dosen?.name || '-',
      r.studentCount,
      r.avgMaterialPct,
      r.submissionRate,
      r.avgGrade ?? '-',
      getLetterGrade(r.avgGrade),
      r.gradingSpeedRatio,
    ]);
    const dateStamp = new Date().toISOString().slice(0, 10);
    downloadCSV(`Laporan-Akademik-Akademi-Nusantara-${dateStamp}.csv`, headers, rows);
    addToast('Laporan akademik CSV berhasil diunduh.');
  };

  const handlePrint = () => {
    window.print();
  };

  const resetFilters = () => {
    setCourseFilter('semua');
    setClassFilter('semua');
    setDosenFilter('semua');
  };

  const hasActiveFilter =
    courseFilter !== 'semua' || classFilter !== 'semua' || dosenFilter !== 'semua';

  return (
    <div className="space-y-7">
      {/* Print-Only Institutional Header */}
      <div className="hidden print-only border-b-2 border-slate-900 pb-4 mb-6">
        <h1 className="font-display text-2xl font-bold text-slate-900">
          AKADEMI NUSANTARA — LAPORAN MUTU PEMBELAJARAN
        </h1>
        <p className="text-xs text-slate-600 mt-1">
          Dicetak pada: {formatDateTimeID(new Date().toISOString())} · Semester Ganjil 2026/2027
        </p>
      </div>

      {/* Header + Export Actions */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-900">
            Dashboard & Laporan Pembelajaran Eksekutif
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Pemantauan capaian nilai, partisipasi mahasiswa, penyelesaian kursus, dan kinerja pengajaran secara real-time.
          </p>
        </div>

        <div className="no-print flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleExportCSV}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap"
          >
            <Download className="w-4 h-4 text-indigo-600" />
            <span>Unduh CSV</span>
          </button>
          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors whitespace-nowrap"
          >
            <Printer className="w-4 h-4" />
            <span>Cetak Laporan</span>
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <section className="no-print bg-white border border-slate-200 rounded-xl p-4 flex flex-col md:flex-row md:items-center gap-3">
        <select
          value={courseFilter}
          onChange={(e) => {
            setCourseFilter(e.target.value);
            setClassFilter('semua');
          }}
          className="px-3.5 py-2 text-xs font-medium bg-white border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:border-indigo-600"
          aria-label="Filter Mata Kuliah"
        >
          <option value="semua">Semua Mata Kuliah ({state.courses.length})</option>
          {state.courses.map((c) => (
            <option key={c.id} value={c.id}>
              {c.code} — {c.name}
            </option>
          ))}
        </select>

        <select
          value={classFilter}
          onChange={(e) => setClassFilter(e.target.value)}
          className="px-3.5 py-2 text-xs font-medium bg-white border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:border-indigo-600"
          aria-label="Filter Kelas"
        >
          <option value="semua">Semua Kelas ({state.classes.length})</option>
          {state.classes
            .filter((c) => courseFilter === 'semua' || c.courseId === courseFilter)
            .map((c) => (
              <option key={c.id} value={c.id}>
                {c.code} — {c.name}
              </option>
            ))}
        </select>

        <select
          value={dosenFilter}
          onChange={(e) => setDosenFilter(e.target.value)}
          className="px-3.5 py-2 text-xs font-medium bg-white border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:border-indigo-600"
          aria-label="Filter Dosen"
        >
          <option value="semua">Semua Dosen ({dosenUsers.length})</option>
          {dosenUsers.map((d) => (
            <option key={d.id} value={d.id}>
              {d.name}
            </option>
          ))}
        </select>

        {hasActiveFilter && (
          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-indigo-700 hover:bg-indigo-50 rounded-lg whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Filter</span>
          </button>
        )}
      </section>

      {/* 4 Executive KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 print-break-avoid">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">Penyelesaian Kursus</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="mt-3 font-mono text-3xl font-semibold text-slate-900 tabular-nums">
            {kpis.completionRate}%
          </p>
          <p className="mt-1.5 text-xs text-slate-500">Rata-rata modul dituntaskan</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">Rata-Rata Nilai</span>
            <Award className="w-4 h-4 text-indigo-600" />
          </div>
          <p className="mt-3 font-mono text-3xl font-semibold text-slate-900 tabular-nums">
            {kpis.overallAvgGrade}
          </p>
          <p className="mt-1.5 text-xs text-slate-500">
            Predikat agregat:{' '}
            <span className="font-mono font-semibold text-indigo-700">
              {getLetterGrade(kpis.overallAvgGrade || null)}
            </span>
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">Partisipasi Mahasiswa</span>
            <Users className="w-4 h-4 text-sky-600" />
          </div>
          <p className="mt-3 font-mono text-3xl font-semibold text-slate-900 tabular-nums">
            {kpis.participationRate}%
          </p>
          <p className="mt-1.5 text-xs text-slate-500">Mahasiswa aktif berinteraksi</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">Performa Pengajaran</span>
            <GraduationCap className="w-4 h-4 text-indigo-600" />
          </div>
          <p className="mt-3 font-mono text-3xl font-semibold text-slate-900 tabular-nums">
            {kpis.lecturerPerf}%
          </p>
          <p className="mt-1.5 text-xs text-slate-500">Ketuntasan penilaian tugas dosen</p>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 print-break-avoid">
        {/* Bar Chart */}
        <section className="xl:col-span-5 bg-white border border-slate-200 rounded-xl p-6">
          <h3 className="font-display text-base font-semibold text-slate-900">
            Rata-Rata Nilai per Mata Kuliah
          </h3>
          <p className="text-xs text-slate-500 mt-0.5 mb-5">
            Kombinasi nilai tugas ternilai dan skor kuis otomatis
          </p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={courseScoreChartData}
                margin={{ top: 6, right: 12, left: -18, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis
                  dataKey="kode"
                  tick={{ fontSize: 12, fill: '#64748b' }}
                  axisLine={{ stroke: '#e2e8f0' }}
                  tickLine={false}
                />
                <YAxis
                  domain={[0, 100]}
                  tick={{ fontSize: 12, fill: '#64748b' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  formatter={(value) => [`${value} / 100`, 'Rata-Rata']}
                  labelFormatter={(label, payload) =>
                    payload?.[0]?.payload?.mataKuliah || String(label)
                  }
                  contentStyle={{
                    borderRadius: '10px',
                    border: '1px solid #e2e8f0',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="rataRata" fill="#4f46e5" radius={[6, 6, 0, 0]} maxBarSize={42} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Line Chart */}
        <section className="xl:col-span-4 bg-white border border-slate-200 rounded-xl p-6">
          <h3 className="font-display text-base font-semibold text-slate-900">
            Tren Aktivitas Belajar (7 Hari)
          </h3>
          <p className="text-xs text-slate-500 mt-0.5 mb-5">
            Frekuensi harian penyelesaian modul, tugas, dan kuis
          </p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={learningTrendData}
                margin={{ top: 6, right: 12, left: -20, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis
                  dataKey="tanggal"
                  tick={{ fontSize: 11, fill: '#64748b' }}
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
                    fontSize: '12px',
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="aktivitas"
                  name="Total Aktivitas"
                  stroke="#4f46e5"
                  strokeWidth={2.2}
                  dot={{ r: 3 }}
                />
                <Line
                  type="monotone"
                  dataKey="tugasKuis"
                  name="Tugas & Kuis"
                  stroke="#0284c7"
                  strokeWidth={2}
                  dot={{ r: 3 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Pie Chart */}
        <section className="xl:col-span-3 bg-white border border-slate-200 rounded-xl p-6">
          <h3 className="font-display text-base font-semibold text-slate-900">
            Status Penyelesaian Tugas
          </h3>
          <p className="text-xs text-slate-500 mt-0.5 mb-4">
            Distribusi seluruh slot tugas mahasiswa
          </p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={assignmentDistributionData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="45%"
                  innerRadius={44}
                  outerRadius={72}
                  paddingAngle={3}
                >
                  {assignmentDistributionData.map((entry, idx) => (
                    <Cell key={entry.name} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    borderRadius: '10px',
                    border: '1px solid #e2e8f0',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Performance Recap Table */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden print-break-avoid">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div>
            <h3 className="font-display text-base font-semibold text-slate-900">
              Rekap Performa per Kelas & Mata Kuliah
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Menampilkan {classPerformanceRows.length} kelas sesuai kriteria filter aktif
            </p>
          </div>
        </div>

        {classPerformanceRows.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            Tidak ada data kelas yang sesuai dengan filter yang dipilih.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="py-3 px-6">Kelas & Mata Kuliah</th>
                  <th className="py-3 px-4">Dosen Pengampu</th>
                  <th className="py-3 px-4 text-right">Mahasiswa</th>
                  <th className="py-3 px-4 text-right">Progress Materi</th>
                  <th className="py-3 px-4 text-right">Kepatuhan Tugas</th>
                  <th className="py-3 px-4 text-right">Rasio Penilaian</th>
                  <th className="py-3 px-6 text-right">Rata-Rata Nilai</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {classPerformanceRows.map((row) => (
                  <tr key={row.cls.id} className="hover:bg-slate-50/60">
                    <td className="py-3.5 px-6">
                      <p className="font-medium text-slate-900">{row.cls.name}</p>
                      <p className="text-xs text-slate-500">
                        <span className="font-mono text-indigo-700">{row.course?.code}</span> ·{' '}
                        {row.course?.name}
                      </p>
                    </td>
                    <td className="py-3.5 px-4 text-slate-700">{row.dosen?.name || '-'}</td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-700">
                      {row.studentCount}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-700">
                      {row.avgMaterialPct}%
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-700">
                      {row.submissionRate}%
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-700">
                      {row.gradingSpeedRatio}%
                    </td>
                    <td className="py-3.5 px-6 text-right font-mono font-semibold tabular-nums text-indigo-700">
                      {row.avgGrade !== null
                        ? `${row.avgGrade} (${getLetterGrade(row.avgGrade)})`
                        : '-'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
