"use client";

import { useCallback, useEffect, useState } from "react";
import { BookMarked, Pencil, Plus, Search, Trash2, User } from "lucide-react";
import { Button, Chip, Modal } from "@heroui/react";
import toast from "react-hot-toast";
import { useAuth } from "@/context/AuthContext";
import { apiFetch } from "@/lib/api";
import { canWrite } from "@/lib/rbac";
import { PageHeader } from "@/components/shared/PageHeader";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { TableSkeleton } from "@/components/shared/LoadingSkeleton";
import { EmptyState } from "@/components/shared/EmptyState";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";

const EMPTY_SUBJECT = {
  code: "",
  name: "",
  description: "",
  department: "Science",
  className: "Grade 10",
  credits: 3,
  totalMarks: 100,
  passMarks: 33,
  teacherId: "",
  teacherName: "",
  status: "Active",
};

export default function SubjectsPage() {
  const { user } = useAuth();
  const writable = canWrite(user?.role, "subjects");

  const [subjects, setSubjects] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [className, setClassName] = useState("All");

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_SUBJECT);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const role = user?.role;

  const fetchData = useCallback(async () => {
    const qs = new URLSearchParams({ search, className });
    const [sRes, tRes] = await Promise.all([
      apiFetch(`/api/subjects?${qs.toString()}`),
      role !== "Student"
        ? apiFetch("/api/teachers")
        : Promise.resolve({ ok: true, json: async () => ({ teachers: [] }) }),
    ]);
    const sData = await sRes.json();
    if (!sRes.ok) throw new Error(sData.message || sData.error || "Failed to load subjects");
    const tData = tRes.ok ? await tRes.json() : { teachers: [] };
    return { subjects: sData.subjects || [], teachers: tData.teachers || [] };
  }, [search, className, role]);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchData();
      setSubjects(data.subjects);
      setTeachers(data.teachers);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [fetchData]);

  useEffect(() => {
    let active = true;
    fetchData()
      .then((data) => {
        if (!active) return;
        setSubjects(data.subjects);
        setTeachers(data.teachers);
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
  }, [fetchData]);

  const openModal = (sub = null) => {
    setEditing(sub);
    setForm(
      sub
        ? { ...EMPTY_SUBJECT, ...sub }
        : { ...EMPTY_SUBJECT, teacherId: teachers[0]?._id || "", teacherName: teachers[0]?.fullName || "" }
    );
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const url = editing ? `/api/subjects/${editing._id}` : "/api/subjects";
      const method = editing ? "PATCH" : "POST";
      const res = await apiFetch(url, {
        method,
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || data.error || "Failed to save subject");
      toast.success(data.message || "Subject saved");
      setModalOpen(false);
      loadData();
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
      const res = await apiFetch(`/api/subjects/${deleteTarget._id}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || data.error || "Delete failed");
      toast.success("Subject removed");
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
  const labelCls =
    "mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400";

  return (
    <div className="space-y-6">
      <PageHeader
        title="Subjects Management"
        description="Manage academic subjects, marks distribution, pass marks, and faculty assignments"
        actions={
          writable && (
            <Button size="sm" className="bg-indigo-600 text-white" onPress={() => openModal()}>
              <Plus className="mr-1.5 h-4 w-4" /> Add Subject
            </Button>
          )
        }
      />

      <div className="grid grid-cols-1 gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs sm:grid-cols-3 dark:border-slate-800 dark:bg-slate-900">
        <div className="relative sm:col-span-2">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by subject code, name, department, or teacher..."
            className={`${inputCls} pl-9`}
          />
        </div>
        <select
          value={className}
          onChange={(e) => setClassName(e.target.value)}
          className={inputCls}
        >
          <option value="All">All Classes</option>
          <option value="Grade 9">Grade 9</option>
          <option value="Grade 10">Grade 10</option>
          <option value="Grade 11">Grade 11</option>
          <option value="Grade 12">Grade 12</option>
        </select>
      </div>

      {loading ? (
        <TableSkeleton rows={5} />
      ) : subjects.length === 0 ? (
        <EmptyState
          icon={BookMarked}
          title="No subjects configured"
          description="Add academic subjects to assign marks, teachers, and examinations."
          action={
            writable && (
              <Button size="sm" className="bg-indigo-600 text-white" onPress={() => openModal()}>
                <Plus className="mr-1.5 h-4 w-4" /> Add First Subject
              </Button>
            )
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {subjects.map((sub) => (
            <div
              key={sub._id}
              className="flex flex-col rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs transition-colors hover:border-indigo-200 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-indigo-800"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="inline-block rounded-md bg-indigo-50 px-2 py-0.5 font-mono text-xs font-bold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                    {sub.code}
                  </span>
                  <h3 className="mt-2 text-base font-bold text-slate-900 dark:text-white">
                    {sub.name}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {sub.className} • {sub.department || "General"}
                  </p>
                </div>
                <StatusBadge status={sub.status} />
              </div>

              {sub.description && (
                <p className="mt-3 line-clamp-2 text-xs text-slate-600 dark:text-slate-400">
                  {sub.description}
                </p>
              )}

              <div className="mt-4 flex flex-wrap gap-2">
                <Chip size="sm" variant="soft" color="accent">
                  <Chip.Label>Full: {sub.totalMarks}</Chip.Label>
                </Chip>
                <Chip size="sm" variant="soft">
                  <Chip.Label>Pass: {sub.passMarks}</Chip.Label>
                </Chip>
                <Chip size="sm" variant="soft">
                  <Chip.Label>{sub.credits} Credits</Chip.Label>
                </Chip>
              </div>

              <div className="mt-auto flex items-center justify-between border-t border-slate-100 pt-4 dark:border-slate-800">
                <span className="inline-flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-400">
                  <User className="h-3.5 w-3.5 text-indigo-500" />
                  {sub.teacherName || "Unassigned"}
                </span>
                {writable && (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => openModal(sub)}
                      className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100 hover:text-indigo-600 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                      aria-label="Edit subject"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(sub)}
                      className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-rose-950/40"
                      aria-label="Delete subject"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Subject Modal */}
      <Modal.Backdrop isOpen={modalOpen} onOpenChange={setModalOpen}>
        <Modal.Container size="md" placement="auto">
          <Modal.Dialog className="sm:max-w-xl">
            <Modal.CloseTrigger />
            <Modal.Header>
              <Modal.Heading>{editing ? `Edit Subject — ${editing.code}` : "Add New Subject"}</Modal.Heading>
            </Modal.Header>
            <form onSubmit={handleSave}>
              <Modal.Body className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className={labelCls}>Subject Code *</label>
                  <input
                    required
                    className={inputCls}
                    placeholder="MATH-101"
                    value={form.code}
                    onChange={(e) => setForm({ ...form, code: e.target.value })}
                  />
                </div>
                <div>
                  <label className={labelCls}>Subject Name *</label>
                  <input
                    required
                    className={inputCls}
                    placeholder="Mathematics"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                  />
                </div>
                <div>
                  <label className={labelCls}>Class *</label>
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
                  <label className={labelCls}>Department</label>
                  <input
                    className={inputCls}
                    placeholder="Science"
                    value={form.department}
                    onChange={(e) => setForm({ ...form, department: e.target.value })}
                  />
                </div>
                <div>
                  <label className={labelCls}>Full Marks</label>
                  <input
                    type="number"
                    min={1}
                    className={inputCls}
                    value={form.totalMarks}
                    onChange={(e) => setForm({ ...form, totalMarks: Number(e.target.value) })}
                  />
                </div>
                <div>
                  <label className={labelCls}>Pass Marks</label>
                  <input
                    type="number"
                    min={0}
                    className={inputCls}
                    value={form.passMarks}
                    onChange={(e) => setForm({ ...form, passMarks: Number(e.target.value) })}
                  />
                </div>
                <div>
                  <label className={labelCls}>Credits</label>
                  <input
                    type="number"
                    min={1}
                    className={inputCls}
                    value={form.credits}
                    onChange={(e) => setForm({ ...form, credits: Number(e.target.value) })}
                  />
                </div>
                <div>
                  <label className={labelCls}>Assigned Teacher</label>
                  <select
                    className={inputCls}
                    value={form.teacherId}
                    onChange={(e) => {
                      const t = teachers.find((x) => x._id === e.target.value);
                      setForm({
                        ...form,
                        teacherId: e.target.value,
                        teacherName: t?.fullName || "",
                      });
                    }}
                  >
                    <option value="">Unassigned</option>
                    {teachers.map((t) => (
                      <option key={t._id} value={t._id}>
                        {t.fullName}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className={labelCls}>Description</label>
                  <textarea
                    rows={2}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                  />
                </div>
              </Modal.Body>
              <Modal.Footer className="mt-4">
                <Button type="button" variant="tertiary" onPress={() => setModalOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" isPending={saving} className="bg-indigo-600 text-white">
                  {editing ? "Update Subject" : "Create Subject"}
                </Button>
              </Modal.Footer>
            </form>
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete Subject?"
        description={`Remove ${deleteTarget?.code} — ${deleteTarget?.name} permanently?`}
        confirmLabel="Delete Subject"
        loading={deleting}
        onConfirm={handleDelete}
      />
    </div>
  );
}
