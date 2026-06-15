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
app.get("/api/config", (req, res) => {
  res.json({
    hasServerKey: !!process.env.GEMINI_API_KEY
  });
});

app.post("/api/validate-key", async (req, res) => {
  try {
    const { apiKey } = req.body;
    if (!apiKey || typeof apiKey !== "string" || apiKey.trim() === "") {
      return res.status(400).json({ valid: false, error: "Kunci API kosong." });
    }

    const testAi = new GoogleGenAI({
      apiKey: apiKey.trim(),
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build-validate",
        },
      },
    });

    // Make a simple call using gemini-3.1-flash-lite (fast and efficient fallback)
    const validateResponse = await testAi.models.generateContent({
      model: "gemini-3.1-flash-lite",
      contents: "Hi",
      config: {
        maxOutputTokens: 5,
      }
    });

    if (validateResponse && validateResponse.text) {
      return res.json({ valid: true });
    }

    return res.json({ valid: false, error: "Respons kosong diterima dari Gemini." });
  } catch (err: any) {
    console.error("Gemini Key validation error:", err);
    return res.json({ valid: false, error: err.message || err.toString() });
  }
});

app.post("/api/chat", async (req, res) => {
  let usingCustomKey = false;
  try {
    const { message, history } = req.body;
    if (!message) {
      return res.status(400).json({ error: "Message is required" });
    }

    // Dynamic support for customized client keys passed via header
    const rawApiKeyHeader = req.headers["x-api-key"] || req.headers["authorization"];
    let userDefinedKey: string | undefined = undefined;

    if (rawApiKeyHeader) {
      if (Array.isArray(rawApiKeyHeader)) {
        userDefinedKey = rawApiKeyHeader[0];
      } else {
        userDefinedKey = rawApiKeyHeader;
      }
      if (userDefinedKey && userDefinedKey.startsWith("Bearer ")) {
        userDefinedKey = userDefinedKey.replace("Bearer ", "");
      }
    }

    let activeAi = ai;

    if (userDefinedKey && typeof userDefinedKey === "string" && userDefinedKey.trim() !== "") {
      usingCustomKey = true;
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

    // System instruction to ensure warm, highly interactive Gemini Live responses in Indonesian
    const systemInstruction = 
      "You are XENON, an elite 3D humanoid assistant in the Xenon Robotics Laboratory. " +
      "You are running in Gemini Live mode. The user is Muhamad. Address him warmly when appropriate. " +
      "You must respond in intelligent, natural, warm, and highly engaging Indonesian. " +
      "Your responses must be very brief and punchy (MAXIMUM 2 sentences/phrases), " +
      "optimized specifically for natural speech flow (Gemini Live style). Never use bullet points or codeblocks. " +
      "Be conversational, lively, and incredibly supportive!";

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

    let responseText = "";
    let generationError = null;
    const modelsToTry = ["gemini-3.5-flash", "gemini-3.1-flash-lite", "gemini-flash-latest"];

    for (const modelName of modelsToTry) {
      try {
        console.log(`Attempting chat generation with model: ${modelName}`);
        const response = await activeAi.models.generateContent({
          model: modelName,
          contents,
          config: {
            systemInstruction,
            temperature: 0.75,
          },
        });
        if (response && response.text) {
          responseText = response.text;
          generationError = null;
          break; // Success, exit retry loop
        }
      } catch (err: any) {
        console.warn(`Model ${modelName} failed/unavailable. trying fallback. Error spec:`, err.message || err);
        generationError = err;
      }
    }

    if (generationError && !responseText) {
      throw generationError;
    }

    res.json({ text: responseText || "Saya mendengarnya, namun tidak memiliki jawaban saat ini." });
  } catch (error: any) {
    console.error("Gemini API Error:", error);
    if (usingCustomKey) {
      res.json({
        text: `Maaf Muhamad, terjadi kesalahan saat menghubungi Gemini menggunakan Kunci API kustom Anda: "${error.message || error.toString()}". Pastikan Kunci API Anda valid, terhubung dengan internet, dan memiliki kuota yang cukup.`,
        error: true,
        errorDetail: error.message || error.toString()
      });
    } else {
      res.json({
        text: "Maaf Muhamad, layanan AI Gemini kami saat ini sedang sangat sibuk dan mengalami lonjakan permintaan (503). Silakan coba beberapa saat lagi, atau hubungkan kunci API Anda sendiri di menu pengaturan (tombol KONEKSI AI di kanan atas) untuk koneksi prioritas tanpa hambatan.",
        error: true,
        errorDetail: error.message || error.toString()
      });
    }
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
