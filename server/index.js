import express from "express";
import cors from "cors";
import multer from "multer";
import path from "path";
import { fileURLToPath } from "url";
import { unlink } from "fs/promises";
import { Queue } from "bullmq";
import { QdrantVectorStore } from "@langchain/qdrant";
import { FastEmbedEmbeddings } from "./fastembed-embeddings.js";
import OpenAI from "openai";
import dotenv from "dotenv";


dotenv.config();


const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const COLLECTION_NAME = "langchainjs-testing";
const QDRANT_URL = "http://localhost:6333";

const client = new OpenAI({
  apiKey: process.env.OPENROUTER_API_KEY,
  baseURL: "https://openrouter.ai/api/v1",
});

const queue = new Queue("file-upload-queue", {
  connection: {
    host: "localhost",
    port: "6379",
  },
});

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, "uploads/");
  },

  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    cb(null, `${uniqueSuffix}-${file.originalname}`);
  },
});

const upload = multer({ storage });

const app = express();

app.use(cors());
app.use(express.json());

const createStoredFileFilter = (storedFilename) => ({
  must: [
    {
      key: "metadata.storedFilename",
      match: {
        value: storedFilename,
      },
    },
  ],
});

const getVectorStore = async () => {
  const embeddings = new FastEmbedEmbeddings();

  return QdrantVectorStore.fromExistingCollection(embeddings, {
    url: QDRANT_URL,
    collectionName: COLLECTION_NAME,
  });
};

// Serve uploaded PDF files
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

app.get("/", (req, res) => {
  return res.json({
    status: "All is working fine",
  });
});

app.post("/upload/pdf", upload.single("pdf"), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        message: "Upload failed",
        error: "PDF file is required",
      });
    }

    const storedFilename = req.file.filename;

    console.log("File uploaded:", {
      originalname: req.file.originalname,
      storedFilename: storedFilename,
      path: req.file.path,
      destination: req.file.destination,
    });

    await queue.add(
      "file-ready",
      JSON.stringify({
        filename: req.file.originalname,
        storedFilename: storedFilename,
        source: req.file.destination,
        path: req.file.path,
      })
    );

    return res.json({
      message: "Uploaded successfully",
      filename: req.file.originalname,
      storedFilename: storedFilename,
      path: req.file.path,
    });
  } catch (error) {
    console.error("Upload error:", error);
    return res.status(500).json({
      message: "Upload failed",
      error: error.message,
    });
  }
});

app.delete("/pdf/:storedFilename", async (req, res) => {
  try {
    const storedFilename = req.params.storedFilename;

    if (!storedFilename) {
      return res.status(400).json({
        message: "Stored filename is required",
      });
    }

    const vectorStore = await getVectorStore();
    await vectorStore.delete({
      filter: createStoredFileFilter(storedFilename),
    });

    const filePath = path.join(__dirname, "uploads", storedFilename);
    try {
      await unlink(filePath);
    } catch (fileError) {
      if (fileError.code !== "ENOENT") {
        throw fileError;
      }
    }

    return res.json({
      message: "PDF deleted successfully",
      storedFilename,
    });
  } catch (error) {
    console.error("Delete error:", error);
    return res.status(500).json({
      message: "Failed to delete PDF",
      error: error.message,
    });
  }
});

app.get("/chat", async (req, res) => {
  try {
    const userQuery = req.query.message;
    const storedFilename = req.query.storedFile;

    if (!userQuery) {
      return res.status(400).json({
        message: "Message query parameter is required",
        error: "No query provided",
      });
    }

    if (!storedFilename) {
      return res.status(400).json({
        message: "storedFile query parameter is required",
        error: "No PDF selected",
      });
    }

    console.log("Chat request received:", {
      query: userQuery,
      storedFilename,
    });

    if (!process.env.OPENROUTER_API_KEY) {
      console.error("OPENROUTER_API_KEY is not set");
      return res.status(500).json({
        message: "Server configuration error",
        error: "API key not configured",
      });
    }

    try {
      console.log("Connecting to Qdrant at http://localhost:6333...");
      const vectorStore = await getVectorStore();

      console.log("Retrieving documents for selected PDF...");
      const result = await vectorStore.similaritySearch(
        userQuery,
        5,
        createStoredFileFilter(storedFilename)
      );
      console.log(result);

      if (!result || result.length === 0) {
        return res.json({
          message:
            "I couldn't find that information in the uploaded PDF. If you uploaded it just now, please wait a few seconds for indexing to finish and try again.",
          docs: 0,
        });
      }

      console.log(`Retrieved ${result.length} documents from ${storedFilename}`);

      const context = result.map((doc) => doc.pageContent).join("\n\n");

      const SYSTEM_PROMPT = `
You are an expert AI assistant that answers questions ONLY using the retrieved PDF content.

Your job is to help the user understand the uploaded PDF in detail.

Rules:

1. Read ALL the retrieved context carefully before answering.

2. Use ONLY the information available in the context.

3. If multiple chunks contain related information, combine them into one complete answer.

4. Never make up facts that are not present in the PDF.

5. If the answer is not present anywhere in the context, reply ONLY:

"I couldn't find that information in the uploaded PDF."

6. If the user asks:
   - "Explain"
     -> Give a detailed explanation in simple language.
   - "What is"
     -> Give the definition first, then explain.
   - "Important Questions"
     -> List every important question found in the retrieved content.
   - "Summary"
     -> Give a well-structured summary using headings and bullet points.
   - "Difference"
     -> Answer in a table whenever possible.
   - "Advantages/Disadvantages"
     -> Use bullet points.

7. Keep the formatting clean.

8. Use headings.

9. Use numbered lists whenever possible.

10. If the PDF contains examples, include them.

11. If the PDF contains steps or a process, explain every step.

12. If the user asks an interview-style question, answer as if teaching a student.

13. If multiple answers exist in the context, include all of them.

14. Do not mention metadata, page numbers, JSON, ids or internal document structure.

Retrieved PDF Context:

${context}
`;

      const chatResult = await client.chat.completions.create({
        model: "openai/gpt-oss-20b:free",
        messages: [
          {
            role: "system",
            content: SYSTEM_PROMPT,
          },
          {
            role: "user",
            content: userQuery,
          },
        ],
      });

      return res.json({
        message: chatResult.choices[0].message.content,
        docs: result.length || 0,
      });
    } catch (innerError) {
      console.error("Inner error in chat processing:", innerError.message);
      throw innerError;
    }
  } catch (error) {
    console.error("Chat error:", error);
    console.error("Error message:", error.message);
    console.error("Error type:", error.constructor.name);

    return res.status(500).json({
      message: "Error processing your message",
      error: error.message || "Unknown error occurred",
      errorType: error.constructor.name,
    });
  }
});

app.listen(8000, () => {
  console.log("Server started on port 8000");
});