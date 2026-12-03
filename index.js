const path = require("path");
const express = require("express");
const env = require("dotenv");
const cookieParser = require("cookie-parser");
const connect = require("./src/config/api");
const error = require("./src/middleware/error");
const fileUpload = require("express-fileupload");
const cors = require("cors");

//routes
const studentRoutes = require("./src/routes/students_routes");
const assignmentRoutes = require("./src/routes/assignment_routes");
const resourceRoutes = require("./src/routes/resources");
const authRoutes = require("./src/routes/auth");
const tutorRoutes = require("./src/routes/tutor_routes");
const aiRoutes = require("./src/routes/ai_routes");
const courseRoutes = require("./src/routes/courses");
const assignmentTemplateRoutes = require("./src/routes/assignment_templates");

// dotenv config
env.config({ path: "./src/config/.env" });

//create ainstance of express
const app = express();

//body parser
app.use(express.json());
//cookie parser
app.use(cookieParser());

// Allow the configured frontend origin and both common local development hosts.
const allowedOrigins = new Set(
  [
    process.env.CLIENT_URL,
    "http://localhost:3000",
    "http://127.0.0.1:3000",
  ].filter(Boolean)
);

app.use(
  cors({
    credentials: true,
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.has(origin)) {
        return callback(null, true);
      }
      return callback(new Error("Origin is not allowed by CORS"));
    },
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);
//app.use(express.urlencoded({ extended: true }));

//use file upload
app.use(fileUpload());

// Set static folder
app.use(express.static(path.join(__dirname, "assignments")));
app.use(express.static(path.join(__dirname, "profile")));

//create api endpoints
app.use("/api/v1/students", studentRoutes);
app.use("/api/v1/assignments", assignmentRoutes);
app.use("/api/v1/resources", resourceRoutes);
app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/tutor", tutorRoutes);
app.use("/api/v1/ai", aiRoutes);
app.use("/api/v1/courses", courseRoutes);
app.use("/api/v1/assignment-templates", assignmentTemplateRoutes);
app.use("/*", (req, res) => {
  res.send({ error: "route does not exist" });
});

app.use(error);

const PORT = process.env.PORT || 5002;

const startServer = async () => {
  try {
    await connect();
    const server = app.listen(PORT, () => {
      console.log(`server started on port ${PORT}`);
    });
    server.on("error", (error) => {
      console.error(`Server failed to start: ${error.message}`);
      process.exit(1);
    });
  } catch (error) {
    console.error(`Database connection failed: ${error.message}`);
    process.exit(1);
  }
};

startServer();
