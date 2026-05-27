// src/scheduler.js
// Automatically generate and post content on a cron schedule

import "dotenv/config";
import cron from "node-cron";
import chalk from "chalk";
import { GeminiService } from "./geminiService.js";
import { WordPressService } from "./wordpressService.js";
import slugify from "slugify";

const CRON_SCHEDULE = process.env.CRON_SCHEDULE || "0 9 * * *"; // Default: 9 AM daily

// ── Topic rotation (round-robin) ───────────────────────────────────────────
const TOPICS = [
  {
    topic: "Top Productivity Hacks for Remote Workers in 2025",
    keywords: ["remote work", "productivity", "work from home tips"],
    tone: "practical",
    wordCount: 900,
  },
  {
    topic: "How to Build a Personal Brand Online from Scratch",
    keywords: ["personal branding", "online presence", "social media strategy"],
    tone: "motivational",
    wordCount: 1000,
  },
  {
    topic: "E-commerce SEO: A Complete Guide for 2025",
    keywords: ["ecommerce SEO", "product page optimization", "online store traffic"],
    tone: "professional",
    wordCount: 1100,
  },
];

let topicIndex = 0;

async function runJob() {
  const topic = TOPICS[topicIndex % TOPICS.length];
  topicIndex++;

  console.log(chalk.yellow(`\n⏰ [${new Date().toISOString()}] Scheduler triggered`));
  console.log(chalk.cyan(`   Topic: ${topic.topic}\n`));

  try {
    const gemini = new GeminiService(process.env.GROQ_API_KEY, process.env.GROQ_MODEL);
    const wp = new WordPressService({
      url: process.env.WP_URL,
      username: process.env.WP_USERNAME,
      appPassword: process.env.WP_APP_PASSWORD,
    });

    const postData = await gemini.generatePost(topic);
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

    console.log(chalk.green(`✔ Scheduled post created: ID ${wpPost.id} — "${postData.title}"`));
    console.log(chalk.gray(`  URL: ${wpPost.link}\n`));
  } catch (err) {
    console.error(chalk.red(`✖ Scheduler job failed: ${err.message}\n`));
  }
}

// ── Start scheduler ────────────────────────────────────────────────────────
console.log(chalk.blueBright("\n🗓  WordPress Content Scheduler"));
console.log(chalk.gray(`   Schedule: ${CRON_SCHEDULE}`));
console.log(chalk.gray(`   Topics in rotation: ${TOPICS.length}`));
console.log(chalk.gray("   Press Ctrl+C to stop\n"));

if (!cron.validate(CRON_SCHEDULE)) {
  console.error(chalk.red(`Invalid CRON_SCHEDULE: "${CRON_SCHEDULE}"`));
  process.exit(1);
}

cron.schedule(CRON_SCHEDULE, runJob);
console.log(chalk.green("✔ Scheduler is running...\n"));
