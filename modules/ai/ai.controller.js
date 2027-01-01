
import {
  getHarvestAssistantResponse,
  generateBatchDescription,
} from "./ai.service.js";

export const chatWithHarvestAssistant = async (req, res) => {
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

  try {
    res.status(200);
    res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
    res.setHeader("Cache-Control", "no-cache, no-transform");
    res.setHeader("Connection", "keep-alive");
    res.setHeader("X-Accel-Buffering", "no");

    res.flushHeaders();

    const sendEvent = (data) => {
      if (!res.writableEnded) {
        res.write(`data: ${JSON.stringify(data)}\n\n`);
      }
    };

    const result = await getHarvestAssistantResponse(
      message.trim(),
      (text) => {
        sendEvent({
          type: "chunk",
          text,
        });
      }
    );

    sendEvent({
      type: "done",
      batchesFound: result.batchesFound,
    });

    res.end();
  } catch (error) {
    console.error("[AI Chat] Error:", error);

    if (!res.headersSent) {
      return res.status(503).json({
        success: false,
        message:
          "The AI assistant is temporarily unavailable. Please try again.",
      });
    }

    sendErrorEvent(res, {
      type: "error",
      message:
        "The AI assistant is temporarily unavailable. Please try again.",
    });
  }
};

export const createBatchDescription = async (req, res) => {
  try {
    const {
      cropName,
      category,
      title,
      district,
      availableKg,
      pricePerKg,
      minOrderKg,
      harvestDate,
      deliveryCharge,
      farmName,
    } = req.body || {};

    if (
      !cropName ||
      typeof cropName !== "string" ||
      !cropName.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Crop name is required.",
      });
    }

    if (
      !category ||
      typeof category !== "string" ||
      !category.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Crop category is required.",
      });
    }

    if (
      !district ||
      typeof district !== "string" ||
      !district.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "District is required.",
      });
    }

    if (
      availableKg === undefined ||
      !Number.isFinite(Number(availableKg)) ||
      Number(availableKg) <= 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Enter a valid available quantity.",
      });
    }

    if (
      pricePerKg === undefined ||
      !Number.isFinite(Number(pricePerKg)) ||
      Number(pricePerKg) <= 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Enter a valid price per kg.",
      });
    }

    const details = {
      cropName: cropName.trim(),
      category: category.trim(),
      title:
        typeof title === "string" ? title.trim() : "",
      district: district.trim(),
      availableKg: Number(availableKg),
      pricePerKg: Number(pricePerKg),
      minOrderKg:
        minOrderKg !== undefined && minOrderKg !== ""
          ? Number(minOrderKg)
          : undefined,
      harvestDate: harvestDate || undefined,
      deliveryCharge:
        deliveryCharge !== undefined && deliveryCharge !== ""
          ? Number(deliveryCharge)
          : undefined,
      farmName:
        typeof farmName === "string" ? farmName.trim() : "",
    };

    if (
      details.minOrderKg !== undefined &&
      (!Number.isFinite(details.minOrderKg) ||
        details.minOrderKg <= 0)
    ) {
      return res.status(400).json({
        success: false,
        message: "Enter a valid minimum order quantity.",
      });
    }

    if (
      details.deliveryCharge !== undefined &&
      (!Number.isFinite(details.deliveryCharge) ||
        details.deliveryCharge < 0)
    ) {
      return res.status(400).json({
        success: false,
        message: "Enter a valid delivery charge.",
      });
    }

    if (!process.env.GEMINI_API_KEY) {
      return res.status(503).json({
        success: false,
        message: "The AI service is not configured yet.",
      });
    }

    const description = await generateBatchDescription(details);

    return res.status(200).json({
      success: true,
      message: "Batch description generated successfully.",
      description,
    });
  } catch (error) {
    console.error("[AI Batch Description] Error:", error);

    const status = Number(error.status || error.code);

    if (status === 429) {
      return res.status(429).json({
        success: false,
        message: "AI is busy. Please try again shortly.",
      });
    }

    if (status === 503) {
      return res.status(503).json({
        success: false,
        message: "AI is temporarily unavailable. Please try again.",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Could not generate the description. Please try again.",
    });
  }
};

function sendErrorEvent(res, data) {
  if (!res.writableEnded) {
    res.write(`data: ${JSON.stringify(data)}\n\n`);
    res.end();
  }
}
