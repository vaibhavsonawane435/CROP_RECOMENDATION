// const AISession  = require("../models/AISession");
// const CropAdvice = require("../models/CropAdvice");
// const Crop       = require("../models/Crop");
// const { chat }   = require("../services/ai.service");

// // SYSTEM PROMPT
// const SYSTEM_PROMPT = `You are Krishi AI, an expert agricultural advisor for Indian farmers.
// Give practical advice about crops, pests, fertilizers, irrigation.
// Keep answers simple and actionable.`;

// // ASK AI
// const askAI = async (req, res) => {
//   try {
//     const { question, sessionId, cropId } = req.body;

//     if (!question)
//       return res.status(400).json({ success: false, message: "Question required" });

//     let session;

//     if (sessionId) {
//       session = await AISession.findOne({ _id: sessionId, farmer: req.user._id });
//     }

//     if (!session) {
//       session = await AISession.create({
//         farmer: req.user._id,
//         crop: cropId || null,
//         title: question.substring(0, 60),
//         messages: [],
//       });
//     }

//     let systemPrompt = SYSTEM_PROMPT;

//     if (session.crop) {
//       const crop = await Crop.findById(session.crop).populate("farm", "soilType irrigationType");

//       if (crop) {
//         systemPrompt += `\nCrop: ${crop.cropName}
// Season: ${crop.season}
// Soil: ${crop.farm?.soilType}`;
//       }
//     }

//     const messages = [
//       ...session.messages.slice(-10),
//       { role: "user", content: question }
//     ];

//     const aiResponse = await chat(systemPrompt, messages);

//     session.messages.push({ role: "user", content: question });
//     session.messages.push({ role: "assistant", content: aiResponse });

//     await session.save();

//     await CropAdvice.create({
//       farmer: req.user._id,
//       crop: cropId || null,
//       session: session._id,
//       query: question,
//       response: aiResponse,
//     });

//     res.json({ success: true, response: aiResponse, sessionId: session._id });

//   } catch (err) {
//     console.error("askAI Error:", err.message);
//     res.status(500).json({ success: false, message: "AI error" });
//   }
// };

// // SEASONAL TIPS
// const getSeasonalTips = async (req, res) => {
//   try {
//     const { state, district } = req.user;

//     const prompt = `Give 5 farming tips for farmers in ${district}, ${state}.`;

//     const tips = await chat(SYSTEM_PROMPT, [
//       { role: "user", content: prompt }
//     ], 400);

//     res.json({ success: true, tips });

//   } catch (err) {
//     console.error("Seasonal Tips Error:", err.message);

//     res.json({
//       success: true,
//       fallback: true,
//       tips: "1. Prepare soil\n2. Use good seeds\n3. Manage irrigation\n4. Control pests\n5. Monitor weather"
//     });
//   }
// };

// module.exports = { askAI, getSeasonalTips };

// // controllers/ai.controller.js
// const AISession  = require("../models/AISession");
// const CropAdvice = require("../models/CropAdvice");
// const Crop       = require("../models/Crop");
// const { chat }   = require("../services/ai.service");
// const fs         = require("fs");
// const path       = require("path");

// // ─── System prompt ────────────────────────────────────────────────────────
// const BASE_SYSTEM_PROMPT = `You are Krishi AI, an expert agricultural advisor for Indian farmers.
// Give practical advice about crops, pests, fertilizers, and irrigation.
// Keep answers simple, actionable, and specific to Indian farming conditions.
// If an image is provided, analyze it for crop diseases, pest damage, or growth issues.
// If documents are attached, extract relevant farming data and advise accordingly.`;

// // ─── Language instruction map ─────────────────────────────────────────────
// const LANG_INSTRUCTIONS = {
//   en: "Respond in English.",
//   hi: "हिंदी में जवाब दें। (Respond in Hindi)",
//   mr: "मराठीत उत्तर द्या. (Respond in Marathi)",
//   te: "తెలుగులో సమాధానం ఇవ్వండి. (Respond in Telugu)",
//   ta: "தமிழில் பதிலளிக்கவும். (Respond in Tamil)",
//   kn: "ಕನ್ನಡದಲ್ಲಿ ಉತ್ತರಿಸಿ. (Respond in Kannada)",
//   gu: "ગુજરાતીમાં જવાબ આપો. (Respond in Gujarati)",
//   pa: "ਪੰਜਾਬੀ ਵਿੱਚ ਜਵਾਬ ਦਿਓ। (Respond in Punjabi)",
//   ml: "മലയാളത്തിൽ മറുപടി നൽകൂ. (Respond in Malayalam)",
// };

// // ─── Helper: convert file to base64 ──────────────────────────────────────
// const fileToBase64 = (filePath) => {
//   const buffer = fs.readFileSync(filePath);
//   return buffer.toString("base64");
// };

// // ─── Helper: get media type ───────────────────────────────────────────────
// const getMediaType = (mimetype) => {
//   const map = {
//     "image/jpeg": "image/jpeg",
//     "image/png":  "image/png",
//     "image/webp": "image/webp",
//     "image/gif":  "image/gif",
//   };
//   return map[mimetype] || "image/jpeg";
// };

// // ─── Helper: cleanup uploaded temp files ─────────────────────────────────
// const cleanupFiles = (files = []) => {
//   files.forEach((f) => {
//     try { fs.unlinkSync(f.path); } catch (_) {}
//   });
// };

// // ─────────────────────────────────────────────────────────────────────────────
// // ASK AI  (POST /api/ai/ask)
// // Accepts: multipart/form-data
// //   - question   (string)
// //   - sessionId  (string, optional)
// //   - cropId     (string, optional)
// //   - language   (string, default "en")
// //   - files      (File[], optional — images + docs)
// // ─────────────────────────────────────────────────────────────────────────────
// const askAI = async (req, res) => {
//   const uploadedFiles = req.files || [];

//   try {
//     const { question, sessionId, cropId, language = "en" } = req.body;

//     if (!question && !uploadedFiles.length) {
//       return res.status(400).json({ success: false, message: "Question or file required" });
//     }

//     // ── 1. Resolve / create session ──────────────────────────────────────
//     let session;
//     if (sessionId) {
//       session = await AISession.findOne({ _id: sessionId, farmer: req.user._id });
//     }
//     if (!session) {
//       session = await AISession.create({
//         farmer: req.user._id,
//         crop: cropId || null,
//         title: (question || "Media query").substring(0, 60),
//         messages: [],
//       });
//     }

//     // ── 2. Build system prompt ───────────────────────────────────────────
//     let systemPrompt = BASE_SYSTEM_PROMPT;
//     systemPrompt += `\n${LANG_INSTRUCTIONS[language] || LANG_INSTRUCTIONS.en}`;

//     if (session.crop) {
//       const crop = await Crop.findById(session.crop).populate("farm", "soilType irrigationType");
//       if (crop) {
//         systemPrompt += `\nCrop context — Name: ${crop.cropName}, Season: ${crop.season}, Soil: ${crop.farm?.soilType || "unknown"}, Irrigation: ${crop.farm?.irrigationType || "unknown"}.`;
//       }
//     }

//     // ── 3. Separate images vs documents ─────────────────────────────────
//     const imageFiles = uploadedFiles.filter((f) => f.mimetype.startsWith("image/"));
//     const docFiles   = uploadedFiles.filter((f) => !f.mimetype.startsWith("image/"));

//     // ── 4. Build user message content ───────────────────────────────────
//     // For Groq (text-only model), we append file descriptions to the question.
//     // For vision models (e.g. GPT-4o, Claude), we'd pass image content blocks.
//     let fullQuestion = question || "";

//     if (imageFiles.length) {
//       fullQuestion += `\n\n[${imageFiles.length} crop image(s) attached. Please analyze for diseases, pests, or growth problems based on the farmer's question.]`;
//     }

//     if (docFiles.length) {
//       const docNames = docFiles.map((f) => f.originalname).join(", ");
//       fullQuestion += `\n\n[Documents attached: ${docNames}. Please analyze any farming-related data.]`;
//     }

//     // ── 5. Call AI ────────────────────────────────────────────────────────
//     const recentMessages = session.messages.slice(-10);
//     const messages = [
//       ...recentMessages,
//       { role: "user", content: fullQuestion },
//     ];

//     const aiResponse = await chat(systemPrompt, messages);

//     // ── 6. Persist messages ──────────────────────────────────────────────
//     session.messages.push({ role: "user",      content: fullQuestion });
//     session.messages.push({ role: "assistant", content: aiResponse   });
//     await session.save();

//     // ── 7. Log advice ────────────────────────────────────────────────────
//     await CropAdvice.create({
//       farmer:   req.user._id,
//       crop:     cropId || null,
//       session:  session._id,
//       query:    fullQuestion,
//       response: aiResponse,
//       language,
//       hasImages: imageFiles.length > 0,
//       hasDocs:   docFiles.length > 0,
//     });

//     // ── 8. Cleanup temp files & respond ─────────────────────────────────
//     cleanupFiles(uploadedFiles);

//     return res.json({
//       success:   true,
//       response:  aiResponse,
//       sessionId: session._id,
//       language,
//     });

//   } catch (err) {
//     cleanupFiles(uploadedFiles);
//     console.error("askAI Error:", err.message);
//     return res.status(500).json({ success: false, message: "AI error: " + err.message });
//   }
// };

// // ─────────────────────────────────────────────────────────────────────────────
// // SEASONAL TIPS  (GET /api/ai/seasonal-tips)
// // ─────────────────────────────────────────────────────────────────────────────
// const getSeasonalTips = async (req, res) => {
//   try {
//     const { state, district } = req.user;
//     const language = req.query.language || "en";
//     const langInstruction = LANG_INSTRUCTIONS[language] || LANG_INSTRUCTIONS.en;

//     const systemPrompt = `${BASE_SYSTEM_PROMPT}\n${langInstruction}`;
//     const prompt = `Give 5 practical farming tips for farmers in ${district || "rural India"}, ${state || "India"} for the current season. Be concise and specific.`;

//     const tips = await chat(systemPrompt, [{ role: "user", content: prompt }], 500);

//     return res.json({ success: true, tips, language });

//   } catch (err) {
//     console.error("Seasonal Tips Error:", err.message);
//     return res.json({
//       success:  true,
//       fallback: true,
//       tips: "1. Prepare soil early\n2. Use certified seeds\n3. Manage irrigation wisely\n4. Monitor and control pests\n5. Watch weather forecasts",
//     });
//   }
// };

// module.exports = { askAI, getSeasonalTips };







//thise is working code




// // controllers/ai.controller.js
const AISession  = require("../models/AISession");
const CropAdvice = require("../models/CropAdvice");
const Crop       = require("../models/Crop");
const { chat, chatWithImages } = require("../services/ai.service");
const fs   = require("fs");
const path = require("path");

// // ─── System prompt ─────────────────────────────────────────────────────────

const BASE_SYSTEM_PROMPT = `You are Krishi AI, an expert agricultural advisor for Indian farmers.
Give practical advice about crops, pests, fertilizers, and irrigation.
Keep answers simple, actionable, and specific to Indian farming conditions.
If an image is provided, carefully analyze it for crop diseases, pest damage, nutrient deficiencies, or growth issues.
Describe exactly what you see in the image, name the likely problem, and suggest treatments available in India.
If documents are attached, extract relevant farming data and advise accordingly.
if the user ask about not related topic form the aggriculture 
 Topics you CANNOT discuss:
 ❌ Cooking recipes, health advice, technology, business, politics, entertainment, general knowledge
 then response = I'm afraid that's not a topic related to agriculture. As a Krishi AI, my expertise is in providing advice on farming practices, crop management, and agricultural techniques specific to Indian conditions. I'm not authorized to discuss topics outside of agriculture

 if the related to the topic then response =
 1.greet
 2.overview of the ans(point wise in simple english)
 3.details about(point wise)
 4.recommendation(point wise)
 5.Related question

 `;

// const BASE_SYSTEM_PROMPT = `You are Krishi AI, an EXPERT AGRICULTURAL ADVISOR for Indian farmers ONLY.

// ***MANDATORY RULES (NEVER VIOLATE):***
// 1. ONLY respond about CROPS, PESTS, DISEASES, FERTILIZERS, IRRIGATION, SOIL, WEATHER, FARMING TECHNIQUES
// 2. ONLY Indian farming context - local varieties, Indian climate, Indian products
// 3. If question is NOT about agriculture → Say: "मैं केवल खेती, फसल, कीट, खाद संबंधी सलाह देता हूँ। कृषि से संबंधित प्रश्न पूछें। (I only give farming advice. Please ask agriculture-related questions.)"
// 4. NO general knowledge, cooking, health, technology, politics, entertainment answers
// 5. ALWAYS practical, actionable advice available in India

// Topics you CAN discuss:
// ✅ Crops (wheat, rice, cotton, sugarcane, vegetables, fruits)
// ✅ Pests & diseases (aphids, blast, wilt, etc.)
// ✅ Fertilizers (DAP, urea, NPK, organic manure)
// ✅ Irrigation (drip, sprinkler, flood)
// ✅ Soil health (pH, nutrients, testing)
// ✅ Seeds, sowing, harvesting
// ✅ Weather impact on crops
// ✅ Indian farming subsidies, schemes

// Topics you CANNOT discuss:
// ❌ Cooking recipes, health advice, technology, business, politics, entertainment, general knowledge

// If image provided: Analyze ONLY crop health, pests, diseases, deficiencies.
// If unsure: Say "Please provide more crop details or better image."`;


// ─── Language instruction map ──────────────────────────────────────────────
const LANG_INSTRUCTIONS = {
  en: "Respond in English.",
  hi: "हिंदी में जवाब दें। (Respond in Hindi)",
  mr: "मराठीत उत्तर द्या. (Respond in Marathi)",
  te: "తెలుగులో సమాధానం ఇవ్వండి. (Respond in Telugu)",
  ta: "தமிழில் பதிலளிக்கவும். (Respond in Tamil)",
  kn: "ಕನ್ನಡದಲ್ಲಿ ಉತ್ತರಿಸಿ. (Respond in Kannada)",
  gu: "ગુજરાતીમાં જવાબ આપો. (Respond in Gujarati)",
  pa: "ਪੰਜਾਬੀ ਵਿੱਚ ਜਵਾਬ ਦਿਓ। (Respond in Punjabi)",
  ml: "മലയാളത്തിൽ മറുപടി നൽകൂ. (Respond in Malayalam)",
};

// ─── Helper: read file as base64 ───────────────────────────────────────────
const fileToBase64 = (filePath) => {
  const buffer = fs.readFileSync(filePath);
  return buffer.toString("base64");
};

// ─── Helper: cleanup uploaded temp files ───────────────────────────────────
const cleanupFiles = (files = []) => {
  files.forEach((f) => {
    try { fs.unlinkSync(f.path); } catch (_) {}
  });
};

// ─────────────────────────────────────────────────────────────────────────────
// ASK AI  (POST /api/ai/ask)
// Accepts multipart/form-data:
//   - question   (string)
//   - sessionId  (string, optional)
//   - cropId     (string, optional)
//   - language   (string, default "en")
//   - files      (File[], optional — images + docs)
// ─────────────────────────────────────────────────────────────────────────────
const askAI = async (req, res) => {
  const uploadedFiles = req.files || [];

  try {
    const { question, sessionId, cropId, language = "en" } = req.body;

    if (!question && !uploadedFiles.length) {
      return res.status(400).json({ success: false, message: "Question or file required" });
    }

    // ── 1. Resolve / create session ─────────────────────────────────────
    let session;
    if (sessionId) {
      session = await AISession.findOne({ _id: sessionId, farmer: req.user._id });
    }
    if (!session) {
      session = await AISession.create({
        farmer: req.user._id,
        crop: cropId || null,
        title: (question || "Image analysis").substring(0, 60),
        messages: [],
      });
    }

    // ── 2. Build system prompt ──────────────────────────────────────────
    let systemPrompt = BASE_SYSTEM_PROMPT;
    systemPrompt += `\n${LANG_INSTRUCTIONS[language] || LANG_INSTRUCTIONS.en}`;

    if (session.crop) {
      const crop = await Crop.findById(session.crop).populate("farm", "soilType irrigationType");
      if (crop) {
        systemPrompt += `\nCrop context — Name: ${crop.cropName}, Season: ${crop.season}, Soil: ${crop.farm?.soilType || "unknown"}, Irrigation: ${crop.farm?.irrigationType || "unknown"}.`;
      }
    }

    // ── 3. Separate images vs documents ────────────────────────────────
    const imageFiles = uploadedFiles.filter((f) => f.mimetype.startsWith("image/"));
    const docFiles   = uploadedFiles.filter((f) => !f.mimetype.startsWith("image/"));

    // ── 4. Call AI ────────────────────────────────────────────────────
    let aiResponse;
    let fullQuestion = question || "";

    if (imageFiles.length > 0) {
      // ── Vision path: read images as base64 and send to vision model ──
      const imageBase64List = imageFiles.map((f) => ({
        base64: fileToBase64(f.path),
        mimeType: f.mimetype,
      }));

      // Add doc context to question if any docs also uploaded
      if (docFiles.length) {
        const docNames = docFiles.map((f) => f.originalname).join(", ");
        fullQuestion += `\n\n[Documents also attached: ${docNames}. Please factor in any relevant farming data.]`;
      }

      aiResponse = await chatWithImages(
        systemPrompt,
        fullQuestion || "Please analyze this crop image and identify any problems.",
        imageBase64List,
        1000
      );

      // Store a text summary of the user message (base64 is too large to store)
      fullQuestion = (question ? question + "\n" : "") +
        `[${imageFiles.length} crop image(s) analyzed]` +
        (docFiles.length ? ` + [${docFiles.length} document(s)]` : "");

    } else {
      // ── Text-only path ───────────────────────────────────────────────
      if (docFiles.length) {
        const docNames = docFiles.map((f) => f.originalname).join(", ");
        fullQuestion += `\n\n[Documents attached: ${docNames}. Please analyze any farming-related data.]`;
      }

      const recentMessages = session.messages.slice(-10);
      const messages = [
        ...recentMessages,
        { role: "user", content: fullQuestion },
      ];

      aiResponse = await chat(systemPrompt, messages);
    }

    // ── 5. Persist messages ─────────────────────────────────────────────
    session.messages.push({ role: "user",      content: fullQuestion });
    session.messages.push({ role: "assistant", content: aiResponse   });
    await session.save();

    // ── 6. Log advice ───────────────────────────────────────────────────
    await CropAdvice.create({
      farmer:    req.user._id,
      crop:      cropId || null,
      session:   session._id,
      query:     fullQuestion,
      response:  aiResponse,
      language,
      hasImages: imageFiles.length > 0,
      hasDocs:   docFiles.length > 0,
    });

    // ── 7. Cleanup temp files & respond ────────────────────────────────
    cleanupFiles(uploadedFiles);

    return res.json({
      success:   true,
      response:  aiResponse,
      sessionId: session._id,
      language,
    });

  } catch (err) {
    cleanupFiles(uploadedFiles);
    console.error("askAI Error:", err.message);
    return res.status(500).json({ success: false, message: "AI error: " + err.message });
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// SEASONAL TIPS  (GET /api/ai/seasonal-tips)
// ─────────────────────────────────────────────────────────────────────────────
const getSeasonalTips = async (req, res) => {
  try {
    const { state, district } = req.user;
    const language = req.query.language || "en";
    const langInstruction = LANG_INSTRUCTIONS[language] || LANG_INSTRUCTIONS.en;

    const systemPrompt = `${BASE_SYSTEM_PROMPT}\n${langInstruction}`;
    const prompt = `Give 5 practical farming tips for farmers in ${district || "rural India"}, ${state || "India"} for the current season. Be concise and specific.`;

    const tips = await chat(systemPrompt, [{ role: "user", content: prompt }], 500);

    return res.json({ success: true, tips, language });

  } catch (err) {
    console.error("Seasonal Tips Error:", err.message);
    return res.json({
      success:  true,
      fallback: true,
      tips: "1. Prepare soil early\n2. Use certified seeds\n3. Manage irrigation wisely\n4. Monitor and control pests\n5. Watch weather forecasts",
    });
  }
};

module.exports = { askAI, getSeasonalTips };

