/**
 * Optional one-time database seeder.
 * Run manually with: npm run seed
 * Creates starter accounts & academic records in MongoDB ONLY when explicitly invoked.
 */
const path = require("node:path");
const dotenv = require("dotenv");
dotenv.config({ path: path.join(__dirname, ".env") });
dotenv.config({ path: path.join(__dirname, ".env.local") });

const bcrypt = require("bcrypt");
const mongoose = require("mongoose");
const connectDB = require("./config/db");

const User = require("./models/User");
const Teacher = require("./models/Teacher");
const ClassSection = require("./models/ClassSection");
const Course = require("./models/Course");
const Subject = require("./models/Subject");
const GradingScale = require("./models/GradingScale");
const Student = require("./models/Student");
const { DEFAULT_GRADING_RULES, computeOverallResult } = require("./utils/grading");
const Attendance = require("./models/Attendance");
const Examination = require("./models/Examination");
const Result = require("./models/Result");
const Payment = require("./models/Payment");
const Notice = require("./models/Notice");
const Setting = require("./models/Setting");
const Activity = require("./models/Activity");

function daysAgo(n) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d.toISOString().split("T")[0];
}

async function seed() {
  await connectDB();

  const existingUsers = await User.countDocuments();
  if (existingUsers > 0) {
    console.log("Database already contains users. Skipping seed to preserve existing data.");
    await mongoose.disconnect();
    return;
  }

  const initAdminEmail = String(process.env.INITIAL_ADMIN_EMAIL || "").trim().toLowerCase();
  const initAdminPassword = String(process.env.INITIAL_ADMIN_PASSWORD || "");
  const initAdminName = String(process.env.INITIAL_ADMIN_NAME || "Institution Admin").trim();

  if (initAdminEmail && initAdminPassword.length >= 6) {
    const customAdminHash = await bcrypt.hash(initAdminPassword, 10);
    const createdAdmin = await User.create({
      name: initAdminName,
      email: initAdminEmail,
      passwordHash: customAdminHash,
      role: "Super Admin",
      department: "Executive Administration",
      status: "Active",
    });
    await GradingScale.create({
      name: "Standard 5.00 GPA",
      description: "Default 5.00 GPA scale (A+ 80–100 down to F 0–32).",
      maxGpa: 5.0,
      isDefault: true,
      rules: DEFAULT_GRADING_RULES,
    });
    await Setting.create({
      key: "institution",
      institutionName: "EduFlow Academy & Institute",
      tagline: "Empowering Academic Excellence",
      email: initAdminEmail,
      academicYear: "2026-2027",
      gradingScale: "Standard 5.00 GPA",
      currency: "USD",
    });
    await Activity.create({
      type: "student",
      title: "Initial administrator account created",
      description: `${createdAdmin.name} (${createdAdmin.email}) initialized the system.`,
      actor: createdAdmin.name,
      timestamp: new Date().toISOString(),
    });
    console.log(`Initial Super Admin created: ${createdAdmin.email}`);
    await mongoose.disconnect();
    return;
  }

  const passwordHash = await bcrypt.hash("password123", 10);

  const [superAdmin, admin, teacherUser, studentUser] = await User.create([
    {
      name: "Dr. Evelyn Harper",
      email: "superadmin@eduflow.edu",
      passwordHash,
      role: "Super Admin",
      phone: "+1 (555) 100-2001",
      department: "Executive Administration",
    },
    {
      name: "Marcus Bennett",
      email: "admin@eduflow.edu",
      passwordHash,
      role: "Admin",
      phone: "+1 (555) 100-2002",
      department: "Academic Operations",
    },
    {
      name: "Prof. Priya Nair",
      email: "teacher@eduflow.edu",
      passwordHash,
      role: "Teacher",
      phone: "+1 (555) 234-8812",
      department: "Mathematics & Computing",
    },
    {
      name: "Aarav Sharma",
      email: "student@eduflow.edu",
      passwordHash,
      role: "Student",
      phone: "+1 (555) 312-4412",
      department: "Grade 10 - A",
    },
  ]);

  const [t1, t2] = await Teacher.create([
    {
      userId: teacherUser._id,
      teacherId: "TCH-2026-001",
      fullName: "Prof. Priya Nair",
      email: "teacher@eduflow.edu",
      phone: "+1 (555) 234-8812",
      qualification: "M.Sc. Applied Mathematics",
      specialization: "Calculus & Discrete Mathematics",
      subjects: ["Mathematics", "Computer Science"],
      assignedClasses: ["Grade 10", "Grade 12"],
      joinDate: "2022-08-15",
      experienceYears: 9,
      salary: 5800,
      status: "Active",
      performanceScore: 96,
    },
    {
      teacherId: "TCH-2026-002",
      fullName: "Dr. Julian Vance",
      email: "julian.vance@eduflow.edu",
      phone: "+1 (555) 348-9921",
      qualification: "Ph.D. Theoretical Physics",
      specialization: "Mechanics & Electromagnetism",
      subjects: ["Physics", "Applied Science"],
      assignedClasses: ["Grade 11", "Grade 12"],
      joinDate: "2021-01-10",
      experienceYears: 12,
      salary: 6400,
      status: "Active",
      performanceScore: 94,
    },
  ]);

  await ClassSection.create([
    {
      name: "Grade 9",
      gradeLevel: 9,
      sections: ["A", "B"],
      roomNumber: "Block A - 101",
      capacity: 60,
      academicYear: "2026-2027",
      subjects: ["Mathematics", "English", "Science", "History"],
    },
    {
      name: "Grade 10",
      gradeLevel: 10,
      sections: ["A", "B"],
      classTeacherId: String(t1._id),
      classTeacherName: t1.fullName,
      roomNumber: "Block A - 204",
      capacity: 60,
      academicYear: "2026-2027",
      subjects: ["Mathematics", "Physics", "Chemistry", "English", "Computer Science"],
    },
    {
      name: "Grade 11",
      gradeLevel: 11,
      sections: ["A", "B"],
      classTeacherId: String(t2._id),
      classTeacherName: t2.fullName,
      roomNumber: "Block B - 302",
      capacity: 55,
      academicYear: "2026-2027",
      subjects: ["Mathematics", "Physics", "Chemistry", "Biology"],
    },
    {
      name: "Grade 12",
      gradeLevel: 12,
      sections: ["A", "B"],
      classTeacherId: String(t2._id),
      classTeacherName: t2.fullName,
      roomNumber: "Block B - 401",
      capacity: 55,
      academicYear: "2026-2027",
      subjects: ["Mathematics", "Physics", "Computer Science", "English"],
    },
  ]);

  await GradingScale.create({
    name: "Standard 5.00 GPA",
    description: "Default 5.00 GPA scale (A+ 80–100 down to F 0–32).",
    maxGpa: 5.0,
    isDefault: true,
    rules: DEFAULT_GRADING_RULES,
  });

  await Subject.create([
    {
      code: "MATH-101",
      name: "Mathematics",
      department: "Science",
      className: "Grade 10",
      credits: 4,
      totalMarks: 100,
      passMarks: 33,
      teacherId: String(t1._id),
      teacherName: t1.fullName,
      status: "Active",
    },
    {
      code: "PHY-101",
      name: "Physics",
      department: "Science",
      className: "Grade 10",
      credits: 4,
      totalMarks: 100,
      passMarks: 33,
      teacherId: String(t2._id),
      teacherName: t2.fullName,
      status: "Active",
    },
  ]);

  await Course.create([
    {
      courseCode: "MTH-101",
      title: "Advanced Mathematics & Calculus",
      description: "Differential calculus, linear algebra, probability, and analytical geometry.",
      credits: 4,
      department: "Mathematics",
      className: "Grade 10",
      teacherId: String(t1._id),
      teacherName: t1.fullName,
      subjects: ["Algebra II", "Trigonometry", "Calculus Foundations"],
      enrolledCount: 2,
      status: "Active",
    },
    {
      courseCode: "PHY-201",
      title: "Classical & Modern Physics",
      description: "Newtonian mechanics, thermodynamics, optics, and introductory quantum theory.",
      credits: 4,
      department: "Physical Sciences",
      className: "Grade 11",
      teacherId: String(t2._id),
      teacherName: t2.fullName,
      subjects: ["Mechanics", "Electromagnetism", "Wave Optics"],
      enrolledCount: 1,
      status: "Active",
    },
  ]);

  const [s1, s2] = await Student.create([
    {
      userId: studentUser._id,
      studentId: "STU-2026-001",
      fullName: "Aarav Sharma",
      email: "student@eduflow.edu",
      phone: "+1 (555) 312-4412",
      dateOfBirth: "2010-04-12",
      gender: "Male",
      address: "142 Evergreen Terrace, Springfield",
      fatherName: "Rajesh Sharma",
      motherName: "Meera Sharma",
      department: "Science",
      className: "Grade 10",
      section: "A",
      rollNumber: "10A-01",
      admissionDate: "2024-08-18",
      status: "Active",
    },
    {
      studentId: "STU-2026-002",
      fullName: "Elena Rostova",
      email: "elena.rostova@eduflow.edu",
      phone: "+1 (555) 398-1120",
      dateOfBirth: "2008-11-03",
      gender: "Female",
      address: "88 Lakeview Drive, Springfield",
      fatherName: "Viktor Rostov",
      motherName: "Natalia Rostova",
      department: "Science",
      className: "Grade 12",
      section: "A",
      rollNumber: "12A-01",
      admissionDate: "2023-08-21",
      status: "Active",
    },
  ]);

  const exam = await Examination.create({
    title: "Midterm Assessment 2026",
    examType: "Midterm",
    className: "Grade 10",
    section: "All",
    academicYear: "2026-2027",
    startDate: daysAgo(14),
    endDate: daysAgo(7),
    status: "Published",
    subjects: [
      { subjectName: "Mathematics", date: daysAgo(14), startTime: "09:00 AM", totalMarks: 100, passingMarks: 40, room: "Hall A" },
      { subjectName: "Physics", date: daysAgo(12), startTime: "09:00 AM", totalMarks: 100, passingMarks: 40, room: "Hall A" },
    ],
  });

  await Attendance.create({
    date: daysAgo(0),
    className: "Grade 10",
    section: "A",
    markedBy: t1.fullName,
    markedById: String(teacherUser._id),
    records: [
      {
        studentId: String(s1._id),
        studentCode: s1.studentId,
        studentName: s1.fullName,
        rollNumber: s1.rollNumber,
        status: "Present",
      },
    ],
  });

  const computedResult = computeOverallResult(
    [
      { subjectName: "Mathematics", subjectCode: "MATH-101", obtainedMarks: 94, totalMarks: 100 },
      { subjectName: "Physics", subjectCode: "PHY-101", obtainedMarks: 88, totalMarks: 100 },
    ],
    DEFAULT_GRADING_RULES
  );

  await Result.create({
    examId: String(exam._id),
    examTitle: exam.title,
    studentId: String(s1._id),
    studentCode: s1.studentId,
    studentName: s1.fullName,
    className: s1.className,
    section: s1.section,
    rollNumber: s1.rollNumber,
    gradingScaleName: "Standard 5.00 GPA",
    ...computedResult,
    published: true,
    publishedAt: new Date().toISOString(),
  });

  await Payment.create([
    {
      invoiceNo: "INV-2026-1001",
      studentId: String(s1._id),
      studentCode: s1.studentId,
      studentName: s1.fullName,
      className: s1.className,
      feeType: "Semester Fee",
      monthOrTerm: "Fall 2026",
      amount: 1450,
      paidAmount: 1450,
      dueDate: daysAgo(20),
      paymentDate: daysAgo(22),
      paymentMethod: "Bank Transfer",
      status: "Paid",
      remarks: "Full semester tuition cleared",
    },
    {
      invoiceNo: "INV-2026-1002",
      studentId: String(s2._id),
      studentCode: s2.studentId,
      studentName: s2.fullName,
      className: s2.className,
      feeType: "Semester Fee",
      monthOrTerm: "Fall 2026",
      amount: 1650,
      paidAmount: 500,
      dueDate: daysAgo(-10),
      paymentDate: daysAgo(3),
      paymentMethod: "Online Portal",
      status: "Partial",
      remarks: "Initial installment received",
    },
  ]);

  await Notice.create({
    title: "Welcome to EduFlow SMS",
    content: "Academic term 2026-2027 is live. Please check your schedule and attendance regularly.",
    category: "Academic",
    priority: "High",
    isPinned: true,
    publishDate: daysAgo(0),
    audience: "All",
    authorName: admin.name,
    authorId: String(admin._id),
  });

  await Setting.create({
    key: "institution",
    institutionName: "EduFlow Academy & Institute",
    tagline: "Empowering Academic Excellence",
    email: "admissions@eduflow.edu",
    phone: "+1 (555) 800-4500",
    address: "1200 Academic Way, Springfield",
    website: "https://eduflow.edu",
    academicYear: "2026-2027",
    gradingScale: "Standard 5.00 GPA",
    currency: "USD",
  });

  await Activity.create({
    type: "student",
    title: "Database initialized",
    description: `Initial accounts created by ${superAdmin.name}.`,
    actor: superAdmin.name,
    timestamp: new Date().toISOString(),
  });

  console.log("Seed complete! Default password for seeded accounts: password123");
  console.log("  Super Admin: superadmin@eduflow.edu");
  console.log("  Admin:       admin@eduflow.edu");
  console.log("  Teacher:     teacher@eduflow.edu");
  console.log("  Student:     student@eduflow.edu");
  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error("Seed failed:", err.message);
  process.exit(1);
});
