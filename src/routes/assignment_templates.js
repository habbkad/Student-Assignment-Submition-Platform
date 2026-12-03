const express = require("express");
const {
  list_assignment_templates,
  get_module_assignment_template,
  create_assignment_template,
  update_assignment_template,
  delete_assignment_template,
} = require("../controllers/assignment_templates");
const { protect, authorize } = require("../middleware/auth");

const router = express.Router();

router.route("/")
  .get(protect, authorize("student", "tutor"), list_assignment_templates)
  .post(protect, authorize("tutor"), create_assignment_template);
router.route("/:templateId")
  .put(protect, authorize("tutor"), update_assignment_template)
  .delete(protect, authorize("tutor"), delete_assignment_template);
router.get("/courses/:courseId/modules/:moduleId", protect, authorize("student", "tutor"), get_module_assignment_template);

module.exports = router;
