/**
 * Reusable configurable grading utilities.
 * Default grading scale follows the 5.00 GPA system requested:
 *   80–100: A+ (5.00) | 70–79: A (4.00) | 60–69: A- (3.50) | 50–59: B (3.00)
 *   40–49:  C  (2.00) | 33–39: D (1.00) | 0–32:  F (0.00)
 */
const DEFAULT_GRADING_RULES = [
  { minMarks: 80, maxMarks: 100, grade: "A+", gradePoint: 5.0, isPass: true },
  { minMarks: 70, maxMarks: 79.99, grade: "A", gradePoint: 4.0, isPass: true },
  { minMarks: 60, maxMarks: 69.99, grade: "A-", gradePoint: 3.5, isPass: true },
  { minMarks: 50, maxMarks: 59.99, grade: "B", gradePoint: 3.0, isPass: true },
  { minMarks: 40, maxMarks: 49.99, grade: "C", gradePoint: 2.0, isPass: true },
  { minMarks: 33, maxMarks: 39.99, grade: "D", gradePoint: 1.0, isPass: true },
  { minMarks: 0, maxMarks: 32.99, grade: "F", gradePoint: 0.0, isPass: false },
];

function normalizeRules(rules) {
  if (!Array.isArray(rules) || rules.length === 0) {
    return DEFAULT_GRADING_RULES;
  }
  return [...rules].sort((a, b) => Number(b.minMarks) - Number(a.minMarks));
}

function calculateSubjectGrade(obtained, total = 100, rules = DEFAULT_GRADING_RULES) {
  const numObtained = Number(obtained);
  const numTotal = Number(total);

  if (!Number.isFinite(numObtained) || !Number.isFinite(numTotal) || numTotal <= 0) {
    return { grade: "F", gpa: 0.0, percentage: 0, isPass: false };
  }
  if (numObtained < 0 || numObtained > numTotal) {
    throw new Error(
      `Invalid marks (${numObtained}/${numTotal}). Obtained marks must be between 0 and ${numTotal}.`
    );
  }

  const percentage = Number(((numObtained / numTotal) * 100).toFixed(2));
  const sorted = normalizeRules(rules);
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

function resolveOverallGradeFromGpa(gpa, hasFail, rules = DEFAULT_GRADING_RULES) {
  if (hasFail) return "F";
  const sorted = normalizeRules(rules);
  const matched =
    sorted.find((r) => gpa >= Number(r.gradePoint)) || sorted[sorted.length - 1];
  return matched?.grade || "F";
}

function computeOverallResult(marksList = [], rules = DEFAULT_GRADING_RULES) {
  if (!Array.isArray(marksList) || marksList.length === 0) {
    throw new Error("At least one subject marks entry is required.");
  }
  const sortedRules = normalizeRules(rules);

  const seenSubjects = new Set();
  const normalized = marksList.map((m) => {
    const subjectName = String(m.subjectName || "").trim();
    if (!subjectName) {
      throw new Error("Every marks entry must include a subject name.");
    }
    const key = subjectName.toLowerCase();
    if (seenSubjects.has(key)) {
      throw new Error(`Duplicate subject '${subjectName}' in marks list.`);
    }
    seenSubjects.add(key);
    const obtained = Number(m.obtainedMarks);
    const total = Number(m.totalMarks || 100);
    const { grade, gpa, percentage, isPass } = calculateSubjectGrade(obtained, total, sortedRules);

    return {
      subjectName,
      subjectCode: String(m.subjectCode || "").trim(),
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

  const failedSubjects = normalized.filter((m) => !m.isPass).map((m) => m.subjectName);
  const hasFail = failedSubjects.length > 0;

  const rawGpa =
    normalized.length > 0
      ? normalized.reduce((acc, m) => acc + m.gpa, 0) / normalized.length
      : 0;
  const gpa = hasFail ? 0.0 : Number(rawGpa.toFixed(2));
  const overallGrade = resolveOverallGradeFromGpa(gpa, hasFail, sortedRules);

  return {
    marks: normalized,
    totalObtained,
    totalMax,
    percentage,
    gpa,
    overallGrade,
    failedSubjects,
    status: hasFail ? "Fail" : "Pass",
  };
}

module.exports = {
  DEFAULT_GRADING_RULES,
  calculateSubjectGrade,
  computeOverallResult,
  normalizeRules,
};
