"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Eye, Pencil, Plus, Search, Trash2, Users } from "lucide-react";
import { Avatar, Button, Pagination } from "@heroui/react";
import toast from "react-hot-toast";
import { useAuth } from "@/context/AuthContext";
import { apiFetch, resolveAssetUrl } from "@/lib/api";
import { canWrite } from "@/lib/rbac";
import { PageHeader } from "@/components/shared/PageHeader";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { TableSkeleton } from "@/components/shared/LoadingSkeleton";
import { EmptyState } from "@/components/shared/EmptyState";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { StudentFormModal } from "@/components/students/StudentFormModal";
import { StudentDetailModal } from "@/components/students/StudentDetailModal";

function StudentsContent() {
  const { user } = useAuth();
  const searchParams = useSearchParams();
  const writable = canWrite(user?.role, "students");

  const [students, setStudents] = useState([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState(searchParams.get("search") || "");
  const [className, setClassName] = useState("All");
  const [section, setSection] = useState("All");
  const [status, setStatus] = useState("All");

  const [formOpen, setFormOpen] = useState(searchParams.get("add") === "1");
  const [editingStudent, setEditingStudent] = useState(null);
  const [detailStudent, setDetailStudent] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadStudents = useCallback(async () => {
    const qs = new URLSearchParams({
      page: String(page),
      limit: "8",
      search,
      className,
      section,
      status,
    });
    const res = await apiFetch(`/api/students?${qs.toString()}`);
    const data = await res.json();
    if (!res.ok) throw new Error(data.error);
    return data;
  }, [page, search, className, section, status]);

  const fetchStudents = useCallback(async () => {
    setLoading(true);
    try {
      const data = await loadStudents();
      setStudents(data.students || []);
      setTotal(data.total || 0);
      setTotalPages(data.totalPages || 1);
    } catch (err) {
      toast.error(err.message || "Failed to load students");
    } finally {
      setLoading(false);
    }
  }, [loadStudents]);

  useEffect(() => {
    let active = true;
    loadStudents()
      .then((data) => {
        if (!active) return;
        setStudents(data.students || []);
        setTotal(data.total || 0);
        setTotalPages(data.totalPages || 1);
        const viewId = searchParams.get("view");
        if (viewId && data.students) {
          const match = data.students.find((s) => s._id === viewId);
          if (match) setDetailStudent(match);
        }
      })
      .catch((err) => {
        if (active) toast.error(err.message || "Failed to load students");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [loadStudents, searchParams]);

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await apiFetch(`/api/students/${deleteTarget._id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      toast.success("Student record deleted");
      setDeleteTarget(null);
      fetchStudents();
    } catch (err) {
      toast.error(err.message || "Delete failed");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Students Management"
        description={`Manage enrolled students, profiles, class assignments, and admissions (${total} total)`}
        actions={
          writable && (
            <Button
              size="sm"
              className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white"
              onPress={() => {
                setEditingStudent(null);
                setFormOpen(true);
              }}
            >
              <Plus className="mr-1.5 h-4 w-4" />
              Add New Student
            </Button>
          )
        }
      />

      {/* Search & Filters */}
      <div className="grid grid-cols-1 gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm sm:grid-cols-2 lg:grid-cols-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="relative lg:col-span-2">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setPage(1);
              setSearch(e.target.value);
            }}
            placeholder="Search by name, ID, roll no, or email..."
            className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 text-sm focus:border-blue-600  focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
          />
        </div>

        <select
          value={className}
          onChange={(e) => {
            setPage(1);
            setClassName(e.target.value);
          }}
          className="h-10 rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white"
        >
          <option value="All">All Classes</option>
          <option value="Grade 9">Grade 9</option>
          <option value="Grade 10">Grade 10</option>
          <option value="Grade 11">Grade 11</option>
          <option value="Grade 12">Grade 12</option>
        </select>

        <select
          value={section}
          onChange={(e) => {
            setPage(1);
            setSection(e.target.value);
          }}
          className="h-10 rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white"
        >
          <option value="All">All Sections</option>
          <option value="A">Section A</option>
          <option value="B">Section B</option>
          <option value="C">Section C</option>
        </select>

        <select
          value={status}
          onChange={(e) => {
            setPage(1);
            setStatus(e.target.value);
          }}
          className="h-10 rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white"
        >
          <option value="All">All Statuses</option>
          <option value="Active">Active</option>
          <option value="Inactive">Inactive</option>
          <option value="Graduated">Graduated</option>
          <option value="Suspended">Suspended</option>
        </select>
      </div>

      {/* Students Table */}
      {loading ?
        <TableSkeleton rows={6} />
      : students.length === 0 ?
        <EmptyState
          icon={Users}
          title="No students found"
          description="No student records match your current search or filter criteria."
          action={
            writable && (
              <Button
                size="sm"
                className="bg-blue-600 text-white"
                onPress={() => {
                  setEditingStudent(null);
                  setFormOpen(true);
                }}
              >
                <Plus className="mr-1.5 h-4 w-4" />
                Add First Student
              </Button>
            )
          }
        />
      : <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-left text-sm">
              <thead className="border-b border-slate-200/80 bg-slate-50/70 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-400">
                <tr>
                  <th className="px-5 py-3.5">Student</th>
                  <th className="px-4 py-3.5">Student ID</th>
                  <th className="px-4 py-3.5">Class & Roll</th>
                  <th className="px-4 py-3.5">Contact</th>
                  <th className="px-4 py-3.5">Guardian</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {students.map((stu) => {
                  const initials = stu.fullName
                    .split(" ")
                    .map((n) => n[0])
                    .slice(0, 2)
                    .join("");
                  return (
                    <tr
                      key={stu._id}
                      className="transition-colors hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                    >
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <Avatar size="sm" color="accent">
                            {stu.profileImage && (
                              <Avatar.Image
                                src={resolveAssetUrl(stu.profileImage)}
                                alt={stu.fullName}
                              />
                            )}
                            <Avatar.Fallback>{initials}</Avatar.Fallback>
                          </Avatar>
                          <div>
                            <p className="font-semibold text-slate-900 dark:text-white">
                              {stu.fullName}
                            </p>
                            <p className="text-xs text-slate-500">
                              {stu.gender}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 font-mono text-xs font-semibold text-blue-600 dark:text-blue-400">
                        {stu.studentId}
                      </td>
                      <td className="px-4 py-3.5 text-xs">
                        <p className="font-medium text-slate-800 dark:text-slate-200">
                          {stu.className} - Sec {stu.section}
                        </p>
                        <p className="text-slate-500">
                          Roll: {stu.rollNumber || "—"}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 text-xs">
                        <p className="text-slate-700 dark:text-slate-300">
                          {stu.email}
                        </p>
                        <p className="text-slate-500">{stu.phone}</p>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-600 dark:text-slate-300">
                        {stu.fatherName || "—"}
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusBadge status={stu.status} />
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setDetailStudent(stu)}
                            title="View Details"
                            className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100 hover:text-blue-600 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                          >
                            <Eye className="h-4 w-4" />
                          </button>
                          {writable && (
                            <>
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingStudent(stu);
                                  setFormOpen(true);
                                }}
                                title="Edit Student"
                                className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100 hover:text-indigo-600 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                              >
                                <Pencil className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeleteTarget(stu)}
                                title="Delete Student"
                                className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-rose-950/40"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Pagination Footer */}
          <div className="flex flex-col items-center justify-between gap-3 border-t border-slate-200/80 px-5 py-3.5 sm:flex-row dark:border-slate-800">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Page {page} of {totalPages} ({total} students)
            </p>
            <Pagination>
              <Pagination.Content>
                <Pagination.Item>
                  <Pagination.Previous
                    isDisabled={page <= 1}
                    onPress={() => setPage((p) => Math.max(1, p - 1))}
                  >
                    <Pagination.PreviousIcon />
                    <span>Previous</span>
                  </Pagination.Previous>
                </Pagination.Item>
                {Array.from({ length: totalPages }, (_, i) => i + 1).map(
                  (p) => (
                    <Pagination.Item key={p}>
                      <Pagination.Link
                        isActive={p === page}
                        onPress={() => setPage(p)}
                      >
                        {p}
                      </Pagination.Link>
                    </Pagination.Item>
                  ),
                )}
                <Pagination.Item>
                  <Pagination.Next
                    isDisabled={page >= totalPages}
                    onPress={() => setPage((p) => Math.min(totalPages, p + 1))}
                  >
                    <span>Next</span>
                    <Pagination.NextIcon />
                  </Pagination.Next>
                </Pagination.Item>
              </Pagination.Content>
            </Pagination>
          </div>
        </div>
      }

      <StudentFormModal
        isOpen={formOpen}
        onOpenChange={setFormOpen}
        initialStudent={editingStudent}
        onSaved={fetchStudents}
      />

      <StudentDetailModal
        student={detailStudent}
        isOpen={Boolean(detailStudent)}
        onOpenChange={(open) => !open && setDetailStudent(null)}
        onEdit={
          writable ?
            (stu) => {
              setEditingStudent(stu);
              setFormOpen(true);
            }
          : null
        }
      />

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete Student Record?"
        description={`Are you sure you want to permanently remove ${deleteTarget?.fullName} (${deleteTarget?.studentId})?`}
        confirmLabel="Delete Student"
        loading={deleting}
        onConfirm={handleDelete}
      />
    </div>
  );
}

export default function StudentsPage() {
  return (
    <Suspense fallback={<TableSkeleton rows={6} />}>
      <StudentsContent />
    </Suspense>
  );
}
