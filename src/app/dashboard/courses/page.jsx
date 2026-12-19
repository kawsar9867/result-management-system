"use client";

import { useCallback, useEffect, useState } from "react";
import { BookOpen, Pencil, Plus, Search, Trash2, Users } from "lucide-react";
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

const EMPTY_COURSE = {
  courseCode: "",
  title: "",
  description: "",
  credits: 4,
  department: "Mathematics",
  className: "Grade 10",
  teacherId: "",
  teacherName: "",
  subjects: "",
  enrolledCount: 40,
  status: "Active",
};

export default function CoursesPage() {
  const { user } = useAuth();
  const writable = canWrite(user?.role, "courses");

  const [courses, setCourses] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [className, setClassName] = useState("All");

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_COURSE);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchCoursesAndTeachers = useCallback(async () => {
    const qs = new URLSearchParams({ search, className });
    const [cRes, tRes] = await Promise.all([
      apiFetch(`/api/courses?${qs.toString()}`),
      apiFetch("/api/teachers"),
    ]);
    const cData = await cRes.json();
    const tData = await tRes.json();
    if (!cRes.ok) throw new Error(cData.error);
    return { courses: cData.courses || [], teachers: tData.teachers || [] };
  }, [search, className]);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetchCoursesAndTeachers();
      setCourses(res.courses);
      setTeachers(res.teachers);
    } catch (err) {
      toast.error(err.message || "Failed to load courses");
    } finally {
      setLoading(false);
    }
  }, [fetchCoursesAndTeachers]);

  useEffect(() => {
    let active = true;
    fetchCoursesAndTeachers()
      .then((res) => {
        if (!active) return;
        setCourses(res.courses);
        setTeachers(res.teachers);
      })
      .catch((err) => {
        if (active) toast.error(err.message || "Failed to load courses");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [fetchCoursesAndTeachers]);

  const openModal = (course = null) => {
    setEditing(course);
    if (course) {
      setForm({
        ...EMPTY_COURSE,
        ...course,
        subjects: Array.isArray(course.subjects)
          ? course.subjects.join(", ")
          : course.subjects || "",
      });
    } else {
      setForm({
        ...EMPTY_COURSE,
        teacherId: teachers[0]?._id || "",
        teacherName: teachers[0]?.fullName || "",
      });
    }
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const url = editing ? `/api/courses/${editing._id}` : "/api/courses";
      const method = editing ? "PUT" : "POST";
      const res = await apiFetch(url, {
        method,
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || data.error || "Failed to save course");
      toast.success(data.message || "Course saved");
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
      const res = await apiFetch(`/api/courses/${deleteTarget._id}`, { method: "DELETE" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || data.error || "Failed to delete course");
      toast.success("Course deleted");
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
        title="Courses & Curriculum"
        description="Manage courses, assign faculty instructors, subjects, and student enrollment counts"
        actions={
          writable && (
            <Button
              size="sm"
              className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white"
              onPress={() => openModal(null)}
            >
              <Plus className="mr-1.5 h-4 w-4" />
              Create Course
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
            placeholder="Search courses by title, code, or teacher..."
            className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white"
          />
        </div>
        <select
          value={className}
          onChange={(e) => setClassName(e.target.value)}
          className="h-10 rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm sm:w-48 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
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
      ) : courses.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title="No courses available"
          description="Create your first course and assign an instructor."
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {courses.map((course) => (
            <div
              key={course._id}
              className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition-all hover:shadow-md dark:border-slate-800 dark:bg-slate-900"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <span className="rounded-lg bg-blue-50 px-2.5 py-1 font-mono text-xs font-bold text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">
                    {course.courseCode}
                  </span>
                  <StatusBadge status={course.status} />
                </div>

                <h3 className="mt-3 text-base font-bold text-slate-900 dark:text-white">
                  {course.title}
                </h3>
                <p className="mt-1 line-clamp-2 text-xs text-slate-500 dark:text-slate-400">
                  {course.description || "Structured academic curriculum."}
                </p>

                <div className="mt-3 flex flex-wrap gap-1.5">
                  {(course.subjects || []).map((s) => (
                    <Chip key={s} size="sm" variant="soft" color="accent">
                      <Chip.Label>{s}</Chip.Label>
                    </Chip>
                  ))}
                </div>

                <div className="mt-4 grid grid-cols-2 gap-2 rounded-xl bg-slate-50 p-3 text-xs dark:bg-slate-950">
                  <div>
                    <p className="text-slate-400">Class</p>
                    <p className="font-semibold text-slate-800 dark:text-slate-200">
                      {course.className}
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-400">Credits</p>
                    <p className="font-semibold text-slate-800 dark:text-slate-200">
                      {course.credits} Credits
                    </p>
                  </div>
                  <div className="col-span-2">
                    <p className="text-slate-400">Instructor</p>
                    <p className="font-semibold text-slate-800 dark:text-slate-200">
                      {course.teacherName || "Unassigned"}
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 dark:border-slate-800">
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500">
                  <Users className="h-3.5 w-3.5 text-blue-600" />
                  {course.enrolledCount || 0} enrolled
                </span>
                {writable && (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => openModal(course)}
                      aria-label="Edit course"
                      title="Edit course"
                      className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(course)}
                      aria-label="Delete course"
                      title="Delete course"
                      className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 dark:border-slate-700 dark:text-slate-300"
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

      <Modal.Backdrop isOpen={modalOpen} onOpenChange={setModalOpen}>
        <Modal.Container size="lg" placement="auto">
          <Modal.Dialog className="sm:max-w-xl">
            <Modal.CloseTrigger />
            <Modal.Header>
              <Modal.Heading>{editing ? "Edit Course" : "Create New Course"}</Modal.Heading>
            </Modal.Header>
            <form onSubmit={handleSave}>
              <Modal.Body className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className={labelCls}>Course Code *</label>
                  <input
                    required
                    className={inputCls}
                    placeholder="MTH-201"
                    value={form.courseCode}
                    onChange={(e) => setForm({ ...form, courseCode: e.target.value })}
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
                <div className="sm:col-span-2">
                  <label className={labelCls}>Course Title *</label>
                  <input
                    required
                    className={inputCls}
                    placeholder="Advanced Mathematics & Calculus"
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                  />
                </div>
                <div>
                  <label className={labelCls}>Assign Teacher</label>
                  <select
                    className={inputCls}
                    value={form.teacherId}
                    onChange={(e) => {
                      const t = teachers.find((item) => item._id === e.target.value);
                      setForm({
                        ...form,
                        teacherId: e.target.value,
                        teacherName: t?.fullName || "",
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
                  <label className={labelCls}>Department</label>
                  <input
                    className={inputCls}
                    value={form.department}
                    onChange={(e) => setForm({ ...form, department: e.target.value })}
                  />
                </div>
                <div>
                  <label className={labelCls}>Credits</label>
                  <input
                    type="number"
                    min={1}
                    max={10}
                    className={inputCls}
                    value={form.credits}
                    onChange={(e) => setForm({ ...form, credits: Number(e.target.value) })}
                  />
                </div>
                <div>
                  <label className={labelCls}>Enrolled Students</label>
                  <input
                    type="number"
                    min={0}
                    className={inputCls}
                    value={form.enrolledCount}
                    onChange={(e) => setForm({ ...form, enrolledCount: Number(e.target.value) })}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className={labelCls}>Subjects Covered (Comma-separated)</label>
                  <input
                    className={inputCls}
                    placeholder="Algebra, Trigonometry, Calculus"
                    value={form.subjects}
                    onChange={(e) => setForm({ ...form, subjects: e.target.value })}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className={labelCls}>Description</label>
                  <textarea
                    rows={2}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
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
                  {editing ? "Update Course" : "Create Course"}
                </Button>
              </Modal.Footer>
            </form>
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete Course?"
        description={`Are you sure you want to delete ${deleteTarget?.courseCode} — ${deleteTarget?.title}?`}
        confirmLabel="Delete Course"
        loading={deleting}
        onConfirm={handleDelete}
      />
    </div>
  );
}
