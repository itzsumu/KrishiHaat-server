
import { getHarvestAssistantResponse } from "./ai.service.js";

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
    console.error("[AI Controller] Error:", error);

    if (!res.headersSent) {
      return res.status(503).json({
        success: false,
        message: "The AI assistant is temporarily unavailable. Please try again.",
      });
    }

    sendErrorEvent(res, {
      type: "error",
      message:
        "The AI assistant is temporarily unavailable. Please try again.",
    });
  }
};

function sendErrorEvent(res, data) {
  if (!res.writableEnded) {
    res.write(`data: ${JSON.stringify(data)}\n\n`);
    res.end();
  }
}
