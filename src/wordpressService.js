// src/wordpressService.js
// Handles all WordPress REST API operations

import axios from "axios";

export class WordPressService {
  constructor({ url, username, appPassword }) {
    if (!url || !username || !appPassword) {
      throw new Error("WP_URL, WP_USERNAME, and WP_APP_PASSWORD are all required.");
    }

    this.baseURL = `${url.replace(/\/$/, "")}/wp-json/wp/v2`;
    this.auth = Buffer.from(`${username}:${appPassword}`).toString("base64");
    this.client = axios.create({
      baseURL: this.baseURL,
      headers: {
        Authorization: `Basic ${this.auth}`,
        "Content-Type": "application/json",
      },
    });
  }

  // ── Create a new post ──────────────────────────────────────────────────────
  async createPost({ title, content, excerpt, status, categories, tags, metaDescription, slug }) {
    const tagIds = await this.getOrCreateTags(tags || []);

    const payload = {
      title,
      content,
      excerpt,
      status: status || "draft",
      categories: categories || [1],
      tags: tagIds,
      slug,
      meta: {
        _yoast_wpseo_metadesc: metaDescription || "",   // Yoast SEO support
        rank_math_description: metaDescription || "",    // Rank Math support
      },
    };

    const response = await this.client.post("/posts", payload);
    return response.data;
  }

  // ── Update an existing post ────────────────────────────────────────────────
  async updatePost(postId, fields) {
    const response = await this.client.post(`/posts/${postId}`, fields);
    return response.data;
  }

  // ── Get all posts (optionally filter) ─────────────────────────────────────
  async getPosts({ page = 1, perPage = 10, status = "any" } = {}) {
    const response = await this.client.get("/posts", {
      params: { page, per_page: perPage, status },
    });
    return response.data;
  }

  // ── Get or create tag IDs ──────────────────────────────────────────────────
  async getOrCreateTags(tagNames) {
    const ids = [];
    for (const name of tagNames) {
      try {
        // Try to find existing tag
        const search = await this.client.get("/tags", { params: { search: name } });
        if (search.data.length > 0) {
          ids.push(search.data[0].id);
        } else {
          // Create new tag
          const created = await this.client.post("/tags", { name });
          ids.push(created.data.id);
        }
      } catch {
        // Skip tag on error
      }
    }
    return ids;
  }

  // ── Get categories ─────────────────────────────────────────────────────────
  async getCategories() {
    const response = await this.client.get("/categories", { params: { per_page: 100 } });
    return response.data;
  }

  // ── Verify connection ──────────────────────────────────────────────────────
  async verifyConnection() {
    const response = await this.client.get("/users/me");
    return response.data;
  }
}
