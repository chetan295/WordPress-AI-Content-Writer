// src/geminiService.js
// AI content generation using Groq API (Free)
// Get your free key at: https://console.groq.com

import axios from "axios";

const GROQ_API_URL = "https://api.groq.com/openai/v1/chat/completions";

const GROQ_MODELS = [
  "llama-3.3-70b-versatile",
  "llama-3.1-8b-instant",
  "gemma2-9b-it",
];

const delay = (ms) => new Promise((r) => setTimeout(r, ms));

export class GeminiService {
  constructor(apiKey) {
    if (!apiKey) throw new Error("GROQ_API_KEY is required. Get free key at https://console.groq.com");
    this.apiKey = apiKey;
  }

  async _generate(prompt) {
    let lastError;

    for (let m = 0; m < GROQ_MODELS.length; m++) {
      const model = GROQ_MODELS[m];

      for (let attempt = 1; attempt <= 3; attempt++) {
        try {
          const response = await axios.post(
            GROQ_API_URL,
            {
              model,
              messages: [{ role: "user", content: prompt }],
              max_tokens: 2048,
              temperature: 0.8,
            },
            {
              headers: {
                Authorization: `Bearer ${this.apiKey}`,
                "Content-Type": "application/json",
              },
            }
          );

          if (m > 0) console.warn(`\n  Using fallback model: ${model}`);
          return response.data.choices[0].message.content.trim();

        } catch (err) {
          lastError = err;
          const status = err.response?.status;
          const retryAfter = err.response?.headers?.["retry-after"];

          if (status === 429) {
            const waitSec = retryAfter ? parseInt(retryAfter) + 1 : 30;
            if (attempt < 3) {
              console.warn(`\n  Rate limited on ${model}. Waiting ${waitSec}s (attempt ${attempt}/3)...`);
              await delay(waitSec * 1000);
            } else {
              console.warn(`\n  Switching to next model...`);
              break;
            }
          } else {
            throw new Error(`Groq API error ${status}: ${err.response?.data?.error?.message || err.message}`);
          }
        }
      }
    }

    throw new Error(
      `All Groq models exhausted.\nWait 1 minute and try again, or get a new free key at https://console.groq.com/keys\n\nOriginal error: ${lastError?.message}`
    );
  }

  _cleanJSON(text) {
    return text.replace(/^```json\s*/i, "").replace(/^```\s*/i, "").replace(/```\s*$/i, "").trim();
  }

  async generatePost({ topic, keywords = [], tone = "professional", wordCount = 800 }) {
    const keywordList = keywords.length ? `Keywords to include: ${keywords.join(", ")}.` : "";

    const prompt = `
You are an expert SEO content writer. Write a comprehensive, engaging WordPress blog post.

Topic: ${topic}
Tone: ${tone}
Target word count: ~${wordCount} words
${keywordList}

Return ONLY valid JSON with this exact structure (no markdown fences, no explanation):
{
  "title": "Compelling SEO-optimized title",
  "metaDescription": "160-character meta description",
  "content": "Full HTML blog post content using <h2>, <h3>, <p>, <ul>, <strong> tags",
  "excerpt": "2-sentence teaser for the post",
  "tags": ["tag1", "tag2", "tag3"],
  "focusKeyword": "primary keyword phrase"
}
`.trim();

    const text = await this._generate(prompt);
    const clean = this._cleanJSON(text);
    try {
      return JSON.parse(clean);
    } catch {
      throw new Error(`AI returned non-JSON response:\n${text.slice(0, 300)}`);
    }
  }

  async generateOutline(topic) {
    const prompt = `
Create a detailed blog post outline for: "${topic}"

Return ONLY valid JSON (no markdown fences):
{
  "title": "SEO-friendly title",
  "sections": [
    { "heading": "Section heading", "points": ["bullet 1", "bullet 2"] }
  ]
}
`.trim();
    const text = await this._generate(prompt);
    return JSON.parse(this._cleanJSON(text));
  }

  async improveContent(content, instructions = "Make it more engaging and SEO-friendly") {
    const prompt = `
Improve the following blog content. Instructions: ${instructions}

Original content:
${content}

Return ONLY the improved HTML content. No JSON, no explanation.
`.trim();
    return this._generate(prompt);
  }
}
