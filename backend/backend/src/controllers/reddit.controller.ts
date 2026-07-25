import { Request, Response } from "express";

interface RedditPost {
  id: string;
  title: string;
  author: string;
  subreddit: string;
  score: number;
  numComments: number;
  url: string;
  createdUtc: number;
}

// Reddit's public search JSON endpoint needs no auth for read-only access,
// but it does require a real User-Agent or it 403s/429s. Simple in-memory
// cache keeps repeat requests for the same destination fast and avoids
// hammering Reddit's rate limit (short TTL since this is just community
// discussion content, not anything that needs to be instant-fresh).
const CACHE_TTL_MS = 5 * 60 * 1000;
const cache = new Map<string, { data: RedditPost[]; expiresAt: number }>();

export async function getRedditDiscussions(req: Request, res: Response) {
  const query = String(req.query.q || "").trim();
  if (!query) {
    return res.status(400).json({ error: "Missing required query param: q" });
  }

  const cacheKey = query.toLowerCase();
  const cached = cache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return res.json(cached.data);
  }

  try {
    const searchUrl = `https://www.reddit.com/search.json?q=${encodeURIComponent(
      query + " travel"
    )}&sort=top&t=year&limit=6`;

    const redditRes = await fetch(searchUrl, {
      headers: {
        "User-Agent": "travel-chacha-app/1.0 (community discussions feature)",
      },
    });

    if (!redditRes.ok) {
      throw new Error(`Reddit responded with ${redditRes.status}`);
    }

    const json = await redditRes.json();
    const posts: RedditPost[] = (json?.data?.children || [])
      .map((child: any) => child.data)
      .filter((d: any) => d && d.title && !d.over_18)
      .map((d: any) => ({
        id: d.id,
        title: d.title,
        author: d.author,
        subreddit: d.subreddit_name_prefixed || `r/${d.subreddit}`,
        score: d.score || 0,
        numComments: d.num_comments || 0,
        url: `https://www.reddit.com${d.permalink}`,
        createdUtc: d.created_utc,
      }));

    cache.set(cacheKey, { data: posts, expiresAt: Date.now() + CACHE_TTL_MS });
    res.json(posts);
  } catch (err) {
    console.error("Reddit fetch error:", err);
    // Fail soft - the community board should still work fine without
    // Reddit content if Reddit is unreachable or rate-limiting us.
    res.json([]);
  }
}