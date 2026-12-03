const resourceModel = require("../models/learning_resources");
const courseModel = require("../models/courses");
const errorResponse = require("../utils/errorResponse");
const studentModel = require("../models/students");
const {
  normalizeCourseSlug,
  mapCourseModules,
  ensureSampleCoursesSeeded,
} = require("../utils/course_catalog");

const getCourseContext = async (body) => {
  const courseSlug = normalizeCourseSlug(
    body.courseSlug || body.topicSlug || body.courseName || body.topicName || body.module
  );
  const course =
    (body.courseId && (await courseModel.findById(body.courseId))) ||
    (courseSlug && (await courseModel.findOne({ slug: courseSlug }))) ||
    null;

  return {
    course,
    courseSlug: course?.slug || courseSlug || normalizeCourseSlug(body.module),
    courseName: course?.name || body.courseName || body.topicName || body.module,
    courseDescription:
      course?.description || body.topicDescription || body.resource_text || "",
    accentColor: course?.accentColor || body.accentColor || "#2563eb",
  };
};

exports.create_resource = async (req, res, next) => {
  try {
    const context = await getCourseContext(req.body);
    if (context.course && String(context.course.createdBy) !== String(req.user._id)) {
      return next(new errorResponse("you can only add resources to your own courses", 403));
    }
    const payload = {
      ...req.body,
      courseId: context.course?._id,
      courseSlug: context.courseSlug,
      courseName: context.courseName,
      topicSlug: context.courseSlug,
      topicName: context.courseName,
      topicDescription: context.courseDescription,
      accentColor: context.accentColor,
      createdBy: req.user._id,
    };

    const resource = await resourceModel.create(payload);
    res.status(201).send({
      message: "Successful",
      resource,
    });
  } catch (error) {
    return next(new errorResponse("could not create resource", 400));
  }
};

exports.update_resource = async (req, res, next) => {
  const { id } = req.params;

  try {
    const verify = await resourceModel.findOne({ _id: id, createdBy: req.user._id });
    if (!verify) {
      return next(new errorResponse("resource not found or not owned by this tutor", 404));
    }

    const context = await getCourseContext({
      ...verify.toObject(),
      ...req.body,
      courseId: req.body.courseId || verify.courseId,
    });
    if (context.course && String(context.course.createdBy) !== String(req.user._id)) {
      return next(new errorResponse("you can only move resources to your own courses", 403));
    }
    const resource = await resourceModel.findOneAndUpdate(
      { _id: id, createdBy: req.user._id },
      {
        title: req.body.title,
        module: req.body.module,
        week: req.body.week,
        resourceLink: req.body.resourceLink,
        stack: req.body.stack,
        resource_text: req.body.resource_text,
        resourceType: req.body.resourceType,
        published: req.body.published,
        courseId: context.course?._id,
        courseSlug: context.courseSlug,
        courseName: context.courseName,
        topicSlug: context.courseSlug,
        topicName: context.courseName,
        topicDescription: context.courseDescription,
        accentColor: context.accentColor,
      },
      { new: true }
    );

    res.send({ message: "resource updated", resource });
  } catch (error) {
    return next(new errorResponse(`resource of id:${id} not  found`, 400));
  }
};

exports.delete_resource = async (req, res, next) => {
  const { id } = req.params;

  try {
    const verify = await resourceModel.findOne({ _id: id, createdBy: req.user._id });
    if (!verify) {
      return next(new errorResponse("resource not found or not owned by this tutor", 404));
    }
    const resource = await resourceModel.findOneAndDelete({ _id: id, createdBy: req.user._id });
    res.send({ message: "resource updated", resource });
  } catch (error) {
    return next(new errorResponse(`resource of id:${id} not  found`, 400));
  }
};

exports.get_all_resource = async (req, res, next) => {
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
    const groupedCourses = resources.reduce((acc, resource) => {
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

    const coursesPayload = courses.map((course) =>
      mapCourseModules(course, groupedCourses[course.slug] || [])
    );

    let subscriptions = [];
    if (req.user && req.user.role === "student") {
      const student = await studentModel.findOne({ user: req.user._id });
      subscriptions = student?.courses || [];
    }

    res.send({
      message: "get all resource",
      resource: {
        topics: coursesPayload,
        courses: coursesPayload,
        subscriptions,
      },
    });
  } catch (error) {
    return next(new errorResponse(`resource of  not  found`, 400));
  }
};
