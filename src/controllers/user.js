const userModel = require("../models/user");
const tutorModel = require("../models/tutors");
const errorResponse = require("../utils/errorResponse");
//desc   signUp new user
//route  api/v1/user
//secure false
exports.signUpUser = async (req, res, next) => {
  const { email, password, role, firstName, lastName, staffId, phone } = req.body;
  const normalizedEmail = String(email || "").trim().toLowerCase();
  const parsedStaffId = Number(staffId);

  if (!normalizedEmail || !password) {
    return next(new errorResponse("email and password are required", 400));
  }
  if (role && !["student", "tutor"].includes(role)) {
    return next(new errorResponse("role must be student or tutor", 400));
  }

  if (
    role === "tutor" &&
    (!firstName?.trim() || !lastName?.trim() || !Number.isSafeInteger(parsedStaffId) || parsedStaffId <= 0)
  ) {
    return next(
      new errorResponse("firstName, lastName, and staffId are required for tutor signup", 400)
    );
  }

  try {
    const user = await userModel.findOne({ email: normalizedEmail });

    if (user) {
      return next(new errorResponse("Provide valid credentials", 401));
    }

    if (role === "tutor") {
      const existingTutor = await tutorModel.findOne({ staffId: parsedStaffId });
      if (existingTutor) {
        return next(new errorResponse(`Staff ID ${parsedStaffId} already exists`, 409));
      }
    }

    const newUser = await userModel.create({ email: normalizedEmail, password, role });

    if (role === "tutor") {
      try {
        await tutorModel.create({
          user: newUser._id,
          email: newUser.email,
          firstName,
          lastName,
          staffId: parsedStaffId,
          phone,
        });
      } catch (error) {
        await userModel.findByIdAndDelete(newUser._id);
        throw error;
      }
    }

    //create token
    return cookieResponse(newUser, 200, res);
  } catch (error) {
    res.status(404).json({ message: "error in create", error });
  }
};
//desc   login new user
//route  api/v1/user
//secure false
exports.loginUser = async (req, res, next) => {
  const { password, role } = req.body;
  const email = String(req.body.email || "").trim().toLowerCase();
  if (!email || !password) {
    return next(new errorResponse("email and password are required", 400));
  }
  try {
    const user = await userModel.findOne({ email }).select("+password");

    if (!user) {
      return next(new errorResponse("Provide valid credentials", 401));
    }

    //check password
    const isUser = await user.comparePassword(password);

    if (!isUser) {
      return next(new errorResponse("Provide valid credentials", 401));
    }

    if (role && user.role !== role) {
      return next(new errorResponse(`This account is registered as a ${user.role}. Choose ${user.role} login.`, 403));
    }

    //create token
    return cookieResponse(user, 200, res);
  } catch (error) {
    res.status(404).json({ message: "error in login", error });
  }
};

//send cookie response
const cookieResponse = (user, statusCode, res) => {
  const token = user.getJsonWebToken();
  const isProduction = process.env.NODE_ENV === "production";

  const options = {
    expires: new Date(
      Date.now() + process.env.JWT_COOKIE_EXPIRE * 24 * 60 * 60 * 1000
    ),
    secure: isProduction,
    httpOnly: true,
    sameSite: isProduction ? "none" : "lax",
  };

  let userData = {
    id: user._id,
  };

  res
    .status(statusCode)
    .cookie("token", token, options)
    .json({
      success: true,
      ...userData,
      email: user.email,
      role: user.role,
      token,
    });
};

//desc   signOut user
//route  api/v1/user
//secure false
exports.signOutUser = async (req, res, next) => {
  const isProduction = process.env.NODE_ENV === "production";
  return res
    .cookie("token", "", {
      expires: new Date(
        Date.now() + process.env.JWT_COOKIE_EXPIRE * 24 * 60 * 60 * 1000
      ),
      secure: isProduction,
      httpOnly: true,
      sameSite: isProduction ? "none" : "lax",
    })
    .json({ message: "Signed out" });
};
