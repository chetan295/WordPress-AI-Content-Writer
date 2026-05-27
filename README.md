# WordPress AI Content Writer

Generate and publish SEO-optimized blog posts to WordPress using **Google Gemini API** and **Node.js**.

---

## Features

- **AI Content Generation** — Full blog posts with title, HTML content, meta description, tags, and excerpt
- **WordPress REST API** — Auto-posts directly to your WordPress site
- **SEO-Ready** — Supports Yoast SEO and Rank Math meta fields
- **Batch Mode** — Generate multiple articles from a topics list
- **Scheduler** — Auto-post on a cron schedule (e.g. daily at 9 AM)
- **Interactive CLI** — Guided menu for one-off posts and outlines

---

## Project Structure

```
wp-content-writer/
├── src/
│   ├── index.js            # Interactive CLI menu
│   ├── generate.js         # Generate & post a single article
│   ├── batch.js            # Batch generate from topics.json
│   ├── scheduler.js        # Cron-scheduled auto-poster
│   ├── geminiService.js    # Google Gemini API wrapper
│   └── wordpressService.js # WordPress REST API wrapper
├── config/
│   └── topics.json         # Topic queue for batch/scheduler
├── .env.example            # Environment variable template
└── package.json
```

---

## Quick Start

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment

```bash
cp .env.example .env
```

Edit `.env` with your credentials:

```env
GEMINI_API_KEY=your_gemini_api_key
WP_URL=https://your-site.com
WP_USERNAME=your_wp_username
WP_APP_PASSWORD=xxxx xxxx xxxx xxxx xxxx xxxx
WP_POST_STATUS=draft
```

### 3. Get your credentials

**Gemini API Key:**
1. Visit [https://aistudio.google.com/app/apikey](https://aistudio.google.com/app/apikey)
2. Create a new API key
3. Copy it into `GEMINI_API_KEY`

**WordPress Application Password:**
1. Go to **WordPress Admin → Users → Profile**
2. Scroll to **Application Passwords**
3. Enter a name (e.g. `Content Writer`) and click **Add New**
4. Copy the generated password into `WP_APP_PASSWORD`

---

## Usage

### Interactive CLI
```bash
npm start
```
Launches a menu to generate posts, view outlines, improve content, or verify your WP connection.

### Generate a single post
```bash
npm run generate          # Uses topic index 0
node src/generate.js 1    # Uses topic index 1
```

### Batch generate from topics.json
```bash
node src/batch.js
```
Edit `config/topics.json` to add your own topics.

### Auto-scheduler
```bash
npm run schedule
```
Posts automatically on the schedule defined in `CRON_SCHEDULE` (default: daily at 9 AM).

---

## Topic Format

Topics in `config/topics.json`:

```json
[
  {
    "topic": "10 Proven SEO Tips for 2025",
    "keywords": ["SEO tips", "search engine optimization"],
    "tone": "professional",
    "wordCount": 1000
  }
]
```

**Tone options:** `professional`, `conversational`, `friendly`, `motivational`, `practical`

---

## Environment Variables

| Variable | Description | Default |
|---|---|---|
| `GEMINI_API_KEY` | Google Gemini API key | required |
| `GEMINI_MODEL` | Gemini model to use | `gemini-1.5-pro` |
| `WP_URL` | WordPress site URL | required |
| `WP_USERNAME` | WordPress username | required |
| `WP_APP_PASSWORD` | WordPress application password | required |
| `WP_POST_STATUS` | Post status on creation | `draft` |
| `WP_DEFAULT_CATEGORY` | Default category ID | `1` |
| `CRON_SCHEDULE` | Cron expression for scheduler | `0 9 * * *` |

---

## WordPress REST API Setup

Make sure your WordPress site has:
- **REST API enabled** (default in WP 4.7+)
- **Application Passwords enabled** (default in WP 5.6+)
- **Permalink structure** set to anything other than "Plain"
  - Settings → Permalinks → Post name

---

## Troubleshooting

**401 Unauthorized**
- Double-check `WP_USERNAME` and `WP_APP_PASSWORD`
- Ensure the user has `edit_posts` capability
- Try regenerating the Application Password

**Gemini returns non-JSON**
- Try `GEMINI_MODEL=gemini-1.5-flash` for faster, more structured output
- Lower `GEMINI_TEMPERATURE` to `0.5`

**Posts not appearing**
- Check `WP_POST_STATUS` — use `publish` to make posts live immediately
- Verify the category ID exists in your WordPress admin
