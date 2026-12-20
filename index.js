import "dotenv/config";
import express from "express";
import mongoose from "mongoose";
import { generateText } from "ai";
import { google } from "@ai-sdk/google";

// const result = await generateText({
//   model: google("gemini-3.5-flash-lite"),
//   prompt: "How to remove npm pkg? list only cmds.",
// });

// // console.log(result);
// console.log(result.text)
// console.log(result.content);
// console.log(result.toolCalls);

const app = express();

// configs
app.set("view engine", "ejs");
app.use(express.static("public"));
app.use(express.urlencoded({
    extended: true
}));

// chatSchema
const chatSchema = new mongoose.Schema({
    user_prompt: {
        type: String, 
        required: true,
        trim: true
    },
    ai_response: {
        type: String,
        trim: true
    }
}, {timestamps: true});

const Chat = mongoose.model("chat", chatSchema);

// const chats = [
//   {
//     user_prompt: "lorem ipsum dollar amit...",
//     ai_response:
//       "lorem ipsum dollar amit... lorem ipsum dollar amit... lorem ipsum dollar amit... lorem ipsum dollar amit... lorem ipsum dollar amit...",
//   }
// ];



// api endpoints
app.get("/", async (req, res)=>{
    const chats = await Chat.find();
    res.render("home", {chats});
});

app.post("/new", async (req, res) => {
  const prompt = req.body.prompt.trim();

  // Get previous conversations from MongoDB
  const chats = await Chat.find().sort({ createdAt: 1 });

  // Convert previous conversations into messages
  const messages = chats.flatMap(chat => [
    { role: "user", content: chat.user_prompt },
    { role: "assistant", content: chat.ai_response }
  ]);

  // Add the new user message
  messages.push({ role: "user", content: prompt });

  const { text } = await generateText({
    model: google("gemini-3.5-flash-lite"),
    system: "You are a helpful and friendly AI assistant. Give clear, accurate, and easy-to-understand answers.",
    messages: messages,
  });

  await Chat.insertOne({
    user_prompt: prompt,
    ai_response: text
  });

  res.redirect("/");
});

function runApp() {
    app.listen(3000, ()=>console.log("Server is running at: http://localhost:3000"));
}


mongoose.connect(process.env.MONGO_URI).then(()=>{
    console.log("connected to the database.");
    runApp();
}).catch((e)=>console.error(`Error while connection to the database.\nError: ${e}`));