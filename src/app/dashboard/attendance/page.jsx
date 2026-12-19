"use client";

import { useCallback, useEffect, useState } from "react";
import { CalendarCheck, CheckCircle2, Clock, Save, UserX } from "lucide-react";
import { Button, Tabs } from "@heroui/react";
import toast from "react-hot-toast";
import { useAuth } from "@/context/AuthContext";
import { canWrite } from "@/lib/rbac";
import { PageHeader } from "@/components/shared/PageHeader";
import { StatCard } from "@/components/shared/StatCard";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { TableSkeleton } from "@/components/shared/LoadingSkeleton";
import { EmptyState } from "@/components/shared/EmptyState";

const STATUS_OPTIONS = ["Present", "Absent", "Late", "Leave"];

export default function AttendancePage() {
  const { user } = useAuth();
  const writable = canWrite(user?.role, "attendance");

  const today = new Date().toISOString().split("T")[0];
  const [date, setDate] = useState(today);
  const [className, setClassName] = useState("Grade 10");
  const [section, setSection] = useState("A");

  const [students, setStudents] = useState([]);
  const [recordsMap, setRecordsMap] = useState({});
  const [history, setHistory] = useState([]);
  const [summary, setSummary] = useState({
    totalMarks: 0,
    present: 0,
    absent: 0,
    late: 0,
    leave: 0,
    attendanceRate: 0,
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const fetchAttendanceData = useCallback(async () => {
    const [stuRes, attRes, allAttRes] = await Promise.all([
      fetch(`/api/students?className=${encodeURIComponent(className)}&section=${encodeURIComponent(section)}&limit=100`, {
        cache: "no-store",
      }),
      fetch(
        `/api/attendance?date=${encodeURIComponent(date)}&className=${encodeURIComponent(className)}&section=${encodeURIComponent(section)}`,
        { cache: "no-store" }
      ),
      fetch("/api/attendance", { cache: "no-store" }),
    ]);

    const stuData = await stuRes.json();
    const attData = await attRes.json();
    const allAttData = await allAttRes.json();

    const stuList = stuData.students || [];
    const existingSheet = (attData.attendance || [])[0];
    const map = {};
    stuList.forEach((s) => {
      const found = existingSheet?.records?.find((r) => r.studentId === s._id);
      map[s._id] = {
        studentId: s._id,
        studentCode: s.studentId,
        studentName: s.fullName,
        rollNumber: s.rollNumber,
        status: found?.status || "Present",
        remarks: found?.remarks || "",
      };
    });

    return {
      stuList,
      map,
      history: allAttData.attendance || [],
      summary: allAttData.summary || null,
    };
  }, [date, className, section]);

  const loadAttendanceData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetchAttendanceData();
      setStudents(res.stuList);
      setRecordsMap(res.map);
      setHistory(res.history);
      if (res.summary) setSummary(res.summary);
    } catch (err) {
      toast.error(err.message || "Failed to load attendance");
    } finally {
      setLoading(false);
    }
  }, [fetchAttendanceData]);

  useEffect(() => {
    let active = true;
    fetchAttendanceData()
      .then((res) => {
        if (!active) return;
        setStudents(res.stuList);
        setRecordsMap(res.map);
        setHistory(res.history);
        if (res.summary) setSummary(res.summary);
      })
      .catch((err) => {
        if (active) toast.error(err.message || "Failed to load attendance");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [fetchAttendanceData]);

  const setStudentStatus = (id, status) => {
    setRecordsMap((prev) => ({
      ...prev,
      [id]: { ...prev[id], status },
    }));
  };

  const setStudentRemark = (id, remarks) => {
    setRecordsMap((prev) => ({
      ...prev,
      [id]: { ...prev[id], remarks },
    }));
  };

  const markAllPresent = () => {
    setRecordsMap((prev) => {
      const next = { ...prev };
      Object.keys(next).forEach((k) => {
        next[k] = { ...next[k], status: "Present" };
      });
      return next;
    });
  };

  const handleSaveAttendance = async () => {
    const records = Object.values(recordsMap);
    if (records.length === 0) {
      toast.error("No students found in this class/section");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/attendance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ date, className, section, records }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      toast.success("Daily attendance saved!");
      loadAttendanceData();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Attendance Management"
        description="Track daily student attendance, monitor attendance percentages, and review history"
      />

      {/* Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Attendance Rate"
          value={`${summary.attendanceRate}%`}
          icon={CalendarCheck}
          growth="Overall"
          trend="up"
          comparison="Present + Late"
          tone="emerald"
        />
        <StatCard
          title="Present Marks"
          value={summary.present}
          icon={CheckCircle2}
          growth="Recorded"
          trend="up"
          comparison="across all sheets"
          tone="blue"
        />
        <StatCard
          title="Late / Leave"
          value={summary.late + summary.leave}
          icon={Clock}
          growth={`${summary.late} Late`}
          trend="up"
          comparison={`${summary.leave} Approved Leave`}
          tone="amber"
        />
        <StatCard
          title="Absences"
          value={summary.absent}
          icon={UserX}
          growth="Flagged"
          trend="down"
          comparison="needs follow-up"
          tone="rose"
        />
      </div>

      <Tabs className="w-full">
        <Tabs.ListContainer>
          <Tabs.List aria-label="Attendance views">
            <Tabs.Tab id="daily">
              Daily Roll Call
              <Tabs.Indicator />
            </Tabs.Tab>
            <Tabs.Tab id="history">
              Attendance History ({history.length})
              <Tabs.Indicator />
            </Tabs.Tab>
          </Tabs.List>
        </Tabs.ListContainer>

        {/* Daily Attendance Tab */}
        <Tabs.Panel id="daily" className="pt-4">
          <div className="mb-4 flex flex-col gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm sm:flex-row sm:items-end sm:justify-between dark:border-slate-800 dark:bg-slate-900">
            <div className="grid flex-1 grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Date
                </label>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Class
                </label>
                <select
                  value={className}
                  onChange={(e) => setClassName(e.target.value)}
                  className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                >
                  <option value="Grade 9">Grade 9</option>
                  <option value="Grade 10">Grade 10</option>
                  <option value="Grade 11">Grade 11</option>
                  <option value="Grade 12">Grade 12</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Section
                </label>
                <select
                  value={section}
                  onChange={(e) => setSection(e.target.value)}
                  className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                >
                  <option value="A">Section A</option>
                  <option value="B">Section B</option>
                  <option value="C">Section C</option>
                </select>
              </div>
            </div>

            {writable && students.length > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                <Button size="sm" variant="secondary" onPress={markAllPresent}>
                  Mark All Present
                </Button>
                <Button
                  size="sm"
                  isPending={saving}
                  onPress={handleSaveAttendance}
                  className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white"
                >
                  <Save className="mr-1.5 h-4 w-4" />
                  Save Attendance
                </Button>
              </div>
            )}
          </div>

          {loading ? (
            <TableSkeleton rows={4} />
          ) : students.length === 0 ? (
            <EmptyState
              icon={CalendarCheck}
              title="No students in this section"
              description={`There are currently no students enrolled in ${className} - Section ${section}.`}
            />
          ) : (
            <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[700px] text-left text-sm">
                  <thead className="border-b border-slate-200/80 bg-slate-50/70 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-950/60">
                    <tr>
                      <th className="px-5 py-3.5">Roll No</th>
                      <th className="px-4 py-3.5">Student</th>
                      <th className="px-4 py-3.5">Attendance Status</th>
                      <th className="px-5 py-3.5">Remarks</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {students.map((stu) => {
                      const rec = recordsMap[stu._id] || { status: "Present", remarks: "" };
                      return (
                        <tr key={stu._id}>
                          <td className="px-5 py-3.5 font-mono text-xs font-semibold text-blue-600">
                            {stu.rollNumber || stu.studentId}
                          </td>
                          <td className="px-4 py-3.5">
                            <p className="font-semibold text-slate-900 dark:text-white">
                              {stu.fullName}
                            </p>
                            <p className="text-xs text-slate-500">{stu.studentId}</p>
                          </td>
                          <td className="px-4 py-3.5">
                            {writable ? (
                              <div className="flex flex-wrap gap-1.5">
                                {STATUS_OPTIONS.map((opt) => {
                                  const active = rec.status === opt;
                                  const activeColors = {
                                    Present: "bg-emerald-600 text-white border-emerald-600",
                                    Absent: "bg-rose-600 text-white border-rose-600",
                                    Late: "bg-amber-500 text-white border-amber-500",
                                    Leave: "bg-indigo-600 text-white border-indigo-600",
                                  };
                                  return (
                                    <button
                                      key={opt}
                                      type="button"
                                      onClick={() => setStudentStatus(stu._id, opt)}
                                      className={`rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors ${
                                        active
                                          ? activeColors[opt]
                                          : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300"
                                      }`}
                                    >
                                      {opt}
                                    </button>
                                  );
                                })}
                              </div>
                            ) : (
                              <StatusBadge status={rec.status} />
                            )}
                          </td>
                          <td className="px-5 py-3.5">
                            <input
                              type="text"
                              disabled={!writable}
                              value={rec.remarks}
                              onChange={(e) => setStudentRemark(stu._id, e.target.value)}
                              placeholder="Optional note..."
                              className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                            />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </Tabs.Panel>

        {/* Attendance History Tab */}
        <Tabs.Panel id="history" className="pt-4">
          <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[680px] text-left text-sm">
                <thead className="border-b border-slate-200/80 bg-slate-50/70 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-950/60">
                  <tr>
                    <th className="px-5 py-3.5">Date</th>
                    <th className="px-4 py-3.5">Class & Section</th>
                    <th className="px-4 py-3.5">Present</th>
                    <th className="px-4 py-3.5">Absent</th>
                    <th className="px-4 py-3.5">Late / Leave</th>
                    <th className="px-4 py-3.5">Rate</th>
                    <th className="px-5 py-3.5">Marked By</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {history.map((sheet) => {
                    const recs = sheet.records || [];
                    const p = recs.filter((r) => r.status === "Present").length;
                    const a = recs.filter((r) => r.status === "Absent").length;
                    const ll = recs.filter((r) => r.status === "Late" || r.status === "Leave").length;
                    const rate = recs.length > 0 ? Math.round(((p + recs.filter((r) => r.status === "Late").length) / recs.length) * 100) : 0;
                    return (
                      <tr key={sheet._id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40">
                        <td className="px-5 py-3.5 font-mono text-xs font-semibold">{sheet.date}</td>
                        <td className="px-4 py-3.5 font-medium">
                          {sheet.className} - Sec {sheet.section}
                        </td>
                        <td className="px-4 py-3.5 text-emerald-600 font-semibold">{p}</td>
                        <td className="px-4 py-3.5 text-rose-600 font-semibold">{a}</td>
                        <td className="px-4 py-3.5 text-amber-600 font-semibold">{ll}</td>
                        <td className="px-4 py-3.5 font-semibold">{rate}%</td>
                        <td className="px-5 py-3.5 text-xs text-slate-500">{sheet.markedBy}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </Tabs.Panel>
      </Tabs>
    </div>
  );
}
