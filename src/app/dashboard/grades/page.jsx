"use client";

import { useCallback, useEffect, useState } from "react";
import { CheckCircle2, Pencil, Plus, Scale, Star, Trash2 } from "lucide-react";
import { Button, Chip, Modal } from "@heroui/react";
import toast from "react-hot-toast";
import { useAuth } from "@/context/AuthContext";
import { apiFetch } from "@/lib/api";
import { canWrite } from "@/lib/rbac";
import { DEFAULT_GRADING_RULES } from "@/utils/grades";
import { PageHeader } from "@/components/shared/PageHeader";
import { TableSkeleton } from "@/components/shared/LoadingSkeleton";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";

const EMPTY_SCALE = {
  name: "",
  description: "",
  maxGpa: 5.0,
  isDefault: false,
  rules: DEFAULT_GRADING_RULES.map((r) => ({ ...r })),
};

export default function GradeManagementPage() {
  const { user } = useAuth();
  const writable = canWrite(user?.role, "grades");

  const [scales, setScales] = useState([]);
  const [defaultScale, setDefaultScale] = useState(null);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_SCALE);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchScales = useCallback(async () => {
    const res = await apiFetch("/api/grades");
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || data.error || "Failed to load grading scales");
    return data;
  }, []);

  const loadScales = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchScales();
      setScales(data.scales || []);
      setDefaultScale(data.defaultScale || null);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [fetchScales]);

  useEffect(() => {
    let active = true;
    fetchScales()
      .then((data) => {
        if (!active) return;
        setScales(data.scales || []);
        setDefaultScale(data.defaultScale || null);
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
  }, [fetchScales]);

  const openModal = (scale = null) => {
    setEditing(scale && scale._id ? scale : null);
    setForm(
      scale
        ? {
            name: scale.name || "",
            description: scale.description || "",
            maxGpa: Number(scale.maxGpa || 5.0),
            isDefault: Boolean(scale.isDefault),
            rules: (scale.rules || DEFAULT_GRADING_RULES).map((r) => ({ ...r })),
          }
        : { ...EMPTY_SCALE, rules: DEFAULT_GRADING_RULES.map((r) => ({ ...r })) }
    );
    setModalOpen(true);
  };

  const updateRule = (idx, field, value) => {
    setForm((prev) => {
      const next = [...prev.rules];
      next[idx] = { ...next[idx], [field]: value };
      return { ...prev, rules: next };
    });
  };

  const addRule = () => {
    setForm((prev) => ({
      ...prev,
      rules: [
        ...prev.rules,
        { minMarks: 0, maxMarks: 0, grade: "", gradePoint: 0, isPass: true },
      ],
    }));
  };

  const removeRule = (idx) => {
    setForm((prev) => ({
      ...prev,
      rules: prev.rules.filter((_, i) => i !== idx),
    }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const url = editing ? `/api/grades/${editing._id}` : "/api/grades";
      const method = editing ? "PATCH" : "POST";
      const res = await apiFetch(url, {
        method,
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || data.error || "Failed to save grading scale");
      toast.success(data.message || "Grading scale saved");
      setModalOpen(false);
      loadScales();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const makeDefault = async (scale) => {
    try {
      const res = await apiFetch(`/api/grades/${scale._id}/default`, { method: "PATCH" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || data.error);
      toast.success(data.message);
      loadScales();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await apiFetch(`/api/grades/${deleteTarget._id}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || data.error);
      toast.success("Grading scale deleted");
      setDeleteTarget(null);
      loadScales();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setDeleting(false);
    }
  };

  const activeList = scales.length > 0 ? scales : defaultScale ? [defaultScale] : [];
  const inputCls =
    "h-9 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white";

  return (
    <div className="space-y-6">
      <PageHeader
        title="Grade Management"
        description="Configure grading scales, GPA points, and pass/fail thresholds used automatically in result calculation"
        actions={
          writable && (
            <Button size="sm" className="bg-indigo-600 text-white" onPress={() => openModal()}>
              <Plus className="mr-1.5 h-4 w-4" /> New Grading Scale
            </Button>
          )
        }
      />

      {loading ? (
        <TableSkeleton rows={5} />
      ) : (
        <div className="space-y-6">
          {activeList.map((scale) => (
            <div
              key={scale._id || "built-in-default"}
              className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="flex flex-col gap-3 border-b border-slate-200/80 p-5 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800">
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400">
                    <Scale className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-base font-bold text-slate-900 dark:text-white">
                        {scale.name}
                      </h2>
                      {scale.isDefault && (
                        <Chip size="sm" variant="soft" color="accent">
                          <Star className="mr-1 h-3 w-3" />
                          <Chip.Label>Active Default</Chip.Label>
                        </Chip>
                      )}
                      {scale.isBuiltInDefault && (
                        <Chip size="sm" variant="soft" color="warning">
                          <Chip.Label>Built-in Fallback</Chip.Label>
                        </Chip>
                      )}
                    </div>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                      {scale.description || `Maximum GPA: ${Number(scale.maxGpa || 5).toFixed(2)}`}
                    </p>
                  </div>
                </div>

                {writable && scale._id && (
                  <div className="flex flex-wrap items-center gap-2">
                    {!scale.isDefault && (
                      <Button size="sm" variant="secondary" onPress={() => makeDefault(scale)}>
                        <CheckCircle2 className="mr-1.5 h-3.5 w-3.5" /> Set Default
                      </Button>
                    )}
                    <button
                      type="button"
                      onClick={() => openModal(scale)}
                      className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-100 hover:text-indigo-600 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                      aria-label="Edit grading scale"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(scale)}
                      className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-rose-950/40"
                      aria-label="Delete grading scale"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                )}
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:bg-slate-950/60 dark:text-slate-400">
                    <tr>
                      <th className="px-5 py-3">Marks Range (%)</th>
                      <th className="px-5 py-3">Letter Grade</th>
                      <th className="px-5 py-3">Grade Point (GPA)</th>
                      <th className="px-5 py-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {(scale.rules || []).map((rule, idx) => (
                      <tr key={`${rule.grade}-${idx}`}>
                        <td className="px-5 py-3 font-medium text-slate-800 dark:text-slate-200">
                          {rule.minMarks} – {Math.round(rule.maxMarks)}
                        </td>
                        <td className="px-5 py-3">
                          <span
                            className={`inline-flex h-7 min-w-10 items-center justify-center rounded-lg px-2 text-xs font-bold ${
                              rule.isPass === false || rule.grade === "F"
                                ? "bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300"
                                : "bg-indigo-50 text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300"
                            }`}
                          >
                            {rule.grade}
                          </span>
                        </td>
                        <td className="px-5 py-3 font-mono font-semibold text-slate-900 dark:text-white">
                          {Number(rule.gradePoint).toFixed(2)}
                        </td>
                        <td className="px-5 py-3">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                              rule.isPass === false || rule.grade === "F"
                                ? "bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300"
                                : "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300"
                            }`}
                          >
                            {rule.isPass === false || rule.grade === "F" ? "Fail" : "Pass"}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create / Edit Grading Scale Modal */}
      <Modal.Backdrop isOpen={modalOpen} onOpenChange={setModalOpen}>
        <Modal.Container size="lg" placement="auto">
          <Modal.Dialog className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
            <Modal.CloseTrigger />
            <Modal.Header>
              <Modal.Heading>
                {editing ? `Edit Scale — ${editing.name}` : "Create Grading Scale"}
              </Modal.Heading>
            </Modal.Header>
            <form onSubmit={handleSave}>
              <Modal.Body className="space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Scale Name *
                    </label>
                    <input
                      required
                      className={inputCls}
                      placeholder="e.g., Standard 5.00 GPA"
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Maximum GPA
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="1"
                      className={inputCls}
                      value={form.maxGpa}
                      onChange={(e) => setForm({ ...form, maxGpa: Number(e.target.value) })}
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Description
                    </label>
                    <input
                      className={inputCls}
                      placeholder="Describe where this grading scale applies"
                      value={form.description}
                      onChange={(e) => setForm({ ...form, description: e.target.value })}
                    />
                  </div>
                </div>

                <label className="flex items-center gap-2 text-sm font-medium text-slate-700 dark:text-slate-300">
                  <input
                    type="checkbox"
                    checked={form.isDefault}
                    onChange={(e) => setForm({ ...form, isDefault: e.target.checked })}
                    className="h-4 w-4 rounded border-slate-300 text-indigo-600"
                  />
                  Set as active default grading scale
                </label>

                <div className="space-y-2 border-t border-slate-200 pt-4 dark:border-slate-800">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Grade Bands
                    </p>
                    <Button type="button" size="sm" variant="secondary" onPress={addRule}>
                      <Plus className="mr-1 h-3.5 w-3.5" /> Add Band
                    </Button>
                  </div>

                  {form.rules.map((r, idx) => (
                    <div
                      key={idx}
                      className="grid grid-cols-12 items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 p-2.5 dark:border-slate-800 dark:bg-slate-950"
                    >
                      <input
                        type="number"
                        step="0.01"
                        placeholder="Min"
                        className={`${inputCls} col-span-3`}
                        value={r.minMarks}
                        onChange={(e) => updateRule(idx, "minMarks", Number(e.target.value))}
                      />
                      <input
                        type="number"
                        step="0.01"
                        placeholder="Max"
                        className={`${inputCls} col-span-3`}
                        value={r.maxMarks}
                        onChange={(e) => updateRule(idx, "maxMarks", Number(e.target.value))}
                      />
                      <input
                        required
                        placeholder="Grade"
                        className={`${inputCls} col-span-2`}
                        value={r.grade}
                        onChange={(e) => updateRule(idx, "grade", e.target.value)}
                      />
                      <input
                        type="number"
                        step="0.01"
                        placeholder="GP"
                        className={`${inputCls} col-span-2`}
                        value={r.gradePoint}
                        onChange={(e) => updateRule(idx, "gradePoint", Number(e.target.value))}
                      />
                      <div className="col-span-2 flex items-center justify-end gap-1.5">
                        <label className="text-[11px] text-slate-500">
                          <input
                            type="checkbox"
                            checked={r.isPass !== false}
                            onChange={(e) => updateRule(idx, "isPass", e.target.checked)}
                            className="mr-1"
                          />
                          Pass
                        </label>
                        {form.rules.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removeRule(idx)}
                            className="rounded p-1 text-rose-500 hover:bg-rose-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </Modal.Body>
              <Modal.Footer className="mt-4">
                <Button type="button" variant="tertiary" onPress={() => setModalOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" isPending={saving} className="bg-indigo-600 text-white">
                  {editing ? "Update Scale" : "Save Scale"}
                </Button>
              </Modal.Footer>
            </form>
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete Grading Scale?"
        description={`Remove "${deleteTarget?.name}"? Existing stored results will not be altered.`}
        confirmLabel="Delete Scale"
        loading={deleting}
        onConfirm={handleDelete}
      />
    </div>
  );
}
