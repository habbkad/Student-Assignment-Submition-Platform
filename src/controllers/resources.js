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
    const payload = {
      ...req.body,
      courseId: req.body.courseId || context.course?._id,
      courseSlug: context.courseSlug,
      courseName: context.courseName,
      topicSlug: context.courseSlug,
      topicName: context.courseName,
      topicDescription: context.courseDescription,
      accentColor: context.accentColor,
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
    const verify = await resourceModel.findById(id);
    if (!verify) {
      return next(new errorResponse(`resource of ${id} not  found`, 400));
    }

    const context = await getCourseContext(req.body);
    const resource = await resourceModel.findByIdAndUpdate(
      id,
      {
        title: req.body.title,
        module: req.body.module,
        week: req.body.week,
        resourceLink: req.body.resourceLink,
        stack: req.body.stack,
        resource_text: req.body.resource_text,
        courseId: req.body.courseId || context.course?._id,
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
    const verify = await resourceModel.findById(id);
    if (!verify) {
      return next(new errorResponse(`resource of ${id} not  found`, 400));
    }
    const resource = await resourceModel.findByIdAndDelete(id);
    res.send({ message: "resource updated", resource });
  } catch (error) {
    return next(new errorResponse(`resource of id:${id} not  found`, 400));
  }
};

exports.get_all_resource = async (req, res, next) => {
  try {
    await ensureSampleCoursesSeeded();

    const courses = await courseModel.find().sort({ name: 1 });
    const resources = await resourceModel.find().sort({ week: 1, title: 1 });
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
