const { translate } = require("@vitalets/google-translate-api");

console.log("🌍 Google Translate initialized");

const cache = new Map();

/**
 * Translate text into a target language
 */
async function translateText(text, targetLang) {
  console.log("\n🔤 GOOGLE TRANSLATION START");
  console.log("📨 Original text:", text);
  console.log("🌍 Target language:", targetLang);

  if (!text || !targetLang || targetLang === "en") {
    console.log("⏭️ Skipping translation");
    return text;
  }

  const cacheKey = `${text}:${targetLang}`;

  if (cache.has(cacheKey)) {
    console.log("⚡ Cache hit");
    return cache.get(cacheKey);
  }

  try {
    console.log("🌐 Calling Google Translate...");

    const result = await translate(text, { to: targetLang });

    console.log("✅ Google response:", result.text);

    cache.set(cacheKey, result.text);
    console.log("💾 Saved to cache");

    console.log("🏁 GOOGLE TRANSLATION END\n");

    return result.text;
  } catch (err) {
    console.error("❌ Google translation error:", err.message);
    return null;
  }
}

module.exports = { translateText };
