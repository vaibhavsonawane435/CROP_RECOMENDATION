// services/ai.service.js
const Groq = require("groq-sdk");

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY,
});

// Text-only model
const TEXT_MODEL = "llama-3.3-70b-versatile";

// Vision model (supports images)
const VISION_MODEL = "meta-llama/llama-4-scout-17b-16e-instruct";

// ─── Text-only chat ────────────────────────────────────────────────────────
const chat = async (systemPrompt, messages, maxTokens = 800) => {
  try {
    const completion = await groq.chat.completions.create({
      model: TEXT_MODEL,
      messages: [
        { role: "system", content: systemPrompt },
        ...messages.map((m) => ({
          role: m.role,
          // If content is an array (vision msg stored in history), flatten to text
          content: Array.isArray(m.content)
            ? m.content.map((c) => (c.type === "text" ? c.text : "[image]")).join(" ")
            : m.content,
        })),
      ],
      temperature: 0.7,
      max_tokens: maxTokens,
    });

    return completion.choices[0].message.content;
  } catch (error) {
    console.error("Groq Chat Error:", error.response?.data || error.message);
    throw error;
  }
};

// ─── Vision chat (images + text) ──────────────────────────────────────────
// imageBase64List: [{ base64: "...", mimeType: "image/jpeg" }, ...]
const chatWithImages = async (systemPrompt, textQuestion, imageBase64List, maxTokens = 1000) => {
  try {
    // Build multimodal content array
    const userContent = [];

    // Add each image
    imageBase64List.forEach(({ base64, mimeType }) => {
      userContent.push({
        type: "image_url",
        image_url: {
          url: `data:${mimeType};base64,${base64}`,
        },
      });
    });

    // Add the text question
    userContent.push({
      type: "text",
      text: textQuestion || "Please analyze these crop images. Identify any diseases, pest damage, deficiencies, or growth issues you can see.",
    });

    const completion = await groq.chat.completions.create({
      model: VISION_MODEL,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userContent },
      ],
      temperature: 0.7,
      max_tokens: maxTokens,
    });

    return completion.choices[0].message.content;
  } catch (error) {
    console.error("Groq Vision Error:", error.response?.data || error.message);
    throw error;
  }
};

// ─── Weekly crop insight (text only) ──────────────────────────────────────
const generateWeeklyCropInsight = async (farmer, crop) => {
  const prompt = `Give a brief weekly farming tip (3 sentences max) for a ${
    farmer.state || "Indian"
  } farmer growing ${crop.cropName} in ${crop.season} season. Current crop status: ${crop.status}.`;

  return await chat(
    "You are Krishi AI, an expert Indian agricultural advisor.",
    [{ role: "user", content: prompt }],
    200
  );
};

module.exports = { chat, chatWithImages, generateWeeklyCropInsight };