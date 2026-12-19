"use client";

import { useCallback, useEffect, useState } from "react";
import { Plus, Shield, Users } from "lucide-react";
import { Button, Modal } from "@heroui/react";
import toast from "react-hot-toast";
import { apiFetch } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { TableSkeleton } from "@/components/shared/LoadingSkeleton";

const EMPTY_USER = {
  fullName: "",
  email: "",
  password: "",
  role: "Teacher",
  phone: "",
  department: "",
};

export function UsersManagementPanel() {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_USER);
  const [saving, setSaving] = useState(false);

  const fetchUsers = useCallback(async () => {
    const res = await apiFetch("/api/auth/users");
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || data.error || "Failed to load users");
    return data.users || [];
  }, []);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const list = await fetchUsers();
      setUsers(list);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [fetchUsers]);

  useEffect(() => {
    let active = true;
    fetchUsers()
      .then((list) => {
        if (active) setUsers(list);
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
  }, [fetchUsers]);

  const handleCreateUser = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await apiFetch("/api/auth/users", {
        method: "POST",
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || data.error);
      toast.success("User account created");
      setModalOpen(false);
      setForm(EMPTY_USER);
      loadUsers();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleRoleChange = async (userId, updates) => {
    try {
      const res = await apiFetch(`/api/auth/users/${userId}/role`, {
        method: "PATCH",
        body: JSON.stringify(updates),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || data.error);
      toast.success("User permissions updated");
      loadUsers();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const inputCls =
    "h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white";

  if (loading) return <TableSkeleton rows={4} />;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div>
          <h2 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
            <Users className="h-4 w-4 text-indigo-600" /> User Accounts & Role Permissions
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Create Admin, Teacher, or Student accounts and control account status
          </p>
        </div>
        <Button size="sm" className="bg-indigo-600 text-white" onPress={() => setModalOpen(true)}>
          <Plus className="mr-1.5 h-4 w-4" /> Create User
        </Button>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[700px] text-left text-sm">
            <thead className="border-b border-slate-200/80 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-400">
              <tr>
                <th className="px-5 py-3">Name & Email</th>
                <th className="px-4 py-3">Department</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-5 py-3 text-right">Access Control</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {users.map((u) => (
                <tr key={u._id}>
                  <td className="px-5 py-3">
                    <p className="font-semibold text-slate-900 dark:text-white">{u.name}</p>
                    <p className="text-xs text-slate-500">{u.email}</p>
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-300">
                    {u.department || "—"}
                  </td>
                  <td className="px-4 py-3">
                    <select
                      aria-label={`Role for ${u.name}`}
                      disabled={
                        u._id === currentUser?._id ||
                        (u.role === "Super Admin" && currentUser?.role !== "Super Admin")
                      }
                      value={u.role}
                      onChange={(e) => handleRoleChange(u._id, { role: e.target.value })}
                      className="h-8 rounded-lg border border-slate-200 bg-slate-50 px-2 text-xs font-semibold disabled:opacity-60 dark:border-slate-700 dark:bg-slate-950"
                    >
                      <option value="Student">Student</option>
                      <option value="Teacher">Teacher</option>
                      <option value="Admin">Admin</option>
                      {currentUser?.role === "Super Admin" && (
                        <option value="Super Admin">Super Admin</option>
                      )}
                    </select>
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={u.status} />
                  </td>
                  <td className="px-5 py-3 text-right">
                    {u._id !== currentUser?._id &&
                    !(u.role === "Super Admin" && currentUser?.role !== "Super Admin") ? (
                      <Button
                        size="sm"
                        variant="secondary"
                        onPress={() =>
                          handleRoleChange(u._id, {
                            status: u.status === "Active" ? "Inactive" : "Active",
                          })
                        }
                      >
                        <Shield className="mr-1 h-3.5 w-3.5" />
                        {u.status === "Active" ? "Deactivate" : "Activate"}
                      </Button>
                    ) : (
                      <span className="text-xs text-slate-400">
                        {u._id === currentUser?._id ? "Current account" : "Protected"}
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Modal.Backdrop isOpen={modalOpen} onOpenChange={setModalOpen}>
        <Modal.Container size="md" placement="auto">
          <Modal.Dialog className="sm:max-w-lg">
            <Modal.CloseTrigger />
            <Modal.Header>
              <Modal.Heading>Create User Account</Modal.Heading>
            </Modal.Header>
            <form onSubmit={handleCreateUser}>
              <Modal.Body className="space-y-3.5">
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Full Name *
                  </label>
                  <input
                    required
                    className={inputCls}
                    value={form.fullName}
                    onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Email Address *
                  </label>
                  <input
                    type="email"
                    required
                    className={inputCls}
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Role *
                    </label>
                    <select
                      className={inputCls}
                      value={form.role}
                      onChange={(e) => setForm({ ...form, role: e.target.value })}
                    >
                      <option value="Student">Student</option>
                      <option value="Teacher">Teacher</option>
                      <option value="Admin">Admin</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Password *
                    </label>
                    <input
                      type="password"
                      required
                      minLength={6}
                      className={inputCls}
                      value={form.password}
                      onChange={(e) => setForm({ ...form, password: e.target.value })}
                    />
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Department / Grade
                  </label>
                  <input
                    className={inputCls}
                    value={form.department}
                    onChange={(e) => setForm({ ...form, department: e.target.value })}
                  />
                </div>
              </Modal.Body>
              <Modal.Footer className="mt-4">
                <Button type="button" variant="tertiary" onPress={() => setModalOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" isPending={saving} className="bg-indigo-600 text-white">
                  Create Account
                </Button>
              </Modal.Footer>
            </form>
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>
    </div>
  );
}
