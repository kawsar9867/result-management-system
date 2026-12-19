import { NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/apiUtils";
import { repo } from "@/lib/repository";

export async function PUT(request, context) {
  const { user, errorResponse } = await requireApiAuth(request, "payments");
  if (errorResponse) return errorResponse;

  try {
    const { id } = await context.params;
    const body = await request.json();
    const existing = await repo.findById("payments", id);
    if (!existing) {
      return NextResponse.json({ error: "Payment record not found" }, { status: 404 });
    }

    const amount = Number(body.amount ?? existing.amount);
    const paidAmount = Number(body.paidAmount ?? existing.paidAmount);
    let status = body.status;
    if (!status) {
      if (paidAmount >= amount) status = "Paid";
      else if (paidAmount > 0) status = "Partial";
      else status = "Unpaid";
    }

    const updated = await repo.updateById("payments", id, {
      ...body,
      amount,
      paidAmount,
      status,
      paymentDate:
        paidAmount > 0
          ? body.paymentDate || existing.paymentDate || new Date().toISOString().split("T")[0]
          : "",
    });

    await repo.logActivity({
      type: "payment",
      title: `Payment ${updated.invoiceNo} updated to ${updated.status}`,
      description: `${updated.studentName} paid $${updated.paidAmount} of $${updated.amount}.`,
      actor: user.name,
    });

    return NextResponse.json({ payment: updated, message: "Payment updated successfully" });
  } catch (err) {
    return NextResponse.json({ error: err.message || "Failed to update payment" }, { status: 500 });
  }
}

export async function DELETE(request, context) {
  const { errorResponse } = await requireApiAuth(request, "payments");
  if (errorResponse) return errorResponse;

  const { id } = await context.params;
  const deleted = await repo.deleteById("payments", id);
  if (!deleted) {
    return NextResponse.json({ error: "Payment record not found" }, { status: 404 });
  }
  return NextResponse.json({ message: "Payment record deleted" });
}
