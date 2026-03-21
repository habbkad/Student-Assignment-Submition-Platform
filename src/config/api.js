const mongoose = require("mongoose");
const { ensureDemoDataSeeded } = require("../utils/seed_demo_data");

const connect = async () => {
  const conn = await mongoose.connect(process.env.MONGO_DB_URI, {
    useNewUrlParser: true,
    useUnifiedTopology: true,
  });
  await ensureDemoDataSeeded();
  console.log(`connecion status: ${conn}`);
};

module.exports = connect;
