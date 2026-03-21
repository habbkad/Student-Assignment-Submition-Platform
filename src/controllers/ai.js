const assignmentModel = require("../models/assignments");
const resourcesModel = require("../models/learning_resources");
const aiSessionModel = require("../models/ai_sessions");
const errorResponse = require("../utils/errorResponse");
const {
  generateFeedbackDraft,
  runPrecheck,
  answerResourceQuestion,
  answerAssignmentQuestion,
} = require("../services/ai/provider");

exports.createFeedbackDraft = async (req, res, next) => {
  try {
    const assignment = await assignmentModel.findById(req.params.id);

    if (!assignment) {
      return next(new errorResponse("assignment not found", 404));
    }

    const response = await generateFeedbackDraft({ assignment });

    assignment.aiFeedbackDraft = response.draft.summary;
    assignment.aiSignals = response.draft.signals;
    assignment.rubricScores = response.draft.rubric;
    await assignment.save();

    await aiSessionModel.create({
      user: req.user._id,
      scope: "assignment_feedback",
      assignment: assignment._id,
      prompt: `Generate feedback for assignment ${assignment._id}`,
      response,
      metadata: {
        role: req.user.role,
      },
    });

    res.status(200).json({
      message: "feedback draft generated",
      ...response,
    });
  } catch (error) {
    next(new errorResponse("unable to generate feedback draft", 500));
  }
};

exports.precheckAssignment = async (req, res, next) => {
  try {
    const response = await runPrecheck({ payload: req.body });

    await aiSessionModel.create({
      user: req.user._id,
      scope: "submission_precheck",
      prompt: "Run submission precheck",
      response,
      metadata: {
        role: req.user.role,
      },
    });

    res.status(200).json({
      message: "submission precheck complete",
      ...response,
    });
  } catch (error) {
    next(new errorResponse("unable to run submission precheck", 500));
  }
};

exports.askResources = async (req, res, next) => {
  try {
    const { question } = req.body;
    const resources = await resourcesModel.find();
    const response = await answerResourceQuestion({ question, resources });

    await aiSessionModel.create({
      user: req.user._id,
      scope: "resource_qa",
      prompt: question,
      response,
      metadata: {
        role: req.user.role,
      },
    });

    res.status(200).json({
      message: "resource answer generated",
      ...response,
    });
  } catch (error) {
    next(new errorResponse("unable to answer resource question", 500));
  }
};

exports.coachAssignment = async (req, res, next) => {
  try {
    const { question, topic, week } = req.body;
    const resources = await resourcesModel.find();
    const response = await answerAssignmentQuestion({
      question,
      topic,
      week,
      resources,
    });

    await aiSessionModel.create({
      user: req.user._id,
      scope: "resource_qa",
      prompt: question,
      response,
      metadata: {
        role: req.user.role,
        topic,
        week,
        kind: "assignment_coach",
      },
    });

    res.status(200).json({
      message: "assignment coaching generated",
      ...response,
    });
  } catch (error) {
    next(new errorResponse("unable to coach assignment", 500));
  }
};
