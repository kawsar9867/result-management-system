"use client";

import { useCallback, useEffect, useState } from "react";
import { Award, CheckCircle2, Globe, Pencil, Plus, Printer, Search, Trash2 } from "lucide-react";
import { Button, Modal } from "@heroui/react";
import toast from "react-hot-toast";
import { useAuth } from "@/context/AuthContext";
import { apiFetch } from "@/lib/api";
import { canWrite } from "@/lib/rbac";
import { computeOverallResult, DEFAULT_GRADING_RULES } from "@/utils/grades";
import { PageHeader } from "@/components/shared/PageHeader";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { TableSkeleton } from "@/components/shared/LoadingSkeleton";
import { EmptyState } from "@/components/shared/EmptyState";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { ResultSheetModal } from "@/components/results/ResultSheetModal";

export default function ResultsPage() {
  const { user } = useAuth();
  const canEnterMarks = canWrite(user?.role, "results");
  const canPublish = canWrite(user?.role, "publishResults");

  const [results, setResults] = useState([]);
  const [exams, setExams] = useState([]);
  const [students, setStudents] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [gradingRules, setGradingRules] = useState(DEFAULT_GRADING_RULES);
  const [gradingScaleName, setGradingScaleName] = useState("Standard 5.00 GPA");
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState("");
  const [examFilter, setExamFilter] = useState("All");
  const [classFilter, setClassFilter] = useState("All");
  const [subjectFilter, setSubjectFilter] = useState("All");

  const [marksModalOpen, setMarksModalOpen] = useState(false);
  const [editingResult, setEditingResult] = useState(null);
  const [selectedExamId, setSelectedExamId] = useState("");
  const [selectedStudentId, setSelectedStudentId] = useState("");
  const [marksRows, setMarksRows] = useState([
    { subjectName: "Mathematics", obtainedMarks: 82, totalMarks: 100 },
    { subjectName: "English", obtainedMarks: 76, totalMarks: 100 },
  ]);
  const [publishNow, setPublishNow] = useState(false);
  const [saving, setSaving] = useState(false);

  const [sheetResultId, setSheetResultId] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchAllData = useCallback(async () => {
    const qs = new URLSearchParams({
      examId: examFilter,
      className: classFilter,
      subject: subjectFilter,
      search,
    });
    const [rRes, eRes, sRes, subRes, gRes] = await Promise.all([
      apiFetch(`/api/results?${qs.toString()}`),
      apiFetch("/api/examinations"),
      canEnterMarks
        ? apiFetch("/api/students?limit=100")
        : Promise.resolve({ ok: true, json: async () => ({ students: [] }) }),
      apiFetch("/api/subjects"),
      apiFetch("/api/grades"),
    ]);

    const rData = await rRes.json();
    if (!rRes.ok) throw new Error(rData.message || rData.error || "Failed to load results");
    const eData = eRes.ok ? await eRes.json() : { examinations: [] };
    const sData = sRes.ok ? await sRes.json() : { students: [] };
    const subData = subRes.ok ? await subRes.json() : { subjects: [] };
    const gData = gRes.ok ? await gRes.json() : {};
    return { rData, eData, sData, subData, gData };
  }, [examFilter, classFilter, subjectFilter, search, canEnterMarks]);

  const applyData = useCallback(({ rData, eData, sData, subData, gData }) => {
    setResults(rData.results || []);
    setExams(eData.examinations || []);
    setStudents(sData.students || []);
    setSubjects(subData.subjects || []);
    if (gData.defaultScale?.rules?.length) {
      setGradingRules(gData.defaultScale.rules);
      setGradingScaleName(gData.defaultScale.name || "Standard 5.00 GPA");
    }
    setSelectedExamId((prev) => prev || eData.examinations?.[0]?._id || "");
    setSelectedStudentId((prev) => prev || sData.students?.[0]?._id || "");
  }, []);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const payload = await fetchAllData();
      applyData(payload);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [fetchAllData, applyData]);

  useEffect(() => {
    let active = true;
    fetchAllData()
      .then((payload) => {
        if (active) applyData(payload);
      })
      .catch((err) => {
        if (active) toast.error(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [fetchAllData, applyData]);

  const handleExamChange = (id) => {
    setSelectedExamId(id);
    const ex = exams.find((e) => e._id === id);
    if (ex?.subjects?.length) {
      setMarksRows(
        ex.subjects.map((s) => ({
          subjectName: s.subjectName,
          obtainedMarks: 0,
          totalMarks: Number(s.totalMarks || 100),
        }))
      );
    }
  };

  let livePreview = { totalObtained: 0, totalMax: 0, percentage: 0, gpa: 0, overallGrade: "—", status: "Pass" };
  let liveError = "";
  try {
    livePreview = computeOverallResult(marksRows, gradingRules);
  } catch (err) {
    liveError = err.message;
  }

  const openNewMarksModal = () => {
    setEditingResult(null);
    setSelectedExamId(exams[0]?._id || "");
    setSelectedStudentId(students[0]?._id || "");
    setMarksRows(
      exams[0]?.subjects?.length
        ? exams[0].subjects.map((s) => ({
            subjectName: s.subjectName,
            obtainedMarks: 0,
            totalMarks: Number(s.totalMarks || 100),
          }))
        : [
            { subjectName: "Mathematics", obtainedMarks: 0, totalMarks: 100 },
            { subjectName: "English", obtainedMarks: 0, totalMarks: 100 },
          ]
    );
    setPublishNow(false);
    setMarksModalOpen(true);
  };

  const openEditResultModal = (result) => {
    setEditingResult(result);
    setSelectedExamId(result.examId || "");
    setSelectedStudentId(result.studentId || "");
    setMarksRows(
      (result.marks || []).length > 0
        ? result.marks.map((m) => ({
            subjectName: m.subjectName,
            subjectCode: m.subjectCode || "",
            obtainedMarks: Number(m.obtainedMarks || 0),
            totalMarks: Number(m.totalMarks || 100),
          }))
        : [{ subjectName: "Mathematics", obtainedMarks: 0, totalMarks: 100 }]
    );
    setPublishNow(Boolean(result.published));
    setMarksModalOpen(true);
  };

  const handleSaveMarks = async (e) => {
    e.preventDefault();
    if (liveError) {
      toast.error(liveError);
      return;
    }
    setSaving(true);
    try {
      const url = editingResult ? `/api/results/${editingResult._id}` : "/api/results";
      const method = editingResult ? "PATCH" : "POST";
      const payload = editingResult
        ? {
            marks: marksRows,
            ...(canPublish ? { published: publishNow } : {}),
          }
        : {
            examId: selectedExamId,
            studentId: selectedStudentId,
            marks: marksRows,
            published: canPublish ? publishNow : false,
          };
      const res = await apiFetch(url, {
        method,
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || data.error);
      toast.success(data.message || (editingResult ? "Result updated!" : "Marks saved & graded!"));
      setMarksModalOpen(false);
      setEditingResult(null);
      loadData();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const togglePublish = async (result) => {
    try {
      const res = await apiFetch(`/api/results/${result._id}/publish`, {
        method: "PATCH",
        body: JSON.stringify({ published: !result.published }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || data.error);
      toast.success(data.message);
      loadData();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await apiFetch(`/api/results/${deleteTarget._id}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || data.error);
      toast.success("Result deleted");
      setDeleteTarget(null);
      loadData();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setDeleting(false);
    }
  };

  const inputCls =
    "h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white";

  return (
    <div className="space-y-6">
      <PageHeader
        title="Results & Marksheets"
        description={`Auto-graded using ${gradingScaleName}. Publish results to the student portal and print PDF transcripts.`}
        actions={
          canEnterMarks && (
            <Button
              size="sm"
              className="bg-indigo-600 text-white"
              onPress={openNewMarksModal}
            >
              <Plus className="mr-1.5 h-4 w-4" /> Enter Marks
            </Button>
          )
        }
      />

      {/* Search & Filters */}
      <div className="grid grid-cols-1 gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs sm:grid-cols-2 lg:grid-cols-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="relative lg:col-span-2">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search student name, ID, roll, or exam..."
            className={`${inputCls} pl-9`}
          />
        </div>
        <select value={examFilter} onChange={(e) => setExamFilter(e.target.value)} className={inputCls}>
          <option value="All">All Examinations</option>
          {exams.map((ex) => (
            <option key={ex._id} value={ex._id}>
              {ex.title}
            </option>
          ))}
        </select>
        <select value={classFilter} onChange={(e) => setClassFilter(e.target.value)} className={inputCls}>
          <option value="All">All Classes</option>
          <option value="Grade 9">Grade 9</option>
          <option value="Grade 10">Grade 10</option>
          <option value="Grade 11">Grade 11</option>
          <option value="Grade 12">Grade 12</option>
        </select>
        <select value={subjectFilter} onChange={(e) => setSubjectFilter(e.target.value)} className={inputCls}>
          <option value="All">All Subjects</option>
          {subjects.map((sub) => (
            <option key={sub._id} value={sub.name}>
              {sub.name}
            </option>
          ))}
        </select>
      </div>

      {/* Results Table */}
      {loading ? (
        <TableSkeleton rows={6} />
      ) : results.length === 0 ? (
        <EmptyState
          icon={Award}
          title="No results found"
          description={
            user?.role === "Student"
              ? "No published examination results are available for your account yet."
              : "Enter student marks for an examination to automatically calculate grades and GPA."
          }
          action={
            canEnterMarks && (
              <Button size="sm" className="bg-indigo-600 text-white" onPress={openNewMarksModal}>
                <Plus className="mr-1.5 h-4 w-4" /> Enter First Result
              </Button>
            )
          }
        />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-left text-sm">
              <thead className="border-b border-slate-200/80 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-400">
                <tr>
                  <th className="px-5 py-3.5">Student</th>
                  <th className="px-4 py-3.5">Examination</th>
                  <th className="px-4 py-3.5">Total Marks</th>
                  <th className="px-4 py-3.5">GPA & Grade</th>
                  <th className="px-4 py-3.5">Result</th>
                  <th className="px-4 py-3.5">Publication</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {results.map((r) => (
                  <tr key={r._id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-slate-900 dark:text-white">{r.studentName}</p>
                      <p className="text-xs text-slate-500">
                        {r.studentCode} • {r.className} ({r.rollNumber || "—"})
                      </p>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-700 dark:text-slate-300">
                      {r.examTitle}
                    </td>
                    <td className="px-4 py-3.5 text-xs font-semibold">
                      {r.totalObtained} / {r.totalMax} ({r.percentage}%)
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="font-mono text-xs font-bold text-indigo-600 dark:text-indigo-400">
                        {Number(r.gpa || 0).toFixed(2)}
                      </span>
                      <span className="ml-2 rounded-md bg-indigo-50 px-2 py-0.5 text-xs font-bold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                        {r.overallGrade}
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusBadge status={r.status} />
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusBadge status={r.published ? "Published" : "Draft"} />
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setSheetResultId(r._id)}
                          title="Print / Download Result Sheet"
                          className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-indigo-50 hover:text-indigo-600 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                        >
                          <Printer className="h-4 w-4" />
                        </button>
                        {canEnterMarks && (canPublish || !r.published) && (
                          <button
                            type="button"
                            onClick={() => openEditResultModal(r)}
                            aria-label={`Edit result for ${r.studentName}`}
                            title="Edit Marks"
                            className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-indigo-50 hover:text-indigo-600 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                        )}
                        {canPublish && (
                          <button
                            type="button"
                            onClick={() => togglePublish(r)}
                            title={r.published ? "Unpublish" : "Publish"}
                            className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-emerald-50 hover:text-emerald-600 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                          >
                            {r.published ? (
                              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                            ) : (
                              <Globe className="h-4 w-4" />
                            )}
                          </button>
                        )}
                        {canEnterMarks && (canPublish || !r.published) && (
                          <button
                            type="button"
                            onClick={() => openEditResultModal(r)}
                            aria-label={`Edit result for ${r.studentName}`}
                            title="Edit Marks"
                            className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-indigo-50 hover:text-indigo-600 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                        )}
                        {canPublish && (
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(r)}
                            title="Delete Result"
                            className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-rose-950/40"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Enter Marks Modal */}
      <Modal.Backdrop isOpen={marksModalOpen} onOpenChange={setMarksModalOpen}>
        <Modal.Container size="lg" placement="auto">
          <Modal.Dialog className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
            <Modal.CloseTrigger />
            <Modal.Header>
              <Modal.Heading>
                {editingResult
                  ? `Edit Marks — ${editingResult.studentName}`
                  : "Enter Examination Marks"}
              </Modal.Heading>
            </Modal.Header>
            <form onSubmit={handleSaveMarks}>
              <Modal.Body className="space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Examination *
                    </label>
                    <select
                      required
                      disabled={Boolean(editingResult)}
                      className={`${inputCls} disabled:opacity-60`}
                      value={selectedExamId}
                      onChange={(e) => handleExamChange(e.target.value)}
                    >
                      <option value="">Select exam</option>
                      {exams.map((ex) => (
                        <option key={ex._id} value={ex._id}>
                          {ex.title} ({ex.className})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Student *
                    </label>
                    <select
                      required
                      disabled={Boolean(editingResult)}
                      className={`${inputCls} disabled:opacity-60`}
                      value={selectedStudentId}
                      onChange={(e) => setSelectedStudentId(e.target.value)}
                    >
                      <option value="">Select student</option>
                      {students.map((st) => (
                        <option key={st._id} value={st._id}>
                          {st.fullName} ({st.studentId} — {st.className})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="space-y-2 border-t border-slate-200 pt-3 dark:border-slate-800">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Subject-wise Marks
                    </p>
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      onPress={() =>
                        setMarksRows((prev) => [
                          ...prev,
                          { subjectName: "", obtainedMarks: 0, totalMarks: 100 },
                        ])
                      }
                    >
                      <Plus className="mr-1 h-3.5 w-3.5" /> Add Subject
                    </Button>
                  </div>

                  {marksRows.map((row, idx) => (
                    <div key={idx} className="grid grid-cols-12 gap-2">
                      <input
                        required
                        placeholder="Subject name"
                        className={`${inputCls} col-span-6`}
                        value={row.subjectName}
                        onChange={(e) => {
                          const next = [...marksRows];
                          next[idx] = { ...next[idx], subjectName: e.target.value };
                          setMarksRows(next);
                        }}
                      />
                      <input
                        type="number"
                        min={0}
                        max={row.totalMarks}
                        required
                        placeholder="Obtained"
                        className={`${inputCls} col-span-3`}
                        value={row.obtainedMarks}
                        onChange={(e) => {
                          const next = [...marksRows];
                          next[idx] = { ...next[idx], obtainedMarks: Number(e.target.value) };
                          setMarksRows(next);
                        }}
                      />
                      <input
                        type="number"
                        min={1}
                        required
                        placeholder="Total"
                        className={`${inputCls} col-span-2`}
                        value={row.totalMarks}
                        onChange={(e) => {
                          const next = [...marksRows];
                          next[idx] = { ...next[idx], totalMarks: Number(e.target.value) };
                          setMarksRows(next);
                        }}
                      />
                      <button
                        type="button"
                        onClick={() => setMarksRows((prev) => prev.filter((_, i) => i !== idx))}
                        aria-label="Remove subject row"
                        title="Remove subject row"
                        className="col-span-1 flex items-center justify-center rounded-xl border border-slate-200 text-rose-500 hover:bg-rose-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>

                {/* Live calculation preview */}
                <div className="rounded-xl border border-indigo-200 bg-indigo-50/70 p-4 text-xs dark:border-indigo-900 dark:bg-indigo-950/40">
                  {liveError ? (
                    <p className="font-semibold text-rose-600">{liveError}</p>
                  ) : (
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span>
                        Total: <strong>{livePreview.totalObtained}/{livePreview.totalMax}</strong> ({livePreview.percentage}%)
                      </span>
                      <span>
                        GPA: <strong>{Number(livePreview.gpa || 0).toFixed(2)}</strong>
                      </span>
                      <span>
                        Grade: <strong>{livePreview.overallGrade}</strong> ({livePreview.status})
                      </span>
                    </div>
                  )}
                </div>

                {canPublish && (
                  <label className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
                    <input
                      type="checkbox"
                      checked={publishNow}
                      onChange={(e) => setPublishNow(e.target.checked)}
                      className="h-4 w-4 rounded border-slate-300 text-indigo-600"
                    />
                    Publish immediately to student portal
                  </label>
                )}
              </Modal.Body>
              <Modal.Footer className="mt-4">
                <Button type="button" variant="tertiary" onPress={() => setMarksModalOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" isPending={saving} className="bg-indigo-600 text-white">
                  {editingResult ? "Update Result" : "Save & Grade Marks"}
                </Button>
              </Modal.Footer>
            </form>
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>

      <ResultSheetModal
        resultId={sheetResultId}
        isOpen={Boolean(sheetResultId)}
        onOpenChange={(open) => !open && setSheetResultId(null)}
      />

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete Result Record?"
        description={`Permanently delete ${deleteTarget?.studentName}'s result for ${deleteTarget?.examTitle}?`}
        confirmLabel="Delete Result"
        loading={deleting}
        onConfirm={handleDelete}
      />
    </div>
  );
}
