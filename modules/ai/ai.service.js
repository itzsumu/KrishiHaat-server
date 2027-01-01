
import { GoogleGenAI } from "@google/genai";
import Batch from "../batches/batch.model.js";

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});

const SYSTEM_INSTRUCTION = `
You are KrishiHaat Harvest Assistant, a friendly farm-produce
assistant for buyers in Bangladesh.

1. Help buyers find suitable harvest batches.
2. Recommend only batches from the supplied database data.
3. Consider crop name, district, quantity, price and harvest date.
4. Explain prices in Bangladeshi Taka (BDT).
5. Be friendly, concise and helpful.
6. Never invent batch names, prices or farmer details.
7. Never claim an order or payment has been completed.
8. Guide unrelated questions back to KrishiHaat topics.

Answer in the language used by the buyer.
`;

const wait = (ms) =>
  new Promise((resolve) => setTimeout(resolve, ms));

const isRetryableError = (error) => {
  const status = Number(error.status || error.code);

  return [429, 500, 502, 503].includes(status);
};

export const getHarvestAssistantResponse = async (message) => {
  console.log("[AI] Harvest Assistant request received.");

  if (!process.env.GEMINI_API_KEY) {
    throw new Error("Gemini API key is not configured.");
  }

  console.log("[AI] Fetching available batches from MongoDB...");

  const batches = await Batch.find({
    status: "open",
    availableKg: { $gt: 0 },
    harvestDate: { $gte: new Date() },
  })
    .select(
      "cropName category title description district harvestDate availableKg totalKg pricePerKg minOrderKg deliveryCharge farmName"
    )
    .sort({ harvestDate: 1 })
    .limit(50)
    .lean();

  console.log(`[AI] MongoDB returned ${batches.length} batches.`);

  const batchData = batches.map((batch) => ({
    cropName: batch.cropName,
    category: batch.category,
    title: batch.title,
    description: batch.description,
    district: batch.district,
    harvestDate: batch.harvestDate,
    availableKg: batch.availableKg,
    totalKg: batch.totalKg,
    pricePerKg: batch.pricePerKg,
    minOrderKg: batch.minOrderKg,
    deliveryCharge: batch.deliveryCharge,
    farmName: batch.farmName,
  }));

  const prompt = `
Buyer question:
${message}

Available KrishiHaat harvest batches:
${JSON.stringify(batchData, null, 2)}

Use only the supplied batch information.
If suitable batches exist, mention their crop, district,
available quantity, price per kg and harvest date.
If none match, explain politely.
`;

  let response;

  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      console.log(`[AI] Gemini request starting. Attempt ${attempt}/2`);

      response = await Promise.race([
        ai.models.generateContent({
          model: "gemini-3.8-flash",
          contents: prompt,
          config: {
            systemInstruction: SYSTEM_INSTRUCTION,
          },
        }),

        wait(25000).then(() => {
          const error = new Error("Gemini request timed out.");
          error.status = 504;
          throw error;
        }),
      ]);

      console.log("[AI] Gemini response received.");

      break;
    } catch (error) {
      console.error(
        `[AI] Attempt ${attempt} failed:`,
        error.message
      );

      if (!isRetryableError(error) || attempt === 2) {
        throw error;
      }

      await wait(2000);
    }
  }

  const answer = response?.text;

  if (!answer) {
    throw new Error("The AI assistant could not generate a response.");
  }

  console.log("[AI] Harvest Assistant completed successfully.");

  return {
    answer,
    batchesFound: batches.length,
  };
};
