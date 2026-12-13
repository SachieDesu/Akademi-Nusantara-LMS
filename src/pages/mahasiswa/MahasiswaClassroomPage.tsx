import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  ClipboardList,
  Clock,
  Download,
  FileText,
  HelpCircle,
  PlayCircle,
  Send,
  Upload,
} from 'lucide-react';
import { useLMS } from '../../context/LMSContext';
import { Assignment, Quiz } from '../../types/lms';
import {
  downloadSimulatedMaterial,
  formatDateID,
  formatDateTimeID,
  formatFileSize,
  getYouTubeEmbedUrl,
} from '../../utils/lmsHelpers';

interface MahasiswaClassroomPageProps {
  classId: string;
  initialTab?: 'materi' | 'tugas' | 'kuis';
  onBack: () => void;
}

const LETTERS = ['A', 'B', 'C', 'D'] as const;

export function MahasiswaClassroomPage({
  classId,
  initialTab = 'materi',
  onBack,
}: MahasiswaClassroomPageProps) {
  const {
    state,
    currentUser,
    toggleMaterialComplete,
    submitAssignment,
    submitQuizAttempt,
    addToast,
  } = useLMS();

  const [activeTab, setActiveTab] = useState<'materi' | 'tugas' | 'kuis'>(initialTab);
  const [selectedMaterialId, setSelectedMaterialId] = useState<string | null>(null);

  // Assignment submission state
  const [submittingAsg, setSubmittingAsg] = useState<Assignment | null>(null);
  const [answerText, setAnswerText] = useState('');
  const [uploadFileName, setUploadFileName] = useState('');
  const [uploadFileSize, setUploadFileSize] = useState('');

  // Interactive Quiz runner state
  const [activeQuiz, setActiveQuiz] = useState<Quiz | null>(null);
  const [quizAnswers, setQuizAnswers] = useState<number[]>([]);
  const [currentQIdx, setCurrentQIdx] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [quizStartedAt, setQuizStartedAt] = useState<number>(0);
  const [quizResult, setQuizResult] = useState<{
    quiz: Quiz;
    answers: number[];
    score: number;
    correctCount: number;
    totalQuestions: number;
  } | null>(null);

  const cls = state.classes.find((c) => c.id === classId);
  const classMaterials = state.materials
    .filter((m) => m.classId === classId)
    .sort((a, b) => a.order - b.order);
  const classAssignments = state.assignments.filter((a) => a.classId === classId);
  const classQuizzes = state.quizzes.filter((q) => q.classId === classId);

  const currentMaterial =
    classMaterials.find((m) => m.id === selectedMaterialId) || classMaterials[0] || null;

  // Countdown timer for active quiz
  useEffect(() => {
    if (!activeQuiz || quizResult) return;
    if (secondsLeft <= 0) {
      const durationSeconds = Math.max(1, Math.round((Date.now() - quizStartedAt) / 1000));
      const res = submitQuizAttempt({
        quizId: activeQuiz.id,
        classId,
        answers: quizAnswers,
        durationSeconds,
      });
      setQuizResult({
        quiz: activeQuiz,
        answers: quizAnswers,
        ...res,
      });
      setActiveQuiz(null);
      return;
    }
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => prev - 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [activeQuiz, quizResult, secondsLeft, quizAnswers, quizStartedAt, classId, submitQuizAttempt]);

  if (!cls || !currentUser) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-8 text-center">
        <p className="text-sm text-slate-600">Kelas tidak ditemukan.</p>
        <button
          type="button"
          onClick={onBack}
          className="mt-4 px-4 py-2 text-sm font-medium text-indigo-700 bg-indigo-50 rounded-lg"
        >
          Kembali
        </button>
      </div>
    );
  }

  const course = state.courses.find((c) => c.id === cls.courseId);
  const dosen = state.users.find((u) => u.id === cls.dosenId);

  const completedMatIds = new Set(
    state.materialProgress
      .filter((p) => p.classId === cls.id && p.studentId === currentUser.id)
      .map((p) => p.materialId)
  );

  const openAssignmentForm = (asg: Assignment) => {
    const existing = state.submissions.find(
      (s) => s.assignmentId === asg.id && s.studentId === currentUser.id
    );
    setSubmittingAsg(asg);
    setAnswerText(existing?.textAnswer || '');
    setUploadFileName(existing?.fileName || '');
    setUploadFileSize(existing?.fileSize || '');
  };

  const handleAssignmentFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadFileName(file.name);
    setUploadFileSize(formatFileSize(file.size));
  };

  const handleSubmitAssignment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!submittingAsg) return;
    if (!answerText.trim() && !uploadFileName) {
      addToast('Tuliskan jawaban teks atau unggah berkas lampiran terlebih dahulu.', 'error');
      return;
    }
    submitAssignment({
      assignmentId: submittingAsg.id,
      classId: cls.id,
      textAnswer: answerText.trim(),
      fileName: uploadFileName || undefined,
      fileSize: uploadFileSize || undefined,
    });
    setSubmittingAsg(null);
  };

  const startQuiz = (quiz: Quiz) => {
    setQuizResult(null);
    setActiveQuiz(quiz);
    setQuizAnswers(new Array(quiz.questions.length).fill(-1));
    setCurrentQIdx(0);
    setSecondsLeft(quiz.timeLimitMinutes * 60);
    setQuizStartedAt(Date.now());
  };

  const handleFinishQuiz = () => {
    if (!activeQuiz) return;
    const durationSeconds = Math.max(1, Math.round((Date.now() - quizStartedAt) / 1000));
    const res = submitQuizAttempt({
      quizId: activeQuiz.id,
      classId: cls.id,
      answers: quizAnswers,
      durationSeconds,
    });
    setQuizResult({
      quiz: activeQuiz,
      answers: quizAnswers,
      ...res,
    });
    setActiveQuiz(null);
  };

  const formatTimer = (sec: number) => {
    const m = Math.floor(Math.max(0, sec) / 60);
    const s = Math.max(0, sec) % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const currentEmbed = getYouTubeEmbedUrl(currentMaterial?.videoUrl);

  return (
    <div className="space-y-6">
      {/* Class Header */}
      <div className="bg-white border border-slate-200 rounded-xl p-6">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-900 mb-3"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Kembali ke Kelas Saya</span>
        </button>

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <p className="text-xs text-slate-500">
              <span className="font-mono font-semibold text-indigo-700">{cls.code}</span> ·{' '}
              {course?.code} · Dosen: {dosen?.name || '-'}
            </p>
            <h2 className="mt-1 font-display text-2xl font-bold text-slate-900">{cls.name}</h2>
            <p className="mt-1 text-xs text-slate-500">{cls.schedule}</p>
          </div>

          <div className="text-left lg:text-right">
            <p className="text-xs text-slate-500">Progress Modul Selesai</p>
            <p className="font-mono text-xl font-semibold text-indigo-700 tabular-nums">
              {completedMatIds.size}/{classMaterials.length} modul
            </p>
          </div>
        </div>

        {/* Classroom Tabs */}
        <div className="mt-6 pt-4 border-t border-slate-100 flex flex-wrap items-center gap-1.5">
          {[
            { id: 'materi', label: `Materi & Video (${classMaterials.length})`, icon: BookOpen },
            { id: 'tugas', label: `Tugas (${classAssignments.length})`, icon: ClipboardList },
            { id: 'kuis', label: `Kuis (${classQuizzes.length})`, icon: HelpCircle },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                disabled={Boolean(activeQuiz)}
                onClick={() => setActiveTab(tab.id as 'materi' | 'tugas' | 'kuis')}
                className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap disabled:opacity-50 ${
                  active
                    ? 'bg-indigo-50 text-indigo-700'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* TAB 1: MATERI & VIDEO */}
      {activeTab === 'materi' && (
        classMaterials.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-500">
            Dosen belum mengunggah materi pembelajaran untuk kelas ini.
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Module List */}
            <aside className="lg:col-span-4 bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-4 py-3.5 border-b border-slate-200">
                <h3 className="text-sm font-semibold text-slate-900">Daftar Modul</h3>
              </div>
              <div className="divide-y divide-slate-100">
                {classMaterials.map((mat, idx) => {
                  const isSelected = currentMaterial?.id === mat.id;
                  const isDone = completedMatIds.has(mat.id);
                  return (
                    <button
                      key={mat.id}
                      type="button"
                      onClick={() => setSelectedMaterialId(mat.id)}
                      className={`w-full text-left px-4 py-3.5 transition-colors flex items-start gap-3 ${
                        isSelected ? 'bg-indigo-50/80' : 'hover:bg-slate-50'
                      }`}
                    >
                      <span className="mt-0.5 shrink-0">
                        {isDone ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                        ) : (
                          <PlayCircle
                            className={`w-4 h-4 ${isSelected ? 'text-indigo-600' : 'text-slate-400'}`}
                          />
                        )}
                      </span>
                      <div className="min-w-0">
                        <p className="text-[11px] font-mono text-slate-400">Modul {idx + 1}</p>
                        <p
                          className={`text-sm font-medium leading-snug ${
                            isSelected ? 'text-indigo-900' : 'text-slate-800'
                          }`}
                        >
                          {mat.title}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </aside>

            {/* Module Viewer */}
            {currentMaterial && (
              <section className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div>
                    <p className="text-xs text-slate-500">
                      Diterbitkan {formatDateID(currentMaterial.createdAt)}
                      {completedMatIds.has(currentMaterial.id) ? ' · Selesai dipelajari' : ''}
                    </p>
                    <h3 className="mt-1 font-display text-xl font-bold text-slate-900">
                      {currentMaterial.title}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleMaterialComplete(currentMaterial.id, cls.id)}
                    className={`inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                      completedMatIds.has(currentMaterial.id)
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100'
                        : 'bg-indigo-600 text-white hover:bg-indigo-700'
                    }`}
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>
                      {completedMatIds.has(currentMaterial.id)
                        ? 'Selesai Dipelajari'
                        : 'Tandai Selesai'}
                    </span>
                  </button>
                </div>

                {currentEmbed ? (
                  <div className="aspect-video rounded-xl overflow-hidden bg-slate-900 border border-slate-200">
                    <iframe
                      src={currentEmbed}
                      title={currentMaterial.title}
                      className="w-full h-full"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                    />
                  </div>
                ) : (
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-6 text-center text-xs text-slate-500">
                    Modul ini berbentuk bahan bacaan dan berkas lampiran (tanpa tautan video).
                  </div>
                )}

                <div className="prose prose-sm max-w-none">
                  <h4 className="text-sm font-semibold text-slate-900 mb-1.5">Ringkasan Materi</h4>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    {currentMaterial.description}
                  </p>
                </div>

                {currentMaterial.attachment && (
                  <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-start gap-3 min-w-0">
                      <FileText className="w-5 h-5 text-indigo-600 mt-0.5 shrink-0" />
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-900 truncate">
                          {currentMaterial.attachment.name}
                        </p>
                        <p className="text-xs font-mono text-slate-500 mt-0.5">
                          {currentMaterial.attachment.type} · {currentMaterial.attachment.size}
                        </p>
                        {currentMaterial.attachment.summary && (
                          <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">
                            {currentMaterial.attachment.summary}
                          </p>
                        )}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        downloadSimulatedMaterial(
                          currentMaterial.attachment!.name,
                          currentMaterial.title,
                          currentMaterial.attachment!.summary || currentMaterial.description
                        );
                        addToast(`Mengunduh bahan ajar "${currentMaterial.attachment!.name}".`, 'info');
                      }}
                      className="inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold text-indigo-700 bg-white border border-indigo-200 hover:bg-indigo-50 rounded-lg transition-colors whitespace-nowrap shrink-0"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Unduh Materi</span>
                    </button>
                  </div>
                )}
              </section>
            )}
          </div>
        )
      )}

      {/* TAB 2: TUGAS */}
      {activeTab === 'tugas' && (
        <div className="space-y-4">
          {classAssignments.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-500">
              Belum ada tugas pada kelas ini.
            </div>
          ) : (
            classAssignments.map((asg) => {
              const sub = state.submissions.find(
                (s) => s.assignmentId === asg.id && s.studentId === currentUser.id
              );
              const isGraded = sub && typeof sub.score === 'number';
              const isEditingThis = submittingAsg?.id === asg.id;

              return (
                <article
                  key={asg.id}
                  className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
                >
                  <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                    <div className="space-y-1.5 max-w-3xl">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 tabular-nums">
                        <span>Tenggat: {formatDateTimeID(asg.dueDate)}</span>
                        <span aria-hidden="true">·</span>
                        <span>Bobot {asg.weight}%</span>
                        <span aria-hidden="true">·</span>
                        {isGraded ? (
                          <span className="inline-flex items-center gap-1 font-medium text-emerald-700">
                            <CheckCircle2 className="w-3.5 h-3.5" /> Sudah Dinilai ({sub.score}/100)
                          </span>
                        ) : sub ? (
                          <span className="inline-flex items-center gap-1 font-medium text-amber-700">
                            <Clock className="w-3.5 h-3.5" /> Menunggu Dinilai
                          </span>
                        ) : (
                          <span className="font-medium text-red-600">Belum Dikumpul</span>
                        )}
                      </div>
                      <h3 className="font-display text-base font-semibold text-slate-900">
                        {asg.title}
                      </h3>
                      <p className="text-sm text-slate-600 leading-relaxed">{asg.instructions}</p>
                    </div>

                    {!isEditingThis && (
                      <button
                        type="button"
                        onClick={() => openAssignmentForm(asg)}
                        className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                          sub
                            ? 'text-slate-700 bg-slate-100 hover:bg-slate-200'
                            : 'text-white bg-indigo-600 hover:bg-indigo-700'
                        }`}
                      >
                        {sub ? 'Perbarui Pengumpulan' : 'Kumpulkan Tugas'}
                      </button>
                    )}
                  </div>

                  {/* Existing submission & feedback view */}
                  {sub && !isEditingThis && (
                    <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-4 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                        <span className="font-medium text-slate-700">Pengumpulan Anda</span>
                        <span className="tabular-nums">
                          Dikirim {formatDateTimeID(sub.submittedAt)}
                        </span>
                      </div>
                      <p className="text-sm text-slate-700 whitespace-pre-wrap">{sub.textAnswer}</p>
                      {sub.fileName && (
                        <p className="text-xs text-slate-600 inline-flex items-center gap-1.5 font-mono">
                          <FileText className="w-3.5 h-3.5 text-indigo-600" />
                          {sub.fileName} ({sub.fileSize || 'Berkas'})
                        </p>
                      )}

                      {isGraded && (
                        <div className="pt-3 border-t border-slate-200 flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                          <div>
                            <p className="text-xs font-semibold text-emerald-700">
                              Catatan Umpan Balik Dosen
                            </p>
                            <p className="mt-1 text-sm text-slate-700">
                              {sub.feedback || 'Tugas telah dinilai oleh dosen pengampu.'}
                            </p>
                          </div>
                          <div className="shrink-0 sm:text-right">
                            <p className="text-xs text-slate-500">Nilai Akhir</p>
                            <p className="font-mono text-2xl font-bold text-indigo-700 tabular-nums">
                              {sub.score}/100
                            </p>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Submission form */}
                  {isEditingThis && (
                    <form
                      onSubmit={handleSubmitAssignment}
                      className="rounded-xl border border-indigo-200 bg-indigo-50/30 p-5 space-y-4"
                    >
                      <div>
                        <label className="block text-sm font-medium text-slate-800 mb-1.5">
                          Jawaban / Penjelasan Tugas
                        </label>
                        <textarea
                          rows={4}
                          value={answerText}
                          onChange={(e) => setAnswerText(e.target.value)}
                          placeholder="Tuliskan ringkasan pengerjaan, tautan repositori, atau jawaban tugas Anda..."
                          className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600/20 focus:border-indigo-600"
                        />
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex flex-wrap items-center gap-3">
                          <label className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg cursor-pointer">
                            <Upload className="w-3.5 h-3.5 text-indigo-600" />
                            <span>Unggah Berkas (PDF/ZIP/DOCX)</span>
                            <input
                              type="file"
                              onChange={handleAssignmentFile}
                              className="hidden"
                            />
                          </label>
                          {uploadFileName ? (
                            <span className="text-xs font-mono text-indigo-700">
                              {uploadFileName} ({uploadFileSize})
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                setUploadFileName(
                                  `${currentUser.name.replace(/\s+/g, '')}-LaporanTugas.pdf`
                                );
                                setUploadFileSize('1.3 MB');
                              }}
                              className="text-xs font-medium text-indigo-700 hover:underline"
                            >
                              + Lampirkan file simulasi PDF
                            </button>
                          )}
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setSubmittingAsg(null)}
                            className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50"
                          >
                            Batal
                          </button>
                          <button
                            type="submit"
                            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg"
                          >
                            <Send className="w-3.5 h-3.5" />
                            <span>Kirim Tugas</span>
                          </button>
                        </div>
                      </div>
                    </form>
                  )}
                </article>
              );
            })
          )}
        </div>
      )}

      {/* TAB 3: KUIS INTERAKTIF */}
      {activeTab === 'kuis' && (
        <div className="space-y-4">
          {/* Active Quiz Runner */}
          {activeQuiz ? (
            <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
                <div>
                  <p className="text-xs text-slate-500">
                    Pengerjaan Kuis · Soal {currentQIdx + 1} dari {activeQuiz.questions.length}
                  </p>
                  <h3 className="font-display text-lg font-bold text-slate-900">
                    {activeQuiz.title}
                  </h3>
                </div>
                <div className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-900 text-white font-mono text-sm font-semibold tabular-nums self-start">
                  <Clock className="w-4 h-4 text-indigo-300" />
                  <span>{formatTimer(secondsLeft)}</span>
                </div>
              </div>

              {/* Question Number Navigator */}
              <div className="flex flex-wrap items-center gap-2">
                {activeQuiz.questions.map((q, idx) => {
                  const answered = quizAnswers[idx] !== -1;
                  const isCurrent = idx === currentQIdx;
                  return (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => setCurrentQIdx(idx)}
                      className={`w-9 h-9 rounded-lg font-mono text-xs font-semibold tabular-nums transition-colors ${
                        isCurrent
                          ? 'bg-indigo-600 text-white'
                          : answered
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {idx + 1}
                    </button>
                  );
                })}
              </div>

              {/* Current Question */}
              {(() => {
                const q = activeQuiz.questions[currentQIdx];
                return (
                  <div className="space-y-4">
                    <p className="text-base font-medium text-slate-900 leading-relaxed">
                      {currentQIdx + 1}. {q.text}
                    </p>
                    <div className="space-y-2.5">
                      {q.options.map((opt, optIdx) => {
                        const chosen = quizAnswers[currentQIdx] === optIdx;
                        return (
                          <button
                            key={optIdx}
                            type="button"
                            onClick={() =>
                              setQuizAnswers((prev) =>
                                prev.map((v, i) => (i === currentQIdx ? optIdx : v))
                              )
                            }
                            className={`w-full text-left px-4 py-3.5 rounded-xl border text-sm transition-colors flex items-start gap-3 ${
                              chosen
                                ? 'border-indigo-600 bg-indigo-50/70 text-indigo-950 font-medium'
                                : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-700'
                            }`}
                          >
                            <span
                              className={`font-mono text-xs font-semibold w-6 h-6 rounded-md flex items-center justify-center shrink-0 ${
                                chosen ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-600'
                              }`}
                            >
                              {LETTERS[optIdx]}
                            </span>
                            <span className="leading-relaxed">{opt}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })()}

              {/* Controls */}
              <div className="pt-4 border-t border-slate-200 flex items-center justify-between gap-3">
                <button
                  type="button"
                  disabled={currentQIdx === 0}
                  onClick={() => setCurrentQIdx((p) => Math.max(0, p - 1))}
                  className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-40"
                >
                  Soal Sebelumnya
                </button>

                <div className="flex items-center gap-2.5">
                  {currentQIdx < activeQuiz.questions.length - 1 ? (
                    <button
                      type="button"
                      onClick={() =>
                        setCurrentQIdx((p) => Math.min(activeQuiz.questions.length - 1, p + 1))
                      }
                      className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg"
                    >
                      Soal Berikutnya
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={handleFinishQuiz}
                      className="px-5 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg"
                    >
                      Selesai & Nilai Otomatis
                    </button>
                  )}
                </div>
              </div>
            </section>
          ) : quizResult ? (
            /* Auto-Grading Result Screen */
            <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-200">
                <div>
                  <p className="text-xs font-medium text-emerald-700">
                    Hasil Penilaian Otomatis (Auto-Grading)
                  </p>
                  <h3 className="mt-1 font-display text-xl font-bold text-slate-900">
                    {quizResult.quiz.title}
                  </h3>
                  <p className="mt-1 text-sm text-slate-600 tabular-nums">
                    Jawaban benar: {quizResult.correctCount} dari {quizResult.totalQuestions} soal
                  </p>
                </div>
                <div className="sm:text-right">
                  <p className="text-xs text-slate-500">Skor Akhir</p>
                  <p className="font-mono text-4xl font-bold text-indigo-700 tabular-nums">
                    {quizResult.score}/100
                  </p>
                </div>
              </div>

              <div className="space-y-3">
                {quizResult.quiz.questions.map((q, idx) => {
                  const chosen = quizResult.answers[idx];
                  const correct = chosen === q.correctIndex;
                  return (
                    <div
                      key={q.id}
                      className="rounded-lg border border-slate-200 p-4 space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-mono text-slate-500">Soal {idx + 1}</span>
                        <span
                          className={`font-medium ${correct ? 'text-emerald-700' : 'text-red-600'}`}
                        >
                          {correct ? 'Benar' : 'Belum Tepat'}
                        </span>
                      </div>
                      <p className="text-sm font-medium text-slate-900">{q.text}</p>
                      <p className="text-xs text-slate-600">
                        Jawaban Anda:{' '}
                        <span className="font-medium text-slate-900">
                          {chosen >= 0 ? `${LETTERS[chosen]}. ${q.options[chosen]}` : 'Tidak dijawab'}
                        </span>
                      </p>
                      {!correct && (
                        <p className="text-xs text-emerald-700">
                          Kunci Jawaban: {LETTERS[q.correctIndex]}. {q.options[q.correctIndex]}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setQuizResult(null)}
                  className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg"
                >
                  Kembali ke Daftar Kuis
                </button>
              </div>
            </section>
          ) : classQuizzes.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-500">
              Belum ada kuis yang diterbitkan untuk kelas ini.
            </div>
          ) : (
            /* Quiz List */
            classQuizzes.map((quiz) => {
              const attempts = state.quizAttempts
                .filter((a) => a.quizId === quiz.id && a.studentId === currentUser.id)
                .sort((a, b) => b.score - a.score);
              const bestAttempt = attempts[0];

              return (
                <article
                  key={quiz.id}
                  className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                >
                  <div className="space-y-1.5 max-w-3xl">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 tabular-nums">
                      <span>{quiz.questions.length} soal pilihan ganda</span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" /> {quiz.timeLimitMinutes} menit
                      </span>
                      {bestAttempt && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                            <CheckCircle2 className="w-3.5 h-3.5" /> Skor Terbaik: {bestAttempt.score}/100
                          </span>
                        </>
                      )}
                    </div>
                    <h3 className="font-display text-base font-semibold text-slate-900">
                      {quiz.title}
                    </h3>
                    <p className="text-sm text-slate-600">{quiz.description}</p>
                  </div>

                  <button
                    type="button"
                    onClick={() => startQuiz(quiz)}
                    className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                      bestAttempt
                        ? 'text-indigo-700 bg-indigo-50 hover:bg-indigo-100'
                        : 'text-white bg-indigo-600 hover:bg-indigo-700'
                    }`}
                  >
                    {bestAttempt ? 'Kerjakan Ulang' : 'Mulai Kuis'}
                  </button>
                </article>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
