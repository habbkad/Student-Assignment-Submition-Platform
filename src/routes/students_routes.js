const express = require("express");
const {
  create_student,
  allStudents,
  uploadFiles,
  getStudent,
  updateStudent,
  subscribeTopic,
  unsubscribeTopic,
  getStudentHistory,
} = require("../controllers/students");
const { protect, authorize, active } = require("../middleware/auth");
const students = require("../models/students");

const router = express.Router();

router
  .route("/")
  .post(protect, authorize("tutor", "student"), active, create_student)

  .get(protect, active, authorize("tutor"), allStudents);

router.route("/profile/:studentId").put(protect, active, uploadFiles);
router
  .route("/subscriptions")
  .post(protect, authorize("student"), active, subscribeTopic)
  .delete(protect, authorize("student"), active, unsubscribeTopic);
router
  .route("/:id/history")
  .get(protect, authorize("tutor", "student"), active, getStudentHistory);
router
  .route("/:id")
  .get(protect, authorize("tutor", "student"), active, getStudent)
  .put(protect, authorize("tutor", "student"), active, updateStudent);

module.exports = router;
