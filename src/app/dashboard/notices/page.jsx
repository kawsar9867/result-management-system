"use client";

import { useCallback, useEffect, useState } from "react";
import { Calendar, Megaphone, Pencil, Pin, Plus, Search, Trash2 } from "lucide-react";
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

const EMPTY_NOTICE = {
  title: "",
  content: "",
  category: "Academic",
  priority: "Normal",
  isPinned: false,
  publishDate: new Date().toISOString().split("T")[0],
  expiryDate: "",
  audience: "All",
};

export default function NoticesPage() {
  const { user } = useAuth();
  const writable = canWrite(user?.role, "notices");

  const [notices, setNotices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_NOTICE);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchNotices = useCallback(async () => {
    const qs = new URLSearchParams({ category, search });
    const res = await apiFetch(`/api/notices?${qs.toString()}`);
    const data = await res.json();
    if (!res.ok) throw new Error(data.error);
    return data.notices || [];
  }, [category, search]);

  const loadNotices = useCallback(async () => {
    setLoading(true);
    try {
      const list = await fetchNotices();
      setNotices(list);
    } catch (err) {
      toast.error(err.message || "Failed to load notices");
    } finally {
      setLoading(false);
    }
  }, [fetchNotices]);

  useEffect(() => {
    let active = true;
    fetchNotices()
      .then((list) => {
        if (active) setNotices(list);
      })
      .catch((err) => {
        if (active) toast.error(err.message || "Failed to load notices");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [fetchNotices]);

  const openModal = (notice = null) => {
    setEditing(notice);
    setForm(notice ? { ...EMPTY_NOTICE, ...notice } : { ...EMPTY_NOTICE });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const url = editing ? `/api/notices/${editing._id}` : "/api/notices";
      const method = editing ? "PUT" : "POST";
      const res = await apiFetch(url, {
        method,
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || data.error || "Failed to save notice");
      toast.success(data.message || "Notice saved");
      setModalOpen(false);
      loadNotices();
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
      const res = await apiFetch(`/api/notices/${deleteTarget._id}`, { method: "DELETE" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || data.error || "Failed to delete notice");
      toast.success("Notice removed");
      setDeleteTarget(null);
      loadNotices();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Notices & Announcements"
        description="Publish official campus announcements, exam alerts, fee deadlines, and events"
        actions={
          writable && (
            <Button
              size="sm"
              className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white"
              onPress={() => openModal(null)}
            >
              <Plus className="mr-1.5 h-4 w-4" />
              Create Notice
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
            placeholder="Search announcements..."
            className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white"
          />
        </div>
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="h-10 rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm sm:w-52 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
        >
          <option value="All">All Categories</option>
          <option value="Academic">Academic</option>
          <option value="Examination">Examination</option>
          <option value="Event">Event</option>
          <option value="Fee">Fee</option>
          <option value="Urgent">Urgent</option>
          <option value="General">General</option>
        </select>
      </div>

      {loading ? (
        <TableSkeleton rows={4} />
      ) : notices.length === 0 ? (
        <EmptyState icon={Megaphone} title="No announcements posted" />
      ) : (
        <div className="space-y-4">
          {notices.map((n) => (
            <div
              key={n._id}
              className={`rounded-2xl border bg-white p-5 shadow-sm transition-all dark:bg-slate-900 ${
                n.isPinned || n.priority === "High"
                  ? "border-blue-300/80 ring-1 ring-blue-500/15 dark:border-blue-800"
                  : "border-slate-200/80 dark:border-slate-800"
              }`}
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    {n.isPinned && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-blue-600 px-2.5 py-0.5 text-[11px] font-semibold text-white">
                        <Pin className="h-3 w-3" /> Pinned
                      </span>
                    )}
                    <Chip size="sm" variant="soft" color="accent">
                      <Chip.Label>{n.category}</Chip.Label>
                    </Chip>
                    <StatusBadge status={n.priority} />
                    <Chip size="sm" variant="soft" color="default">
                      <Chip.Label>Audience: {n.audience}</Chip.Label>
                    </Chip>
                  </div>

                  <h3 className="text-lg font-bold text-slate-900 dark:text-white">{n.title}</h3>
                  <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                    {n.content}
                  </p>
                  <p className="flex items-center gap-2 text-xs text-slate-400">
                    <Calendar className="h-3.5 w-3.5" />
                    Published {n.publishDate} • By {n.authorName}
                  </p>
                </div>

                {writable && (
                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => openModal(n)}
                      className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300"
                      aria-label="Edit notice"
                      title="Edit notice"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(n)}
                      className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 dark:border-slate-700 dark:text-slate-300"
                      aria-label="Delete notice"
                      title="Delete notice"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                )}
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
              <Modal.Heading>{editing ? "Edit Notice" : "Publish New Notice"}</Modal.Heading>
            </Modal.Header>
            <form onSubmit={handleSave}>
              <Modal.Body className="space-y-3.5">
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Title *
                  </label>
                  <input
                    required
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Category
                    </label>
                    <select
                      value={form.category}
                      onChange={(e) => setForm({ ...form, category: e.target.value })}
                      className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                    >
                      <option value="Academic">Academic</option>
                      <option value="Examination">Examination</option>
                      <option value="Event">Event</option>
                      <option value="Fee">Fee</option>
                      <option value="Urgent">Urgent</option>
                      <option value="General">General</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Priority
                    </label>
                    <select
                      value={form.priority}
                      onChange={(e) => setForm({ ...form, priority: e.target.value })}
                      className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                    >
                      <option value="Normal">Normal</option>
                      <option value="High">High</option>
                      <option value="Low">Low</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Audience
                    </label>
                    <select
                      value={form.audience}
                      onChange={(e) => setForm({ ...form, audience: e.target.value })}
                      className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                    >
                      <option value="All">All</option>
                      <option value="Students">Students</option>
                      <option value="Teachers">Teachers</option>
                      <option value="Staff">Staff</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Publish Date
                    </label>
                    <input
                      type="date"
                      value={form.publishDate}
                      onChange={(e) => setForm({ ...form, publishDate: e.target.value })}
                      className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                    />
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Announcement Details *
                  </label>
                  <textarea
                    rows={4}
                    required
                    value={form.content}
                    onChange={(e) => setForm({ ...form, content: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  />
                </div>
                <label className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
                  <input
                    type="checkbox"
                    checked={form.isPinned}
                    onChange={(e) => setForm({ ...form, isPinned: e.target.checked })}
                    className="h-4 w-4 rounded accent-blue-600"
                  />
                  Pin as important announcement highlight
                </label>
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
                  {editing ? "Update Notice" : "Publish Notice"}
                </Button>
              </Modal.Footer>
            </form>
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete Notice?"
        description={`Remove "${deleteTarget?.title}"?`}
        confirmLabel="Delete"
        loading={deleting}
        onConfirm={handleDelete}
      />
    </div>
  );
}
