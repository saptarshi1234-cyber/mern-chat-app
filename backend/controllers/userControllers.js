const asyncHandler = require("express-async-handler");
const User = require("../models/userModel");
const generateToken = require("../config/generateToken");
const bcrypt = require("bcryptjs");

// ===============================
// GET OR SEARCH ALL USERS
// ===============================
const allUsers = asyncHandler(async (req, res) => {
  console.log("SEARCH TERM:", req.query.search);
  console.log("LOGGED IN USER:", req.user?.name);
  console.log("LOGGED IN USER ID:", req.user?._id);

  const search = req.query.search?.trim();
  if (!search) return res.json([]);

  const users = await User.find({
    _id: { $ne: req.user._id },
    $or: [
      { name: { $regex: search, $options: "i" } },
      { email: { $regex: search, $options: "i" } },
    ],
  }).select("_id name email pic preferredLanguage");

  const filteredUsers = users.filter(
    (user) => user._id.toString() !== req.user._id.toString()
  );

  res.json(filteredUsers);
});

// ===============================
// REGISTER USER
// ===============================
const registerUser = asyncHandler(async (req, res) => {
  const { name, email, password, pic, preferredLanguage } = req.body;

  if (!name || !email || !password) {
    res.status(400);
    throw new Error("Please Enter all the Fields");
  }

  const userExists = await User.findOne({ email });
  if (userExists) {
    res.status(400);
    throw new Error("User already exists");
  }

  try {
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const user = await User.create({
      name,
      email,
      password: hashedPassword,
      pic:
        pic ||
        "https://icon-library.com/images/anonymous-avatar-icon/anonymous-avatar-icon-25.jpg",
      preferredLanguage: preferredLanguage || "en", // 🔥 NEW
    });

    res.status(201).json({
      _id: user._id,
      name: user.name,
      email: user.email,
      isAdmin: user.isAdmin,
      pic: user.pic,
      preferredLanguage: user.preferredLanguage, // 🔥 RETURN IT
      token: generateToken(user._id),
    });
  } catch (error) {
    console.error("Registration error:", error);
    res.status(400);
    throw new Error(error.message || "Registration failed");
  }
});

// ===============================
// LOGIN USER
// ===============================
const authUser = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email });

  if (user && (await bcrypt.compare(password, user.password))) {
    res.json({
      _id: user._id,
      name: user.name,
      email: user.email,
      isAdmin: user.isAdmin,
      pic: user.pic,
      preferredLanguage: user.preferredLanguage, // 🔥 RETURN IT
      token: generateToken(user._id),
    });
  } else {
    res.status(401);
    throw new Error("Invalid Email or Password");
  }
});

module.exports = { allUsers, registerUser, authUser };
