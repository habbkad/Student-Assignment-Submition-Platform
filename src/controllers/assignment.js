const model = require("../models/assignments");
const errorResponse = require("../utils/errorResponse");
const studentModel = require("../models/students");
const courseModel = require("../models/courses");
const resourceModel = require("../models/learning_resources");
const assignmentTemplateModel = require("../models/assignment_templates");
const {
  getTutorAssignmentFilter,
  getTutorAssignment,
  tutorOwnsAssignment,
} = require("../utils/tutor_ownership");
const path = require("path");

//desc   create new assignment
//route  api/v1/:studentsId/assignment
//secure true
exports.submit_assignment = async (req, res, next) => {
  try {
    const student = await studentModel.findById(req.params.studentId);
    if (!student) return next(new errorResponse("student profile not found", 404));
    if (String(student.user) !== String(req.user._id)) {
      return next(new errorResponse("cannot submit an assignment for another student", 403));
    }

    const course = req.body.courseId
      ? await courseModel.findById(req.body.courseId)
      : req.body.courseSlug
        ? await courseModel.findOne({ slug: req.body.courseSlug })
        : null;
    const module = req.body.moduleId
      ? await resourceModel.findById(req.body.moduleId)
      : course && req.body.moduleName
        ? await resourceModel.findOne({ courseId: course._id, module: req.body.moduleName })
        : null;
    if (course && module && String(module.courseId) !== String(course._id)) {
      return next(new errorResponse("selected module does not belong to this course", 400));
    }
    const linkedCourse = course || (module ? await courseModel.findById(module.courseId) : null);
    if (linkedCourse && linkedCourse.published === false) {
      return next(new errorResponse("course is not available for submissions", 404));
    }
    if (module && module.published === false) {
      return next(new errorResponse("module is not available for submissions", 404));
    }
    const template = module
      ? await assignmentTemplateModel.findOne({ module: module._id, isPublished: true })
      : null;

    const newAssignment = await model.create({
      ...req.body,
      student: student._id,
      user: req.user._id,
      ...(linkedCourse ? { course: linkedCourse._id, courseSlug: linkedCourse.slug, courseName: linkedCourse.name } : {}),
      ...(module ? { module: module._id, moduleName: module.module } : {}),
      ...(template ? { assignmentTemplate: template._id } : {}),
      status: "submitted",
    });

    student.assignments.push(newAssignment._id);
    await student.save();
    res.status(201).json({ message: "new assignment", newAssignment });
  } catch (error) {
    return next(new errorResponse("could not submit assignment", 400));
  }
};

//desc   upload assignment files
//route  api/v1/assignment/:studentsId/:assignmentId/file
//secure true
exports.uploadFiles = async (req, res, next) => {
  const assignment = await model.findById(req.params.assignmentId);
  const student = await studentModel.findById(req.params.studentId);

  if (!assignment || !student) {
    return next(new errorResponse("assignment or student profile not found", 404));
  }

  if (
    String(assignment.user) !== String(req.user._id) ||
    String(student.user) !== String(req.user._id) ||
    String(assignment.student) !== String(student._id)
  ) {
    return next(new errorResponse(`Not authorized to upload ${req.params.assignmentId}`, 403));
  }

  if (!req.files) {
    return next(new errorResponse(`Please upload a file`, 400));
  }

  const file = req.files.file;
  const originalName = file.name;

  // Make sure the image is a photo
  if (!file.mimetype.startsWith("image")) {
    return next(new errorResponse(`Please upload an image file`, 400));
  }

  // Check filesize
  if (file.size > 1000000) {
    return next(
      new errorResponse(`Please upload an image less than ${1000000}`, 400),
    );
  }

  // Create custom filename
  file.name = `photo_${assignment._id}${path.parse(file.name).ext}`;

  file.mv(`./assignments/uploads/${file.name}`, async (err) => {
    if (err) {
      console.error(err);
      return next(new errorResponse(`Problem with file upload`, 500));
    }

    await model.findByIdAndUpdate(req.params.assignmentId, {
      pdfUrl: file.name,
      $push: {
        attachments: {
          url: file.name,
          originalName,
          mimeType: req.files.file.mimetype,
          size: req.files.file.size,
        },
      },
    });

    res.status(200).json({
      success: true,
      data: file.name,
    });
  });
};

//desc   get all assignments
//route  api/v1/assignment
//secure false
exports.all_assignment = async (req, res, next) => {
  try {
    const allAssignments = await model.find(await getTutorAssignmentFilter(req.user._id));
    res.status(200).json({ message: "all assignments", allAssignments });
  } catch (error) {
    return next(new errorResponse("could not load tutor assignments", 400));
  }
};

//desc   delete assignment
//route  api/v1/assignment/:id
//secure false
exports.delete_assignment = async (req, res, next) => {
  try {
    const assignment = req.user.role === "tutor"
      ? await getTutorAssignment(req.params.id, req.user._id)
      : await model.findOne({ _id: req.params.id, user: req.user._id });
    if (!assignment) return next(new errorResponse("assignment not found or not owned by this account", 404));
    const deleteOne = await model.findByIdAndDelete(assignment._id);
    if (!deleteOne) {
      return next(new errorResponse("assignment not available", 404));
    }
    res.status(200).json({ message: "delete assignments", deleteOne });
  } catch (error) {
    return next(new errorResponse("could not delete assignment", 400));
  }
};

//desc   get single assignment
//route  api/v1/student/:id
//secure false
exports.get_student_assignments = async (req, res, next) => {
  const { id } = req.params;
  try {
    if (req.user.role === "student") {
      const student = await studentModel.findOne({ _id: id, user: req.user._id });
      if (!student) return next(new errorResponse("student profile not found", 404));
    }
    const filter = req.user.role === "tutor"
      ? { $and: [{ student: id }, await getTutorAssignmentFilter(req.user._id)] }
      : { student: id, user: req.user._id };
    const assignment = await model.find(filter);
    res.status(200).json({ message: "single assignment", assignment });
  } catch (err) {
    next(new errorResponse(`assignment not found with id ${id}`, 404));
  }
};
//desc   get single assignment
//route  api/v1/assignment/:id
//secure true
exports.get_single_assignment = async (req, res, next) => {
  const { id } = req.params;
  try {
    const assignment = await model.findById(id);
    if (!assignment) return next(new errorResponse("assignment not available", 404));
    const authorized = req.user.role === "tutor"
      ? await tutorOwnsAssignment(assignment, req.user._id)
      : String(assignment.user) === String(req.user._id);
    if (!authorized) {
      return next(new errorResponse("assignment not found or not owned by this account", 404));
    }
    res.status(200).json({ message: "single assignment", assignment });
  } catch (err) {
    next(new errorResponse(`assignment not found with id ${id}`, 404));
  }
};

// //desc   get all unapproved assignments
// //route  api/v1/assignment
// //secure true
exports.get_unapproved_assignments = async (req, res, next) => {
  try {
    const unapproved = await model.find({
      $and: [{ approved: false }, await getTutorAssignmentFilter(req.user._id)],
    });
    res.status(200).json({ message: "unapproved assignment", unapproved });
  } catch (err) {
    next(new errorResponse(`assignment not found with `, 404));
  }
};

//desc   update assignment
//route  api/v1/assignment/:id
//secure false
exports.update_assignment = async (req, res, next) => {
  const { id } = req.params;
  const existing = await model.findById(id);

  if (!existing) {
    return next(new errorResponse(`assignment not found with id ${id}`, 404));
  }

  const authorized = req.user.role === "tutor"
    ? await tutorOwnsAssignment(existing, req.user._id)
    : String(existing.user) === String(req.user._id);
  if (!authorized) {
    return next(new errorResponse("assignment not found or not owned by this account", 404));
  }

  const payload = req.user.role === "tutor"
    ? { approved: req.body.approved, feedback: req.body.feedback }
    : Object.fromEntries(
        ["title", "week", "github_link", "demo_link", "topic", "extractedText"]
          .filter((key) => req.body[key] !== undefined)
          .map((key) => [key, req.body[key]])
      );

  if (typeof payload.approved === "boolean" && req.user?.role === "tutor") {
    payload.status = payload.approved ? "approved" : "changes_requested";
    payload.reviewedBy = req.user._id;
    payload.reviewedAt = new Date();
    payload.$push = {
      ...(payload.$push || {}),
      reviewHistory: {
        reviewer: req.user._id,
        approved: payload.approved,
        feedback: payload.feedback || payload.finalFeedback || "",
        reviewedAt: new Date(),
      },
    };
  }

  if (payload.feedback) {
    payload.finalFeedback = payload.feedback;
    payload.comment = [
      ...(existing.comment || []),
      {
        tutor: req.user ? req.user._id.toString() : "system",
        tutorUser: req.user?._id,
        comment: payload.feedback,
        createdAt: new Date(),
      },
    ];
    delete payload.feedback;
  }

  const update = await model.findByIdAndUpdate(id, payload, {
    new: true,
    runValidators: true,
  });
  res.status(200).json({ message: "update assignment", update });
};
