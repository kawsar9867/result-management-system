"use client";

import { Chip } from "@heroui/react";

const STATUS_MAP = {
  Active: { color: "success", label: "Active" },
  Paid: { color: "success", label: "Paid" },
  Present: { color: "success", label: "Present" },
  Pass: { color: "success", label: "Pass" },
  Published: { color: "success", label: "Published" },
  Draft: { color: "warning", label: "Draft" },
  Completed: { color: "success", label: "Completed" },
  Pending: { color: "warning", label: "Pending" },
  Partial: { color: "warning", label: "Partial" },
  Late: { color: "warning", label: "Late" },
  "On Leave": { color: "warning", label: "On Leave" },
  Leave: { color: "warning", label: "Leave" },
  Scheduled: { color: "accent", label: "Scheduled" },
  Ongoing: { color: "accent", label: "Ongoing" },
  Inactive: { color: "default", label: "Inactive" },
  Archived: { color: "default", label: "Archived" },
  Unpaid: { color: "danger", label: "Unpaid" },
  Overdue: { color: "danger", label: "Overdue" },
  Absent: { color: "danger", label: "Absent" },
  Fail: { color: "danger", label: "Fail" },
  Suspended: { color: "danger", label: "Suspended" },
  High: { color: "danger", label: "High Priority" },
  Normal: { color: "accent", label: "Normal" },
  Low: { color: "default", label: "Low" },
};

export function StatusBadge({ status }) {
  const cfg = STATUS_MAP[status] || { color: "default", label: status || "Unknown" };
  return (
    <Chip size="sm" variant="soft" color={cfg.color}>
      <Chip.Label className="font-medium">{cfg.label}</Chip.Label>
    </Chip>
  );
}
