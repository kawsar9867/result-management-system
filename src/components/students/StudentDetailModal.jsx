"use client";

import { Calendar, Mail, MapPin, Phone, UserCheck } from "lucide-react";
import { Avatar, Button, Modal } from "@heroui/react";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { resolveAssetUrl } from "@/lib/api";

export function StudentDetailModal({ student, isOpen, onOpenChange, onEdit }) {
  if (!student) return null;
  const initials = student.fullName
    .split(" ")
    .map((n) => n[0])
    .slice(0, 2)
    .join("");

  return (
    <Modal.Backdrop isOpen={isOpen} onOpenChange={onOpenChange}>
      <Modal.Container size="md" placement="auto">
        <Modal.Dialog className="sm:max-w-xl">
          <Modal.CloseTrigger />
          <Modal.Header>
            <Modal.Heading>Student Profile Details</Modal.Heading>
          </Modal.Header>
          <Modal.Body className="space-y-5">
            <div className="flex flex-col items-start gap-4 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 sm:flex-row sm:items-center dark:border-slate-800 dark:bg-slate-950">
              <Avatar size="lg" color="accent">
                {student.profileImage && (
                  <Avatar.Image src={resolveAssetUrl(student.profileImage)} alt={student.fullName} />
                )}
                <Avatar.Fallback>{initials}</Avatar.Fallback>
              </Avatar>
              <div className="flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                    {student.fullName}
                  </h3>
                  <StatusBadge status={student.status} />
                </div>
                <p className="mt-0.5 font-mono text-xs font-semibold text-blue-600 dark:text-blue-400">
                  {student.studentId} • Roll: {student.rollNumber || "N/A"}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {student.className} — Section {student.section}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
              <div className="rounded-xl border border-slate-200/70 p-3 dark:border-slate-800">
                <p className="text-xs text-slate-400">Email</p>
                <p className="mt-1 flex items-center gap-1.5 font-medium text-slate-800 dark:text-slate-200">
                  <Mail className="h-3.5 w-3.5 text-blue-600" />
                  {student.email}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200/70 p-3 dark:border-slate-800">
                <p className="text-xs text-slate-400">Phone</p>
                <p className="mt-1 flex items-center gap-1.5 font-medium text-slate-800 dark:text-slate-200">
                  <Phone className="h-3.5 w-3.5 text-blue-600" />
                  {student.phone}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200/70 p-3 dark:border-slate-800">
                <p className="text-xs text-slate-400">Date of Birth & Gender</p>
                <p className="mt-1 flex items-center gap-1.5 font-medium text-slate-800 dark:text-slate-200">
                  <Calendar className="h-3.5 w-3.5 text-indigo-600" />
                  {student.dateOfBirth || "N/A"} • {student.gender}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200/70 p-3 dark:border-slate-800">
                <p className="text-xs text-slate-400">Admission Date</p>
                <p className="mt-1 flex items-center gap-1.5 font-medium text-slate-800 dark:text-slate-200">
                  <UserCheck className="h-3.5 w-3.5 text-emerald-600" />
                  {student.admissionDate || "N/A"}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200/70 p-3 dark:border-slate-800">
                <p className="text-xs text-slate-400">Father&apos;s Name</p>
                <p className="mt-1 font-medium text-slate-800 dark:text-slate-200">
                  {student.fatherName || "N/A"}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200/70 p-3 dark:border-slate-800">
                <p className="text-xs text-slate-400">Mother&apos;s Name</p>
                <p className="mt-1 font-medium text-slate-800 dark:text-slate-200">
                  {student.motherName || "N/A"}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200/70 p-3 sm:col-span-2 dark:border-slate-800">
                <p className="text-xs text-slate-400">Residential Address</p>
                <p className="mt-1 flex items-center gap-1.5 font-medium text-slate-800 dark:text-slate-200">
                  <MapPin className="h-3.5 w-3.5 text-rose-500" />
                  {student.address || "N/A"}
                </p>
              </div>
            </div>
          </Modal.Body>
          <Modal.Footer>
            <Button variant="tertiary" onPress={() => onOpenChange(false)}>
              Close
            </Button>
            {onEdit && (
              <Button
                className="bg-blue-600 text-white"
                onPress={() => {
                  onOpenChange(false);
                  onEdit(student);
                }}
              >
                Edit Student
              </Button>
            )}
          </Modal.Footer>
        </Modal.Dialog>
      </Modal.Container>
    </Modal.Backdrop>
  );
}
