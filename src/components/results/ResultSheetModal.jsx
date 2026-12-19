"use client";

import { useEffect, useState } from "react";
import { Award, Download, GraduationCap, Printer, X } from "lucide-react";
import { Button, Modal, Spinner } from "@heroui/react";
import toast from "react-hot-toast";
import { apiFetch } from "@/lib/api";

export function ResultSheetModal({ resultId, isOpen, onOpenChange }) {
  const [sheet, setSheet] = useState(null);
  const [loadedId, setLoadedId] = useState(null);
  const loading = Boolean(isOpen && resultId && loadedId !== resultId);

  useEffect(() => {
    if (!isOpen || !resultId) return;
    let active = true;

    apiFetch(`/api/results/${resultId}/sheet`)
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.message || data.error || "Failed to load result sheet");
        return data;
      })
      .then((data) => {
        if (active) setSheet(data);
      })
      .catch((err) => {
        if (active) {
          setSheet(null);
          toast.error(err.message);
        }
      })
      .finally(() => {
        if (active) setLoadedId(resultId);
      });

    return () => {
      active = false;
    };
  }, [isOpen, resultId]);

  const handlePrintPdf = () => {
    window.print();
  };

  const handleDownloadText = () => {
    if (!sheet?.result) return;
    const r = sheet.result;
    const inst = sheet.institution || {};
    const lines = [
      (inst.institutionName || "EDUFLOW ACADEMY & INSTITUTE").toUpperCase(),
      inst.tagline || "Official Academic Result Sheet",
      "==============================================================",
      `Student Name   : ${r.studentName}`,
      `Student ID     : ${r.studentCode}`,
      `Class / Sec    : ${r.className} - Section ${r.section} (Roll: ${r.rollNumber || "N/A"})`,
      `Examination    : ${r.examTitle}`,
      `Grading Scale  : ${r.gradingScaleName || sheet.gradingScale?.name || "Standard 5.00 GPA"}`,
      `Published Date : ${r.publishedAt ? r.publishedAt.slice(0, 10) : "Unpublished Draft"}`,
      "--------------------------------------------------------------",
      "Subject                  | Obtained | Total | %      | Grade | GP",
      "--------------------------------------------------------------",
      ...(r.marks || []).map((m) => {
        const pct = m.totalMarks > 0 ? ((m.obtainedMarks / m.totalMarks) * 100).toFixed(1) : "0.0";
        return `${String(m.subjectName).padEnd(24)} | ${String(m.obtainedMarks).padStart(8)} | ${String(m.totalMarks).padStart(5)} | ${pct.padStart(6)} | ${String(m.grade).padEnd(5)} | ${Number(m.gpa || 0).toFixed(2)}`;
      }),
      "--------------------------------------------------------------",
      `Total Marks    : ${r.totalObtained} / ${r.totalMax}`,
      `Percentage     : ${r.percentage}%`,
      `GPA            : ${Number(r.gpa || 0).toFixed(2)} / ${Number(sheet.gradingScale?.maxGpa || 5).toFixed(2)}`,
      `Final Grade    : ${r.overallGrade}`,
      `Result Status  : ${r.status}`,
      "==============================================================",
      "Class Teacher          Exam Controller          Principal",
    ];

    const blob = new Blob([lines.join("\n")], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `Result-Sheet-${r.studentCode || r._id}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Result sheet downloaded");
  };

  const result = sheet?.result;
  const institution = sheet?.institution || {};
  const maxGpa = Number(sheet?.gradingScale?.maxGpa || 5.0).toFixed(2);

  return (
    <Modal.Backdrop isOpen={isOpen} onOpenChange={onOpenChange}>
      <Modal.Container size="lg" placement="auto">
        <Modal.Dialog className="max-h-[92vh] overflow-y-auto sm:max-w-3xl">
          <div className="no-print flex items-center justify-between border-b border-slate-200 px-6 py-4 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <Award className="h-5 w-5 text-indigo-600" />
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Official Result Sheet Preview
              </h2>
            </div>
            <div className="flex items-center gap-2">
              <Button
                size="sm"
                variant="secondary"
                isDisabled={!result}
                onPress={handleDownloadText}
              >
                <Download className="mr-1.5 h-3.5 w-3.5" /> Download TXT
              </Button>
              <Button
                size="sm"
                isDisabled={!result}
                className="bg-indigo-600 text-white"
                onPress={handlePrintPdf}
              >
                <Printer className="mr-1.5 h-3.5 w-3.5" /> Print / Save PDF
              </Button>
              <button
                type="button"
                onClick={() => onOpenChange(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800"
                aria-label="Close result sheet"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
          </div>

          <div className="p-6">
            {loading ? (
              <div className="flex h-64 flex-col items-center justify-center gap-3">
                <Spinner size="lg" />
                <p className="text-sm text-slate-500">Generating official transcript...</p>
              </div>
            ) : !result ? (
              <div className="py-12 text-center text-sm text-slate-500">
                Unable to load result sheet.
              </div>
            ) : (
              <div className="print-sheet rounded-xl border border-slate-300 bg-white p-6 text-slate-900 sm:p-8">
                {/* Institution Header */}
                <div className="flex flex-col items-center border-b-2 border-slate-900 pb-5 text-center">
                  <div className="mb-2 flex h-12 w-12 items-center justify-center rounded-xl bg-slate-900 text-white">
                    <GraduationCap className="h-7 w-7" />
                  </div>
                  <h1 className="text-xl font-extrabold uppercase tracking-wide text-slate-900 sm:text-2xl">
                    {institution.institutionName || "EduFlow Academy & Institute"}
                  </h1>
                  {institution.tagline && (
                    <p className="mt-0.5 text-xs font-medium text-slate-600">
                      {institution.tagline}
                    </p>
                  )}
                  {(institution.address || institution.email || institution.phone) && (
                    <p className="mt-1 text-[11px] text-slate-500">
                      {[institution.address, institution.phone, institution.email]
                        .filter(Boolean)
                        .join(" • ")}
                    </p>
                  )}
                  <div className="mt-3 inline-block rounded-md bg-slate-900 px-4 py-1 text-xs font-bold uppercase tracking-widest text-white">
                    Academic Progress Transcript
                  </div>
                </div>

                {/* Student & Examination Details */}
                <div className="mt-5 grid grid-cols-1 gap-3 rounded-lg border border-slate-200 bg-slate-50 p-4 text-xs sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <div className="flex gap-2">
                      <span className="w-28 font-semibold text-slate-500">Student Name:</span>
                      <span className="font-bold text-slate-900">{result.studentName}</span>
                    </div>
                    <div className="flex gap-2">
                      <span className="w-28 font-semibold text-slate-500">Student ID:</span>
                      <span className="font-mono font-semibold text-indigo-700">
                        {result.studentCode || "—"}
                      </span>
                    </div>
                    <div className="flex gap-2">
                      <span className="w-28 font-semibold text-slate-500">Class / Section:</span>
                      <span className="font-medium text-slate-800">
                        {result.className} — Section {result.section}
                      </span>
                    </div>
                    <div className="flex gap-2">
                      <span className="w-28 font-semibold text-slate-500">Roll Number:</span>
                      <span className="font-medium text-slate-800">
                        {result.rollNumber || "—"}
                      </span>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex gap-2">
                      <span className="w-28 font-semibold text-slate-500">Examination:</span>
                      <span className="font-bold text-slate-900">{result.examTitle}</span>
                    </div>
                    <div className="flex gap-2">
                      <span className="w-28 font-semibold text-slate-500">Grading Scale:</span>
                      <span className="font-medium text-slate-800">
                        {result.gradingScaleName || sheet?.gradingScale?.name || "Standard 5.00 GPA"}
                      </span>
                    </div>
                    <div className="flex gap-2">
                      <span className="w-28 font-semibold text-slate-500">Published Date:</span>
                      <span className="font-medium text-slate-800">
                        {result.publishedAt ? result.publishedAt.slice(0, 10) : "Draft (Not Published)"}
                      </span>
                    </div>
                    <div className="flex gap-2">
                      <span className="w-28 font-semibold text-slate-500">Status:</span>
                      <span
                        className={`font-bold ${
                          result.status === "Pass" ? "text-emerald-700" : "text-rose-700"
                        }`}
                      >
                        {result.status.toUpperCase()}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Subject-wise Marks Table */}
                <div className="mt-5 overflow-hidden rounded-lg border border-slate-300">
                  <table className="w-full border-collapse text-left text-xs">
                    <thead className="bg-slate-900 text-white">
                      <tr>
                        <th className="px-3.5 py-2.5 font-semibold">#</th>
                        <th className="px-3.5 py-2.5 font-semibold">Subject</th>
                        <th className="px-3.5 py-2.5 text-center font-semibold">Full Marks</th>
                        <th className="px-3.5 py-2.5 text-center font-semibold">Obtained</th>
                        <th className="px-3.5 py-2.5 text-center font-semibold">Percentage</th>
                        <th className="px-3.5 py-2.5 text-center font-semibold">Grade</th>
                        <th className="px-3.5 py-2.5 text-center font-semibold">Grade Point</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {(result.marks || []).map((m, idx) => {
                        const pct =
                          m.totalMarks > 0
                            ? ((Number(m.obtainedMarks) / Number(m.totalMarks)) * 100).toFixed(1)
                            : "0.0";
                        const failed = m.isPass === false || m.grade === "F";
                        return (
                          <tr
                            key={`${m.subjectName}-${idx}`}
                            className={failed ? "bg-rose-50/70" : idx % 2 === 1 ? "bg-slate-50/60" : ""}
                          >
                            <td className="px-3.5 py-2.5 text-slate-500">{idx + 1}</td>
                            <td className="px-3.5 py-2.5 font-semibold text-slate-900">
                              {m.subjectName}
                              {failed && (
                                <span className="ml-2 rounded bg-rose-100 px-1.5 py-0.5 text-[10px] font-bold text-rose-700">
                                  FAIL
                                </span>
                              )}
                            </td>
                            <td className="px-3.5 py-2.5 text-center">{m.totalMarks}</td>
                            <td className="px-3.5 py-2.5 text-center font-bold">{m.obtainedMarks}</td>
                            <td className="px-3.5 py-2.5 text-center">{pct}%</td>
                            <td
                              className={`px-3.5 py-2.5 text-center font-bold ${
                                failed ? "text-rose-700" : "text-indigo-700"
                              }`}
                            >
                              {m.grade}
                            </td>
                            <td className="px-3.5 py-2.5 text-center font-semibold">
                              {Number(m.gpa || 0).toFixed(2)}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Summary KPI Strip */}
                <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-center">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                      Total Marks
                    </p>
                    <p className="mt-1 text-base font-extrabold text-slate-900">
                      {result.totalObtained} / {result.totalMax}
                    </p>
                  </div>
                  <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-center">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                      Percentage
                    </p>
                    <p className="mt-1 text-base font-extrabold text-slate-900">
                      {result.percentage}%
                    </p>
                  </div>
                  <div className="rounded-lg border border-indigo-200 bg-indigo-50 p-3 text-center">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-indigo-700">
                      GPA (Out of {maxGpa})
                    </p>
                    <p className="mt-1 text-base font-extrabold text-indigo-900">
                      {Number(result.gpa || 0).toFixed(2)}
                    </p>
                  </div>
                  <div
                    className={`rounded-lg border p-3 text-center ${
                      result.status === "Pass"
                        ? "border-emerald-200 bg-emerald-50"
                        : "border-rose-200 bg-rose-50"
                    }`}
                  >
                    <p
                      className={`text-[10px] font-semibold uppercase tracking-wider ${
                        result.status === "Pass" ? "text-emerald-700" : "text-rose-700"
                      }`}
                    >
                      Final Grade / Status
                    </p>
                    <p
                      className={`mt-1 text-base font-extrabold ${
                        result.status === "Pass" ? "text-emerald-900" : "text-rose-900"
                      }`}
                    >
                      {result.overallGrade} ({result.status})
                    </p>
                  </div>
                </div>

                {/* Authorized Signature Lines */}
                <div className="mt-12 grid grid-cols-3 gap-6 text-center text-xs text-slate-600">
                  <div>
                    <div className="mx-auto mb-1.5 w-36 border-t border-slate-400" />
                    <p className="font-semibold text-slate-800">Class Teacher</p>
                  </div>
                  <div>
                    <div className="mx-auto mb-1.5 w-36 border-t border-slate-400" />
                    <p className="font-semibold text-slate-800">Exam Controller</p>
                  </div>
                  <div>
                    <div className="mx-auto mb-1.5 w-36 border-t border-slate-400" />
                    <p className="font-semibold text-slate-800">Principal / Head</p>
                  </div>
                </div>

                <p className="mt-6 text-center text-[10px] text-slate-400">
                  This is a computer-generated official transcript issued by{" "}
                  {institution.institutionName || "EduFlow Academy & Institute"}.
                </p>
              </div>
            )}
          </div>
        </Modal.Dialog>
      </Modal.Container>
    </Modal.Backdrop>
  );
}
