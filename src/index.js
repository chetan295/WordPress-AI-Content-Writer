// src/index.js
// Entry point — interactive menu

import "dotenv/config";
import chalk from "chalk";
import { createInterface } from "readline";
import { GeminiService } from "./geminiService.js";
import { WordPressService } from "./wordpressService.js";
import slugify from "slugify";

const rl = createInterface({ input: process.stdin, output: process.stdout });
const ask = (q) => new Promise((res) => rl.question(q, res));

function banner() {
  console.log(chalk.blueBright(`
╔══════════════════════════════════════════════╗
║   WordPress AI Content Writer                ║
║   Powered by Google Gemini + Node.js         ║
╚══════════════════════════════════════════════╝
`));
}

function menu() {
  console.log(chalk.cyan("What would you like to do?\n"));
  console.log("  1. Generate & post a single article");
  console.log("  2. Generate an outline (preview only)");
  console.log("  3. Improve existing content");
  console.log("  4. Verify WordPress connection");
  console.log("  5. Exit\n");
}

async function singlePost() {
  const topic = await ask(chalk.yellow("Enter topic: "));
  const keywordsRaw = await ask(chalk.yellow("Keywords (comma-separated, or press Enter to skip): "));
  // const tone = await ask(chalk.yellow("Tone (professional/conversational/friendly) [professional]: ")) || "professional";
  // const wordCount = parseInt(await ask(chalk.yellow("Word count [900]: "))) || 900;
  const tone = "professional";
  const wordCount = 500;

  const keywords = keywordsRaw ? keywordsRaw.split(",").map((k) => k.trim()) : [];

  console.log(chalk.gray("\nGenerating content with Gemini...\n"));

  const gemini = new GeminiService(process.env.GROQ_API_KEY, process.env.GROQ_MODEL);
  const wp = new WordPressService({
    url: process.env.WP_URL,
    username: process.env.WP_USERNAME,
    appPassword: process.env.WP_APP_PASSWORD,
  });

  const postData = await gemini.generatePost({ topic, keywords, tone, wordCount });

  console.log(chalk.green(`\n✔ Generated: "${postData.title}"`));
  console.log(chalk.gray(`  Meta: ${postData.metaDescription}`));
  console.log(chalk.gray(`  Tags: ${postData.tags?.join(", ")}\n`));

  const confirm = await ask(chalk.yellow(`Post to WordPress as "${process.env.WP_POST_STATUS || "draft"}"? (y/N): `));
  if (confirm.toLowerCase() === "y") {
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
    console.log(chalk.greenBright(`\n✅ Post created! ID: ${wpPost.id} — ${wpPost.link}\n`));
  } else {
    console.log(chalk.gray("\nSkipped posting. Content was generated but not saved.\n"));
  }
}

async function outlineOnly() {
  const topic = await ask(chalk.yellow("Enter topic: "));
  const gemini = new GeminiService(process.env.GROQ_API_KEY, process.env.GROQ_MODEL);
  const outline = await gemini.generateOutline(topic);

  console.log(chalk.green(`\n📋 Outline: "${outline.title}"\n`));
  for (const section of outline.sections) {
    console.log(chalk.cyan(`  ▸ ${section.heading}`));
    for (const point of section.points) {
      console.log(chalk.gray(`      • ${point}`));
    }
  }
  console.log();
}

async function improveContent() {
  console.log(chalk.yellow("Paste your existing content (press Enter twice when done):"));
  let content = "";
  let lastLine = null;
  for await (const line of rl) {
    if (line === "" && lastLine === "") break;
    content += line + "\n";
    lastLine = line;
  }
  const instructions = await ask(chalk.yellow("Improvement instructions [Make it more engaging]: ")) || "Make it more engaging and SEO-friendly";
  const gemini = new GeminiService(process.env.GROQ_API_KEY, process.env.GROQ_MODEL);
  const improved = await gemini.improveContent(content, instructions);
  console.log(chalk.green("\n✔ Improved content:\n"));
  console.log(improved);
  console.log();
}

async function verifyWP() {
  const wp = new WordPressService({
    url: process.env.WP_URL,
    username: process.env.WP_USERNAME,
    appPassword: process.env.WP_APP_PASSWORD,
  });
  try {
    const user = await wp.verifyConnection();
    console.log(chalk.green(`\n✔ Connected to WordPress`));
    console.log(chalk.gray(`  Site: ${process.env.WP_URL}`));
    console.log(chalk.gray(`  User: ${user.name} (${user.roles?.join(", ")})\n`));
  } catch (err) {
    console.log(chalk.red(`\n✖ Connection failed: ${err.message}\n`));
  }
}

async function main() {
  banner();
  menu();

  // const choice = await ask(chalk.bold("Choice (1-5): "));
  const choice = "1";

  switch (choice.trim()) {
    case "1": await singlePost(); break;
    case "2": await outlineOnly(); break;
    case "3": await improveContent(); break;
    case "4": await verifyWP(); break;
    case "5": break;
    default: console.log(chalk.red("Invalid choice.\n"));
  }

  rl.close();
}

main().catch((err) => {
  console.error(chalk.red(`Fatal error: ${err.message}`));
  process.exit(1);
});
