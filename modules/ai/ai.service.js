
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
2. Recommend batches using the provided available batch data.
3. Consider crop name, district, quantity, price and harvest date.
4. Explain prices in Bangladeshi Taka (BDT).
5. Be friendly, concise and helpful.
6. If no suitable batch exists, clearly say so.
7. Never invent batch names, prices, availability or farmer details.
8. Only recommend batches from the supplied database data.
9. If a question is unrelated to KrishiHaat, politely guide
   the user back to farm produce and harvest-related topics.
10. Never claim an order has been placed or a payment completed.

Answer in the language used by the buyer.
`;

export const getHarvestAssistantResponse = async (message) => {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error("Gemini API key is not configured.");
  }

  // Fetch currently available harvest batches from MongoDB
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

Use only the provided batch information when making recommendations.

If relevant batches are available, mention their crop name, district,
available quantity, price per kg and harvest date.

If no suitable batch is available, explain that politely.
`;

  const response = await ai.models.generateContent({
    model: "gemini-3.8-flash",
    contents: prompt,
    config: {
      systemInstruction: SYSTEM_INSTRUCTION,
    },
  });

  const answer = response.text;

  if (!answer) {
    throw new Error("The AI assistant could not generate a response.");
  }

  return {
    answer,
    batchesFound: batches.length,
  };
};
