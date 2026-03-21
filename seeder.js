const mongoose = require("mongoose");
const dotenv = require("dotenv");
const bcrypt = require("bcryptjs");

// Load env vars
dotenv.config({ path: "./src/config/.env" });

// Load models
const User = require("./src/models/user");
const Student = require("./src/models/students");
const Tutor = require("./src/models/tutors");
const Assignment = require("./src/models/assignments");
const LearningResource = require("./src/models/learning_resources");

// Connect to DB
mongoose.connect(process.env.MONGO_DB_URI, {
  useNewUrlParser: true,
  useUnifiedTopology: true,
});

// Import into DB
const importData = async () => {
  try {
    // 1. Clear database first
    await User.deleteMany();
    await Student.deleteMany();
    await Tutor.deleteMany();
    await Assignment.deleteMany();
    await LearningResource.deleteMany();

    console.log("Existing data cleared...");

    // 2. Generate hashed password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash("password123", salt);

    // 3. Create Users (1 Tutor, 3 Students)
    const users = await User.insertMany([
      {
        email: "tutor@example.com",
        password: hashedPassword,
        role: "tutor",
        active: true,
      },
      {
        email: "student1@example.com",
        password: hashedPassword,
        role: "student",
        active: true,
      },
      {
        email: "student2@example.com",
        password: hashedPassword,
        role: "student",
        active: true,
      },
      {
        email: "student3@example.com",
        password: hashedPassword,
        role: "student",
        active: true,
      },
    ]);
    console.log("Users seeded...");

    // 4. Create Tutor Profile
    const tutorProfile = await Tutor.create({
      firstName: "John",
      middleName: "D",
      lastName: "Doe",
      staffId: 1001,
      phone: "+1234567890",
      email: users[0].email,
      user: users[0]._id,
      profileUrl: "default.png",
    });
    console.log("Tutor seeded...");

    // 5. Create Student Profiles
    const studentsData = [
      {
        firstName: "Alice",
        lastName: "Smith",
        indexNumber: 1001,
        gen: 1,
        phone: "+1098765432",
        email: users[1].email,
        user: users[1]._id,
        profileUrl: "default.png",
        assignments: [],
      },
      {
        firstName: "Bob",
        lastName: "Johnson",
        indexNumber: 1002,
        gen: 1,
        phone: "+1098733333",
        email: users[2].email,
        user: users[2]._id,
        profileUrl: "default.png",
        assignments: [],
      },
      {
        firstName: "Charlie",
        lastName: "Brown",
        indexNumber: 1003,
        gen: 1,
        phone: "+1098744444",
        email: users[3].email,
        user: users[3]._id,
        profileUrl: "default.png",
        assignments: [],
      },
    ];
    const createdStudents = await Student.insertMany(studentsData);
    console.log("Students seeded...");

    // 6. Create Learning Resources
    const resources = await LearningResource.insertMany([
      {
        module: "HTML",
        week: "1",
        title: "HTML Basics Crash Course",
        resourceLink: "https://www.youtube.com/watch?v=UB1O30fR-EE",
        stack: "Frontend",
      },
      {
        module: "Css",
        week: "2",
        title: "CSS Flexbox & Grid",
        resourceLink: "https://www.youtube.com/watch?v=yU7jY3NI1RQ",
        stack: "Frontend",
      },
      {
        module: "Bootstrap",
        week: "3",
        title: "Responsive Web Design Sandbox",
        resourceLink: "https://www.youtube.com/watch?v=1RnzAewLp78",
        stack: "Frontend",
      },
    ]);
    console.log("Learning Resources seeded...");

    // 7. Create Assignments
    const assignments = await Assignment.insertMany([
      {
        title: "HTML Portfolio Layout",
        indexNumber: 1001,
        student: createdStudents[0]._id,
        user: users[1]._id,
        gen: 1,
        week: "1",
        topic: "HTML Basics",
        github_link: "https://github.com/alicesmith/html-portfolio",
        demo_link: "https://alicesmith.github.io",
        pdfUrl: "photo_sample1.jpeg",
        approved: true,
        comment: [
          {
            tutor: tutorProfile._id.toString(),
            comment: "Great semantic structure!",
          },
        ],
      },
      {
        title: "HTML Portfolio Layout",
        indexNumber: 1002,
        student: createdStudents[1]._id,
        user: users[2]._id,
        gen: 1,
        week: "1",
        topic: "HTML Basics",
        github_link: "https://github.com/bob/html",
        demo_link: "https://bob.github.io",
        pdfUrl: "photo_sample2.jpeg",
        approved: false,
        comment: [],
      },
      {
        title: "CSS Styled Page",
        indexNumber: 1001,
        student: createdStudents[0]._id,
        user: users[1]._id,
        gen: 1,
        week: "2",
        topic: "CSS Selectors",
        github_link: "https://github.com/alicesmith/css-page",
        demo_link: "https://alicesmith.github.io/css",
        pdfUrl: "photo_sample3.jpeg",
        approved: false,
        comment: [],
      },
    ]);

    // Push assignment object IDs directly into the student arrays
    // Mongoose schema: `assignments: [{type: mongoose.Schema.ObjectId}]` which allows pushing strings/ObjectIds
    createdStudents[0].assignments.push({ _id: assignments[0]._id });
    createdStudents[0].assignments.push({ _id: assignments[2]._id });
    await createdStudents[0].save();

    createdStudents[1].assignments.push({ _id: assignments[1]._id });
    await createdStudents[1].save();

    console.log("Assignments seeded...");
    console.log("Data Imported successfully! 🚀");
    process.exit();
  } catch (error) {
    console.error(`Error with data import: ${error}`);
    process.exit(1);
  }
};

// Delete Data
const deleteData = async () => {
  try {
    await User.deleteMany();
    await Student.deleteMany();
    await Tutor.deleteMany();
    await Assignment.deleteMany();
    await LearningResource.deleteMany();

    console.log("Data Destroyed! 🗑️");
    process.exit();
  } catch (error) {
    console.error(`Error deleting data: ${error}`);
    process.exit(1);
  }
};

if (process.argv[2] === "-d") {
  deleteData();
} else {
  importData();
}
