"use client";

import { useCallback, useEffect, useState } from "react";
import { Layers, Pencil, Plus, Trash2, Users } from "lucide-react";
import { Button, Chip, Modal } from "@heroui/react";
import toast from "react-hot-toast";
import { useAuth } from "@/context/AuthContext";
import { apiFetch } from "@/lib/api";
import { canWrite } from "@/lib/rbac";
import { PageHeader } from "@/components/shared/PageHeader";
import { TableSkeleton } from "@/components/shared/LoadingSkeleton";
import { EmptyState } from "@/components/shared/EmptyState";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";

const EMPTY_CLASS = {
  name: "",
  gradeLevel: 10,
  sections: "A, B",
  classTeacherId: "",
  classTeacherName: "",
  roomNumber: "",
  capacity: 55,
  academicYear: "2026-2027",
  subjects: "Mathematics, English, Science",
};

export default function ClassesPage() {
  const { user } = useAuth();
  const writable = canWrite(user?.role, "classes");

  const [classes, setClasses] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_CLASS);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchClassesAndTeachers = useCallback(async () => {
    const [cRes, tRes] = await Promise.all([
      apiFetch("/api/classes"),
      apiFetch("/api/teachers"),
    ]);
    const cData = await cRes.json();
    const tData = await tRes.json();
    if (!cRes.ok) throw new Error(cData.error);
    return { classes: cData.classes || [], teachers: tData.teachers || [] };
  }, []);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetchClassesAndTeachers();
      setClasses(res.classes);
      setTeachers(res.teachers);
    } catch (err) {
      toast.error(err.message || "Failed to load classes");
    } finally {
      setLoading(false);
    }
  }, [fetchClassesAndTeachers]);

  useEffect(() => {
    let active = true;
    fetchClassesAndTeachers()
      .then((res) => {
        if (!active) return;
        setClasses(res.classes);
        setTeachers(res.teachers);
      })
      .catch((err) => {
        if (active) toast.error(err.message || "Failed to load classes");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [fetchClassesAndTeachers]);

  const openModal = (item = null) => {
    setEditing(item);
    if (item) {
      setForm({
        ...EMPTY_CLASS,
        ...item,
        sections: Array.isArray(item.sections) ? item.sections.join(", ") : item.sections || "A, B",
        subjects: Array.isArray(item.subjects) ? item.subjects.join(", ") : item.subjects || "",
      });
    } else {
      setForm(EMPTY_CLASS);
    }
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const url = editing ? `/api/classes/${editing._id}` : "/api/classes";
      const method = editing ? "PUT" : "POST";
      const res = await apiFetch(url, {
        method,
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      toast.success(data.message || "Class saved");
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
      const res = await apiFetch(`/api/classes/${deleteTarget._id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Failed to delete class");
      toast.success("Class removed");
      setDeleteTarget(null);
      loadData();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setDeleting(false);
    }
  };

  const inputCls =
    "h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white";
  const labelCls =
    "mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400";

  return (
    <div className="space-y-6">
      <PageHeader
        title="Classes & Sections"
        description="Manage academic grade levels, sections, room capacities, class teachers, and subjects"
        actions={
          writable && (
            <Button
              size="sm"
              className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white"
              onPress={() => openModal(null)}
            >
              <Plus className="mr-1.5 h-4 w-4" />
              Add Class
            </Button>
          )
        }
      />

      {loading ? (
        <TableSkeleton rows={4} />
      ) : classes.length === 0 ? (
        <EmptyState icon={Layers} title="No classes configured" />
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {classes.map((cls) => (
            <div
              key={cls._id}
              className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2.5">
                    <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                      {cls.name}
                    </h3>
                    <Chip size="sm" variant="soft" color="accent">
                      <Chip.Label>{cls.academicYear}</Chip.Label>
                    </Chip>
                  </div>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Room: {cls.roomNumber || "TBA"} • Class Teacher:{" "}
                    <span className="font-semibold text-slate-700 dark:text-slate-300">
                      {cls.classTeacherName || "Unassigned"}
                    </span>
                  </p>
                </div>

                {writable && (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => openModal(cls)}
                      aria-label="Edit class"
                      title="Edit class"
                      className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(cls)}
                      aria-label="Delete class"
                      title="Delete class"
                      className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 dark:border-slate-700 dark:text-slate-300"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
              </div>

              <div className="mt-4 grid grid-cols-3 gap-3 rounded-xl bg-slate-50 p-3 text-xs dark:bg-slate-950">
                <div>
                  <p className="text-slate-400">Sections</p>
                  <p className="mt-0.5 font-semibold text-slate-900 dark:text-white">
                    {(cls.sections || []).join(", ")}
                  </p>
                </div>
                <div>
                  <p className="text-slate-400">Enrolled</p>
                  <p className="mt-0.5 flex items-center gap-1 font-semibold text-blue-600 dark:text-blue-400">
                    <Users className="h-3.5 w-3.5" />
                    {cls.studentCount ?? 0} students
                  </p>
                </div>
                <div>
                  <p className="text-slate-400">Capacity</p>
                  <p className="mt-0.5 font-semibold text-slate-900 dark:text-white">
                    {cls.capacity} seats
                  </p>
                </div>
              </div>

              <div className="mt-4">
                <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Core Subjects
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {(cls.subjects || []).map((subj) => (
                    <Chip key={subj} size="sm" variant="soft" color="default">
                      <Chip.Label>{subj}</Chip.Label>
                    </Chip>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal.Backdrop isOpen={modalOpen} onOpenChange={setModalOpen}>
        <Modal.Container size="md" placement="auto">
          <Modal.Dialog className="sm:max-w-lg">
            <Modal.CloseTrigger />
            <Modal.Header>
              <Modal.Heading>{editing ? "Edit Class" : "Add Class & Sections"}</Modal.Heading>
            </Modal.Header>
            <form onSubmit={handleSave}>
              <Modal.Body className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className={labelCls}>Class Name *</label>
                  <input
                    required
                    className={inputCls}
                    placeholder="Grade 10"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                  />
                </div>
                <div>
                  <label className={labelCls}>Grade Level</label>
                  <input
                    type="number"
                    className={inputCls}
                    value={form.gradeLevel}
                    onChange={(e) => setForm({ ...form, gradeLevel: Number(e.target.value) })}
                  />
                </div>
                <div>
                  <label className={labelCls}>Sections (Comma-separated)</label>
                  <input
                    className={inputCls}
                    placeholder="A, B, C"
                    value={form.sections}
                    onChange={(e) => setForm({ ...form, sections: e.target.value })}
                  />
                </div>
                <div>
                  <label className={labelCls}>Class Teacher</label>
                  <select
                    className={inputCls}
                    value={form.classTeacherId}
                    onChange={(e) => {
                      const t = teachers.find((item) => item._id === e.target.value);
                      setForm({
                        ...form,
                        classTeacherId: e.target.value,
                        classTeacherName: t?.fullName || "",
                      });
                    }}
                  >
                    <option value="">Select Teacher</option>
                    {teachers.map((t) => (
                      <option key={t._id} value={t._id}>
                        {t.fullName}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={labelCls}>Room Number</label>
                  <input
                    className={inputCls}
                    placeholder="Block A - 204"
                    value={form.roomNumber}
                    onChange={(e) => setForm({ ...form, roomNumber: e.target.value })}
                  />
                </div>
                <div>
                  <label className={labelCls}>Seat Capacity</label>
                  <input
                    type="number"
                    className={inputCls}
                    value={form.capacity}
                    onChange={(e) => setForm({ ...form, capacity: Number(e.target.value) })}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className={labelCls}>Subjects (Comma-separated)</label>
                  <input
                    className={inputCls}
                    value={form.subjects}
                    onChange={(e) => setForm({ ...form, subjects: e.target.value })}
                  />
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
                  Save Class
                </Button>
              </Modal.Footer>
            </form>
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete Class?"
        description={`Delete ${deleteTarget?.name} and its section setup?`}
        confirmLabel="Delete Class"
        loading={deleting}
        onConfirm={handleDelete}
      />
    </div>
  );
}
