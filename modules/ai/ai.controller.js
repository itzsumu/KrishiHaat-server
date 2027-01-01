
import { getHarvestAssistantResponse } from "./ai.service.js";

export const chatWithHarvestAssistant = async (req, res) => {
  console.log("[AI Controller] Chat endpoint reached.");

  try {
    const { message } = req.body || {};

    if (!message || typeof message !== "string" || !message.trim()) {
      return res.status(400).json({
        success: false,
        message: "Please enter a message.",
      });
    }

    if (message.trim().length > 1000) {
      return res.status(400).json({
        success: false,
        message: "Message cannot exceed 1000 characters.",
      });
    }

    console.log("[AI Controller] Calling AI service...");

    const result = await getHarvestAssistantResponse(message.trim());

    console.log("[AI Controller] Sending successful response.");

    return res.status(200).json({
      success: true,
      message: "AI response generated successfully.",
      answer: result.answer,
      batchesFound: result.batchesFound,
    });
  } catch (error) {
    console.error("[AI Controller] Error:", error);

    const status = Number(error.status || error.code);

    if (status === 429) {
      return res.status(429).json({
        success: false,
        message: "The AI assistant is busy. Please try again shortly.",
      });
    }

    if (status === 503) {
      return res.status(503).json({
        success: false,
        message: "Our AI assistant is temporarily unavailable. Please try again later.",
      });
    }

    if (status === 504) {
      return res.status(504).json({
        success: false,
        message: "The AI assistant took too long to respond. Please try again.",
      });
    }

    if (error.message === "Gemini API key is not configured.") {
      return res.status(503).json({
        success: false,
        message: "The AI assistant is not configured yet.",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Sorry, the AI assistant could not process your message. Please try again.",
    });
  }
};
