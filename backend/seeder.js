const mongoose = require("mongoose");
const dotenv = require("dotenv");
const colors = require("colors");
const { users, chats } = require("./data/data");
const User = require("./models/userModel");
const Chat = require("./models/chatModel");
const Message = require("./models/messageModel");
const connectDB = require("./config/db");

dotenv.config();
connectDB();

const importData = async () => {
  try {
    await Chat.deleteMany();
    await User.deleteMany();
    await Message.deleteMany();

    // Hash passwords before inserting
    const bcrypt = require("bcryptjs");
    const usersWithHashedPasswords = await Promise.all(
      users.map(async (user) => {
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(user.password, salt);
        return { ...user, password: hashedPassword };
      })
    );

    const createdUsers = await User.insertMany(usersWithHashedPasswords);

    const adminUser = createdUsers[0]._id;

    const sampleChats = chats.map((chat) => {
      return {
        ...chat,
        users: chat.users.map((u) => {
          const user = createdUsers.find((cu) => cu.name === u.name);
          return user._id;
        }),
        groupAdmin: chat.groupAdmin
          ? createdUsers.find((cu) => cu.name === chat.groupAdmin.name)._id
          : undefined,
      };
    });

    await Chat.insertMany(sampleChats);

    console.log("Data Imported!".green.inverse);
    process.exit();
  } catch (error) {
    console.error(`${error}`.red.inverse);
    process.exit(1);
  }
};

const destroyData = async () => {
  try {
    await Chat.deleteMany();
    await User.deleteMany();
    await Message.deleteMany();

    console.log("Data Destroyed!".red.inverse);
    process.exit();
  } catch (error) {
    console.error(`${error}`.red.inverse);
    process.exit(1);
  }
};

if (process.argv[2] === "-d") {
  destroyData();
} else {
  importData();
}
