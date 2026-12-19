import { NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/apiUtils";
import { repo } from "@/lib/repository";

export async function GET(request) {
  const { errorResponse } = await requireApiAuth(request);
  if (errorResponse) return errorResponse;

  try {
    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status") || "";
    const feeType = searchParams.get("feeType") || "";
    const search = (searchParams.get("search") || "").trim().toLowerCase();

    let payments = await repo.findAll("payments", {}, { createdAt: -1 });
    if (status && status !== "All") {
      payments = payments.filter((p) => p.status === status);
    }
    if (feeType && feeType !== "All") {
      payments = payments.filter((p) => p.feeType === feeType);
    }
    if (search) {
      payments = payments.filter(
        (p) =>
          p.studentName?.toLowerCase().includes(search) ||
          p.invoiceNo?.toLowerCase().includes(search) ||
          p.studentCode?.toLowerCase().includes(search)
      );
    }

    const totalRevenue = payments.reduce((sum, p) => sum + Number(p.paidAmount || 0), 0);
    const pendingAmount = payments.reduce(
      (sum, p) => sum + Math.max(0, Number(p.amount || 0) - Number(p.paidAmount || 0)),
      0
    );

    return NextResponse.json({ payments, totalRevenue, pendingAmount });
  } catch (err) {
    return NextResponse.json({ error: err.message || "Failed to load payments" }, { status: 500 });
  }
}

export async function POST(request) {
  const { user, errorResponse } = await requireApiAuth(request, "payments");
  if (errorResponse) return errorResponse;

  try {
    const body = await request.json();
    const student = body.studentId
      ? await repo.findById("students", body.studentId)
      : null;

    const amount = Number(body.amount || 0);
    const paidAmount = Number(body.paidAmount || 0);
    if ((!student && !body.studentName) || amount <= 0) {
      return NextResponse.json(
        { error: "Valid student and positive fee amount are required" },
        { status: 400 }
      );
    }

    const allPayments = await repo.findAll("payments");
    const invoiceNo =
      body.invoiceNo?.trim() ||
      `INV-2026-${String(1001 + allPayments.length)}`;

    let status = body.status;
    if (!status) {
      if (paidAmount >= amount) status = "Paid";
      else if (paidAmount > 0) status = "Partial";
      else status = "Unpaid";
    }

    const created = await repo.create("payments", {
      invoiceNo,
      studentId: student?._id || body.studentId || "manual",
      studentCode: student?.studentId || body.studentCode || "",
      studentName: student?.fullName || body.studentName,
      className: student?.className || body.className || "Grade 10",
      feeType: body.feeType || "Monthly Tuition",
      monthOrTerm: body.monthOrTerm || "December 2026",
      amount,
      paidAmount,
      dueDate: body.dueDate || new Date().toISOString().split("T")[0],
      paymentDate:
        paidAmount > 0 ? body.paymentDate || new Date().toISOString().split("T")[0] : "",
      paymentMethod: paidAmount > 0 ? body.paymentMethod || "Online Portal" : "Pending",
      status,
      remarks: body.remarks || "",
    });

    await repo.logActivity({
      type: "payment",
      title: `Fee invoice ${created.invoiceNo} created (${created.status})`,
      description: `${created.studentName} - $${created.amount} (${created.feeType}).`,
      actor: user.name,
    });

    return NextResponse.json({ payment: created, message: "Fee invoice created" }, { status: 201 });
  } catch (err) {
    return NextResponse.json({ error: err.message || "Failed to create invoice" }, { status: 500 });
  }
}
