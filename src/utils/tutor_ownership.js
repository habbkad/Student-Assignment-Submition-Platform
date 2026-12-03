const courseModel = require("../models/courses");
const resourceModel = require("../models/learning_resources");
const assignmentModel = require("../models/assignments");

const getTutorCourses = (tutorId) =>
  courseModel.find({ createdBy: tutorId }).select("_id slug");

const getTutorResourceFilter = async (tutorId) => {
  const courses = await getTutorCourses(tutorId);
  return {
    $or: [
      { createdBy: tutorId },
      { courseId: { $in: courses.map((course) => course._id) } },
      { courseSlug: { $in: courses.map((course) => course.slug) } },
    ],
  };
};

const getTutorAssignmentFilter = async (tutorId) => {
  const [courses, resources] = await Promise.all([
    getTutorCourses(tutorId),
    resourceModel.find(await getTutorResourceFilter(tutorId)).select("_id"),
  ]);
  return {
    $or: [
      { course: { $in: courses.map((course) => course._id) } },
      { courseSlug: { $in: courses.map((course) => course.slug) } },
      { module: { $in: resources.map((resource) => resource._id) } },
    ],
  };
};

const tutorOwnsAssignment = async (assignment, tutorId) => {
  let course = assignment.course
    ? await courseModel.findById(assignment.course).select("createdBy")
    : null;
  if (!course && assignment.courseSlug) {
    course = await courseModel.findOne({ slug: assignment.courseSlug }).select("createdBy");
  }
  if (course) return String(course.createdBy) === String(tutorId);

  if (assignment.module) {
    const module = await resourceModel.findById(assignment.module).select("createdBy");
    return Boolean(module && String(module.createdBy) === String(tutorId));
  }
  return false;
};

const getTutorAssignment = async (assignmentId, tutorId) => {
  const assignment = await assignmentModel.findById(assignmentId);
  if (!assignment || !(await tutorOwnsAssignment(assignment, tutorId))) return null;
  return assignment;
};

const getResourcesForUser = async (user) => {
  if (user.role === "tutor") {
    return resourceModel.find(await getTutorResourceFilter(user._id));
  }
  return resourceModel.find({
    $or: [{ published: true }, { published: { $exists: false } }],
  });
};

module.exports = {
  getTutorResourceFilter,
  getTutorAssignmentFilter,
  tutorOwnsAssignment,
  getTutorAssignment,
  getResourcesForUser,
};
