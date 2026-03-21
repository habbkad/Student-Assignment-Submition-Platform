const studentModel = require("../models/students");
const userModel = require("../models/user");
const courseModel = require("../models/courses");
const errorResponse = require("../utils/errorResponse");
const mongoose = require("mongoose");
const path = require("path");
const { buildStudentHistory } = require("../utils/history");

//desc   create new student
//route  api/v1/student
//secure false
exports.create_student = async (req, res, next) => {
  const { indexNumber } = req.body;
  //adding user id to student req.body

  req.body.user = req.user._id;
  req.body.email = req.user.email;

  try {
    const userStudent = await userModel.findById(req.user._id);
    if (!userStudent || userStudent.role !== "student") {
      return next(new errorResponse("user not present or not a student", 404));
    }
    console.log(userStudent);

    const index = await studentModel.findOne({ indexNumber });

    if (index) {
      return next(
        new errorResponse(`Index number ${indexNumber} already exists`, 404)
      );
    }
    const student = await studentModel.create(req.body);

    res.status(200).json({ message: "create new student sucessful", student });
  } catch (error) {
    res.status(404).json({ message: "Error ", error });
  }
};
//desc   create new student
//route  api/v1/student
//secure false
exports.updateStudent = async (req, res, next) => {
  req.body.user = req.user._id;
  req.body.email = req.user.email;
  const { id } = req.params;

  try {
    const userStudent = await userModel.findById(req.user._id);
    if (!userStudent || userStudent.role !== "student") {
      return next(new errorResponse("user not present or not a student", 404));
    }
    console.log(userStudent);

    if (req.body.indexNumber) {
      const duplicate = await studentModel.findOne({
        indexNumber: req.body.indexNumber,
        _id: { $ne: id },
      });

      if (duplicate) {
        return next(new errorResponse(`Index number ${req.body.indexNumber} already exists`, 404));
      }
    }
    const student = await studentModel.findByIdAndUpdate(id, req.body, {
      new: true,
      runValidators: true,
    });

    res.status(200).json({ message: "update new student sucessful", data: student, student });
  } catch (error) {
    res.status(404).json({ message: "Error ", error });
  }
};

//desc   get all students
//route  api/v1/student
//secure false
exports.allStudents = async (req, res) => {
  const students = await studentModel.find();
  res.status(200).json({ message: "all assignments", students });
};
//desc   get one student
//route  api/v1/student
//secure false
exports.getStudent = async (req, res, next) => {
  let postObjectId = mongoose.Types.ObjectId(req.params.id);
  const student = await studentModel.findOne({ user: postObjectId });

  if (!student) {
    return next(
      new errorResponse(`no student with id ${postObjectId} found`, 404)
    );
  }
  res.status(200).json({ message: "all assignments", student });
};

exports.getStudentHistory = async (req, res, next) => {
  let postObjectId = mongoose.Types.ObjectId(req.params.id);
  const student = await studentModel.findOne({ user: postObjectId });

  if (!student) {
    return next(
      new errorResponse(`no student with id ${postObjectId} found`, 404)
    );
  }

  const courseDetails = await courseModel.find({
    slug: { $in: student.courses || [] },
  });

  const history = await buildStudentHistory({
    ...student.toObject(),
    courseDetails,
  });

  res.status(200).json({
    message: "student history",
    history,
  });
};

//desc   upload student profile
//route  api/v1/students/:studentId/profile
//secure true
exports.uploadFiles = async (req, res, next) => {
  const student = await studentModel.findById(req.params.studentId);

  if (!student) {
    return next();
  }
  //verify is actual user

  if (req.user._id !== student.user.toString()) {
    new errorResponse(
      `Not allowed to update student ${req.params.studentId}`,
      403
    );
  }
  if (!req.files) {
    return next(new errorResponse(`Please upload a file`, 400));
  }

  const file = req.files.file;
  console.log(file);

  // Make sure the image is a photo
  if (!file.mimetype.startsWith("image")) {
    return next(new errorResponse(`Please upload an image file`, 400));
  }

  // Check filesize
  if (file.size > 1000000) {
    return next(
      new errorResponse(`Please upload an image less than ${1000000}`, 400)
    );
  }

  // Create custom filename
  file.name = `photo_${student._id}${path.parse(file.name).ext}`;

  file.mv(`./profile/uploads/${file.name}`, async (err) => {
    if (err) {
      console.error(err);
      return next(new errorResponse(`Problem with file upload`, 500));
    }

    await studentModel.findByIdAndUpdate(req.params.studentId, {
      profileUrl: file.name,
    });

    res.status(200).json({
      success: true,
      data: file.name,
    });
  });
};

exports.subscribeTopic = async (req, res, next) => {
  const { topicSlug } = req.body;

  if (!topicSlug) {
    return next(new errorResponse("topicSlug is required", 400));
  }

  const student = await studentModel.findOne({ user: req.user._id });
  if (!student) {
    return next(new errorResponse("student profile not found", 404));
  }

  const normalized = topicSlug.toLowerCase().trim();
  const nextCourses = Array.from(new Set([...(student.courses || []), normalized]));
  student.courses = nextCourses;
  await student.save();

  res.status(200).json({
    message: "topic subscribed",
    courses: student.courses,
  });
};

exports.unsubscribeTopic = async (req, res, next) => {
  const { topicSlug } = req.body;

  if (!topicSlug) {
    return next(new errorResponse("topicSlug is required", 400));
  }

  const student = await studentModel.findOne({ user: req.user._id });
  if (!student) {
    return next(new errorResponse("student profile not found", 404));
  }

  const normalized = topicSlug.toLowerCase().trim();
  student.courses = (student.courses || []).filter((course) => course !== normalized);
  await student.save();

  res.status(200).json({
    message: "topic unsubscribed",
    courses: student.courses,
  });
};
