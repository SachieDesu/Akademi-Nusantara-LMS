import React, { useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  ClipboardList,
  Clock,
  Copy,
  Edit3,
  FileText,
  HelpCircle,
  PlayCircle,
  Plus,
  Trash2,
  Upload,
  Users,
} from 'lucide-react';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { Modal } from '../../components/ui/Modal';
import { useLMS } from '../../context/LMSContext';
import { Assignment, Material, MaterialAttachment, Quiz, QuizQuestion } from '../../types/lms';
import {
  calculateStudentClassMetrics,
  formatDateID,
  formatDateTimeID,
  formatFileSize,
  generateId,
  getYouTubeEmbedUrl,
} from '../../utils/lmsHelpers';

interface DosenClassDetailPageProps {
  classId: string;
  onBack: () => void;
  onGoToGrading: (classId: string) => void;
}

type DetailTab = 'materi' | 'tugas' | 'kuis' | 'mahasiswa';

const OPTION_LETTERS = ['A', 'B', 'C', 'D'] as const;

export function DosenClassDetailPage({
  classId,
  onBack,
  onGoToGrading,
}: DosenClassDetailPageProps) {
  const {
    state,
    addToast,
    createMaterial,
    updateMaterial,
    deleteMaterial,
    createAssignment,
    updateAssignment,
    deleteAssignment,
    createQuiz,
    updateQuiz,
    deleteQuiz,
  } = useLMS();

  const [activeTab, setActiveTab] = useState<DetailTab>('materi');

  // Material modal state
  const [matModalOpen, setMatModalOpen] = useState(false);
  const [editingMat, setEditingMat] = useState<Material | null>(null);
  const [matTitle, setMatTitle] = useState('');
  const [matDesc, setMatDesc] = useState('');
  const [matVideoUrl, setMatVideoUrl] = useState('');
  const [matAttachment, setMatAttachment] = useState<MaterialAttachment | undefined>(undefined);
  const [matSummary, setMatSummary] = useState('');

  // Assignment modal state
  const [asgModalOpen, setAsgModalOpen] = useState(false);
  const [editingAsg, setEditingAsg] = useState<Assignment | null>(null);
  const [asgTitle, setAsgTitle] = useState('');
  const [asgInstructions, setAsgInstructions] = useState('');
  const [asgDueDate, setAsgDueDate] = useState('');
  const [asgWeight, setAsgWeight] = useState(25);

  // Quiz modal state
  const [quizModalOpen, setQuizModalOpen] = useState(false);
  const [editingQuiz, setEditingQuiz] = useState<Quiz | null>(null);
  const [quizTitle, setQuizTitle] = useState('');
  const [quizDesc, setQuizDesc] = useState('');
  const [quizLimit, setQuizLimit] = useState(10);
  const [quizQuestions, setQuizQuestions] = useState<QuizQuestion[]>([]);
  const [viewingQuizResults, setViewingQuizResults] = useState<Quiz | null>(null);

  // Confirm delete state
  const [confirmDelete, setConfirmDelete] = useState<{
    type: 'materi' | 'tugas' | 'kuis';
    id: string;
    name: string;
  } | null>(null);

  const cls = state.classes.find((c) => c.id === classId);
  if (!cls) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-8 text-center">
        <p className="text-sm text-slate-600">Kelas tidak ditemukan.</p>
        <button
          type="button"
          onClick={onBack}
          className="mt-4 px-4 py-2 text-sm font-medium text-indigo-700 bg-indigo-50 rounded-lg"
        >
          Kembali ke Daftar Kelas
        </button>
      </div>
    );
  }

  const course = state.courses.find((c) => c.id === cls.courseId);
  const classMaterials = state.materials
    .filter((m) => m.classId === cls.id)
    .sort((a, b) => a.order - b.order);
  const classAssignments = state.assignments.filter((a) => a.classId === cls.id);
  const classQuizzes = state.quizzes.filter((q) => q.classId === cls.id);
  const enrolledStudents = state.users.filter((u) => cls.studentIds.includes(u.id));

  // --- Material Handlers ---
  const openCreateMaterial = () => {
    setEditingMat(null);
    setMatTitle('');
    setMatDesc('');
    setMatVideoUrl('');
    setMatAttachment(undefined);
    setMatSummary('');
    setMatModalOpen(true);
  };

  const openEditMaterial = (mat: Material) => {
    setEditingMat(mat);
    setMatTitle(mat.title);
    setMatDesc(mat.description);
    setMatVideoUrl(mat.videoUrl || '');
    setMatAttachment(mat.attachment);
    setMatSummary(mat.attachment?.summary || '');
    setMatModalOpen(true);
  };

  const handleMaterialFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const ext = file.name.split('.').pop()?.toUpperCase();
    const type: MaterialAttachment['type'] =
      ext === 'PPTX' || ext === 'PPT'
        ? 'PPTX'
        : ext === 'DOCX' || ext === 'DOC'
          ? 'DOCX'
          : ext === 'ZIP'
            ? 'ZIP'
            : 'PDF';
    setMatAttachment({
      name: file.name,
      size: formatFileSize(file.size),
      type,
      summary: matSummary || `Berkas lampiran ${file.name}`,
    });
  };

  const handleSaveMaterial = (e: React.FormEvent) => {
    e.preventDefault();
    if (!matTitle.trim()) return;
    const attachmentPayload = matAttachment
      ? { ...matAttachment, summary: matSummary.trim() || matAttachment.summary }
      : undefined;

    if (editingMat) {
      updateMaterial(editingMat.id, {
        title: matTitle.trim(),
        description: matDesc.trim(),
        videoUrl: matVideoUrl.trim() || undefined,
        attachment: attachmentPayload,
      });
    } else {
      createMaterial({
        classId: cls.id,
        title: matTitle.trim(),
        description: matDesc.trim(),
        videoUrl: matVideoUrl.trim() || undefined,
        attachment: attachmentPayload,
      });
    }
    setMatModalOpen(false);
  };

  // --- Assignment Handlers ---
  const openCreateAssignment = () => {
    const nextWeek = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);
    setEditingAsg(null);
    setAsgTitle('');
    setAsgInstructions('');
    setAsgDueDate(nextWeek);
    setAsgWeight(25);
    setAsgModalOpen(true);
  };

  const openEditAssignment = (asg: Assignment) => {
    setEditingAsg(asg);
    setAsgTitle(asg.title);
    setAsgInstructions(asg.instructions);
    setAsgDueDate(asg.dueDate.slice(0, 10));
    setAsgWeight(asg.weight);
    setAsgModalOpen(true);
  };

  const handleSaveAssignment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!asgTitle.trim() || !asgDueDate) return;
    const dueIso = new Date(`${asgDueDate}T23:59:00`).toISOString();
    if (editingAsg) {
      updateAssignment(editingAsg.id, {
        title: asgTitle.trim(),
        instructions: asgInstructions.trim(),
        dueDate: dueIso,
        weight: Number(asgWeight) || 20,
      });
    } else {
      createAssignment({
        classId: cls.id,
        title: asgTitle.trim(),
        instructions: asgInstructions.trim(),
        dueDate: dueIso,
        weight: Number(asgWeight) || 20,
        maxScore: 100,
      });
    }
    setAsgModalOpen(false);
  };

  // --- Quiz Handlers ---
  const makeEmptyQuestion = (): QuizQuestion => ({
    id: generateId('qq'),
    text: '',
    options: ['', '', '', ''],
    correctIndex: 0,
  });

  const openCreateQuiz = () => {
    setEditingQuiz(null);
    setQuizTitle('');
    setQuizDesc('');
    setQuizLimit(10);
    setQuizQuestions([makeEmptyQuestion(), makeEmptyQuestion()]);
    setQuizModalOpen(true);
  };

  const openEditQuiz = (quiz: Quiz) => {
    setEditingQuiz(quiz);
    setQuizTitle(quiz.title);
    setQuizDesc(quiz.description);
    setQuizLimit(quiz.timeLimitMinutes);
    setQuizQuestions(quiz.questions.map((q) => ({ ...q, options: [...q.options] as [string, string, string, string] })));
    setQuizModalOpen(true);
  };

  const updateQuestionField = (idx: number, text: string) => {
    setQuizQuestions((prev) => prev.map((q, i) => (i === idx ? { ...q, text } : q)));
  };

  const updateQuestionOption = (qIdx: number, optIdx: number, val: string) => {
    setQuizQuestions((prev) =>
      prev.map((q, i) => {
        if (i !== qIdx) return q;
        const nextOpts = [...q.options] as [string, string, string, string];
        nextOpts[optIdx] = val;
        return { ...q, options: nextOpts };
      })
    );
  };

  const updateQuestionCorrect = (qIdx: number, correctIndex: number) => {
    setQuizQuestions((prev) => prev.map((q, i) => (i === qIdx ? { ...q, correctIndex } : q)));
  };

  const handleSaveQuiz = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quizTitle.trim()) return;
    const validQuestions = quizQuestions.filter(
      (q) => q.text.trim() && q.options.every((o) => o.trim())
    );
    if (validQuestions.length === 0) {
      addToast('Tambahkan minimal 1 soal lengkap beserta 4 opsi jawaban A-D.', 'error');
      return;
    }

    if (editingQuiz) {
      updateQuiz(editingQuiz.id, {
        title: quizTitle.trim(),
        description: quizDesc.trim(),
        timeLimitMinutes: Number(quizLimit) || 10,
        questions: validQuestions,
      });
    } else {
      createQuiz({
        classId: cls.id,
        title: quizTitle.trim(),
        description: quizDesc.trim(),
        timeLimitMinutes: Number(quizLimit) || 10,
        questions: validQuestions,
      });
    }
    setQuizModalOpen(false);
  };

  const handleCopyCode = () => {
    navigator.clipboard?.writeText(cls.code).catch(() => {});
    addToast(`Kode kelas ${cls.code} disalin ke papan klip.`, 'info');
  };

  const previewEmbed = getYouTubeEmbedUrl(matVideoUrl);

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-white border border-slate-200 rounded-xl p-6">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-900 mb-3"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Kembali ke Daftar Kelas</span>
        </button>

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span className="font-mono font-semibold text-indigo-700">{course?.code}</span>
              <span aria-hidden="true">·</span>
              <span>{cls.semester}</span>
              <span aria-hidden="true">·</span>
              <span>{cls.schedule}</span>
            </div>
            <h2 className="mt-1 font-display text-2xl font-bold text-slate-900">{cls.name}</h2>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleCopyCode}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 hover:bg-slate-100 rounded-lg whitespace-nowrap"
            >
              <span>Kode Kelas:</span>
              <span className="font-mono font-semibold text-indigo-700">{cls.code}</span>
              <Copy className="w-3.5 h-3.5 text-slate-400" />
            </button>
            <button
              type="button"
              onClick={() => onGoToGrading(cls.id)}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg whitespace-nowrap"
            >
              <span>Periksa Tugas Kelas</span>
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="mt-6 pt-4 border-t border-slate-100 flex flex-wrap items-center gap-1.5">
          {[
            { id: 'materi', label: `Materi & Video (${classMaterials.length})`, icon: BookOpen },
            { id: 'tugas', label: `Tugas (${classAssignments.length})`, icon: ClipboardList },
            { id: 'kuis', label: `Kuis (${classQuizzes.length})`, icon: HelpCircle },
            { id: 'mahasiswa', label: `Aktivitas Mahasiswa (${enrolledStudents.length})`, icon: Users },
          ].map((t) => {
            const Icon = t.icon;
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id as DetailTab)}
                className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-indigo-50 text-indigo-700'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* TAB 1: MATERI & VIDEO */}
      {activeTab === 'materi' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-4">
            <h3 className="font-display text-lg font-semibold text-slate-900">
              Modul & Bahan Ajar
            </h3>
            <button
              type="button"
              onClick={openCreateMaterial}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>Tambah Materi</span>
            </button>
          </div>

          {classMaterials.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
              <p className="text-sm font-medium text-slate-700">Belum ada materi di kelas ini.</p>
              <p className="mt-1 text-xs text-slate-500">
                Tambahkan modul video pembelajaran dan berkas lampiran agar mahasiswa dapat mulai belajar.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {classMaterials.map((mat, index) => {
                const embedUrl = getYouTubeEmbedUrl(mat.videoUrl);
                const completedByCount = state.materialProgress.filter(
                  (p) => p.materialId === mat.id && cls.studentIds.includes(p.studentId)
                ).length;

                return (
                  <article
                    key={mat.id}
                    className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                      <div>
                        <p className="text-xs text-slate-500 tabular-nums">
                          Modul {index + 1} · Diterbitkan {formatDateID(mat.createdAt)} · Selesai dipelajari oleh{' '}
                          <span className="font-medium text-slate-700">
                            {completedByCount}/{enrolledStudents.length} mahasiswa
                          </span>
                        </p>
                        <h4 className="mt-1 font-display text-base font-semibold text-slate-900">
                          {mat.title}
                        </h4>
                        <p className="mt-1.5 text-sm text-slate-600 leading-relaxed max-w-3xl">
                          {mat.description}
                        </p>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => openEditMaterial(mat)}
                          className="p-2 rounded-lg text-slate-500 hover:text-indigo-600 hover:bg-indigo-50"
                          title="Edit materi"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setConfirmDelete({ type: 'materi', id: mat.id, name: mat.title })
                          }
                          className="p-2 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50"
                          title="Hapus materi"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                      {embedUrl && (
                        <div className="lg:col-span-6 aspect-video rounded-lg overflow-hidden bg-slate-900 border border-slate-200">
                          <iframe
                            src={embedUrl}
                            title={mat.title}
                            className="w-full h-full"
                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                            allowFullScreen
                          />
                        </div>
                      )}

                      {mat.attachment && (
                        <div
                          className={`${
                            embedUrl ? 'lg:col-span-6' : 'lg:col-span-12'
                          } rounded-lg border border-slate-200 bg-slate-50/70 p-4`}
                        >
                          <div className="flex items-start gap-3">
                            <FileText className="w-5 h-5 text-indigo-600 mt-0.5 shrink-0" />
                            <div className="min-w-0">
                              <p className="text-sm font-medium text-slate-900 truncate">
                                {mat.attachment.name}
                              </p>
                              <p className="text-xs text-slate-500 font-mono mt-0.5">
                                {mat.attachment.type} · {mat.attachment.size}
                              </p>
                              {mat.attachment.summary && (
                                <p className="mt-2 text-xs text-slate-600 leading-relaxed">
                                  {mat.attachment.summary}
                                </p>
                              )}
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: TUGAS */}
      {activeTab === 'tugas' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-4">
            <h3 className="font-display text-lg font-semibold text-slate-900">
              Daftar Tugas Kelas
            </h3>
            <button
              type="button"
              onClick={openCreateAssignment}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>Buat Tugas Baru</span>
            </button>
          </div>

          {classAssignments.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
              <p className="text-sm font-medium text-slate-700">Belum ada tugas yang diterbitkan.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {classAssignments.map((asg) => {
                const subs = state.submissions.filter((s) => s.assignmentId === asg.id);
                const gradedCount = subs.filter((s) => typeof s.score === 'number').length;
                return (
                  <article
                    key={asg.id}
                    className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                  >
                    <div className="space-y-1.5 max-w-3xl">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 tabular-nums">
                        <span>Tenggat: {formatDateTimeID(asg.dueDate)}</span>
                        <span aria-hidden="true">·</span>
                        <span>Bobot {asg.weight}%</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-medium text-slate-700">
                          {subs.length}/{enrolledStudents.length} terkumpul ({gradedCount} dinilai)
                        </span>
                      </div>
                      <h4 className="font-display text-base font-semibold text-slate-900">
                        {asg.title}
                      </h4>
                      <p className="text-sm text-slate-600 leading-relaxed">{asg.instructions}</p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => onGoToGrading(cls.id)}
                        className="px-3.5 py-2 text-xs font-medium text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-lg whitespace-nowrap"
                      >
                        Periksa ({subs.length})
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditAssignment(asg)}
                        className="p-2 rounded-lg text-slate-500 hover:text-indigo-600 hover:bg-indigo-50"
                        title="Edit tugas"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setConfirmDelete({ type: 'tugas', id: asg.id, name: asg.title })
                        }
                        className="p-2 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50"
                        title="Hapus tugas"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: KUIS */}
      {activeTab === 'kuis' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-4">
            <h3 className="font-display text-lg font-semibold text-slate-900">
              Kuis Pilihan Ganda (Auto-Grading)
            </h3>
            <button
              type="button"
              onClick={openCreateQuiz}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>Buat Kuis Baru</span>
            </button>
          </div>

          {classQuizzes.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
              <p className="text-sm font-medium text-slate-700">Belum ada kuis di kelas ini.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {classQuizzes.map((quiz) => {
                const attempts = state.quizAttempts.filter((a) => a.quizId === quiz.id);
                const avgScore =
                  attempts.length > 0
                    ? Math.round(
                        attempts.reduce((sum, a) => sum + a.score, 0) / attempts.length
                      )
                    : null;

                return (
                  <article
                    key={quiz.id}
                    className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                  >
                    <div className="space-y-1.5 max-w-3xl">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 tabular-nums">
                        <span>{quiz.questions.length} soal pilihan ganda</span>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5" /> {quiz.timeLimitMinutes} menit
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{attempts.length} percobaan selesai</span>
                        {avgScore !== null && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-medium text-indigo-700">
                              Rata-rata {avgScore}/100
                            </span>
                          </>
                        )}
                      </div>
                      <h4 className="font-display text-base font-semibold text-slate-900">
                        {quiz.title}
                      </h4>
                      <p className="text-sm text-slate-600">{quiz.description}</p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => setViewingQuizResults(quiz)}
                        className="px-3.5 py-2 text-xs font-medium text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-lg whitespace-nowrap"
                      >
                        Lihat Hasil ({attempts.length})
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditQuiz(quiz)}
                        className="p-2 rounded-lg text-slate-500 hover:text-indigo-600 hover:bg-indigo-50"
                        title="Edit kuis"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setConfirmDelete({ type: 'kuis', id: quiz.id, name: quiz.title })
                        }
                        className="p-2 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50"
                        title="Hapus kuis"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 4: AKTIVITAS MAHASISWA */}
      {activeTab === 'mahasiswa' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200">
            <h3 className="font-display text-base font-semibold text-slate-900">
              Progress Belajar Mahasiswa di Kelas Ini
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Terpantau langsung saat mahasiswa menyelesaikan materi, mengumpulkan tugas, atau menyelesaikan kuis.
            </p>
          </div>
          {enrolledStudents.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-500">
              Belum ada mahasiswa bergabung. Bagikan kode kelas <span className="font-mono font-semibold text-indigo-700">{cls.code}</span>.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                    <th className="py-3 px-6">Mahasiswa</th>
                    <th className="py-3 px-4">Progress Materi</th>
                    <th className="py-3 px-4 text-right">Tugas Terkumpul</th>
                    <th className="py-3 px-4 text-right">Rata-rata Tugas</th>
                    <th className="py-3 px-4 text-right">Skor Kuis</th>
                    <th className="py-3 px-6 text-right">Rata-rata Akhir</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {enrolledStudents.map((student) => {
                    const m = calculateStudentClassMetrics(state, cls.id, student.id);
                    return (
                      <tr key={student.id} className="hover:bg-slate-50/60">
                        <td className="py-3.5 px-6">
                          <p className="font-medium text-slate-900">{student.name}</p>
                          <p className="text-xs font-mono text-slate-500">
                            {student.nim || '-'} · {student.department}
                          </p>
                        </td>
                        <td className="py-3.5 px-4 min-w-[180px]">
                          <div className="flex items-center justify-between text-xs text-slate-600 tabular-nums mb-1">
                            <span>
                              {m.completedMaterials}/{m.totalMaterials} modul
                            </span>
                            <span className="font-mono">{m.materialPercent}%</span>
                          </div>
                          <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-indigo-600 rounded-full transition-all"
                              style={{ width: `${m.materialPercent}%` }}
                            />
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-700">
                          {m.submittedAssignments}/{m.totalAssignments}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-700">
                          {m.gradedAssignmentAvg !== null ? m.gradedAssignmentAvg : '-'}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-700">
                          {m.quizAvg !== null ? `${m.quizAvg} (${m.completedQuizzes}/${m.totalQuizzes})` : '-'}
                        </td>
                        <td className="py-3.5 px-6 text-right font-mono font-semibold tabular-nums text-indigo-700">
                          {m.overallAvg !== null ? m.overallAvg : '-'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* MODAL: MATERIAL */}
      <Modal
        open={matModalOpen}
        onClose={() => setMatModalOpen(false)}
        title={editingMat ? 'Edit Materi Pembelajaran' : 'Tambah Materi & Video Baru'}
        subtitle="Materi yang disimpan langsung dapat diakses dan ditandai selesai oleh mahasiswa di kelas ini."
        size="lg"
      >
        <form onSubmit={handleSaveMaterial} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Judul Modul</label>
            <input
              type="text"
              required
              value={matTitle}
              onChange={(e) => setMatTitle(e.target.value)}
              placeholder="Contoh: Modul 4: Pengujian Otomatis & Deployment"
              className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600/20 focus:border-indigo-600"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Deskripsi Pembelajaran</label>
            <textarea
              rows={3}
              required
              value={matDesc}
              onChange={(e) => setMatDesc(e.target.value)}
              placeholder="Jelaskan pokok bahasan dan tujuan belajar dari modul ini..."
              className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600/20 focus:border-indigo-600"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Tautan Video Pembelajaran (YouTube)
            </label>
            <div className="relative">
              <PlayCircle className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="url"
                value={matVideoUrl}
                onChange={(e) => setMatVideoUrl(e.target.value)}
                placeholder="https://www.youtube.com/watch?v=..."
                className="w-full pl-10 pr-4 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600/20 focus:border-indigo-600"
              />
            </div>
            {previewEmbed && (
              <div className="mt-3 aspect-video rounded-lg overflow-hidden border border-slate-200 bg-slate-900">
                <iframe src={previewEmbed} title="Pratinjau video" className="w-full h-full" />
              </div>
            )}
          </div>

          <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-medium text-slate-800">
                Lampiran File Materi (PDF / PPTX / DOCX)
              </span>
              <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-indigo-700 bg-white border border-indigo-200 hover:bg-indigo-50 rounded-lg cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                <span>Pilih Berkas</span>
                <input
                  type="file"
                  accept=".pdf,.ppt,.pptx,.doc,.docx,.zip"
                  onChange={handleMaterialFileChange}
                  className="hidden"
                />
              </label>
            </div>

            {matAttachment ? (
              <div className="flex items-center justify-between gap-3 bg-white border border-slate-200 rounded-lg px-3.5 py-2.5">
                <div className="flex items-center gap-2.5 min-w-0">
                  <FileText className="w-4 h-4 text-indigo-600 shrink-0" />
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-slate-900 truncate">
                      {matAttachment.name}
                    </p>
                    <p className="text-[11px] font-mono text-slate-500">
                      {matAttachment.type} · {matAttachment.size}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setMatAttachment(undefined)}
                  className="text-xs text-red-600 hover:text-red-800 shrink-0"
                >
                  Hapus
                </button>
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                <span>Atau gunakan berkas cepat:</span>
                <button
                  type="button"
                  onClick={() =>
                    setMatAttachment({
                      name: `Modul-${classMaterials.length + 1}-Diktat-Kuliah.pdf`,
                      size: '2.6 MB',
                      type: 'PDF',
                    })
                  }
                  className="text-indigo-700 hover:underline font-medium"
                >
                  + Simulasi PDF (2.6 MB)
                </button>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={() =>
                    setMatAttachment({
                      name: `Slide-Pertemuan-${classMaterials.length + 1}.pptx`,
                      size: '3.9 MB',
                      type: 'PPTX',
                    })
                  }
                  className="text-indigo-700 hover:underline font-medium"
                >
                  + Simulasi PPTX (3.9 MB)
                </button>
              </div>
            )}

            {matAttachment && (
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Ringkasan Isi Berkas (ditampilkan saat mahasiswa mengunduh)
                </label>
                <input
                  type="text"
                  value={matSummary}
                  onChange={(e) => setMatSummary(e.target.value)}
                  placeholder="Contoh: Berisi ringkasan teori, diagram arsitektur, dan latihan praktikum."
                  className="w-full px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-600"
                />
              </div>
            )}
          </div>

          <div className="pt-4 border-t border-slate-100 flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setMatModalOpen(false)}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg"
            >
              {editingMat ? 'Simpan Perubahan' : 'Publikasikan Materi'}
            </button>
          </div>
        </form>
      </Modal>

      {/* MODAL: ASSIGNMENT */}
      <Modal
        open={asgModalOpen}
        onClose={() => setAsgModalOpen(false)}
        title={editingAsg ? 'Edit Tugas' : 'Buat Tugas Baru'}
        subtitle="Tugas yang diterbitkan langsung muncul pada daftar tugas mahasiswa kelas ini."
      >
        <form onSubmit={handleSaveAssignment} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Judul Tugas</label>
            <input
              type="text"
              required
              value={asgTitle}
              onChange={(e) => setAsgTitle(e.target.value)}
              placeholder="Contoh: Tugas 3: Studi Kasus Integrasi API"
              className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600/20 focus:border-indigo-600"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Instruksi Pengerjaan</label>
            <textarea
              rows={4}
              required
              value={asgInstructions}
              onChange={(e) => setAsgInstructions(e.target.value)}
              placeholder="Tuliskan rincian tugas, format jawaban yang diharapkan, dan kriteria penilaian..."
              className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600/20 focus:border-indigo-600"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Tenggat Waktu (Deadline)</label>
              <input
                type="date"
                required
                value={asgDueDate}
                onChange={(e) => setAsgDueDate(e.target.value)}
                className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600/20 focus:border-indigo-600"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Bobot Nilai (%)</label>
              <input
                type="number"
                min={5}
                max={100}
                required
                value={asgWeight}
                onChange={(e) => setAsgWeight(Number(e.target.value))}
                className="w-full px-3.5 py-2 text-sm font-mono border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600/20 focus:border-indigo-600"
              />
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setAsgModalOpen(false)}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg"
            >
              {editingAsg ? 'Simpan Tugas' : 'Terbitkan Tugas'}
            </button>
          </div>
        </form>
      </Modal>

      {/* MODAL: DYNAMIC QUIZ BUILDER */}
      <Modal
        open={quizModalOpen}
        onClose={() => setQuizModalOpen(false)}
        title={editingQuiz ? 'Edit Kuis Pilihan Ganda' : 'Pembuat Kuis Pilihan Ganda'}
        subtitle="Tambahkan soal sebanyak yang diperlukan, pilih kunci jawaban A–D, dan tentukan batas waktu pengerjaan."
        size="xl"
      >
        <form onSubmit={handleSaveQuiz} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-slate-700 mb-1">Judul Kuis</label>
              <input
                type="text"
                required
                value={quizTitle}
                onChange={(e) => setQuizTitle(e.target.value)}
                placeholder="Contoh: Kuis 3: Evaluasi Akhir Modul"
                className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600/20 focus:border-indigo-600"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Batas Waktu (Menit)</label>
              <input
                type="number"
                min={1}
                max={180}
                required
                value={quizLimit}
                onChange={(e) => setQuizLimit(Number(e.target.value))}
                className="w-full px-3.5 py-2 text-sm font-mono border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600/20 focus:border-indigo-600"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Deskripsi Singkat</label>
            <input
              type="text"
              value={quizDesc}
              onChange={(e) => setQuizDesc(e.target.value)}
              placeholder="Cakupan materi yang diujikan pada kuis ini..."
              className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600/20 focus:border-indigo-600"
            />
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-semibold text-slate-900">
                Daftar Pertanyaan ({quizQuestions.length} soal)
              </h4>
              <button
                type="button"
                onClick={() => setQuizQuestions((prev) => [...prev, makeEmptyQuestion()])}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-lg"
              >
                <Plus className="w-3.5 h-3.5" /> Tambah Soal
              </button>
            </div>

            {quizQuestions.map((q, qIdx) => (
              <div
                key={q.id}
                className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-700 font-mono">
                    Soal {qIdx + 1}
                  </span>
                  {quizQuestions.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        setQuizQuestions((prev) => prev.filter((_, i) => i !== qIdx))
                      }
                      className="text-xs text-red-600 hover:text-red-800"
                    >
                      Hapus Soal
                    </button>
                  )}
                </div>

                <textarea
                  rows={2}
                  required
                  value={q.text}
                  onChange={(e) => updateQuestionField(qIdx, e.target.value)}
                  placeholder="Tuliskan pertanyaan kuis di sini..."
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-600"
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {OPTION_LETTERS.map((letter, optIdx) => (
                    <div
                      key={letter}
                      className={`flex items-center gap-2 p-2 rounded-lg border bg-white ${
                        q.correctIndex === optIdx ? 'border-emerald-400 ring-1 ring-emerald-200' : 'border-slate-200'
                      }`}
                    >
                      <input
                        type="radio"
                        name={`correct-${q.id}`}
                        checked={q.correctIndex === optIdx}
                        onChange={() => updateQuestionCorrect(qIdx, optIdx)}
                        title={`Tandai opsi ${letter} sebagai kunci jawaban`}
                        className="text-emerald-600 focus:ring-emerald-600 cursor-pointer"
                      />
                      <span className="font-mono text-xs font-semibold text-slate-500 w-4">
                        {letter}.
                      </span>
                      <input
                        type="text"
                        required
                        value={q.options[optIdx]}
                        onChange={(e) => updateQuestionOption(qIdx, optIdx, e.target.value)}
                        placeholder={`Jawaban opsi ${letter}`}
                        className="flex-1 text-sm text-slate-800 focus:outline-none"
                      />
                    </div>
                  ))}
                </div>
                <p className="text-[11px] text-slate-500">
                  Kunci jawaban terpilih: <span className="font-mono font-semibold text-emerald-700">Opsi {OPTION_LETTERS[q.correctIndex]}</span>
                </p>
              </div>
            ))}
          </div>

          <div className="pt-4 border-t border-slate-100 flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setQuizModalOpen(false)}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg"
            >
              {editingQuiz ? 'Simpan Perubahan Kuis' : 'Terbitkan Kuis'}
            </button>
          </div>
        </form>
      </Modal>

      {/* MODAL: QUIZ RESULTS */}
      <Modal
        open={Boolean(viewingQuizResults)}
        onClose={() => setViewingQuizResults(null)}
        title={`Hasil Peserta — ${viewingQuizResults?.title || ''}`}
        subtitle="Daftar skor auto-grading mahasiswa yang telah menyelesaikan kuis."
      >
        {viewingQuizResults && (() => {
          const attempts = state.quizAttempts.filter((a) => a.quizId === viewingQuizResults.id);
          if (attempts.length === 0) {
            return (
              <p className="text-sm text-slate-500 py-6 text-center">
                Belum ada mahasiswa yang mengerjakan kuis ini.
              </p>
            );
          }
          return (
            <div className="divide-y divide-slate-100">
              {attempts.map((att) => {
                const student = state.users.find((u) => u.id === att.studentId);
                return (
                  <div key={att.id} className="py-3 flex items-center justify-between gap-4">
                    <div>
                      <p className="text-sm font-medium text-slate-900">{student?.name || 'Mahasiswa'}</p>
                      <p className="text-xs text-slate-500 tabular-nums">
                        {formatDateTimeID(att.submittedAt)} · Benar {att.correctCount}/{att.totalQuestions}
                      </p>
                    </div>
                    <span className="font-mono text-base font-semibold tabular-nums text-indigo-700">
                      {att.score}/100
                    </span>
                  </div>
                );
              })}
            </div>
          );
        })()}
      </Modal>

      <ConfirmDialog
        open={Boolean(confirmDelete)}
        onClose={() => setConfirmDelete(null)}
        onConfirm={() => {
          if (!confirmDelete) return;
          if (confirmDelete.type === 'materi') deleteMaterial(confirmDelete.id);
          if (confirmDelete.type === 'tugas') deleteAssignment(confirmDelete.id);
          if (confirmDelete.type === 'kuis') deleteQuiz(confirmDelete.id);
        }}
        title={`Hapus ${confirmDelete?.type || 'item'}?`}
        description={`Apakah Anda yakin ingin menghapus "${confirmDelete?.name}"? Data terkait akan ikut dihapus.`}
      />
    </div>
  );
}
