const userModel = require("../models/user");
const errorResponse = require("../utils/errorResponse");
//desc   signUp new user
//route  api/v1/user
//secure false
exports.signUpUser = async (req, res, next) => {
  const { email, password, role } = req.body;
  try {
    const user = await userModel.findOne({ email });

    if (user) {
      return next(new errorResponse("Provide valid credentials", 401));
    }
    const newUser = await userModel.create({ email, password, role });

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
  const { email, password } = req.body;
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
