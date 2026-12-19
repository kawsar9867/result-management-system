"use client";

import { useState } from "react";
import { Upload, X } from "lucide-react";
import { Avatar, Button, Modal } from "@heroui/react";
import toast from "react-hot-toast";
import { apiFetch, resolveAssetUrl } from "@/lib/api";

const EMPTY_FORM = {
  studentId: "",
  fullName: "",
  email: "",
  phone: "",
  dateOfBirth: "",
  gender: "Male",
  address: "",
  fatherName: "",
  motherName: "",
  className: "Grade 10",
  section: "A",
  rollNumber: "",
  admissionDate: new Date().toISOString().split("T")[0],
  profileImage: "",
  status: "Active",
};

function StudentFormInner({ initialStudent, onOpenChange, onSaved }) {
  const [form, setForm] = useState(() =>
    initialStudent ?
      { ...EMPTY_FORM, ...initialStudent }
    : { ...EMPTY_FORM, admissionDate: new Date().toISOString().split("T")[0] },
  );
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await apiFetch("/api/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setForm((prev) => ({ ...prev, profileImage: data.url }));
      toast.success("Profile photo uploaded");
    } catch (err) {
      toast.error(err.message || "Failed to upload image");
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const url =
        initialStudent ?
          `/api/students/${initialStudent._id}`
        : "/api/students";
      const method = initialStudent ? "PATCH" : "POST";
      const res = await apiFetch(url, {
        method,
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save student");
      toast.success(data.message || "Student saved");
      onOpenChange(false);
      onSaved?.();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const inputCls =
    "h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm text-slate-900 focus:border-blue-600  focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white";
  const labelCls =
    "mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400";

  return (
    <form onSubmit={handleSubmit}>
      <Modal.Body className="space-y-4">
        <div className="flex items-center gap-4 rounded-2xl border border-slate-200/80 bg-slate-50/60 p-4 dark:border-slate-800 dark:bg-slate-950">
          <Avatar size="lg" color="accent">
            {form.profileImage && (
              <Avatar.Image src={resolveAssetUrl(form.profileImage)} alt={form.fullName} />
            )}
            <Avatar.Fallback>
              {(form.fullName || "ST").slice(0, 2).toUpperCase()}
            </Avatar.Fallback>
          </Avatar>
          <div className="flex-1">
            <p className="text-sm font-semibold text-slate-900 dark:text-white">
              Student Profile Photo
            </p>
            <p className="text-xs text-slate-500">PNG or JPG up to 2MB</p>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200">
                <Upload className="h-3.5 w-3.5" />
                {uploading ? "Uploading..." : "Upload Photo"}
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleImageUpload}
                />
              </label>
              {form.profileImage && (
                <button
                  type="button"
                  onClick={() => setForm((p) => ({ ...p, profileImage: "" }))}
                  className="inline-flex items-center gap-1 text-xs text-rose-600 hover:underline"
                >
                  <X className="h-3.5 w-3.5" /> Remove
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className={labelCls}>Student ID (Auto if blank)</label>
            <input
              className={inputCls}
              placeholder="STU-2026-013"
              value={form.studentId}
              onChange={(e) => setForm({ ...form, studentId: e.target.value })}
            />
          </div>
          <div>
            <label className={labelCls}>Full Name *</label>
            <input
              required
              className={inputCls}
              placeholder="Student full name"
              value={form.fullName}
              onChange={(e) => setForm({ ...form, fullName: e.target.value })}
            />
          </div>
          <div>
            <label className={labelCls}>Email Address *</label>
            <input
              type="email"
              required
              className={inputCls}
              placeholder="student@eduflow.edu"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
          </div>
          <div>
            <label className={labelCls}>Phone Number *</label>
            <input
              required
              className={inputCls}
              placeholder="+1 (555) 123-4567"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
            />
          </div>
          <div>
            <label className={labelCls}>Date of Birth</label>
            <input
              type="date"
              className={inputCls}
              value={form.dateOfBirth}
              onChange={(e) =>
                setForm({ ...form, dateOfBirth: e.target.value })
              }
            />
          </div>
          <div>
            <label className={labelCls}>Gender</label>
            <select
              className={inputCls}
              value={form.gender}
              onChange={(e) => setForm({ ...form, gender: e.target.value })}
            >
              <option value="Male">Male</option>
              <option value="Female">Female</option>
              <option value="Other">Other</option>
            </select>
          </div>
          <div>
            <label className={labelCls}>Father&apos;s Name</label>
            <input
              className={inputCls}
              placeholder="Father's full name"
              value={form.fatherName}
              onChange={(e) => setForm({ ...form, fatherName: e.target.value })}
            />
          </div>
          <div>
            <label className={labelCls}>Mother&apos;s Name</label>
            <input
              className={inputCls}
              placeholder="Mother's full name"
              value={form.motherName}
              onChange={(e) => setForm({ ...form, motherName: e.target.value })}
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
            <label className={labelCls}>Section</label>
            <select
              className={inputCls}
              value={form.section}
              onChange={(e) => setForm({ ...form, section: e.target.value })}
            >
              <option value="A">Section A</option>
              <option value="B">Section B</option>
              <option value="C">Section C</option>
            </select>
          </div>
          <div>
            <label className={labelCls}>Roll Number</label>
            <input
              className={inputCls}
              placeholder="e.g., 10A-05"
              value={form.rollNumber}
              onChange={(e) => setForm({ ...form, rollNumber: e.target.value })}
            />
          </div>
          <div>
            <label className={labelCls}>Admission Date</label>
            <input
              type="date"
              className={inputCls}
              value={form.admissionDate}
              onChange={(e) =>
                setForm({ ...form, admissionDate: e.target.value })
              }
            />
          </div>
          <div>
            <label className={labelCls}>Student Status</label>
            <select
              className={inputCls}
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
            >
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
              <option value="Graduated">Graduated</option>
              <option value="Suspended">Suspended</option>
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className={labelCls}>Residential Address</label>
            <input
              className={inputCls}
              placeholder="Street, City, State"
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
            />
          </div>
        </div>
      </Modal.Body>

      <Modal.Footer className="mt-4">
        <Button
          type="button"
          variant="tertiary"
          onPress={() => onOpenChange(false)}
        >
          Cancel
        </Button>
        <Button
          type="submit"
          isPending={saving}
          className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white"
        >
          {initialStudent ? "Save Changes" : "Register Student"}
        </Button>
      </Modal.Footer>
    </form>
  );
}

export function StudentFormModal({
  isOpen,
  onOpenChange,
  initialStudent,
  onSaved,
}) {
  return (
    <Modal.Backdrop isOpen={isOpen} onOpenChange={onOpenChange}>
      <Modal.Container size="lg" placement="auto">
        <Modal.Dialog className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          <Modal.CloseTrigger />
          <Modal.Header>
            <Modal.Heading>
              {initialStudent ?
                `Edit Student — ${initialStudent.fullName}`
              : "Add New Student"}
            </Modal.Heading>
          </Modal.Header>
          {isOpen && (
            <StudentFormInner
              key={initialStudent?._id || "new-student"}
              initialStudent={initialStudent}
              onOpenChange={onOpenChange}
              onSaved={onSaved}
            />
          )}
        </Modal.Dialog>
      </Modal.Container>
    </Modal.Backdrop>
  );
}
