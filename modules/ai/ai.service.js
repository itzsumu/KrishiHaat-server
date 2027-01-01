
import { GoogleGenAI } from "@google/genai";
import Batch from "../batches/batch.model.js";

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});

const SYSTEM_INSTRUCTION = `
You are KrishiHaat Harvest Assistant, a friendly farm-produce
assistant for buyers in Bangladesh.

Your responsibilities:
1. Help buyers find suitable harvest batches.
2. Recommend only batches from the supplied database data.
3. Consider crop name, district, quantity, price and harvest date.
4. Explain prices in Bangladeshi Taka (BDT).
5. Be friendly, concise and helpful.
6. Never invent batch names, prices or farmer details.
7. Never claim an order or payment has been completed.
8. Guide unrelated questions back to KrishiHaat topics.

Keep answers short, organized and easy to read.
Answer in the language used by the buyer.
`;

const wait = (ms) =>
  new Promise((resolve) => setTimeout(resolve, ms));

const isRetryableError = (error) => {
  const status = Number(error.status || error.code);

  return [429, 500, 502, 503].includes(status);
};

export const getHarvestAssistantResponse = async (message) => {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error("Gemini API key is not configured.");
  }

  console.log("[AI] Fetching available harvest batches...");

  const batches = await Batch.find({
    status: "open",
    availableKg: { $gt: 0 },
    harvestDate: { $gte: new Date() },
  })
    .select(
      "cropName category title description district harvestDate availableKg pricePerKg minOrderKg deliveryCharge farmName"
    )
    .sort({ harvestDate: 1 })
    .limit(20)
    .lean();

  console.log(`[AI] Found ${batches.length} available batches.`);

  const batchData = batches.map((batch) => ({
    crop: batch.cropName,
    category: batch.category,
    title: batch.title,
    description: batch.description,
    district: batch.district,
    harvestDate: batch.harvestDate,
    availableKg: batch.availableKg,
    pricePerKg: batch.pricePerKg,
    minimumOrderKg: batch.minOrderKg,
    deliveryCharge: batch.deliveryCharge,
    farm: batch.farmName,
  }));

  const prompt = `
Buyer question:
${message}

Available harvest batches:
${JSON.stringify(batchData)}

Recommend only suitable batches from this data.
Mention crop, district, available quantity, price per kg,
minimum order and harvest date when available.

If no suitable batch exists, say so politely.
Keep your response concise.
`;

  let response;

  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      console.log(`[AI] Gemini request: attempt ${attempt}`);

      response = await ai.models.generateContent({
        model: "gemini-3.8-flash",
        contents: prompt,
        config: {
          systemInstruction: SYSTEM_INSTRUCTION,
          maxOutputTokens: 500,
          temperature: 0.4,
        },
      });

      break;
    } catch (error) {
      console.error(
        `[AI] Gemini attempt ${attempt} failed:`,
        error.message
      );

      if (!isRetryableError(error) || attempt === 2) {
        throw error;
      }

      // Short retry delay for temporary errors
      await wait(1000);
    }
  }

  const answer = response?.text;

  if (!answer) {
    throw new Error("The AI assistant could not generate a response.");
  }

  console.log("[AI] Response generated successfully.");

  return {
    answer,
    batchesFound: batches.length,
  };
};
