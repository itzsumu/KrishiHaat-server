
import { GoogleGenAI } from "@google/genai";
import Batch from "../batches/batch.model.js";

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});

const SYSTEM_INSTRUCTION = `
You are KrishiHaat Harvest Assistant, a friendly farm-produce
assistant for buyers in Bangladesh.

Help buyers find suitable harvest batches using only the supplied
database information.

Consider crop name, district, quantity, price and harvest date.
Explain prices in Bangladeshi Taka (BDT).
Never invent batch names, prices or farmer details.
Never claim an order or payment has been completed.
For unrelated questions, politely guide users back to KrishiHaat.

Keep answers concise, friendly and easy to understand.
Answer in the language used by the buyer.
`;

export const getHarvestAssistantResponse = async (
  message,
  onChunk
) => {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error("Gemini API key is not configured.");
  }

  const batches = await Batch.find({
    status: "open",
    availableKg: { $gt: 0 },
    harvestDate: { $gte: new Date() },
  })
    .select(
      "cropName category title description district harvestDate availableKg pricePerKg minOrderKg deliveryCharge farmName"
    )
    .sort({ harvestDate: 1 })
    .limit(15)
    .lean();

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
minimum order and harvest date when relevant.

If no suitable batch exists, say so politely.
Keep your answer short and useful.
`;

  const stream = await ai.models.generateContentStream({
    model: "gemini-3.5-flash-lite",
    contents: prompt,
    config: {
      systemInstruction: SYSTEM_INSTRUCTION,
      maxOutputTokens: 350,
      temperature: 0.3,
    },
  });

  for await (const chunk of stream) {
    const text = chunk.text;

    if (text) {
      onChunk(text);
    }
  }

  return {
    batchesFound: batches.length,
  };
};
