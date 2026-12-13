import { Award, CheckCircle2, Clock } from 'lucide-react';
import { useLMS } from '../../context/LMSContext';
import {
  calculateStudentClassMetrics,
  formatDateID,
  getLetterGrade,
} from '../../utils/lmsHelpers';

export function MahasiswaGradesPage() {
  const { state, currentUser } = useLMS();
  if (!currentUser) return null;

  const enrolledClasses = state.classes.filter((c) => c.studentIds.includes(currentUser.id));

  const allClassGrades = enrolledClasses.map((cls) => ({
    cls,
    course: state.courses.find((c) => c.id === cls.courseId),
    dosen: state.users.find((u) => u.id === cls.dosenId),
    metrics: calculateStudentClassMetrics(state, cls.id, currentUser.id),
  }));

  const validOverall = allClassGrades
    .map((x) => x.metrics.overallAvg)
    .filter((v): v is number => v !== null);
  const cumulativeAvg =
    validOverall.length > 0
      ? Math.round((validOverall.reduce((s, v) => s + v, 0) / validOverall.length) * 10) / 10
      : null;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-900">
            Transkrip & Rekap Nilai
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Rincian nilai tugas, skor kuis otomatis, catatan umpan balik dosen, dan nilai rata-rata per kelas.
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl px-5 py-3 flex items-center gap-4">
          <Award className="w-5 h-5 text-indigo-600 shrink-0" />
          <div>
            <p className="text-xs text-slate-500">Rata-Rata Kumulatif</p>
            <p className="font-mono text-lg font-bold text-slate-900 tabular-nums">
              {cumulativeAvg !== null ? `${cumulativeAvg} (${getLetterGrade(cumulativeAvg)})` : '-'}
            </p>
          </div>
        </div>
      </div>

      {allClassGrades.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-500">
          Belum ada kelas yang diikuti untuk menampilkan transkrip nilai.
        </div>
      ) : (
        <div className="space-y-6">
          {allClassGrades.map(({ cls, course, dosen, metrics }) => {
            const assignments = state.assignments.filter((a) => a.classId === cls.id);
            const quizzes = state.quizzes.filter((q) => q.classId === cls.id);

            return (
              <section
                key={cls.id}
                className="bg-white border border-slate-200 rounded-xl overflow-hidden"
              >
                <div className="px-6 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <p className="text-xs text-slate-500">
                      <span className="font-mono font-semibold text-indigo-700">{course?.code}</span> ·{' '}
                      {dosen?.name || 'Dosen'} · {cls.semester}
                    </p>
                    <h3 className="mt-0.5 font-display text-base font-semibold text-slate-900">
                      {cls.name}
                    </h3>
                  </div>

                  <div className="flex items-center gap-5 text-xs tabular-nums">
                    <div>
                      <span className="text-slate-500 block">Rata-rata Tugas</span>
                      <span className="font-mono font-semibold text-slate-900">
                        {metrics.gradedAssignmentAvg ?? '-'}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500 block">Rata-rata Kuis</span>
                      <span className="font-mono font-semibold text-slate-900">
                        {metrics.quizAvg ?? '-'}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500 block">Nilai Akhir</span>
                      <span className="font-mono text-base font-bold text-indigo-700">
                        {metrics.overallAvg !== null
                          ? `${metrics.overallAvg} (${getLetterGrade(metrics.overallAvg)})`
                          : '-'}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-slate-100 bg-slate-50/70 text-xs font-medium text-slate-500">
                        <th className="py-2.5 px-6">Komponen Evaluasi</th>
                        <th className="py-2.5 px-4">Jenis</th>
                        <th className="py-2.5 px-4">Status</th>
                        <th className="py-2.5 px-4">Catatan / Feedback Dosen</th>
                        <th className="py-2.5 px-6 text-right">Nilai</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {assignments.map((asg) => {
                        const sub = state.submissions.find(
                          (s) => s.assignmentId === asg.id && s.studentId === currentUser.id
                        );
                        const graded = sub && typeof sub.score === 'number';
                        return (
                          <tr key={asg.id}>
                            <td className="py-3 px-6">
                              <p className="font-medium text-slate-800">{asg.title}</p>
                              <p className="text-xs text-slate-400">
                                Bobot {asg.weight}% · Tenggat {formatDateID(asg.dueDate)}
                              </p>
                            </td>
                            <td className="py-3 px-4 text-xs text-slate-600">Tugas</td>
                            <td className="py-3 px-4 whitespace-nowrap">
                              {graded ? (
                                <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                                  <CheckCircle2 className="w-3.5 h-3.5" /> Dinilai
                                </span>
                              ) : sub ? (
                                <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-700">
                                  <Clock className="w-3.5 h-3.5" /> Menunggu Nilai
                                </span>
                              ) : (
                                <span className="text-xs text-slate-400">Belum Dikumpul</span>
                              )}
                            </td>
                            <td className="py-3 px-4 text-xs text-slate-600 max-w-md">
                              {sub?.feedback || '-'}
                            </td>
                            <td className="py-3 px-6 text-right font-mono font-semibold tabular-nums text-slate-900">
                              {graded ? sub.score : '-'}
                            </td>
                          </tr>
                        );
                      })}

                      {quizzes.map((qz) => {
                        const attempts = state.quizAttempts
                          .filter((a) => a.quizId === qz.id && a.studentId === currentUser.id)
                          .sort((a, b) => b.score - a.score);
                        const best = attempts[0];
                        return (
                          <tr key={qz.id}>
                            <td className="py-3 px-6">
                              <p className="font-medium text-slate-800">{qz.title}</p>
                              <p className="text-xs text-slate-400">
                                {qz.questions.length} soal · Auto-grading
                              </p>
                            </td>
                            <td className="py-3 px-4 text-xs text-slate-600">Kuis</td>
                            <td className="py-3 px-4 whitespace-nowrap">
                              {best ? (
                                <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                                  <CheckCircle2 className="w-3.5 h-3.5" /> Selesai ({best.correctCount}/
                                  {best.totalQuestions})
                                </span>
                              ) : (
                                <span className="text-xs text-slate-400">Belum Dikerjakan</span>
                              )}
                            </td>
                            <td className="py-3 px-4 text-xs text-slate-600">
                              {best
                                ? `Skor terbaik dari ${attempts.length} percobaan`
                                : 'Belum ada percobaan'}
                            </td>
                            <td className="py-3 px-6 text-right font-mono font-semibold tabular-nums text-slate-900">
                              {best ? best.score : '-'}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
