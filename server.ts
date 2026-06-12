import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// Initialize Gemini
const apiKey = process.env.GEMINI_API_KEY;
const ai = apiKey
  ? new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    })
  : null;

// API routes FIRST
app.post("/api/chat", async (req, res) => {
  try {
    const { message, history } = req.body;
    if (!message) {
      return res.status(400).json({ error: "Message is required" });
    }

    // Dynamic support for customized client keys passed via header
    const userDefinedKey = req.headers["x-api-key"] || req.headers["authorization"]?.toString().replace("Bearer ", "");
    let activeAi = ai;

    if (userDefinedKey && typeof userDefinedKey === "string" && userDefinedKey.trim() !== "") {
      activeAi = new GoogleGenAI({
        apiKey: userDefinedKey.trim(),
        httpOptions: {
          headers: {
            "User-Agent": "aistudio-build-custom",
          },
        },
      });
    }

    if (!activeAi) {
      return res.json({
        text: `Halo Muhamad! Saya adalah XENON, asisten humanoid Anda. Hubungkan kunci API Gemini Anda di menu koneksi untuk mengbrol secara penuh. Anda mengetik: "${message}"`,
      });
    }

    // System instruction to ensure short responses in Indonesian
    const systemInstruction = 
      "You are XENON, an elite 3D humanoid assistant with a clean minimalist design. " +
      "The user is speaking Indonesian. You must respond in natural, concise, warm but futuristic Indonesian. " +
      "Keep responses to a MAXIMUM of 2 to 3 sentences (very brief), so it's pleasant and quick to read via Text-to-Speech.";

    // Convert client message history format to SDK format
    const contents = [];
    if (history && Array.isArray(history)) {
      for (const h of history) {
        if (h.role && h.text) {
          contents.push({
            role: h.role === "user" ? "user" : "model",
            parts: [{ text: h.text }],
          });
        }
      }
    }
    contents.push({
      role: "user",
      parts: [{ text: message }],
    });

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents,
      config: {
        systemInstruction,
        temperature: 0.7,
      },
    });

    res.json({ text: response.text || "Saya mendengarnya, namun tidak memiliki jawaban saat ini." });
  } catch (error: any) {
    console.error("Gemini API Error:", error);
    res.status(500).json({ error: error.message || "Terjadi kesalahan pada server." });
  }
});

// Configure Vite middleware
async function start() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server is running at http://0.0.0.0:${PORT}`);
  });
}

start();
