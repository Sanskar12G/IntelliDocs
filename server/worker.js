import { Worker } from "bullmq";
import { QdrantVectorStore } from "@langchain/qdrant";
import { FastEmbedEmbeddings } from "./fastembed-embeddings.js";
import { PDFLoader } from "@langchain/community/document_loaders/fs/pdf";
import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";

const worker = new Worker(
  "file-upload-queue",
  async (job) => {
    try {
      console.log("Processing job:", job.data);
      const data = JSON.parse(job.data);

      console.log("Loading PDF from:", data.path);
      const loader = new PDFLoader(data.path);
      const docs = await loader.load();

      const docsWithFileMetadata = docs.map((doc) => ({
        ...doc,
        metadata: {
          ...doc.metadata,
          filename: data.filename,
          storedFilename: data.storedFilename,
        },
      }));

      docsWithFileMetadata.forEach((doc, index) => {
        console.log(`\nPAGE ${index + 1}`);
        console.log(doc.pageContent);
      });
      console.log(`Loaded ${docsWithFileMetadata.length} pages from PDF`);



      console.log("Initializing embeddings...");
      const embeddings = new FastEmbedEmbeddings();



      console.log("Connecting to Qdrant...");
      const vectorStore = await QdrantVectorStore.fromExistingCollection(embeddings, {
        url: "http://localhost:6333",
        collectionName: "langchainjs-testing",
      });



      console.log("Splitting documents into chunks...");
      const splitter = new RecursiveCharacterTextSplitter({
        chunkSize: 500,
        chunkOverlap: 100,
      });



      const chunks = await splitter.splitDocuments(docsWithFileMetadata);
      console.log("\n========== CHUNKS ==========");
      chunks.forEach((chunk, index) => {
        console.log(`\nCHUNK ${index + 1}`);
        console.log(chunk.pageContent);
      });
      console.log(`Created ${chunks.length} chunks from ${docsWithFileMetadata.length} pages`);


      
      console.log("Adding documents to vector store...");
      await vectorStore.addDocuments(chunks);
      console.log(`Successfully added ${chunks.length} chunks to Qdrant`);

      return { success: true, chunks: chunks.length, pages: docsWithFileMetadata.length };
    } catch (error) {
      console.error("Worker error:", error);
      console.error("Error message:", error.message);
      throw error;
    }
  },
  {
    concurrency: 100,
    connection: {
      host: "localhost",
      port: "6379",
    },
  }
);