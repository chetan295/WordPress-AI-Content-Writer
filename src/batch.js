// src/batch.js
// Generate and post multiple articles in sequence

import "dotenv/config";
import chalk from "chalk";
import { GeminiService } from "./geminiService.js";
import { WordPressService } from "./wordpressService.js";
import slugify from "slugify";
import ora from "ora";

const gemini = new GeminiService(process.env.GROQ_API_KEY, process.env.GROQ_MODEL);
const wp = new WordPressService({
  url: process.env.WP_URL,
  username: process.env.WP_USERNAME,
  appPassword: process.env.WP_APP_PASSWORD,
});

// ── Load topics from topics.json ───────────────────────────────────────────
let topics = [];
try {
  const { default: data } = await import("../config/topics.json", { assert: { type: "json" } });
  topics = data;
} catch {
  console.error(chalk.red("Could not load config/topics.json. See topics.example.json."));
  process.exit(1);
}

// ── Delay between posts (be nice to APIs) ─────────────────────────────────
const delay = (ms) => new Promise((r) => setTimeout(r, ms));

// ── Process each topic ─────────────────────────────────────────────────────
console.log(chalk.blueBright(`\n🚀 Batch mode: ${topics.length} posts to generate\n`));

let success = 0;
let failed = 0;

for (let i = 0; i < topics.length; i++) {
  const topic = topics[i];
  const spinner = ora(`[${i + 1}/${topics.length}] Generating: "${topic.topic}"`).start();

  try {
    // Generate
    const postData = await gemini.generatePost(topic);

    // Post to WP
    const slug = slugify(postData.title, { lower: true, strict: true });
    const wpPost = await wp.createPost({
      title: postData.title,
      content: postData.content,
      excerpt: postData.excerpt,
      status: process.env.WP_POST_STATUS || "draft",
      categories: [parseInt(process.env.WP_DEFAULT_CATEGORY || "1")],
      tags: postData.tags,
      metaDescription: postData.metaDescription,
      slug,
    });

    spinner.succeed(
      chalk.green(`✔ [${i + 1}] "${postData.title}" — ID ${wpPost.id} (${wpPost.status})`)
    );
    success++;
  } catch (err) {
    spinner.fail(chalk.red(`✖ [${i + 1}] "${topic.topic}" — ${err.message}`));
    failed++;
  }

  // Wait between requests (avoid rate limits)
  if (i < topics.length - 1) {
    await delay(3000);
  }
}

console.log(chalk.blueBright(`\n📊 Batch complete: ${success} succeeded, ${failed} failed\n`));
