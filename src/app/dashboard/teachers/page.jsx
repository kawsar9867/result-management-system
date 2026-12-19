"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Eye, Mail, Pencil, Phone, Plus, Search, Trash2, UserCheck } from "lucide-react";
import { Avatar, Button, Chip } from "@heroui/react";
import toast from "react-hot-toast";
import { useAuth } from "@/context/AuthContext";
import { apiFetch } from "@/lib/api";
import { canWrite } from "@/lib/rbac";
import { PageHeader } from "@/components/shared/PageHeader";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { TableSkeleton } from "@/components/shared/LoadingSkeleton";
import { EmptyState } from "@/components/shared/EmptyState";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { TeacherFormModal } from "@/components/teachers/TeacherFormModal";

export default function TeachersPage() {
  const { user } = useAuth();
  const writable = canWrite(user?.role, "teachers");

  const [teachers, setTeachers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("All");
  const [formOpen, setFormOpen] = useState(false);
  const [editingTeacher, setEditingTeacher] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadTeachers = useCallback(async () => {
    const qs = new URLSearchParams({ search, status });
    const res = await apiFetch(`/api/teachers?${qs.toString()}`);
    const data = await res.json();
    if (!res.ok) throw new Error(data.error);
    return data.teachers || [];
  }, [search, status]);

  const fetchTeachers = useCallback(async () => {
    setLoading(true);
    try {
      const list = await loadTeachers();
      setTeachers(list);
    } catch (err) {
      toast.error(err.message || "Failed to load teachers");
    } finally {
      setLoading(false);
    }
  }, [loadTeachers]);

  useEffect(() => {
    let active = true;
    loadTeachers()
      .then((list) => {
        if (active) setTeachers(list);
      })
      .catch((err) => {
        if (active) toast.error(err.message || "Failed to load teachers");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [loadTeachers]);

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await apiFetch(`/api/teachers/${deleteTarget._id}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      toast.success("Teacher removed");
      setDeleteTarget(null);
      fetchTeachers();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Teachers & Faculty"
        description="Manage faculty profiles, subject specializations, and assigned classes"
        actions={
          writable && (
            <Button
              size="sm"
              className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white"
              onPress={() => {
                setEditingTeacher(null);
                setFormOpen(true);
              }}
            >
              <Plus className="mr-1.5 h-4 w-4" />
              Add Teacher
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
            placeholder="Search teachers by name, ID, email, or subject..."
            className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 text-sm focus:border-blue-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
          />
        </div>
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="h-10 rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm sm:w-48 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
        >
          <option value="All">All Statuses</option>
          <option value="Active">Active</option>
          <option value="On Leave">On Leave</option>
          <option value="Inactive">Inactive</option>
        </select>
      </div>

      {loading ? (
        <TableSkeleton rows={5} />
      ) : teachers.length === 0 ? (
        <EmptyState
          icon={UserCheck}
          title="No teachers found"
          description="Try clearing your search or add a new faculty member."
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {teachers.map((teacher) => {
            const initials = teacher.fullName
              .replace(/^(Prof\.|Dr\.)\s+/, "")
              .split(" ")
              .map((n) => n[0])
              .slice(0, 2)
              .join("");
            return (
              <div
                key={teacher._id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition-all hover:shadow-md dark:border-slate-800 dark:bg-slate-900"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <Avatar size="md" color="accent">
                        <Avatar.Fallback>{initials}</Avatar.Fallback>
                      </Avatar>
                      <div>
                        <Link
                          href={`/dashboard/teachers/${teacher._id}`}
                          className="font-semibold text-slate-900 hover:text-blue-600 dark:text-white dark:hover:text-blue-400"
                        >
                          {teacher.fullName}
                        </Link>
                        <p className="font-mono text-xs text-blue-600 dark:text-blue-400">
                          {teacher.teacherId}
                        </p>
                      </div>
                    </div>
                    <StatusBadge status={teacher.status} />
                  </div>

                  <p className="mt-3 text-xs font-medium text-slate-700 dark:text-slate-300">
                    {teacher.qualification || "Faculty Member"}
                  </p>
                  <p className="text-xs text-slate-500">{teacher.specialization}</p>

                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {(teacher.subjects || []).map((subj) => (
                      <Chip key={subj} size="sm" variant="soft" color="accent">
                        <Chip.Label>{subj}</Chip.Label>
                      </Chip>
                    ))}
                    {(teacher.assignedClasses || []).map((cls) => (
                      <Chip key={cls} size="sm" variant="soft" color="default">
                        <Chip.Label>{cls}</Chip.Label>
                      </Chip>
                    ))}
                  </div>

                  <div className="mt-4 space-y-1.5 border-t border-slate-100 pt-3 text-xs text-slate-500 dark:border-slate-800">
                    <p className="flex items-center gap-2">
                      <Mail className="h-3.5 w-3.5 text-slate-400" />
                      {teacher.email}
                    </p>
                    <p className="flex items-center gap-2">
                      <Phone className="h-3.5 w-3.5 text-slate-400" />
                      {teacher.phone}
                    </p>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 dark:border-slate-800">
                  <Link
                    href={`/dashboard/teachers/${teacher._id}`}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:underline dark:text-blue-400"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    View Details
                  </Link>
                  {writable && (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingTeacher(teacher);
                          setFormOpen(true);
                        }}
                        className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                        aria-label="Edit teacher"
                        title="Edit teacher"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(teacher)}
                        className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 dark:border-slate-700 dark:text-slate-300"
                        aria-label="Delete teacher"
                        title="Delete teacher"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <TeacherFormModal
        isOpen={formOpen}
        onOpenChange={setFormOpen}
        initialTeacher={editingTeacher}
        onSaved={fetchTeachers}
      />

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete Teacher Profile?"
        description={`Remove ${deleteTarget?.fullName} (${deleteTarget?.teacherId}) from faculty records?`}
        confirmLabel="Delete Teacher"
        loading={deleting}
        onConfirm={handleDelete}
      />
    </div>
  );
}
