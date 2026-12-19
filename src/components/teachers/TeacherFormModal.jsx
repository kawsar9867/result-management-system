"use client";

import { useState } from "react";
import { Button, Modal } from "@heroui/react";
import toast from "react-hot-toast";

const EMPTY_FORM = {
  teacherId: "",
  fullName: "",
  email: "",
  phone: "",
  qualification: "",
  specialization: "",
  subjects: "",
  assignedClasses: "",
  joinDate: new Date().toISOString().split("T")[0],
  experienceYears: 3,
  salary: 5000,
  address: "",
  status: "Active",
  performanceScore: 92,
};

function TeacherFormInner({ initialTeacher, onOpenChange, onSaved }) {
  const [form, setForm] = useState(() =>
    initialTeacher
      ? {
          ...EMPTY_FORM,
          ...initialTeacher,
          subjects: Array.isArray(initialTeacher.subjects)
            ? initialTeacher.subjects.join(", ")
            : initialTeacher.subjects || "",
          assignedClasses: Array.isArray(initialTeacher.assignedClasses)
            ? initialTeacher.assignedClasses.join(", ")
            : initialTeacher.assignedClasses || "",
        }
      : { ...EMPTY_FORM, joinDate: new Date().toISOString().split("T")[0] }
  );
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const url = initialTeacher ? `/api/teachers/${initialTeacher._id}` : "/api/teachers";
      const method = initialTeacher ? "PUT" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save teacher");
      toast.success(data.message || "Teacher saved");
      onOpenChange(false);
      onSaved?.();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const inputCls =
    "h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white";
  const labelCls =
    "mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400";

  return (
    <form onSubmit={handleSubmit}>
      <Modal.Body className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className={labelCls}>Teacher ID (Auto if blank)</label>
          <input
            className={inputCls}
            placeholder="TCH-2026-007"
            value={form.teacherId}
            onChange={(e) => setForm({ ...form, teacherId: e.target.value })}
          />
        </div>
        <div>
          <label className={labelCls}>Full Name *</label>
          <input
            required
            className={inputCls}
            placeholder="Prof. John Doe"
            value={form.fullName}
            onChange={(e) => setForm({ ...form, fullName: e.target.value })}
          />
        </div>
        <div>
          <label className={labelCls}>Email *</label>
          <input
            type="email"
            required
            className={inputCls}
            placeholder="teacher@eduflow.edu"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
          />
        </div>
        <div>
          <label className={labelCls}>Phone *</label>
          <input
            required
            className={inputCls}
            placeholder="+1 (555) 234-5678"
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
          />
        </div>
        <div>
          <label className={labelCls}>Qualification</label>
          <input
            className={inputCls}
            placeholder="M.Sc. Mathematics"
            value={form.qualification}
            onChange={(e) => setForm({ ...form, qualification: e.target.value })}
          />
        </div>
        <div>
          <label className={labelCls}>Specialization</label>
          <input
            className={inputCls}
            placeholder="Calculus & Linear Algebra"
            value={form.specialization}
            onChange={(e) => setForm({ ...form, specialization: e.target.value })}
          />
        </div>
        <div>
          <label className={labelCls}>Subjects (Comma-separated)</label>
          <input
            className={inputCls}
            placeholder="Mathematics, Physics"
            value={form.subjects}
            onChange={(e) => setForm({ ...form, subjects: e.target.value })}
          />
        </div>
        <div>
          <label className={labelCls}>Assigned Classes (Comma-separated)</label>
          <input
            className={inputCls}
            placeholder="Grade 10, Grade 11"
            value={form.assignedClasses}
            onChange={(e) => setForm({ ...form, assignedClasses: e.target.value })}
          />
        </div>
        <div>
          <label className={labelCls}>Experience (Years)</label>
          <input
            type="number"
            min={0}
            className={inputCls}
            value={form.experienceYears}
            onChange={(e) => setForm({ ...form, experienceYears: Number(e.target.value) })}
          />
        </div>
        <div>
          <label className={labelCls}>Monthly Salary ($)</label>
          <input
            type="number"
            min={0}
            className={inputCls}
            value={form.salary}
            onChange={(e) => setForm({ ...form, salary: Number(e.target.value) })}
          />
        </div>
        <div>
          <label className={labelCls}>Joining Date</label>
          <input
            type="date"
            className={inputCls}
            value={form.joinDate}
            onChange={(e) => setForm({ ...form, joinDate: e.target.value })}
          />
        </div>
        <div>
          <label className={labelCls}>Status</label>
          <select
            className={inputCls}
            value={form.status}
            onChange={(e) => setForm({ ...form, status: e.target.value })}
          >
            <option value="Active">Active</option>
            <option value="On Leave">On Leave</option>
            <option value="Inactive">Inactive</option>
          </select>
        </div>
        <div className="sm:col-span-2">
          <label className={labelCls}>Address</label>
          <input
            className={inputCls}
            placeholder="Street, City"
            value={form.address}
            onChange={(e) => setForm({ ...form, address: e.target.value })}
          />
        </div>
      </Modal.Body>
      <Modal.Footer className="mt-4">
        <Button type="button" variant="tertiary" onPress={() => onOpenChange(false)}>
          Cancel
        </Button>
        <Button
          type="submit"
          isPending={saving}
          className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white"
        >
          {initialTeacher ? "Update Profile" : "Add Teacher"}
        </Button>
      </Modal.Footer>
    </form>
  );
}

export function TeacherFormModal({ isOpen, onOpenChange, initialTeacher, onSaved }) {
  return (
    <Modal.Backdrop isOpen={isOpen} onOpenChange={onOpenChange}>
      <Modal.Container size="lg" placement="auto">
        <Modal.Dialog className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          <Modal.CloseTrigger />
          <Modal.Header>
            <Modal.Heading>
              {initialTeacher ? `Edit Teacher — ${initialTeacher.fullName}` : "Add New Teacher"}
            </Modal.Heading>
          </Modal.Header>
          {isOpen && (
            <TeacherFormInner
              key={initialTeacher?._id || "new-teacher"}
              initialTeacher={initialTeacher}
              onOpenChange={onOpenChange}
              onSaved={onSaved}
            />
          )}
        </Modal.Dialog>
      </Modal.Container>
    </Modal.Backdrop>
  );
}
