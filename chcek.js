import * as dotenv from 'dotenv';
dotenv.config();
import { GoogleGenerativeAI } from "@google/generative-ai";

async function checkMyModels() {
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
        console.error("❌ GEMINI_API_KEY is missing from your .env file!");
        return;
    }

    const genAI = new GoogleGenerativeAI(apiKey);

    try {
        // We use the 'v1' or 'v1beta' endpoint to list models
        console.log("🔍 Fetching available models for your API key...");
        
        // This is a direct fetch to the Google API
        const response = await fetch(
            `https://generativelanguage.googleapis.com/v1/models?key=${apiKey}`
        );
        
        const data = await response.json();

        if (data.error) {
            console.error("❌ API Error:", data.error.message);
            return;
        }

        console.log("\n--- AVAILABLE MODELS ---");
        const embeddingModels = data.models.filter(m => 
            m.supportedGenerationMethods.includes("embedContent")
        );

        if (embeddingModels.length === 0) {
            console.log("⚠️ No embedding models found for this key!");
        } else {
            embeddingModels.forEach(model => {
                console.log(`✅ Model Name: ${model.name}`);
                console.log(`   Display Name: ${model.displayName}`);
                console.log(`   Supported Methods: ${model.supportedGenerationMethods.join(", ")}`);
                console.log("------------------------");
            });
        }

    } catch (error) {
        console.error("❌ Critical Error:", error.message);
    }
}

checkMyModels();