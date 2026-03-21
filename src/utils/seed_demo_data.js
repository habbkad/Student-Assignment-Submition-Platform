const userModel = require("../models/user");
const studentModel = require("../models/students");
const tutorModel = require("../models/tutors");
const assignmentModel = require("../models/assignments");
const { ensureSampleCoursesSeeded } = require("./course_catalog");

const seedStudentAccount = async () => {
  let user = await userModel.findOne({ email: "student1@example.com" });
  if (!user) {
    user = await userModel.create({
      email: "student1@example.com",
      password: "password123",
      role: "student",
      active: true,
    });
  }

  let student = await studentModel.findOne({ user: user._id });
  if (!student) {
    student = await studentModel.create({
      firstName: "Ava",
      middleName: "M.",
      lastName: "Mensah",
      indexNumber: 230184,
      gen: 2026,
      phone: "+49 151 5555 0101",
      dayOfBirth: new Date("2004-08-11"),
      gender: "Female",
      gardianEmail: "guardian.demo@studenthub.dev",
      email: user.email,
      courses: ["frontend-foundations", "responsive-ui-systems"],
      user: user._id,
      profileUrl: "",
    });
  }

  const assignments = [
    {
      title: "Semantic Landing Page",
      indexNumber: student.indexNumber,
      student: student._id,
      user: user._id,
      gen: student.gen,
      week: "1",
      github_link: "https://github.com/demo/student-html",
      demo_link: "https://student-html-demo.vercel.app",
      topic: "Frontend Foundations",
      courseSlug: "frontend-foundations",
      courseName: "Frontend Foundations",
      moduleName: "Semantic HTML",
      pdfUrl: "seed-semantic-landing.png",
      approved: true,
      extractedText: "Build a semantic landing page with accessible sections and navigation.",
      aiFeedbackDraft: "Strong semantic hierarchy. Improve landmark usage in the footer.",
      finalFeedback: "Good structure overall. Tighten accessibility details and button labeling.",
    },
    {
      title: "Responsive Dashboard",
      indexNumber: student.indexNumber,
      student: student._id,
      user: user._id,
      gen: student.gen,
      week: "4",
      github_link: "https://github.com/demo/student-responsive",
      demo_link: "https://student-responsive-demo.vercel.app",
      topic: "Responsive UI Systems",
      courseSlug: "responsive-ui-systems",
      courseName: "Responsive UI Systems",
      moduleName: "Adaptive Components",
      pdfUrl: "seed-responsive-dashboard.png",
      approved: false,
      extractedText: "Create a responsive dashboard layout with adaptive cards and navigation.",
      aiFeedbackDraft: "Layout intent is clear. The mobile collapse pattern needs refinement.",
    },
  ];

  for (const assignment of assignments) {
    const existing = await assignmentModel.findOne({
      student: student._id,
      title: assignment.title,
    });
    if (!existing) {
      await assignmentModel.create(assignment);
    }
  }

  const studentAssignments = await assignmentModel.find({ student: student._id }).select("_id");
  student.assignments = studentAssignments.map((item) => item._id);
  await student.save();
};

const seedTutorAccount = async () => {
  let user = await userModel.findOne({ email: "tutor1@example.com" });
  if (!user) {
    user = await userModel.create({
      email: "tutor1@example.com",
      password: "password123",
      role: "tutor",
      active: true,
    });
  }

  const tutor = await tutorModel.findOne({ user: user._id });
  if (!tutor) {
    await tutorModel.create({
      firstName: "Noah",
      middleName: "",
      lastName: "Addison",
      staffId: 8042,
      phone: "+49 151 5555 0202",
      email: user.email,
      user: user._id,
      profileUrl: "",
    });
  }
};

const ensureDemoDataSeeded = async () => {
  await ensureSampleCoursesSeeded();
  await seedStudentAccount();
  await seedTutorAccount();
};

module.exports = {
  ensureDemoDataSeeded,
};
