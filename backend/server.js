import express from "express";
import cors from "cors";
import multer from "multer";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { createRequire } from "module";
import "dotenv/config";

const require = createRequire(import.meta.url);
const pdfParse = require("pdf-parse");

const app = express();
const upload = multer({ storage: multer.memoryStorage() });

app.use(cors());
app.use(express.json({ limit: "50mb" }));

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
const chatModel = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

function chunkText(text, chunkSize = 500, overlap = 50) {
  const chunks = [];
  let start = 0;
  while (start < text.length) {
    const end = Math.min(start + chunkSize, text.length);
    chunks.push(text.slice(start, end));
    start += chunkSize - overlap;
  }
  return chunks;
}

async function embedText(text, taskType = "RETRIEVAL_DOCUMENT") {
  const model = genAI.getGenerativeModel({ model: "text-embedding-004" });
  const result = await model.embedContent({
    content: { parts: [{ text }], role: "user" },
    taskType: taskType,
  });
  return result.embedding.values;
}

app.get("/", (req, res) => {
  res.json({ status: "ok" });
});

app.post("/upload", upload.single("file"), async (req, res) => {
  try {
    console.log("File received:", req.file?.originalname);

    const data = await pdfParse(req.file.buffer);
    const text = data.text;
    console.log("Text extracted, length:", text.length);

    const chunks = chunkText(text);
    console.log("Total chunks:", chunks.length);

    const results = [];
    for (let i = 0; i < chunks.length; i++) {
      console.log(`Embedding ${i + 1}/${chunks.length}`);
      const embedding = await embedText(chunks[i]);
      results.push({ content: chunks[i], embedding, index: i });
    }

    res.json({ chunks: results });
  } catch (err) {
    console.error("Upload error:", err);
    res.status(500).json({ error: err.message });
  }
});

app.post("/embed", async (req, res) => {
  try {
    const { question } = req.body;
    const embedding = await embedText(question, "RETRIEVAL_QUERY");
    res.json({ embedding });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

app.post("/chat", async (req, res) => {
  try {
    const { question, context } = req.body;
    const contextText = context.join("\n\n");

    const prompt = `You are a helpful document assistant.
Answer ONLY from the context below.
If the answer is not in the context, say "I couldn't find that in the document."

Context:
${contextText}

Question: ${question}`;

    res.setHeader("Content-Type", "text/plain");
    res.setHeader("Transfer-Encoding", "chunked");

    const result = await chatModel.generateContentStream(prompt);
    for await (const chunk of result.stream) {
      const text = chunk.text();
      if (text) res.write(text);
    }
    res.end();
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

app.listen(8000, () =>
  console.log("✅ Backend running at http://localhost:8000")
);