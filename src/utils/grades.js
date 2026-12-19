export function calculateSubjectGrade(obtained, total = 100) {
  const pct = total > 0 ? (Number(obtained) / Number(total)) * 100 : 0;
  if (pct >= 90) return { grade: "A+", gpa: 4.0 };
  if (pct >= 80) return { grade: "A", gpa: 3.7 };
  if (pct >= 75) return { grade: "B+", gpa: 3.3 };
  if (pct >= 70) return { grade: "B", gpa: 3.0 };
  if (pct >= 60) return { grade: "C+", gpa: 2.5 };
  if (pct >= 50) return { grade: "C", gpa: 2.0 };
  if (pct >= 40) return { grade: "D", gpa: 1.5 };
  return { grade: "F", gpa: 0.0 };
}

export function computeOverallResult(marksList = []) {
  const normalized = marksList.map((m) => {
    const obtained = Number(m.obtainedMarks || 0);
    const total = Number(m.totalMarks || 100);
    const { grade, gpa } = calculateSubjectGrade(obtained, total);
    return {
      subjectName: m.subjectName,
      obtainedMarks: obtained,
      totalMarks: total,
      grade,
      gpa,
    };
  });

  const totalObtained = normalized.reduce((acc, m) => acc + m.obtainedMarks, 0);
  const totalMax = normalized.reduce((acc, m) => acc + m.totalMarks, 0);
  const percentage = totalMax > 0 ? Number(((totalObtained / totalMax) * 100).toFixed(2)) : 0;
  const gpa =
    normalized.length > 0
      ? Number((normalized.reduce((acc, m) => acc + m.gpa, 0) / normalized.length).toFixed(2))
      : 0;
  const hasFail = normalized.some((m) => m.grade === "F");
  const { grade: overallGrade } = calculateSubjectGrade(percentage, 100);

  return {
    marks: normalized,
    totalObtained,
    totalMax,
    percentage,
    gpa,
    overallGrade: hasFail ? "F" : overallGrade,
    status: hasFail || percentage < 40 ? "Fail" : "Pass",
  };
}
