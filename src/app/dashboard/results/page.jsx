"use client";

import { useCallback, useEffect, useState } from "react";
import { Award, CheckCircle2, Download, Eye, Globe, Plus, Printer, Search, Trash2 } from "lucide-react";
import { Button, Modal } from "@heroui/react";
import toast from "react-hot-toast";
import { useAuth } from "@/context/AuthContext";
import { canWrite } from "@/lib/rbac";
import { computeOverallResult } from "@/utils/grades";
import { PageHeader } from "@/components/shared/PageHeader";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { TableSkeleton } from "@/components/shared/LoadingSkeleton";
import { EmptyState } from "@/components/shared/EmptyState";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";

export default function ResultsPage() {
  const { user } = useAuth();
  const writable = canWrite(user?.role, "results");

  const [results, setResults] = useState([]);
  const [exams, setExams] = useState([]);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState("");
  const [examFilter, setExamFilter] = useState("All");

  const [marksModalOpen, setMarksModalOpen] = useState(false);
  const [selectedExamId, setSelectedExamId] = useState("");
  const [selectedStudentId, setSelectedStudentId] = useState("");
  const [marksRows, setMarksRows] = useState([
    { subjectName: "Mathematics", obtainedMarks: 85, totalMarks: 100 },
    { subjectName: "Physics", obtainedMarks: 80, totalMarks: 100 },
    { subjectName: "Chemistry", obtainedMarks: 82, totalMarks: 100 },
    { subjectName: "English", obtainedMarks: 88, totalMarks: 100 },
  ]);
  const [publishNow, setPublishNow] = useState(true);
  const [saving, setSaving] = useState(false);

  const [viewResult, setViewResult] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchAllData = useCallback(async () => {
    const qs = new URLSearchParams({ examId: examFilter, search });
    const [rRes, eRes, sRes] = await Promise.all([
      fetch(`/api/results?${qs.toString()}`, { cache: "no-store" }),
      fetch("/api/examinations", { cache: "no-store" }),
      fetch("/api/students?limit=100", { cache: "no-store" }),
    ]);
    const rData = await rRes.json();
    const eData = await eRes.json();
    const sData = await sRes.json();
    return {
      results: rData.results || [],
      exams: eData.examinations || [],
      students: sData.students || [],
    };
  }, [examFilter, search]);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetchAllData();
      setResults(res.results);
      setExams(res.exams);
      setStudents(res.students);
      if (res.exams.length && !selectedExamId) {
        setSelectedExamId(res.exams[0]._id);
      }
      if (res.students.length && !selectedStudentId) {
        setSelectedStudentId(res.students[0]._id);
      }
    } catch (err) {
      toast.error(err.message || "Failed to load results");
    } finally {
      setLoading(false);
    }
  }, [fetchAllData, selectedExamId, selectedStudentId]);

  useEffect(() => {
    let active = true;
    fetchAllData()
      .then((res) => {
        if (!active) return;
        setResults(res.results);
        setExams(res.exams);
        setStudents(res.students);
        setSelectedExamId((prev) => prev || res.exams[0]?._id || "");
        setSelectedStudentId((prev) => prev || res.students[0]?._id || "");
      })
      .catch((err) => {
        if (active) toast.error(err.message || "Failed to load results");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [fetchAllData]);

  const handleExamChange = (id) => {
    setSelectedExamId(id);
    const ex = exams.find((e) => e._id === id);
    if (ex?.subjects?.length) {
      setMarksRows(
        ex.subjects.map((s) => ({
          subjectName: s.subjectName,
          obtainedMarks: 80,
          totalMarks: Number(s.totalMarks || 100),
        }))
      );
    }
  };

  const livePreview = computeOverallResult(marksRows);

  const handleSaveMarks = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/results", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          examId: selectedExamId,
          studentId: selectedStudentId,
          marks: marksRows,
          published: publishNow,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      toast.success("Marks saved and grades calculated!");
      setMarksModalOpen(false);
      loadData();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const togglePublish = async (result) => {
    try {
      const res = await fetch(`/api/results/${result._id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ published: !result.published }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      toast.success(
        !result.published ? "Result published to student portal" : "Result unpublished"
      );
      loadData();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const downloadResultSheet = (r) => {
    const lines = [
      "EDUFLOW ACADEMY & INSTITUTE — OFFICIAL RESULT SHEET",
      "===================================================",
      `Examination : ${r.examTitle}`,
      `Student     : ${r.studentName} (${r.studentCode})`,
      `Class/Sec   : ${r.className} - Section ${r.section} (Roll: ${r.rollNumber})`,
      "---------------------------------------------------",
      ...r.marks.map(
        (m) =>
          `${m.subjectName.padEnd(20)} | ${String(m.obtainedMarks).padStart(3)}/${m.totalMarks} | Grade: ${m.grade} | GPA: ${m.gpa}`
      ),
      "---------------------------------------------------",
      `Total Marks : ${r.totalObtained} / ${r.totalMax}`,
      `Percentage  : ${r.percentage}%`,
      `Overall GPA : ${r.gpa}`,
      `Final Grade : ${r.overallGrade} (${r.status})`,
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `Result-${r.studentCode}-${r.examTitle.replace(/\s+/g, "-")}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Result sheet downloaded");
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/results/${deleteTarget._id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Failed to delete result");
      toast.success("Result removed");
      setDeleteTarget(null);
      loadData();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Results & Grades"
        description="Enter student marks, auto-calculate GPAs & grades, publish official results, and download result sheets"
        actions={
          writable && (
            <Button
              size="sm"
              className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white"
              onPress={() => setMarksModalOpen(true)}
            >
              <Plus className="mr-1.5 h-4 w-4" />
              Add Student Marks
            </Button>
          )
        }
      />

      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm sm:flex-row dark:border-slate-800 dark:bg-slate-900">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by student name, ID, or exam..."
            className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white"
          />
        </div>
        <select
          value={examFilter}
          onChange={(e) => setExamFilter(e.target.value)}
          className="h-10 rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm sm:w-64 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
        >
          <option value="All">All Examinations</option>
          {exams.map((ex) => (
            <option key={ex._id} value={ex._id}>
              {ex.title}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <TableSkeleton rows={5} />
      ) : results.length === 0 ? (
        <EmptyState
          icon={Award}
          title="No results found"
          description="No marksheets match your current filter."
        />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-left text-sm">
              <thead className="border-b border-slate-200/80 bg-slate-50/70 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-950/60">
                <tr>
                  <th className="px-5 py-3.5">Student</th>
                  <th className="px-4 py-3.5">Examination</th>
                  <th className="px-4 py-3.5">Marks</th>
                  <th className="px-4 py-3.5">Percentage / GPA</th>
                  <th className="px-4 py-3.5">Grade & Result</th>
                  <th className="px-4 py-3.5">Publication</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {results.map((r) => (
                  <tr key={r._id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40">
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-slate-900 dark:text-white">
                        {r.studentName}
                      </p>
                      <p className="font-mono text-xs text-blue-600">
                        {r.studentCode} • {r.className}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 text-xs font-medium text-slate-700 dark:text-slate-300">
                      {r.examTitle}
                    </td>
                    <td className="px-4 py-3.5 font-semibold">
                      {r.totalObtained} / {r.totalMax}
                    </td>
                    <td className="px-4 py-3.5 text-xs">
                      <span className="font-bold text-slate-900 dark:text-white">
                        {r.percentage}%
                      </span>{" "}
                      <span className="text-slate-500">(GPA {r.gpa})</span>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-2">
                        <span className="rounded-lg bg-indigo-50 px-2 py-0.5 text-xs font-bold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                          {r.overallGrade}
                        </span>
                        <StatusBadge status={r.status} />
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      {writable ? (
                        <button
                          type="button"
                          onClick={() => togglePublish(r)}
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold transition-colors ${
                            r.published
                              ? "bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-950/50 dark:text-emerald-300"
                              : "bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300"
                          }`}
                        >
                          <Globe className="h-3 w-3" />
                          {r.published ? "Published" : "Draft (Publish)"}
                        </button>
                      ) : (
                        <StatusBadge status={r.published ? "Published" : "Pending"} />
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setViewResult(r)}
                          title="View Report Card"
                          className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => downloadResultSheet(r)}
                          title="Download Result Sheet"
                          className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300"
                        >
                          <Download className="h-4 w-4" />
                        </button>
                        {writable && (
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(r)}
                            title="Delete Result"
                            className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 dark:border-slate-700 dark:text-slate-300"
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

      {/* Add Marks Modal */}
      <Modal.Backdrop isOpen={marksModalOpen} onOpenChange={setMarksModalOpen}>
        <Modal.Container size="lg" placement="auto">
          <Modal.Dialog className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
            <Modal.CloseTrigger />
            <Modal.Header>
              <Modal.Heading>Enter Marks & Auto-Calculate Grades</Modal.Heading>
            </Modal.Header>
            <form onSubmit={handleSaveMarks}>
              <Modal.Body className="space-y-4">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Examination
                    </label>
                    <select
                      value={selectedExamId}
                      onChange={(e) => handleExamChange(e.target.value)}
                      className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                    >
                      {exams.map((ex) => (
                        <option key={ex._id} value={ex._id}>
                          {ex.title} ({ex.className})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Student
                    </label>
                    <select
                      value={selectedStudentId}
                      onChange={(e) => setSelectedStudentId(e.target.value)}
                      className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                    >
                      {students.map((stu) => (
                        <option key={stu._id} value={stu._id}>
                          {stu.fullName} ({stu.studentId})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Subject Marks
                  </p>
                  {marksRows.map((row, idx) => {
                    const computedSub = livePreview.marks[idx];
                    return (
                      <div
                        key={idx}
                        className="grid grid-cols-12 items-center gap-2 rounded-xl border border-slate-200 p-2.5 dark:border-slate-800"
                      >
                        <input
                          required
                          className="col-span-5 h-9 rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-sm dark:border-slate-700 dark:bg-slate-950"
                          value={row.subjectName}
                          onChange={(e) => {
                            const next = [...marksRows];
                            next[idx].subjectName = e.target.value;
                            setMarksRows(next);
                          }}
                        />
                        <input
                          type="number"
                          min={0}
                          max={row.totalMarks}
                          className="col-span-3 h-9 rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-sm dark:border-slate-700 dark:bg-slate-950"
                          value={row.obtainedMarks}
                          onChange={(e) => {
                            const next = [...marksRows];
                            next[idx].obtainedMarks = Number(e.target.value);
                            setMarksRows(next);
                          }}
                        />
                        <span className="col-span-2 text-xs text-slate-500">
                          / {row.totalMarks}
                        </span>
                        <span className="col-span-2 text-right text-xs font-bold text-indigo-600">
                          {computedSub?.grade} ({computedSub?.gpa})
                        </span>
                      </div>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-blue-50 px-4 py-3 text-xs font-semibold text-blue-900 dark:bg-blue-950/50 dark:text-blue-200">
                  <span>
                    Total: {livePreview.totalObtained}/{livePreview.totalMax} (
                    {livePreview.percentage}%)
                  </span>
                  <span>
                    Grade: {livePreview.overallGrade} • GPA: {livePreview.gpa} ({livePreview.status})
                  </span>
                </div>

                <label className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
                  <input
                    type="checkbox"
                    checked={publishNow}
                    onChange={(e) => setPublishNow(e.target.checked)}
                    className="h-4 w-4 rounded accent-blue-600"
                  />
                  Publish result immediately to student portal
                </label>
              </Modal.Body>
              <Modal.Footer className="mt-4">
                <Button type="button" variant="tertiary" onPress={() => setMarksModalOpen(false)}>
                  Cancel
                </Button>
                <Button
                  type="submit"
                  isPending={saving}
                  className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white"
                >
                  Save & Calculate Grade
                </Button>
              </Modal.Footer>
            </form>
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>

      {/* Printable Report Card Modal */}
      <Modal.Backdrop
        isOpen={Boolean(viewResult)}
        onOpenChange={(open) => !open && setViewResult(null)}
      >
        <Modal.Container size="md" placement="auto">
          <Modal.Dialog className="sm:max-w-xl">
            <Modal.CloseTrigger />
            <Modal.Header>
              <Modal.Heading>Official Student Result Report</Modal.Heading>
            </Modal.Header>
            {viewResult && (
              <Modal.Body className="space-y-4">
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950">
                  <p className="text-xs font-bold uppercase tracking-wider text-blue-600">
                    {viewResult.examTitle}
                  </p>
                  <h3 className="mt-1 text-lg font-bold text-slate-900 dark:text-white">
                    {viewResult.studentName}
                  </h3>
                  <p className="text-xs text-slate-500">
                    ID: {viewResult.studentCode} • {viewResult.className} (Sec {viewResult.section})
                    • Roll: {viewResult.rollNumber}
                  </p>
                </div>

                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-200 text-xs uppercase text-slate-500 dark:border-slate-800">
                    <tr>
                      <th className="py-2">Subject</th>
                      <th className="py-2">Obtained</th>
                      <th className="py-2">Total</th>
                      <th className="py-2">Grade</th>
                      <th className="py-2 text-right">GPA</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {viewResult.marks.map((m, idx) => (
                      <tr key={idx}>
                        <td className="py-2 font-medium">{m.subjectName}</td>
                        <td className="py-2">{m.obtainedMarks}</td>
                        <td className="py-2 text-slate-500">{m.totalMarks}</td>
                        <td className="py-2 font-bold text-indigo-600">{m.grade}</td>
                        <td className="py-2 text-right">{m.gpa}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                <div className="flex items-center justify-between rounded-xl bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300">
                  <span className="flex items-center gap-1.5">
                    <CheckCircle2 className="h-4 w-4" />
                    Final: {viewResult.overallGrade} ({viewResult.percentage}%)
                  </span>
                  <span>GPA {viewResult.gpa}</span>
                </div>
              </Modal.Body>
            )}
            <Modal.Footer>
              <Button variant="tertiary" onPress={() => window.print()}>
                <Printer className="mr-1.5 h-4 w-4" /> Print
              </Button>
              <Button
                className="bg-blue-600 text-white"
                onPress={() => viewResult && downloadResultSheet(viewResult)}
              >
                <Download className="mr-1.5 h-4 w-4" /> Download Sheet
              </Button>
            </Modal.Footer>
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete Result Record?"
        description={`Delete result for ${deleteTarget?.studentName} in ${deleteTarget?.examTitle}?`}
        confirmLabel="Delete"
        loading={deleting}
        onConfirm={handleDelete}
      />
    </div>
  );
}
