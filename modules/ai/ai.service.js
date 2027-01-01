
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

const DESCRIPTION_INSTRUCTION = `
You are KrishiHaat's professional agricultural marketing writer.

Your task is to write attractive, trustworthy harvest batch
descriptions for a farm-to-home pre-order platform in Bangladesh.

Rules:
1. Use only the information supplied by the operator.
2. Never invent organic certification, farming methods,
   quality guarantees, location details or delivery promises.
3. Highlight the crop, quantity, location and price naturally.
4. Use friendly, clear and professional language.
5. Make the description appealing but honest.
6. Do not include markdown headings or unnecessary emojis.
7. Write in the same language as the operator's input.
8. Return only the final description.
`;

const checkApiKey = () => {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error("Gemini API key is not configured.");
  }
};

export const getHarvestAssistantResponse = async (
  message,
  onChunk
) => {
  checkApiKey();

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

export const generateBatchDescription = async (details) => {
  checkApiKey();

  const prompt = `
Write a professional harvest batch description using these details:

${JSON.stringify(details, null, 2)}

Requirements:
- Write around 50-80 words.
- Mention the crop and its category.
- Mention the available quantity and district.
- Mention the price per kg in BDT.
- Mention the minimum order quantity if supplied.
- Mention the harvest date if supplied.
- Make it suitable for the KrishiHaat platform.
- Do not invent any additional information.

Return only the description.
`;

  const response = await ai.models.generateContent({
    model: "gemini-3.5-flash-lite",
    contents: prompt,
    config: {
      systemInstruction: DESCRIPTION_INSTRUCTION,
      maxOutputTokens: 180,
      temperature: 0.5,
    },
  });

  const description = response.text?.trim();

  if (!description) {
    throw new Error("Could not generate a batch description.");
  }

  return description;
};
