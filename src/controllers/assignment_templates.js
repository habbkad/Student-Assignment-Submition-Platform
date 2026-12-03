const mongoose = require("mongoose");
const assignmentTemplateModel = require("../models/assignment_templates");
const courseModel = require("../models/courses");
const resourceModel = require("../models/learning_resources");
const errorResponse = require("../utils/errorResponse");

const validateModuleCourse = async (courseId, moduleId, ownerId) => {
  if (!mongoose.isValidObjectId(courseId) || !mongoose.isValidObjectId(moduleId)) {
    return null;
  }
  const [course, module] = await Promise.all([
    courseModel.findById(courseId),
    resourceModel.findById(moduleId),
  ]);
  const sameCourse = course && module && String(module.courseId) === String(course._id);
  const owned = !ownerId || (
    String(course?.createdBy) === String(ownerId) &&
    String(module?.createdBy) === String(ownerId)
  );
  return sameCourse && owned
    ? { course, module }
    : null;
};

exports.list_assignment_templates = async (req, res, next) => {
  try {
    const filter = req.user.role === "tutor"
      ? { createdBy: req.user._id }
      : {
          isPublished: true,
          course: { $in: await courseModel.find({
            $or: [{ published: true }, { published: { $exists: false } }],
          }).distinct("_id") },
        };
    if (req.query.courseId) filter.course = req.query.courseId;
    if (req.query.moduleId) filter.module = req.query.moduleId;
    const templates = await assignmentTemplateModel
      .find(filter)
      .populate("course", "slug name")
      .populate("module", "module title week courseSlug")
      .sort({ week: 1, title: 1 });
    res.status(200).json({ templates });
  } catch (error) {
    return next(new errorResponse("could not load assignment templates", 400));
  }
};

exports.get_module_assignment_template = async (req, res, next) => {
  try {
    const relation = await validateModuleCourse(
      req.params.courseId,
      req.params.moduleId,
      req.user.role === "tutor" ? req.user._id : undefined
    );
    if (!relation) return next(new errorResponse("course module not found", 404));
    if (req.user.role === "student" && (
      relation.course.published === false || relation.module.published === false
    )) {
      return next(new errorResponse("assignment template not found", 404));
    }
    const template = await assignmentTemplateModel
      .findOne({
        course: relation.course._id,
        module: relation.module._id,
        ...(req.user.role === "tutor"
          ? { createdBy: req.user._id }
          : { isPublished: true }),
      })
      .populate("course", "slug name")
      .populate("module", "module title week courseSlug");
    if (!template) return next(new errorResponse("assignment template not found", 404));
    res.status(200).json({ template });
  } catch (error) {
    return next(new errorResponse("could not load assignment template", 400));
  }
};

exports.create_assignment_template = async (req, res, next) => {
  try {
    const { courseId, moduleId, title, topic, week, brief, deliverables, isPublished } = req.body;
    const relation = await validateModuleCourse(courseId, moduleId, req.user._id);
    if (!relation) return next(new errorResponse("course module not found", 404));
    if (!title || !brief || !Array.isArray(deliverables)) {
      return next(new errorResponse("title, brief, and deliverables are required", 400));
    }
    const template = await assignmentTemplateModel.create({
      course: relation.course._id,
      module: relation.module._id,
      title,
      topic: topic || relation.course.name,
      week: week == null ? String(relation.module.week) : String(week),
      brief,
      deliverables,
      isPublished: isPublished !== false,
      createdBy: req.user._id,
    });
    res.status(201).json({ message: "assignment template created", template });
  } catch (error) {
    const status = error.code === 11000 ? 409 : 400;
    return next(new errorResponse(error.code === 11000 ? "module already has an assignment template" : "could not create assignment template", status));
  }
};

exports.update_assignment_template = async (req, res, next) => {
  try {
    const updates = {};
    ["title", "topic", "week", "brief", "deliverables", "isPublished"].forEach((key) => {
      if (req.body[key] !== undefined) updates[key] = key === "week" ? String(req.body[key]) : req.body[key];
    });
    const template = await assignmentTemplateModel.findOneAndUpdate(
      { _id: req.params.templateId, createdBy: req.user._id },
      updates,
      {
      new: true,
      runValidators: true,
      }
    );
    if (!template) return next(new errorResponse("assignment template not found or not owned by this tutor", 404));
    res.status(200).json({ message: "assignment template updated", template });
  } catch (error) {
    return next(new errorResponse("could not update assignment template", 400));
  }
};

exports.delete_assignment_template = async (req, res, next) => {
  try {
    const template = await assignmentTemplateModel.findOneAndDelete({
      _id: req.params.templateId,
      createdBy: req.user._id,
    });
    if (!template) return next(new errorResponse("assignment template not found or not owned by this tutor", 404));
    res.status(200).json({ message: "assignment template deleted" });
  } catch (error) {
    return next(new errorResponse("could not delete assignment template", 400));
  }
};
