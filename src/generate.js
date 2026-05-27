// src/generate.js
// CLI tool: Generate and post content to WordPress using Gemini

import "dotenv/config";
import ora from "ora";
import chalk from "chalk";
import slugify from "slugify";
import { GeminiService } from "./geminiService.js";
import { WordPressService } from "./wordpressService.js";

// ── Config ─────────────────────────────────────────────────────────────────
const config = {
  gemini: {
    apiKey: process.env.GROQ_API_KEY,
    model: process.env.GROQ_MODEL || "gemini-2.0-flash",
  },
  wordpress: {
    url: process.env.WP_URL,
    username: process.env.WP_USERNAME,
    appPassword: process.env.WP_APP_PASSWORD,
  },
  post: {
    status: process.env.WP_POST_STATUS || "draft",
    categoryId: parseInt(process.env.WP_DEFAULT_CATEGORY || "1"),
  },
};

// ── Topics queue — edit or load from a JSON file ───────────────────────────
const TOPICS = [
  {
    topic: "10 Proven Strategies to Boost Your Website Traffic in 2025",
    keywords: ["website traffic", "SEO strategies", "organic traffic", "digital marketing"],
    tone: "professional",
    wordCount: 1000,
  },
  {
    topic: "How to Use AI Tools to Grow Your Small Business",
    keywords: ["AI for business", "small business growth", "automation tools"],
    tone: "conversational",
    wordCount: 900,
  },
  {
    topic: "Beginner's Guide to WordPress: Setup, Plugins & Best Practices",
    keywords: ["WordPress beginner", "WordPress setup", "best WordPress plugins"],
    tone: "friendly",
    wordCount: 1200,
  },
];

// ── Helpers ────────────────────────────────────────────────────────────────
function banner() {
  console.log(chalk.blueBright("\n╔══════════════════════════════════════╗"));
  console.log(chalk.blueBright("║   WP Content Writer · Gemini + Node  ║"));
  console.log(chalk.blueBright("╚══════════════════════════════════════╝\n"));
}

function logSuccess(label, value) {
  console.log(`  ${chalk.green("✔")} ${chalk.bold(label)}: ${chalk.cyan(value)}`);
}

function logError(label, err) {
  console.error(`  ${chalk.red("✖")} ${chalk.bold(label)}: ${err.message}`);
}

// ── Main Flow ──────────────────────────────────────────────────────────────
async function generateAndPost(topicConfig) {
  const gemini = new GeminiService(config.gemini.apiKey, config.gemini.model);
  const wp = new WordPressService(config.wordpress);

  const spinner = ora();

  console.log(chalk.yellow(`\n📝 Topic: ${topicConfig.topic}\n`));

  // Step 1 — Verify WordPress connection
  spinner.start("Verifying WordPress connection...");
  try {
    const user = await wp.verifyConnection();
    spinner.succeed(chalk.green(`Connected as: ${user.name} (${user.url})`));
  } catch (err) {
    spinner.fail("WordPress connection failed.");
    logError("WP Error", err);
    return null;
  }

  // Step 2 — Generate content with Gemini
  spinner.start(`Generating content with Gemini (${config.gemini.model})...`);
  let postData;
  try {
    postData = await gemini.generatePost(topicConfig);
    spinner.succeed("Content generated successfully.");
    logSuccess("Title", postData.title);
    logSuccess("Focus Keyword", postData.focusKeyword);
    logSuccess("Tags", postData.tags?.join(", ") || "none");
    logSuccess("Content length", `~${postData.content.split(" ").length} words`);
  } catch (err) {
    spinner.fail("Gemini content generation failed.");
    logError("Gemini Error", err);
    return null;
  }

  // Step 3 — Post to WordPress
  spinner.start(`Publishing to WordPress as "${config.post.status}"...`);
  let wpPost;
  try {
    const slug = slugify(postData.title, { lower: true, strict: true });
    wpPost = await wp.createPost({
      title: postData.title,
      content: postData.content,
      excerpt: postData.excerpt,
      status: config.post.status,
      categories: [config.post.categoryId],
      tags: postData.tags,
      metaDescription: postData.metaDescription,
      slug,
    });
    spinner.succeed(`Post created! ID: ${wpPost.id}`);
    logSuccess("Status", wpPost.status);
    logSuccess("URL", wpPost.link);
  } catch (err) {
    spinner.fail("WordPress post creation failed.");
    logError("WP Error", err);
    return null;
  }

  return wpPost;
}

// ── Run ────────────────────────────────────────────────────────────────────
async function main() {
  banner();

  // Pick topic from CLI arg or use first in queue
  const topicIndex = parseInt(process.argv[2] || "0");
  const topicConfig = TOPICS[topicIndex] || TOPICS[0];

  const result = await generateAndPost(topicConfig);

  if (result) {
    console.log(chalk.greenBright("\n✅ Done! Post successfully created on WordPress.\n"));
  } else {
    console.log(chalk.red("\n❌ Post creation failed. Check errors above.\n"));
    process.exit(1);
  }
}

main();
