const resourceModel = require("../models/learning_resources");
const assignmentModel = require("../models/assignments");
const { mapCourseModules } = require("./course_catalog");

const getModuleAssignmentMeta = (moduleName = "", title = "", week, course) => {
  const normalized = `${moduleName} ${title}`.toLowerCase();
  const resolvedWeek = String(week || "");

  if (normalized.includes("javascript")) {
    return {
      title: "Create an interactive UI component flow",
      topic: "JavaScript",
      week: resolvedWeek || "4",
    };
  }

  if (normalized.includes("bootstrap") || normalized.includes("responsive")) {
    return {
      title: "Ship a responsive product page",
      topic: "Responsive (Bootstrap)",
      week: resolvedWeek || "3",
    };
  }

  if (normalized.includes("css")) {
    return {
      title: "Recreate a modern responsive section with Flexbox and Grid",
      topic: "Html & Css",
      week: resolvedWeek || "2",
    };
  }

  return {
    title: "Build a semantic landing page",
    topic: course?.name || "Html & Css",
    week: resolvedWeek || "1",
  };
};

const normalizeText = (value = "") => value.toLowerCase().trim();

const createSubmittedLookup = (assignments = []) =>
  new Set(
    assignments.flatMap((assignment) => {
      const keys = [];
      const week = String(assignment.week || "");
      const courseSlug = normalizeText(assignment.courseSlug);
      const moduleName = normalizeText(assignment.moduleName);
      const topic = normalizeText(assignment.topic);

      if (courseSlug && moduleName) {
        keys.push(`module:${courseSlug}|${moduleName}`);
      }
      if (courseSlug && week) {
        keys.push(`course-week:${courseSlug}|${week}`);
      }
      if (topic && week) {
        keys.push(`topic-week:${topic}|${week}`);
      }
      if (week) {
        keys.push(`week:${week}`);
      }

      return keys;
    })
  );

const deriveStudentHistory = (courses = [], subscriptions = [], assignments = []) => {
  const takenCourses = courses.filter((course) => subscriptions.includes(course.slug));
  const submittedLookup = createSubmittedLookup(assignments);

  const submittedAssignments = [...assignments]
    .sort((left, right) => {
      const leftTime = left.date ? new Date(left.date).getTime() : 0;
      const rightTime = right.date ? new Date(right.date).getTime() : 0;
      return rightTime - leftTime;
    })
    .map((assignment) => ({
      key:
        assignment._id ||
        `${assignment.courseSlug || assignment.topic || "course"}-${assignment.week || "week"}-${assignment.title || "assignment"}`,
      title: assignment.title || "Untitled assignment",
      topic: assignment.courseName || assignment.topic || "Unknown topic",
      week: String(assignment.week || "-"),
      date: assignment.date,
      status: assignment.approved ? "reviewed" : "submitted",
      source: "submission",
      courseSlug: assignment.courseSlug || "",
      courseName: assignment.courseName || assignment.topic || "",
      moduleName: assignment.moduleName || "",
    }));

  const missedAssignments = takenCourses
    .flatMap((course) =>
      course.modules.map((module) => {
        const linkedAssignment = getModuleAssignmentMeta(
          module.module,
          module.title,
          module.week,
          course
        );

        return {
          key: `${course.slug}|${module._id}`,
          title: linkedAssignment.title,
          topic: course.name,
          week: String(module.week || linkedAssignment.week || "-"),
          status: "missed",
          source: "module",
          courseSlug: course.slug,
          courseName: course.name,
          moduleName: module.module,
        };
      })
    )
    .filter((entry) => {
      const moduleKey = `module:${normalizeText(entry.courseSlug)}|${normalizeText(entry.moduleName)}`;
      const courseWeekKey = `course-week:${normalizeText(entry.courseSlug)}|${String(entry.week)}`;
      const topicWeekKey = `topic-week:${normalizeText(entry.topic)}|${String(entry.week)}`;
      const weekKey = `week:${String(entry.week)}`;

      return !(
        submittedLookup.has(moduleKey) ||
        submittedLookup.has(courseWeekKey) ||
        submittedLookup.has(topicWeekKey) ||
        submittedLookup.has(weekKey)
      );
    });

  return {
    takenCourses,
    submittedAssignments,
    missedAssignments,
  };
};

const buildStudentHistory = async (student) => {
  const resources = await resourceModel.find().sort({ week: 1, title: 1 });
  const modulesByCourseSlug = resources.reduce((acc, resource) => {
    const slug = resource.courseSlug || resource.topicSlug;
    if (!slug) {
      return acc;
    }

    if (!acc[slug]) {
      acc[slug] = [];
    }

    acc[slug].push(resource);
    return acc;
  }, {});

  const takenCourses = (student.courseDetails || []).map((course) =>
    mapCourseModules(course, modulesByCourseSlug[course.slug] || [])
  );
  const assignments = await assignmentModel.find({ student: student._id }).sort({ date: -1 });

  return deriveStudentHistory(takenCourses, student.courses || [], assignments);
};

module.exports = {
  buildStudentHistory,
  deriveStudentHistory,
};
