"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  CreditCard,
  DollarSign,
  Download,
  FileText,
  Plus,
  Printer,
  Search,
  Trash2,
} from "lucide-react";
import { Button, Modal } from "@heroui/react";
import toast from "react-hot-toast";
import { useAuth } from "@/context/AuthContext";
import { apiFetch } from "@/lib/api";
import { canWrite } from "@/lib/rbac";
import { PageHeader } from "@/components/shared/PageHeader";
import { StatCard } from "@/components/shared/StatCard";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { TableSkeleton } from "@/components/shared/LoadingSkeleton";
import { EmptyState } from "@/components/shared/EmptyState";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";

const EMPTY_PAYMENT = {
  studentId: "",
  feeType: "Monthly Tuition",
  monthOrTerm: "December 2026",
  amount: 450,
  paidAmount: 450,
  dueDate: new Date().toISOString().split("T")[0],
  paymentMethod: "Online Portal",
  remarks: "",
};

export default function PaymentsPage() {
  const { user } = useAuth();
  const writable = canWrite(user?.role, "payments");

  const [payments, setPayments] = useState([]);
  const [students, setStudents] = useState([]);
  const [totalRevenue, setTotalRevenue] = useState(0);
  const [pendingAmount, setPendingAmount] = useState(0);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [feeTypeFilter, setFeeTypeFilter] = useState("All");

  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_PAYMENT);
  const [saving, setSaving] = useState(false);
  const [invoiceTarget, setInvoiceTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchPaymentsData = useCallback(async () => {
    const qs = new URLSearchParams({
      status: statusFilter,
      feeType: feeTypeFilter,
      search,
    });
    const [pRes, sRes] = await Promise.all([
      apiFetch(`/api/payments?${qs.toString()}`),
      apiFetch("/api/students?limit=100"),
    ]);
    const pData = await pRes.json();
    if (!pRes.ok) throw new Error(pData.message || pData.error || "Failed to load payments");
    const sData = sRes.ok ? await sRes.json() : { students: [] };
    return {
      payments: pData.payments || [],
      totalRevenue: pData.totalRevenue || 0,
      pendingAmount: pData.pendingAmount || 0,
      students: sData.students || [],
    };
  }, [statusFilter, feeTypeFilter, search]);

  const loadPayments = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetchPaymentsData();
      setPayments(res.payments);
      setTotalRevenue(res.totalRevenue);
      setPendingAmount(res.pendingAmount);
      setStudents(res.students);
    } catch (err) {
      toast.error(err.message || "Failed to load payments");
    } finally {
      setLoading(false);
    }
  }, [fetchPaymentsData]);

  useEffect(() => {
    let active = true;
    fetchPaymentsData()
      .then((res) => {
        if (!active) return;
        setPayments(res.payments);
        setTotalRevenue(res.totalRevenue);
        setPendingAmount(res.pendingAmount);
        setStudents(res.students);
        setForm((prev) =>
          prev.studentId || !res.students[0]?._id
            ? prev
            : { ...prev, studentId: res.students[0]._id }
        );
      })
      .catch((err) => {
        if (active) toast.error(err.message || "Failed to load payments");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [fetchPaymentsData]);

  const handleCreateInvoice = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await apiFetch("/api/payments", {
        method: "POST",
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      toast.success("Fee invoice recorded");
      setModalOpen(false);
      loadPayments();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const markAsPaid = async (payment) => {
    try {
      const res = await apiFetch(`/api/payments/${payment._id}`, {
        method: "PATCH",
        body: JSON.stringify({
          paidAmount: payment.amount,
          status: "Paid",
          paymentMethod: "Online Portal",
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || data.error || "Failed to mark as paid");
      toast.success(`Invoice ${payment.invoiceNo} marked as Paid`);
      loadPayments();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const downloadInvoice = (p) => {
    const content = [
      "EDUFLOW ACADEMY & INSTITUTE — OFFICIAL FEE INVOICE",
      "==================================================",
      `Invoice No  : ${p.invoiceNo}`,
      `Student     : ${p.studentName} (${p.studentCode})`,
      `Class       : ${p.className}`,
      `Fee Type    : ${p.feeType} (${p.monthOrTerm})`,
      `Total Fee   : $${p.amount}`,
      `Paid Amount : $${p.paidAmount}`,
      `Balance Due : $${Math.max(0, p.amount - p.paidAmount)}`,
      `Due Date    : ${p.dueDate}`,
      `Paid Date   : ${p.paymentDate || "Not yet paid"}`,
      `Status      : ${p.status}`,
      `Method      : ${p.paymentMethod}`,
    ].join("\n");
    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${p.invoiceNo}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(`Downloaded ${p.invoiceNo}`);
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await apiFetch(`/api/payments/${deleteTarget._id}`, { method: "DELETE" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || data.error || "Failed to delete invoice");
      toast.success("Invoice deleted");
      setDeleteTarget(null);
      loadPayments();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setDeleting(false);
    }
  };

  const overdueCount = payments.filter((p) => p.status === "Overdue" || p.status === "Unpaid").length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Fees & Payments"
        description="Track student tuition invoices, pending dues, payment history, and revenue collection"
        actions={
          writable && (
            <Button
              size="sm"
              className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white"
              onPress={() => setModalOpen(true)}
            >
              <Plus className="mr-1.5 h-4 w-4" />
              Create Fee Invoice
            </Button>
          )
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          title="Collected Revenue"
          value={`$${totalRevenue.toLocaleString()}`}
          icon={DollarSign}
          subtitle="Verified payments"
          tone="emerald"
        />
        <StatCard
          title="Pending Dues"
          value={`$${pendingAmount.toLocaleString()}`}
          icon={AlertCircle}
          subtitle={`${overdueCount} unpaid / overdue`}
          tone="rose"
        />
        <StatCard
          title="Total Invoices"
          value={payments.length}
          icon={CreditCard}
          subtitle="Active billing records"
          tone="blue"
        />
      </div>

      <div className="grid grid-cols-1 gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm sm:grid-cols-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="relative sm:col-span-2">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by invoice no, student name, or ID..."
            className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="h-10 rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white"
        >
          <option value="All">All Statuses</option>
          <option value="Paid">Paid</option>
          <option value="Partial">Partial</option>
          <option value="Unpaid">Unpaid</option>
          <option value="Overdue">Overdue</option>
        </select>
        <select
          value={feeTypeFilter}
          onChange={(e) => setFeeTypeFilter(e.target.value)}
          className="h-10 rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white"
        >
          <option value="All">All Fee Types</option>
          <option value="Monthly Tuition">Monthly Tuition</option>
          <option value="Semester Fee">Semester Fee</option>
          <option value="Examination Fee">Examination Fee</option>
          <option value="Lab & Library">Lab & Library</option>
          <option value="Transport">Transport</option>
        </select>
      </div>

      {loading ? (
        <TableSkeleton rows={5} />
      ) : payments.length === 0 ? (
        <EmptyState icon={CreditCard} title="No fee records found" />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[840px] text-left text-sm">
              <thead className="border-b border-slate-200/80 bg-slate-50/70 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-950/60">
                <tr>
                  <th className="px-5 py-3.5">Invoice</th>
                  <th className="px-4 py-3.5">Student</th>
                  <th className="px-4 py-3.5">Fee Category</th>
                  <th className="px-4 py-3.5">Amount / Paid</th>
                  <th className="px-4 py-3.5">Due Date</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {payments.map((p) => (
                  <tr key={p._id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40">
                    <td className="px-5 py-3.5 font-mono text-xs font-bold text-blue-600">
                      {p.invoiceNo}
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-semibold text-slate-900 dark:text-white">
                        {p.studentName}
                      </p>
                      <p className="text-xs text-slate-500">
                        {p.className} • {p.studentCode}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 text-xs">
                      <p className="font-medium">{p.feeType}</p>
                      <p className="text-slate-500">{p.monthOrTerm}</p>
                    </td>
                    <td className="px-4 py-3.5 text-xs">
                      <p className="font-bold text-slate-900 dark:text-white">
                        ${Number(p.amount).toLocaleString()}
                      </p>
                      <p className="text-emerald-600">
                        Paid: ${Number(p.paidAmount || 0).toLocaleString()}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 font-mono text-xs text-slate-600 dark:text-slate-300">
                      {p.dueDate}
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusBadge status={p.status} />
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        {writable && p.status !== "Paid" && (
                          <button
                            type="button"
                            onClick={() => markAsPaid(p)}
                            title="Mark Paid"
                            className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-950/50 dark:text-emerald-300"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Pay
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setInvoiceTarget(p)}
                          title="View Invoice"
                          className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300"
                        >
                          <FileText className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => downloadInvoice(p)}
                          title="Download Invoice"
                          className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300"
                        >
                          <Download className="h-4 w-4" />
                        </button>
                        {writable && (
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(p)}
                            title="Delete Invoice"
                            className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 dark:border-slate-700 dark:text-slate-300"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Create Invoice Modal */}
      <Modal.Backdrop isOpen={modalOpen} onOpenChange={setModalOpen}>
        <Modal.Container size="md" placement="auto">
          <Modal.Dialog className="sm:max-w-lg">
            <Modal.CloseTrigger />
            <Modal.Header>
              <Modal.Heading>Create Fee Invoice / Record Payment</Modal.Heading>
            </Modal.Header>
            <form onSubmit={handleCreateInvoice}>
              <Modal.Body className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Student
                  </label>
                  <select
                    required
                    value={form.studentId}
                    onChange={(e) => setForm({ ...form, studentId: e.target.value })}
                    className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm dark:border-slate-700 dark:bg-slate-950"
                  >
                    {students.map((s) => (
                      <option key={s._id} value={s._id}>
                        {s.fullName} ({s.studentId} - {s.className})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Fee Type
                  </label>
                  <select
                    value={form.feeType}
                    onChange={(e) => setForm({ ...form, feeType: e.target.value })}
                    className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm dark:border-slate-700 dark:bg-slate-950"
                  >
                    <option value="Monthly Tuition">Monthly Tuition</option>
                    <option value="Semester Fee">Semester Fee</option>
                    <option value="Examination Fee">Examination Fee</option>
                    <option value="Lab & Library">Lab & Library</option>
                    <option value="Transport">Transport</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Month / Term
                  </label>
                  <input
                    required
                    value={form.monthOrTerm}
                    onChange={(e) => setForm({ ...form, monthOrTerm: e.target.value })}
                    className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm dark:border-slate-700 dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Total Amount ($)
                  </label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={form.amount}
                    onChange={(e) => setForm({ ...form, amount: Number(e.target.value) })}
                    className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm dark:border-slate-700 dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Paid Amount ($)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={form.paidAmount}
                    onChange={(e) => setForm({ ...form, paidAmount: Number(e.target.value) })}
                    className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm dark:border-slate-700 dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Due Date
                  </label>
                  <input
                    type="date"
                    required
                    value={form.dueDate}
                    onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
                    className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm dark:border-slate-700 dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Payment Method
                  </label>
                  <select
                    value={form.paymentMethod}
                    onChange={(e) => setForm({ ...form, paymentMethod: e.target.value })}
                    className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm dark:border-slate-700 dark:bg-slate-950"
                  >
                    <option value="Online Portal">Online Portal</option>
                    <option value="Stripe Card">Stripe Card</option>
                    <option value="Bank Transfer">Bank Transfer</option>
                    <option value="Cash">Cash</option>
                    <option value="Pending">Pending</option>
                  </select>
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
                  Save Invoice
                </Button>
              </Modal.Footer>
            </form>
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>

      {/* Invoice Modal */}
      <Modal.Backdrop
        isOpen={Boolean(invoiceTarget)}
        onOpenChange={(open) => !open && setInvoiceTarget(null)}
      >
        <Modal.Container size="sm" placement="auto">
          <Modal.Dialog className="sm:max-w-md">
            <Modal.CloseTrigger />
            <Modal.Header>
              <Modal.Heading>Fee Invoice — {invoiceTarget?.invoiceNo}</Modal.Heading>
            </Modal.Header>
            {invoiceTarget && (
              <Modal.Body className="space-y-3 text-sm">
                <div className="rounded-xl bg-slate-50 p-4 dark:bg-slate-950">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-900 dark:text-white">
                      {invoiceTarget.studentName}
                    </span>
                    <StatusBadge status={invoiceTarget.status} />
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    {invoiceTarget.studentCode} • {invoiceTarget.className}
                  </p>
                </div>
                <div className="space-y-2 border-y border-slate-200 py-3 text-xs dark:border-slate-800">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Fee Type</span>
                    <span className="font-semibold">{invoiceTarget.feeType}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Term / Month</span>
                    <span className="font-semibold">{invoiceTarget.monthOrTerm}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Total Amount</span>
                    <span className="font-semibold">${invoiceTarget.amount}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Amount Paid</span>
                    <span className="font-semibold text-emerald-600">
                      ${invoiceTarget.paidAmount}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Balance Due</span>
                    <span className="font-bold text-rose-600">
                      ${Math.max(0, invoiceTarget.amount - invoiceTarget.paidAmount)}
                    </span>
                  </div>
                </div>
              </Modal.Body>
            )}
            <Modal.Footer>
              <Button variant="tertiary" onPress={() => window.print()}>
                <Printer className="mr-1.5 h-4 w-4" /> Print
              </Button>
              <Button
                className="bg-blue-600 text-white"
                onPress={() => invoiceTarget && downloadInvoice(invoiceTarget)}
              >
                <Download className="mr-1.5 h-4 w-4" /> Download
              </Button>
            </Modal.Footer>
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete Fee Invoice?"
        description={`Delete invoice ${deleteTarget?.invoiceNo} for ${deleteTarget?.studentName}?`}
        confirmLabel="Delete Invoice"
        loading={deleting}
        onConfirm={handleDelete}
      />
    </div>
  );
}
