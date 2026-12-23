import * as dotenv from 'dotenv';
dotenv.config();

import { PDFLoader } from '@langchain/community/document_loaders/fs/pdf';
import { RecursiveCharacterTextSplitter } from '@langchain/textsplitters';
import { Pinecone } from '@pinecone-database/pinecone';
import { PineconeStore } from '@langchain/pinecone';

// 🔥 Gemini Embeddings (1536 native)
import { GoogleGenerativeAI } from "@google/generative-ai";

class GeminiEmbeddings {
    constructor(apiKey) {
        const genAI = new GoogleGenerativeAI(apiKey);
        this.model = genAI.getGenerativeModel({
           model: "gemini-embedding-001"
        });
    }

    async embedQuery(text) {
        const result = await this.model.embedContent({
            content: { parts: [{ text }] }
        });

        return result.embedding.values;
    }

    async embedDocuments(texts) {
        return Promise.all(texts.map(t => this.embedQuery(t)));
    }
}

async function indexDocument() {
    try {
        // 1. Load PDF
        const PDF_PATH = './oops_book.pdf';
        const pdfLoader = new PDFLoader(PDF_PATH);
        const rawDocs = await pdfLoader.load();
        console.log(`✅ PDF loaded: ${rawDocs.length} pages.`);

        // 2. Split into chunks
        const textSplitter = new RecursiveCharacterTextSplitter({
            chunkSize: 1000,
            chunkOverlap: 100,
        });

        const chunkedDocs = await textSplitter.splitDocuments(rawDocs);
        console.log(`✅ Chunking completed: ${chunkedDocs.length} chunks created.`);

        // 3. Gemini Embeddings (1536)
        const embeddings = new GeminiEmbeddings(process.env.GEMINI_API_KEY);

        // 4. Verify dimension
        console.log("🔍 Verifying embedding dimension...");
        const testVector = await embeddings.embedQuery("test");

        console.log(`✅ Model output dimension: ${testVector.length}`);

        if (testVector.length !== 3072) {
            throw new Error(`CRITICAL: Expected 3072 but got ${testVector.length}`);
        }

        // 5. Connect to Pinecone
        const pinecone = new Pinecone({
            apiKey: process.env.PINECONE_API_KEY,
        });

        const pineconeIndex = pinecone.index(
            process.env.PINECONE_INDEX_NAME
        );

        // 6. Upload documents
        console.log("🚀 Uploading to Pinecone...");

        await PineconeStore.fromDocuments(chunkedDocs, embeddings, {
            pineconeIndex,
            maxConcurrency: 5,
        });

        console.log("🎉 PDF successfully indexed in Pinecone!");

    } catch (error) {
        console.error("❌ Error during indexing:", error.message);
    }
}

indexDocument();