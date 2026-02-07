const cron = require("node-cron");
const Message = require("../models/messageModel");
const { deliverScheduledMessage } = require("../controllers/messageControllers");



/**
 * Starts background scheduler
 * @param {Object} io - socket.io instance
 */
const startScheduler = (io) => {
  console.log("Scheduler started - checking every minute");

  cron.schedule("* * * * *", async () => {
    const now = new Date();
    console.log("Scheduler tick:", now.toLocaleTimeString());

    try {
      // Step 1: Find due messages (limited batch)
      const dueMessages = await Message.find({
        scheduled: true,
        sent: false,
        scheduledFor: { $lte: now },
      }).limit(25);

      if (dueMessages.length === 0) {
        console.log("Pending scheduled messages: 0");
        return;
      }

      console.log("Due scheduled messages:", dueMessages.length);

      // Step 2: Process one by one with atomic lock
      for (const msg of dueMessages) {
        try {
          const locked = await Message.findOneAndUpdate(
            { _id: msg._id, sent: false },
            {
              $set: {
                sent: true,
                scheduled: false,
                deliveredAt: new Date(),
                status: "sent",
              },
            },
            { new: true }
          );

          if (!locked) {
            console.log("Skipped message already delivered:", msg._id);
            continue;
          }

          // Step 3: Deliver through AI translation pipeline
          await deliverScheduledMessage(locked._id, io);

          console.log(
            "Scheduled message delivered:",
            locked._id,
            "at",
            new Date().toLocaleTimeString()
          );
        } catch (err) {
          console.error(
            "Failed to deliver message:",
            msg._id,
            err.message
          );
        }
      }
    } catch (error) {
      console.error("Scheduler error:", error.message);
    }
  });
};

module.exports = startScheduler;
