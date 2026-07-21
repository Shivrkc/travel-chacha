import { Response } from "express";
import { Message } from "../models/Message.js";
import { Buddy } from "../models/Buddy.js";
import { AuthedRequest } from "../middleware/auth.js";

const AUTO_REPLIES = [
  "Hey there! I would love to connect about visiting the area. I'm actually planning to hit up a spot around that time.",
  "That sounds like a great plan! What's your travel style? Let's meet up for a tea or sunset drink.",
  "Oh awesome! I can definitely recommend a few pristine secret spots in the area. Let's create a shared list!",
];

export async function listMessages(req: AuthedRequest, res: Response) {
  const messages = await Message.find({ chatId: req.params.chatId }).sort({ createdAt: 1 });
  res.json(messages);
}

export async function sendMessage(req: AuthedRequest, res: Response) {
  const { chatId } = req.params;
  const { content, senderName } = req.body;

  const message = await Message.create({
    chatId,
    senderId: req.userId,
    senderName: senderName || "You",
    content,
  });

  // Simulate the buddy replying a couple seconds later, same as before
  const buddy = await Buddy.findById(chatId).catch(() => null);
  if (buddy) {
    setTimeout(async () => {
      const reply = AUTO_REPLIES[Math.floor(Math.random() * AUTO_REPLIES.length)];
      await Message.create({
        chatId,
        senderId: buddy.id,
        senderName: buddy.name,
        content: reply,
      });
    }, 1500);
  }

  res.status(201).json(message);
}
