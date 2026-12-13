import React, { useMemo, useState } from 'react';
import { CheckCircle2, Clock, Download, FileText } from 'lucide-react';
import { Modal } from '../../components/ui/Modal';
import { useLMS } from '../../context/LMSContext';
import { AssignmentSubmission } from '../../types/lms';
import { downloadSimulatedMaterial, formatDateTimeID } from '../../utils/lmsHelpers';

interface DosenGradingPageProps {
  initialClassId?: string;
}

export function DosenGradingPage({ initialClassId }: DosenGradingPageProps) {
  const { state, currentUser, gradeSubmission } = useLMS();
  const [selectedClassId, setSelectedClassId] = useState<string>(initialClassId || 'semua');
  const [statusFilter, setStatusFilter] = useState<'semua' | 'belum' | 'sudah'>('semua');
  const [activeSubmission, setActiveSubmission] = useState<AssignmentSubmission | null>(null);
  const [scoreInput, setScoreInput] = useState<number>(85);
  const [feedbackInput, setFeedbackInput] = useState<string>('');

  const myClasses = useMemo(
    () => state.classes.filter((c) => c.dosenId === currentUser?.id),
    [state.classes, currentUser]
  );
  const myClassIds = useMemo(() => myClasses.map((c) => c.id), [myClasses]);

  const submissions = useMemo(() => {
    return state.submissions
      .filter((s) => myClassIds.includes(s.classId))
      .filter((s) => (selectedClassId === 'semua' ? true : s.classId === selectedClassId))
      .filter((s) => {
        const isGraded = typeof s.score === 'number';
        if (statusFilter === 'belum') return !isGraded;
        if (statusFilter === 'sudah') return isGraded;
        return true;
      })
      .sort((a, b) => {
        const aGraded = typeof a.score === 'number' ? 1 : 0;
        const bGraded = typeof b.score === 'number' ? 1 : 0;
        if (aGraded !== bGraded) return aGraded - bGraded;
        return new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime();
      });
  }, [state.submissions, myClassIds, selectedClassId, statusFilter]);

  const openGradeModal = (sub: AssignmentSubmission) => {
    setActiveSubmission(sub);
    setScoreInput(typeof sub.score === 'number' ? sub.score : 85);
    setFeedbackInput(sub.feedback || '');
  };

  const handleSaveGrade = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeSubmission) return;
    gradeSubmission(activeSubmission.id, Number(scoreInput), feedbackInput);
    setActiveSubmission(null);
  };

  const activeAssignment = activeSubmission
    ? state.assignments.find((a) => a.id === activeSubmission.assignmentId)
    : null;
  const activeStudent = activeSubmission
    ? state.users.find((u) => u.id === activeSubmission.studentId)
    : null;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl font-bold text-slate-900">
          Pemeriksaan & Penilaian Tugas
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          Tinjau jawaban teks serta lampiran mahasiswa, berikan nilai (0–100) dan catatan umpan balik yang langsung tersinkronisasi.
        </p>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <select
          value={selectedClassId}
          onChange={(e) => setSelectedClassId(e.target.value)}
          className="px-3.5 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:border-indigo-600 max-w-sm"
          aria-label="Filter berdasarkan kelas"
        >
          <option value="semua">Semua Kelas Diampu ({myClasses.length})</option>
          {myClasses.map((c) => (
            <option key={c.id} value={c.id}>
              {c.code} — {c.name}
            </option>
          ))}
        </select>

        <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start">
          {[
            { id: 'semua', label: 'Semua' },
            { id: 'belum', label: 'Belum Dinilai' },
            { id: 'sudah', label: 'Sudah Dinilai' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id as typeof statusFilter)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                statusFilter === tab.id
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {submissions.length === 0 ? (
          <div className="p-12 text-center text-sm text-slate-500">
            Tidak ada pengumpulan tugas pada filter saat ini.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="py-3 px-6">Mahasiswa</th>
                  <th className="py-3 px-4">Tugas & Kelas</th>
                  <th className="py-3 px-4">Waktu Kumpul</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Nilai</th>
                  <th className="py-3 px-6 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {submissions.map((sub) => {
                  const student = state.users.find((u) => u.id === sub.studentId);
                  const asg = state.assignments.find((a) => a.id === sub.assignmentId);
                  const cls = state.classes.find((c) => c.id === sub.classId);
                  const graded = typeof sub.score === 'number';

                  return (
                    <tr key={sub.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="py-3.5 px-6 whitespace-nowrap">
                        <p className="font-medium text-slate-900">{student?.name || 'Mahasiswa'}</p>
                        <p className="text-xs font-mono text-slate-500">{student?.nim || '-'}</p>
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="font-medium text-slate-800">{asg?.title || 'Tugas'}</p>
                        <p className="text-xs text-slate-500">{cls?.name}</p>
                      </td>
                      <td className="py-3.5 px-4 font-mono text-xs text-slate-500 tabular-nums whitespace-nowrap">
                        {formatDateTimeID(sub.submittedAt)}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        {graded ? (
                          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                            <CheckCircle2 className="w-3.5 h-3.5" /> Sudah Dinilai
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700">
                            <Clock className="w-3.5 h-3.5" /> Menunggu Dinilai
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono font-semibold tabular-nums text-slate-900">
                        {graded ? `${sub.score}/100` : '-'}
                      </td>
                      <td className="py-3.5 px-6 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => openGradeModal(sub)}
                          className={`px-3.5 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                            graded
                              ? 'text-slate-700 bg-slate-100 hover:bg-slate-200'
                              : 'text-white bg-indigo-600 hover:bg-indigo-700'
                          }`}
                        >
                          {graded ? 'Ubah Nilai' : 'Periksa & Nilai'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Grading Modal */}
      <Modal
        open={Boolean(activeSubmission)}
        onClose={() => setActiveSubmission(null)}
        title="Pemeriksaan Jawaban Mahasiswa"
        subtitle={
          activeStudent && activeAssignment
            ? `${activeStudent.name} (${activeStudent.nim || '-'}) · ${activeAssignment.title}`
            : undefined
        }
        size="lg"
      >
        {activeSubmission && (
          <form onSubmit={handleSaveGrade} className="space-y-5">
            <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-4 space-y-3">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span className="font-medium text-slate-700">Jawaban Teks Mahasiswa</span>
                <span className="tabular-nums">
                  Dikumpulkan {formatDateTimeID(activeSubmission.submittedAt)}
                </span>
              </div>
              <p className="text-sm text-slate-800 whitespace-pre-wrap leading-relaxed">
                {activeSubmission.textAnswer || '(Tidak ada jawaban teks tambahan)'}
              </p>

              {activeSubmission.fileName && (
                <div className="pt-3 border-t border-slate-200 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <FileText className="w-4 h-4 text-indigo-600 shrink-0" />
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-slate-900 truncate">
                        {activeSubmission.fileName}
                      </p>
                      <p className="text-[11px] font-mono text-slate-500">
                        {activeSubmission.fileSize || 'Lampiran'}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      downloadSimulatedMaterial(
                        activeSubmission.fileName!,
                        `${activeAssignment?.title || 'Tugas'} - ${activeStudent?.name || ''}`,
                        activeSubmission.textAnswer
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-indigo-700 bg-white border border-indigo-200 hover:bg-indigo-50 rounded-lg whitespace-nowrap shrink-0"
                  >
                    <Download className="w-3.5 h-3.5" /> Unduh Lampiran
                  </button>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Nilai Akhir (0 – 100)
                </label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  required
                  value={scoreInput}
                  onChange={(e) => setScoreInput(Number(e.target.value))}
                  className="w-full px-3.5 py-2 text-base font-mono font-semibold border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600/20 focus:border-indigo-600"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Catatan & Umpan Balik Dosen
                </label>
                <textarea
                  rows={3}
                  value={feedbackInput}
                  onChange={(e) => setFeedbackInput(e.target.value)}
                  placeholder="Berikan apresiasi atau saran perbaikan konkret untuk mahasiswa..."
                  className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600/20 focus:border-indigo-600"
                />
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setActiveSubmission(null)}
                className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50"
              >
                Batal
              </button>
              <button
                type="submit"
                className="px-5 py-2 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg"
              >
                Simpan Nilai
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
