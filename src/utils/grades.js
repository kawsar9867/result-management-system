/**
 * Shared frontend grading utility aligned with the backend 5.00 GPA default scale.
 * Always prefer the live grading rules returned by GET /api/grades when available.
 */
export const DEFAULT_GRADING_RULES = [
  { minMarks: 80, maxMarks: 100, grade: "A+", gradePoint: 5.0, isPass: true },
  { minMarks: 70, maxMarks: 79.99, grade: "A", gradePoint: 4.0, isPass: true },
  { minMarks: 60, maxMarks: 69.99, grade: "A-", gradePoint: 3.5, isPass: true },
  { minMarks: 50, maxMarks: 59.99, grade: "B", gradePoint: 3.0, isPass: true },
  { minMarks: 40, maxMarks: 49.99, grade: "C", gradePoint: 2.0, isPass: true },
  { minMarks: 33, maxMarks: 39.99, grade: "D", gradePoint: 1.0, isPass: true },
  { minMarks: 0, maxMarks: 32.99, grade: "F", gradePoint: 0.0, isPass: false },
];

export function calculateSubjectGrade(obtained, total = 100, rules = DEFAULT_GRADING_RULES) {
  const numObtained = Number(obtained || 0);
  const numTotal = Number(total || 100);
  const percentage = numTotal > 0 ? Number(((numObtained / numTotal) * 100).toFixed(2)) : 0;

  const sorted = [...(rules?.length ? rules : DEFAULT_GRADING_RULES)].sort(
    (a, b) => Number(b.minMarks) - Number(a.minMarks)
  );
  const matched =
    sorted.find((r) => percentage >= Number(r.minMarks) && percentage <= Number(r.maxMarks)) ||
    sorted.find((r) => percentage >= Number(r.minMarks)) ||
    sorted[sorted.length - 1];

  const isPass = matched ? Boolean(matched.isPass !== false && matched.grade !== "F") : percentage >= 33;
  return {
    grade: matched?.grade || "F",
    gpa: Number(Number(matched?.gradePoint ?? 0).toFixed(2)),
    percentage,
    isPass,
  };
}

export function computeOverallResult(marksList = [], rules = DEFAULT_GRADING_RULES) {
  const sortedRules = [...(rules?.length ? rules : DEFAULT_GRADING_RULES)].sort(
    (a, b) => Number(b.minMarks) - Number(a.minMarks)
  );

  const normalized = marksList.map((m) => {
    const obtained = Number(m.obtainedMarks || 0);
    const total = Number(m.totalMarks || 100);
    const { grade, gpa, percentage, isPass } = calculateSubjectGrade(obtained, total, sortedRules);
    return {
      subjectName: m.subjectName,
      subjectCode: m.subjectCode || "",
      obtainedMarks: obtained,
      totalMarks: total,
      percentage,
      grade,
      gpa,
      isPass,
    };
  });

  const totalObtained = Number(normalized.reduce((acc, m) => acc + m.obtainedMarks, 0).toFixed(2));
  const totalMax = Number(normalized.reduce((acc, m) => acc + m.totalMarks, 0).toFixed(2));
  const percentage = totalMax > 0 ? Number(((totalObtained / totalMax) * 100).toFixed(2)) : 0;
  const hasFail = normalized.some((m) => !m.isPass);
  const failedSubjects = normalized.filter((m) => !m.isPass).map((m) => m.subjectName);
  const rawGpa =
    normalized.length > 0
      ? normalized.reduce((acc, m) => acc + m.gpa, 0) / normalized.length
      : 0;
  const gpa = hasFail ? 0.0 : Number(rawGpa.toFixed(2));
  const overallMatched =
    sortedRules.find((r) => gpa >= Number(r.gradePoint)) || sortedRules[sortedRules.length - 1];

  return {
    marks: normalized,
    totalObtained,
    totalMax,
    percentage,
    gpa,
    overallGrade: hasFail ? "F" : overallMatched?.grade || "F",
    failedSubjects,
    status: hasFail ? "Fail" : "Pass",
  };
}
