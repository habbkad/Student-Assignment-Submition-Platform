const courseModel = require("../models/courses");
const resourceModel = require("../models/learning_resources");

const normalizeCourseSlug = (value = "") =>
  value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

const sampleCourses = [
  {
    slug: "frontend-foundations",
    name: "Frontend Foundations",
    description:
      "Core HTML, CSS, and layout fundamentals for building structured, accessible interfaces.",
    category: "Web Development",
    stack: "Frontend",
    level: "Beginner",
    accentColor: "#2563eb",
    modules: [
      {
        module: "Semantic HTML",
        title: "Build semantic page structure",
        week: 1,
        resourceLink: "https://www.youtube.com/watch?v=UB1O30fR-EE",
        resource_text:
          "Use landmarks, headings, forms, and clear document structure. The assignment should prove semantic layout decisions.",
      },
      {
        module: "CSS Layout Systems",
        title: "Compose layouts with Flexbox and Grid",
        week: 2,
        resourceLink: "https://www.youtube.com/watch?v=yU7jY3NI1RQ",
        resource_text:
          "Focus on spacing systems, component rhythm, and choosing between one-dimensional and two-dimensional layout tools.",
      },
    ],
  },
  {
    slug: "responsive-ui-systems",
    name: "Responsive UI Systems",
    description:
      "Design mobile-first interfaces that scale across breakpoints without losing clarity or usability.",
    category: "Web Development",
    stack: "Frontend",
    level: "Intermediate",
    accentColor: "#06b6d4",
    modules: [
      {
        module: "Breakpoint Strategy",
        title: "Plan and test responsive breakpoints",
        week: 3,
        resourceLink: "https://www.youtube.com/watch?v=1RnzAewLp78",
        resource_text:
          "Define breakpoint intent first, then adapt navigation, content density, and hierarchy across devices.",
      },
      {
        module: "Adaptive Components",
        title: "Create responsive navigation and cards",
        week: 4,
        resourceLink: "https://www.youtube.com/watch?v=srvUrASNj0s",
        resource_text:
          "Refine reusable components that shift layout and interaction patterns correctly on small and large screens.",
      },
    ],
  },
  {
    slug: "javascript-interactions",
    name: "JavaScript Interactions",
    description:
      "Build interactive browser experiences with maintainable events, state transitions, and user feedback.",
    category: "Programming",
    stack: "Frontend",
    level: "Intermediate",
    accentColor: "#3b82f6",
    modules: [
      {
        module: "DOM Events",
        title: "Handle events and update UI state",
        week: 5,
        resourceLink: "https://www.youtube.com/watch?v=PkZNo7MFNFg",
        resource_text:
          "Keep interactions explicit. Every event should have a clear effect in the UI and predictable state transitions.",
      },
      {
        module: "Interactive Patterns",
        title: "Build task flows with JS logic",
        week: 6,
        resourceLink: "https://www.youtube.com/watch?v=jS4aFq5-91M",
        resource_text:
          "Combine validation, feedback, and dynamic rendering into user-facing flows that are easy to reason about and debug.",
      },
    ],
  },
];

const mapCourseModules = (course, resources) => {
  const modules = resources.map((resource) => ({
    _id: resource._id,
    module: resource.module,
    title: resource.title,
    resourceLink: resource.resourceLink,
    resource_text: resource.resource_text,
    week: resource.week,
    stack: resource.stack,
    time: resource.time,
    courseId: resource.courseId,
    courseSlug: resource.courseSlug || course.slug,
    courseName: resource.courseName || course.name,
    topicSlug: resource.topicSlug || course.slug,
    topicName: resource.topicName || course.name,
    topicDescription: resource.topicDescription || course.description,
    accentColor: resource.accentColor || course.accentColor,
  }));

  return {
    _id: course._id,
    slug: course.slug,
    name: course.name,
    description: course.description,
    category: course.category,
    stack: course.stack,
    level: course.level,
    accentColor: course.accentColor || "#2563eb",
    moduleCount: modules.length,
    weeks: Array.from(new Set(modules.map((module) => module.week))).sort((left, right) => left - right),
    modules,
  };
};

const ensureSampleCoursesSeeded = async () => {
  const existingCourseCount = await courseModel.countDocuments();
  if (existingCourseCount > 0) {
    return;
  }

  for (const entry of sampleCourses) {
    const course = await courseModel.create({
      slug: entry.slug,
      name: entry.name,
      description: entry.description,
      category: entry.category,
      stack: entry.stack,
      level: entry.level,
      accentColor: entry.accentColor,
      published: true,
    });

    const modules = entry.modules.map((module) => ({
      courseId: course._id,
      courseSlug: course.slug,
      courseName: course.name,
      topicSlug: course.slug,
      topicName: course.name,
      topicDescription: course.description,
      accentColor: course.accentColor,
      module: module.module,
      title: module.title,
      resourceLink: module.resourceLink,
      resource_text: module.resource_text,
      week: module.week,
      stack: course.stack,
    }));

    await resourceModel.insertMany(modules);
  }
};

module.exports = {
  sampleCourses,
  normalizeCourseSlug,
  mapCourseModules,
  ensureSampleCoursesSeeded,
};
