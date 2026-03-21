const https = require("https");

const selectProvider = () =>
  process.env.OPENAI_API_KEY ? "openai" : "local";

const selectModel = () => process.env.AI_MODEL || "gpt-4.1-mini";

const normalizeLink = (value = "") => {
  if (!value) {
    return "";
  }

  if (value.startsWith("http://") || value.startsWith("https://")) {
    return value;
  }

  return `https://${value}`;
};

const scoreCompleteness = (assignment) => {
  let score = 0;

  if (assignment.title) score += 20;
  if (assignment.topic) score += 15;
  if (assignment.week) score += 10;
  if (assignment.github_link) score += 20;
  if (assignment.demo_link) score += 10;
  if (assignment.pdfUrl) score += 25;

  return Math.min(score, 100);
};

const buildSignals = (assignment) => {
  const riskFlags = [];

  if (!assignment.github_link) riskFlags.push("Missing GitHub repository link");
  if (!assignment.demo_link) riskFlags.push("Missing live demo link");
  if (!assignment.pdfUrl) riskFlags.push("No visual submission snapshot uploaded");
  if (!assignment.topic || assignment.topic.length < 4) {
    riskFlags.push("Topic information is too thin for a confident review");
  }

  return {
    completeness: scoreCompleteness(assignment),
    clarity: assignment.title ? Math.min(100, assignment.title.length * 4) : 25,
    repoQuality: assignment.github_link ? 78 : 25,
    demoQuality: assignment.demo_link ? 72 : 20,
    rubricConfidence: riskFlags.length > 2 ? 42 : 76,
    riskFlags,
  };
};

const buildFeedbackDraft = (assignment) => {
  const signals = buildSignals(assignment);
  const strengths = [];
  const improvements = [];
  const nextSteps = [];

  if (assignment.github_link) {
    strengths.push("Repository link is present, so the implementation can be reviewed directly.");
  }
  if (assignment.demo_link) {
    strengths.push("Live demo link is available, which helps validate the final experience.");
  }
  if (assignment.pdfUrl) {
    strengths.push("A visual submission snapshot was uploaded for quick verification.");
  }
  if (assignment.topic) {
    strengths.push(`The submission is clearly tied to the topic "${assignment.topic}".`);
  }

  if (!assignment.github_link) {
    improvements.push("Add a GitHub repository link so the code structure and commit history can be assessed.");
    nextSteps.push("Attach the repository URL before final tutor review.");
  }
  if (!assignment.demo_link) {
    improvements.push("Include a live demo or deployment link to prove the final output is working.");
    nextSteps.push("Publish the project and add the deployment URL.");
  }
  if (!assignment.title) {
    improvements.push("The assignment title is missing or unclear.");
    nextSteps.push("Use a descriptive title that reflects the module and task.");
  }
  if (!assignment.topic) {
    improvements.push("Topic metadata is missing, which makes the submission harder to classify.");
    nextSteps.push("Tag the assignment with the correct module/topic.");
  }
  if (!assignment.pdfUrl) {
    improvements.push("No submission snapshot is attached for quick visual inspection.");
    nextSteps.push("Upload a screenshot or PDF preview of the finished work.");
  }

  if (!strengths.length) {
    strengths.push("The submission has enough core metadata to proceed with a manual review.");
  }
  if (!improvements.length) {
    improvements.push("The submission looks structurally complete; the tutor should focus on code quality and correctness.");
  }
  if (!nextSteps.length) {
    nextSteps.push("Proceed to rubric-based code review and provide final tutor feedback.");
  }

  return {
    summary: `Submission for week ${assignment.week || "N/A"} appears ${signals.completeness >= 70 ? "mostly complete" : "partially complete"} with a completeness score of ${signals.completeness}/100.`,
    strengths,
    improvements,
    nextSteps,
    rubric: [
      {
        criterion: "Submission completeness",
        score: Math.max(1, Math.round(signals.completeness / 20)),
        rationale: "Based on the presence of metadata, repository/demo links, and uploaded evidence.",
      },
      {
        criterion: "Review readiness",
        score: Math.max(1, Math.round(signals.rubricConfidence / 20)),
        rationale: "Reflects how much evidence is available before a tutor opens the codebase manually.",
      },
    ],
    signals,
  };
};

const buildPrecheck = (payload) => {
  const warnings = [];
  const suggestions = [];

  if (!payload.title) warnings.push("Add an assignment title.");
  if (!payload.topic) warnings.push("Choose a topic/module before submitting.");
  if (!payload.week) warnings.push("Specify the teaching week for this submission.");
  if (!payload.github_link) warnings.push("GitHub link is missing.");
  if (!payload.pdfUrl && !payload.hasUpload) warnings.push("Upload a screenshot or PDF snapshot.");
  if (payload.github_link && !normalizeLink(payload.github_link).includes("github")) {
    warnings.push("GitHub link does not look like a GitHub URL.");
  }
  if (payload.demo_link && !normalizeLink(payload.demo_link).startsWith("https://")) {
    warnings.push("Demo link should use HTTPS.");
  }

  if (warnings.length) {
    suggestions.push("Resolve the missing submission items before sending for review.");
  } else {
    suggestions.push("Submission metadata looks complete enough for tutor review.");
  }

  if (
    payload.topic &&
    payload.title &&
    !payload.title.toLowerCase().includes(payload.topic.toLowerCase().split(" ")[0])
  ) {
    suggestions.push("Consider aligning the title more closely with the selected topic for easier review.");
  }

  return {
    score: Math.max(0, 100 - warnings.length * 15),
    warnings,
    suggestions,
    ready: warnings.length === 0,
  };
};

const buildResourceAnswer = ({ question, resources }) => {
  const normalizedQuestion = (question || "").toLowerCase();
  const ranked = resources
    .map((resource) => {
      const text = `${resource.title} ${resource.module} ${resource.stack} ${resource.resource_text || ""}`.toLowerCase();
      let score = 0;

      normalizedQuestion.split(/\s+/).forEach((token) => {
        if (token && text.includes(token)) {
          score += 1;
        }
      });

      return { resource, score };
    })
    .sort((a, b) => b.score - a.score)
    .filter((entry) => entry.score > 0)
    .slice(0, 3);

  if (!ranked.length) {
    return {
      answer:
        "I could not ground an answer in the current learning resources. Try asking about a specific module, week, or concept covered in class.",
      citations: [],
    };
  }

  const citations = ranked.map(({ resource }) => ({
    id: resource._id,
    title: resource.title,
    module: resource.module,
    week: resource.week,
    resourceLink: normalizeLink(resource.resourceLink),
  }));

  const answer = `Focus on ${citations
    .map((item) => `${item.title} (week ${item.week})`)
    .join(", ")}. These resources are the closest match to your question and should be the first references you review.`;

  return { answer, citations };
};

const buildAssignmentCoachAnswer = ({ question, topic, week, resources }) => {
  const relevantResources = resources
    .filter((resource) => {
      const haystack = `${resource.title} ${resource.module} ${resource.stack} ${resource.resource_text || ""}`.toLowerCase();
      return (
        (topic && haystack.includes(topic.toLowerCase().split(" ")[0])) ||
        (question &&
          question
            .toLowerCase()
            .split(/\s+/)
            .some((token) => token && haystack.includes(token)))
      );
    })
    .slice(0, 3);

  const guidance = [];

  if (topic && topic.toLowerCase().includes("responsive")) {
    guidance.push(
      "Start with mobile-first spacing and test the layout at small and medium breakpoints before styling desktop refinements."
    );
    guidance.push(
      "Use a predictable container width system and keep navigation behavior simple on smaller screens."
    );
  }

  if (topic && topic.toLowerCase().includes("java")) {
    guidance.push(
      "Keep interaction logic small and named clearly so tutors can read the control flow quickly."
    );
    guidance.push(
      "Prefer event-driven functions with explicit UI state updates instead of mixing DOM logic everywhere."
    );
  }

  if (!guidance.length) {
    guidance.push(
      "Clarify the feature scope first, then map the deliverables to one visible UI outcome and one technical proof point."
    );
    guidance.push(
      "Make sure your repository, deployment, and screenshot all align with the same version of the assignment."
    );
  }

  return {
    answer: `For week ${week || "this"} ${topic || "assignment"} work, focus on: ${guidance.join(" ")}`,
    actionPlan: [
      "Define the smallest complete outcome that satisfies the assignment brief.",
      "Build the core layout or interaction first, then add polish.",
      "Verify the repository, deployment, and screenshot all match before submission.",
    ],
    citations: relevantResources.map((resource) => ({
      id: resource._id,
      title: resource.title,
      module: resource.module,
      week: resource.week,
      resourceLink: normalizeLink(resource.resourceLink),
    })),
  };
};

const promptJson = (shape, task, input) => `
You are an educational coding assistant for an assignment platform.
Return valid JSON only, with no markdown fences.

TASK:
${task}

OUTPUT SHAPE:
${shape}

INPUT:
${JSON.stringify(input)}
`;

const extractText = (responseJson) => {
  const output = responseJson.output || [];
  const texts = [];

  output.forEach((item) => {
    (item.content || []).forEach((contentItem) => {
      if (contentItem.type === "output_text" && contentItem.text) {
        texts.push(contentItem.text);
      }
    });
  });

  return texts.join("\n").trim();
};

const parseJsonText = (text) => {
  const cleaned = text.replace(/```json|```/g, "").trim();
  return JSON.parse(cleaned);
};

const callOpenAI = async ({ task, shape, input }) => {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    throw new Error("OPENAI_API_KEY not configured");
  }

  const body = JSON.stringify({
    model: selectModel(),
    input: promptJson(shape, task, input),
  });

  const response = await new Promise((resolve, reject) => {
    const req = https.request(
      "https://api.openai.com/v1/responses",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Content-Length": Buffer.byteLength(body),
          Authorization: `Bearer ${apiKey}`,
        },
      },
      (res) => {
        let data = "";
        res.on("data", (chunk) => {
          data += chunk;
        });
        res.on("end", () => {
          if (res.statusCode && res.statusCode >= 200 && res.statusCode < 300) {
            resolve(JSON.parse(data));
            return;
          }

          reject(new Error(`OpenAI request failed: ${res.statusCode} ${data}`));
        });
      }
    );

    req.on("error", reject);
    req.write(body);
    req.end();
  });

  return parseJsonText(extractText(response));
};

const withFallback = async ({ localBuilder, openAiTask, openAiShape, openAiInput }) => {
  if (selectProvider() !== "openai") {
    return {
      provider: "local",
      model: "local-heuristic-v1",
      result: localBuilder(),
    };
  }

  try {
    const result = await callOpenAI({
      task: openAiTask,
      shape: openAiShape,
      input: openAiInput,
    });

    return {
      provider: "openai",
      model: selectModel(),
      result,
    };
  } catch (error) {
    return {
      provider: "local",
      model: "local-heuristic-v1",
      fallbackReason: error.message,
      result: localBuilder(),
    };
  }
};

exports.generateFeedbackDraft = async ({ assignment }) => {
  const response = await withFallback({
    localBuilder: () => buildFeedbackDraft(assignment),
    openAiTask:
      "Generate a tutor feedback draft for a coding assignment. Keep it constructive, specific, and suitable for an academic review workflow.",
    openAiShape:
      '{"summary":"string","strengths":["string"],"improvements":["string"],"nextSteps":["string"],"rubric":[{"criterion":"string","score":1,"rationale":"string"}],"signals":{"completeness":0,"clarity":0,"repoQuality":0,"demoQuality":0,"rubricConfidence":0,"riskFlags":["string"]}}',
    openAiInput: {
      title: assignment.title,
      topic: assignment.topic,
      week: assignment.week,
      github_link: assignment.github_link,
      demo_link: assignment.demo_link,
      pdfUrl: assignment.pdfUrl,
      extractedText: assignment.extractedText,
    },
  });

  return {
    provider: response.provider,
    model: response.model,
    fallbackReason: response.fallbackReason,
    draft: response.result,
  };
};

exports.runPrecheck = async ({ payload }) => {
  const response = await withFallback({
    localBuilder: () => buildPrecheck(payload),
    openAiTask:
      "Assess whether a student submission is ready for tutor review. Return concise warnings and next-step suggestions only.",
    openAiShape:
      '{"score":0,"warnings":["string"],"suggestions":["string"],"ready":true}',
    openAiInput: payload,
  });

  return {
    provider: response.provider,
    model: response.model,
    fallbackReason: response.fallbackReason,
    result: response.result,
  };
};

exports.answerResourceQuestion = async ({ question, resources }) => {
  const response = await withFallback({
    localBuilder: () => buildResourceAnswer({ question, resources }),
    openAiTask:
      "Answer the student question using only the provided learning resources. If the resources are insufficient, say so clearly.",
    openAiShape:
      '{"answer":"string","citations":[{"id":"string","title":"string","module":"string","week":1,"resourceLink":"string"}]}',
    openAiInput: {
      question,
      resources: resources.map((resource) => ({
        id: String(resource._id),
        title: resource.title,
        module: resource.module,
        week: resource.week,
        resourceLink: normalizeLink(resource.resourceLink),
        resource_text: resource.resource_text,
      })),
    },
  });

  return {
    provider: response.provider,
    model: response.model,
    fallbackReason: response.fallbackReason,
    result: response.result,
  };
};

exports.answerAssignmentQuestion = async ({ question, topic, week, resources }) => {
  const response = await withFallback({
    localBuilder: () => buildAssignmentCoachAnswer({ question, topic, week, resources }),
    openAiTask:
      "Coach a student on how to improve or structure a coding assignment before submission. Keep the advice practical and course-oriented.",
    openAiShape:
      '{"answer":"string","actionPlan":["string"],"citations":[{"id":"string","title":"string","module":"string","week":1,"resourceLink":"string"}]}',
    openAiInput: {
      question,
      topic,
      week,
      resources: resources.map((resource) => ({
        id: String(resource._id),
        title: resource.title,
        module: resource.module,
        week: resource.week,
        resourceLink: normalizeLink(resource.resourceLink),
        resource_text: resource.resource_text,
      })),
    },
  });

  return {
    provider: response.provider,
    model: response.model,
    fallbackReason: response.fallbackReason,
    result: response.result,
  };
};
