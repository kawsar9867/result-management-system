"use client";

import { useCallback, useEffect, useState } from "react";
import { Calendar, Clock, FileSpreadsheet, MapPin, Pencil, Plus, Trash2 } from "lucide-react";
import { Button, Modal } from "@heroui/react";
import toast from "react-hot-toast";
import { useAuth } from "@/context/AuthContext";
import { canWrite } from "@/lib/rbac";
import { PageHeader } from "@/components/shared/PageHeader";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { TableSkeleton } from "@/components/shared/LoadingSkeleton";
import { EmptyState } from "@/components/shared/EmptyState";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";

const EMPTY_SUBJECT = {
  subjectName: "Mathematics",
  date: new Date().toISOString().split("T")[0],
  startTime: "09:00 AM",
  totalMarks: 100,
  passingMarks: 40,
  room: "Hall A",
};

const EMPTY_EXAM = {
  title: "",
  examType: "Midterm",
  className: "Grade 10",
  section: "All",
  academicYear: "2026-2027",
  startDate: new Date().toISOString().split("T")[0],
  endDate: new Date().toISOString().split("T")[0],
  status: "Scheduled",
  subjects: [{ ...EMPTY_SUBJECT }],
};

export default function ExaminationsPage() {
  const { user } = useAuth();
  const writable = canWrite(user?.role, "examinations");

  const [exams, setExams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_EXAM);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchExams = useCallback(async () => {
    const res = await fetch("/api/examinations", { cache: "no-store" });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error);
    return data.examinations || [];
  }, []);

  const loadExams = useCallback(async () => {
    setLoading(true);
    try {
      const list = await fetchExams();
      setExams(list);
    } catch (err) {
      toast.error(err.message || "Failed to load examinations");
    } finally {
      setLoading(false);
    }
  }, [fetchExams]);

  useEffect(() => {
    let active = true;
    fetchExams()
      .then((list) => {
        if (active) setExams(list);
      })
      .catch((err) => {
        if (active) toast.error(err.message || "Failed to load examinations");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [fetchExams]);

  const openModal = (exam = null) => {
    setEditing(exam);
    if (exam) {
      setForm({
        ...EMPTY_EXAM,
        ...exam,
        subjects: exam.subjects?.length ? exam.subjects : [{ ...EMPTY_SUBJECT }],
      });
    } else {
      setForm({ ...EMPTY_EXAM, subjects: [{ ...EMPTY_SUBJECT }] });
    }
    setModalOpen(true);
  };

  const updateSubject = (idx, field, val) => {
    setForm((prev) => {
      const next = [...prev.subjects];
      next[idx] = { ...next[idx], [field]: val };
      return { ...prev, subjects: next };
    });
  };

  const addSubjectRow = () => {
    setForm((prev) => ({
      ...prev,
      subjects: [...prev.subjects, { ...EMPTY_SUBJECT, subjectName: "" }],
    }));
  };

  const removeSubjectRow = (idx) => {
    setForm((prev) => ({
      ...prev,
      subjects: prev.subjects.filter((_, i) => i !== idx),
    }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const url = editing ? `/api/examinations/${editing._id}` : "/api/examinations";
      const method = editing ? "PUT" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      toast.success(data.message || "Examination saved");
      setModalOpen(false);
      loadExams();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/examinations/${deleteTarget._id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Failed to delete examination");
      toast.success("Examination deleted");
      setDeleteTarget(null);
      loadExams();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setDeleting(false);
    }
  };

  const inputCls =
    "h-9 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white";
  const labelCls =
    "mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400";

  return (
    <div className="space-y-6">
      <PageHeader
        title="Examinations & Schedules"
        description="Create exams, configure subject timetables, room allocations, and passing marks"
        actions={
          writable && (
            <Button
              size="sm"
              className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white"
              onPress={() => openModal(null)}
            >
              <Plus className="mr-1.5 h-4 w-4" />
              Schedule Examination
            </Button>
          )
        }
      />

      {loading ? (
        <TableSkeleton rows={4} />
      ) : exams.length === 0 ? (
        <EmptyState icon={FileSpreadsheet} title="No examinations scheduled" />
      ) : (
        <div className="space-y-5">
          {exams.map((exam) => (
            <div
              key={exam._id}
              className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                      {exam.title}
                    </h3>
                    <StatusBadge status={exam.status} />
                    <span className="rounded-lg bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                      {exam.examType}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    {exam.className} (Sec {exam.section}) • {exam.startDate} to {exam.endDate}
                  </p>
                </div>

                {writable && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openModal(exam)}
                      className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300"
                    >
                      <Pencil className="h-3.5 w-3.5" /> Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(exam)}
                      className="inline-flex items-center gap-1 rounded-xl border border-rose-200 px-3 py-1.5 text-xs font-medium text-rose-600 hover:bg-rose-50 dark:border-rose-900/60"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Delete
                    </button>
                  </div>
                )}
              </div>

              {(exam.subjects || []).length > 0 && (
                <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  {exam.subjects.map((sub, i) => (
                    <div
                      key={`${sub.subjectName}-${i}`}
                      className="rounded-xl border border-slate-200/70 bg-slate-50/70 p-3 text-xs dark:border-slate-800 dark:bg-slate-950"
                    >
                      <p className="font-bold text-slate-900 dark:text-white">{sub.subjectName}</p>
                      <p className="mt-1 flex items-center gap-1 text-slate-500">
                        <Calendar className="h-3.5 w-3.5 text-blue-600" />
                        {sub.date}
                      </p>
                      <p className="mt-0.5 flex items-center gap-1 text-slate-500">
                        <Clock className="h-3.5 w-3.5 text-indigo-600" />
                        {sub.startTime} • Max {sub.totalMarks} (Pass {sub.passingMarks})
                      </p>
                      <p className="mt-0.5 flex items-center gap-1 text-slate-500">
                        <MapPin className="h-3.5 w-3.5 text-emerald-600" />
                        {sub.room || "TBA"}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      <Modal.Backdrop isOpen={modalOpen} onOpenChange={setModalOpen}>
        <Modal.Container size="lg" placement="auto">
          <Modal.Dialog className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
            <Modal.CloseTrigger />
            <Modal.Header>
              <Modal.Heading>{editing ? "Edit Examination" : "Schedule Examination"}</Modal.Heading>
            </Modal.Header>
            <form onSubmit={handleSave}>
              <Modal.Body className="space-y-4">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <label className={labelCls}>Exam Title *</label>
                    <input
                      required
                      className={inputCls}
                      placeholder="Final Term Examination 2026"
                      value={form.title}
                      onChange={(e) => setForm({ ...form, title: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Exam Type</label>
                    <select
                      className={inputCls}
                      value={form.examType}
                      onChange={(e) => setForm({ ...form, examType: e.target.value })}
                    >
                      <option value="Midterm">Midterm</option>
                      <option value="Final">Final</option>
                      <option value="Unit Test">Unit Test</option>
                      <option value="Practical">Practical</option>
                    </select>
                  </div>
                  <div>
                    <label className={labelCls}>Class</label>
                    <select
                      className={inputCls}
                      value={form.className}
                      onChange={(e) => setForm({ ...form, className: e.target.value })}
                    >
                      <option value="Grade 9">Grade 9</option>
                      <option value="Grade 10">Grade 10</option>
                      <option value="Grade 11">Grade 11</option>
                      <option value="Grade 12">Grade 12</option>
                    </select>
                  </div>
                  <div>
                    <label className={labelCls}>Start Date</label>
                    <input
                      type="date"
                      required
                      className={inputCls}
                      value={form.startDate}
                      onChange={(e) => setForm({ ...form, startDate: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>End Date</label>
                    <input
                      type="date"
                      required
                      className={inputCls}
                      value={form.endDate}
                      onChange={(e) => setForm({ ...form, endDate: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Status</label>
                    <select
                      className={inputCls}
                      value={form.status}
                      onChange={(e) => setForm({ ...form, status: e.target.value })}
                    >
                      <option value="Scheduled">Scheduled</option>
                      <option value="Ongoing">Ongoing</option>
                      <option value="Completed">Completed</option>
                      <option value="Published">Published</option>
                    </select>
                  </div>
                </div>

                {/* Subject Schedule Rows */}
                <div className="border-t border-slate-200 pt-3 dark:border-slate-800">
                  <div className="mb-2 flex items-center justify-between">
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                      Subject Schedule
                    </p>
                    <Button type="button" size="sm" variant="secondary" onPress={addSubjectRow}>
                      <Plus className="mr-1 h-3.5 w-3.5" /> Add Subject
                    </Button>
                  </div>
                  <div className="space-y-2.5">
                    {form.subjects.map((sub, idx) => (
                      <div
                        key={idx}
                        className="grid grid-cols-2 gap-2 rounded-xl border border-slate-200 p-2.5 sm:grid-cols-6 dark:border-slate-800"
                      >
                        <input
                          required
                          placeholder="Subject"
                          className={`${inputCls} sm:col-span-2`}
                          value={sub.subjectName}
                          onChange={(e) => updateSubject(idx, "subjectName", e.target.value)}
                        />
                        <input
                          type="date"
                          className={inputCls}
                          value={sub.date}
                          onChange={(e) => updateSubject(idx, "date", e.target.value)}
                        />
                        <input
                          placeholder="09:00 AM"
                          className={inputCls}
                          value={sub.startTime}
                          onChange={(e) => updateSubject(idx, "startTime", e.target.value)}
                        />
                        <input
                          type="number"
                          placeholder="Max"
                          className={inputCls}
                          value={sub.totalMarks}
                          onChange={(e) =>
                            updateSubject(idx, "totalMarks", Number(e.target.value))
                          }
                        />
                        <div className="flex items-center gap-1">
                          <input
                            placeholder="Room"
                            className={inputCls}
                            value={sub.room}
                            onChange={(e) => updateSubject(idx, "room", e.target.value)}
                          />
                          {form.subjects.length > 1 && (
                            <button
                              type="button"
                              onClick={() => removeSubjectRow(idx)}
                              className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-50"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </Modal.Body>
              <Modal.Footer className="mt-4">
                <Button type="button" variant="tertiary" onPress={() => setModalOpen(false)}>
                  Cancel
                </Button>
                <Button
                  type="submit"
                  isPending={saving}
                  className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white"
                >
                  Save Examination
                </Button>
              </Modal.Footer>
            </form>
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete Examination?"
        description={`Delete "${deleteTarget?.title}"?`}
        confirmLabel="Delete"
        loading={deleting}
        onConfirm={handleDelete}
      />
    </div>
  );
}
