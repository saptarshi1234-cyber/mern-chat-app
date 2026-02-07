const asyncHandler = require("express-async-handler");
const mongoose = require("mongoose");
const User = require("../models/userModel");
const Message = require("../models/messageModel");
const Chat = require("../models/chatModel");
const { translateText } = require("../utils/translate");

// =======================
// GET ALL MESSAGES
// =======================
const allMessages = asyncHandler(async (req, res) => {
  const chatId = req.params.chatId;

  console.log("Fetching messages for chatId:", chatId);

  if (!chatId || !mongoose.Types.ObjectId.isValid(chatId)) {
    return res.status(400).json({ error: "Invalid or missing chatId" });
  }

  const messages = await Message.find({ chat: chatId })
    .populate("sender", "name pic email")
    .populate("chat")
    .sort({ createdAt: 1 });

  console.log("Messages found:", messages.length);
  res.json(messages);
});

// =======================
// CORE DELIVERY PIPELINE
// =======================
const deliverWithTranslation = async (io, message) => {
  console.log("AI DELIVERY PIPELINE TRIGGERED");

  // Populate users in chat
  const populated = await message.populate("chat.users");

  // 🔍 DEBUG: Show both users and their languages
  console.log(
    "USERS IN CHAT:",
    populated.chat.users.map((u) => ({
      name: u.name,
      id: u._id.toString(),
      preferredLanguage: u.preferredLanguage || "en",
    }))
  );

  for (const user of populated.chat.users) {
    try {
      const preferredLang = user.preferredLanguage || "en";
      console.log("Delivering to:", user.name, "Lang:", preferredLang);

      let translatedText = null;

      if (preferredLang !== "en") {
        console.log("TRANSLATING TO:", preferredLang);

        translatedText = await translateText(
          message.content,
          preferredLang
        );

        // 🔥 Persist translation
        message.translatedContent = translatedText;
        message.translatedLanguage = preferredLang;
        message.translationStatus = "translated";
      } else {
        message.translationStatus = "skipped";
      }

      await message.save();

      const payload = {
        ...message.toObject(),
        translatedContent: translatedText,
        translatedLanguage: preferredLang,
      };

      // Send message to this specific user room
      io.to(user._id.toString()).emit("messageDelivered", payload);
    } catch (err) {
      console.error("Translation failed for user:", user._id, err.message);

      message.translationStatus = "failed";
      await message.save();

      io.to(user._id.toString()).emit(
        "messageDelivered",
        message.toObject()
      );
    }
  }

  // Update latest message for chat list
  await Chat.findByIdAndUpdate(message.chat._id, {
    latestMessage: message,
  });
};

// =======================
// SEND OR SCHEDULE MESSAGE
// =======================
const sendMessage = asyncHandler(async (req, res) => {
  const { content, chatId, scheduledFor } = req.body;

  if (!content || !chatId) {
    return res.status(400).json({ error: "Missing content or chatId" });
  }

  if (!mongoose.Types.ObjectId.isValid(chatId)) {
    return res.status(400).json({ error: "Invalid chatId" });
  }

  const isScheduled =
    scheduledFor && new Date(scheduledFor) > new Date();

  // Create message
  let message = await Message.create({
    sender: req.user._id,
    content,
    chat: chatId,
    scheduledFor: isScheduled ? scheduledFor : null,
    scheduled: !!isScheduled,
    sent: !isScheduled,
    status: isScheduled ? "pending" : "sent",
    deliveryType: isScheduled ? "scheduled" : "instant",
    translationStatus: "pending",
  });

  // Populate message
  message = await Message.findById(message._id)
    .populate("sender", "name pic email")
    .populate("chat");

  message = await User.populate(message, {
    path: "chat.users",
    select: "name pic email preferredLanguage",
  });

  // Instant messages go through AI pipeline
  if (req.io && !isScheduled) {
    await deliverWithTranslation(req.io, message);
  }

  res.json({
    success: true,
    scheduled: !!isScheduled,
    message,
  });
});

// =======================
// DELIVER SCHEDULED MESSAGE
// =======================
const deliverScheduledMessage = asyncHandler(async (messageId, io) => {
  if (!mongoose.Types.ObjectId.isValid(messageId)) {
    console.log("Invalid messageId in scheduler");
    return;
  }

  let message = await Message.findByIdAndUpdate(
    messageId,
    {
      sent: true,
      scheduled: false,
      status: "sent",
      deliveredAt: new Date(),
    },
    { new: true }
  )
    .populate("sender", "name pic email")
    .populate("chat");

  if (!message) return;

  message = await User.populate(message, {
    path: "chat.users",
    select: "name pic email preferredLanguage",
  });

  console.log("Delivering scheduled message:", message._id);

  // Scheduled messages go through AI pipeline
  await deliverWithTranslation(io, message);
});

module.exports = {
  allMessages,
  sendMessage,
  deliverScheduledMessage,
  deliverWithTranslation,
};
