module.exports = {
  aiProvider: process.env.OPENAI_API_KEY ? "openai" : "local",
  aiModel: process.env.AI_MODEL || "gpt-4.1-mini",
};
