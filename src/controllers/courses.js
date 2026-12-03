const courseModel = require("../models/courses");
const resourceModel = require("../models/learning_resources");
const studentModel = require("../models/students");
const errorResponse = require("../utils/errorResponse");
const {
  normalizeCourseSlug,
  mapCourseModules,
  ensureSampleCoursesSeeded,
} = require("../utils/course_catalog");

const getSubscriptions = async (req) => {
  if (!req.user || req.user.role !== "student") {
    return [];
  }

  const student = await studentModel.findOne({ user: req.user._id });
  return student?.courses || [];
};

exports.get_all_courses = async (req, res, next) => {
  try {
    await ensureSampleCoursesSeeded();

    const courseFilter = req.user.role === "tutor"
      ? { createdBy: req.user._id }
      : { $or: [{ published: true }, { published: { $exists: false } }] };
    const courses = await courseModel.find(courseFilter).sort({ name: 1 });
    const visibleSlugs = courses.map((course) => course.slug);
    const courseResourceScope = { $or: [
      { courseId: { $in: courses.map((course) => course._id) } },
      { courseSlug: { $in: visibleSlugs } },
    ] };
    const resources = await resourceModel.find({
      $and: [courseResourceScope, ...(req.user.role === "tutor"
        ? []
        : [{ $or: [{ published: true }, { published: { $exists: false } }] }])],
    }).sort({ week: 1, title: 1 });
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

    const payload = courses.map((course) =>
      mapCourseModules(course, modulesByCourseSlug[course.slug] || [])
    );

    res.status(200).json({
      message: "courses loaded",
      courses: payload,
      subscriptions: await getSubscriptions(req),
    });
  } catch (error) {
    return next(new errorResponse("could not load courses", 400));
  }
};

exports.create_course = async (req, res, next) => {
  try {
    const slug = normalizeCourseSlug(req.body.slug || req.body.name);
    if (!slug || !req.body.name || !req.body.description) {
      return next(new errorResponse("name, description, and slug are required", 400));
    }

    const existing = await courseModel.findOne({ slug });
    if (existing) {
      return next(new errorResponse(`course ${slug} already exists`, 400));
    }

    const course = await courseModel.create({
      slug,
      name: req.body.name,
      description: req.body.description,
      category: req.body.category || "Web Development",
      stack: req.body.stack || "Frontend",
      level: req.body.level || "Beginner",
      accentColor: req.body.accentColor || "#2563eb",
      learningOutcomes: req.body.learningOutcomes || [],
      tags: req.body.tags || [],
      published: req.body.published !== false,
      createdBy: req.user._id,
    });

    res.status(201).json({
      message: "course created",
      course: mapCourseModules(course, []),
    });
  } catch (error) {
    return next(new errorResponse("could not create course", 400));
  }
};

exports.create_course_module = async (req, res, next) => {
  try {
    const course = await courseModel.findById(req.params.courseId);
    if (!course) {
      return next(new errorResponse("course not found", 404));
    }
    if (String(course.createdBy) !== String(req.user._id)) {
      return next(new errorResponse("you can only add modules to your own courses", 403));
    }

    const { module, title, week, resourceLink, resource_text, stack } = req.body;
    if (!module || !title || !week || !resourceLink) {
      return next(new errorResponse("module, title, week, and resourceLink are required", 400));
    }

    const createdModule = await resourceModel.create({
      courseId: course._id,
      courseSlug: course.slug,
      courseName: course.name,
      topicSlug: course.slug,
      topicName: course.name,
      topicDescription: course.description,
      accentColor: course.accentColor,
      module,
      title,
      resourceLink,
      resource_text: resource_text || "",
      week,
      stack: stack || course.stack || "Frontend",
      resourceType: req.body.resourceType || "video",
      published: req.body.published !== false,
      createdBy: req.user._id,
    });

    res.status(201).json({
      message: "course module created",
      module: createdModule,
    });
  } catch (error) {
    return next(new errorResponse("could not create module", 400));
  }
};

exports.seed_sample_courses = async (req, res, next) => {
  try {
    await ensureSampleCoursesSeeded();
    const count = await courseModel.countDocuments();

    res.status(200).json({
      message: "sample courses ready",
      count,
    });
  } catch (error) {
    return next(new errorResponse("could not seed sample courses", 400));
  }
};
