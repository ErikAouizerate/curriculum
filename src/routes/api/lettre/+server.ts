import { createHash, timingSafeEqual } from "node:crypto";

import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";
import { json } from "@sveltejs/kit";
import {
  LETTER_TOKEN,
  UPSTASH_REDIS_REST_TOKEN,
  UPSTASH_REDIS_REST_URL,
} from "$app/env/private";

import { clientIp, ipKey } from "#lib/ask/client-ip.js";
import { letterFilename, parseLetter } from "#lib/letter/parse.js";
import { renderLetterPdf } from "#lib/letter/pdf.js";
import type { RequestHandler } from "./$types";

export const prerender = false;

// Long enough for a full page of text, small enough that a paste bomb costs nothing.
const MAX_BODY_BYTES = 32 * 1024;

let limiter: Ratelimit | undefined;

// Created on the first request, never at import: the build imports this module to analyse routes.
function getLimiter(): Ratelimit | undefined {
  if (limiter) return limiter;
  if (!UPSTASH_REDIS_REST_URL || !UPSTASH_REDIS_REST_TOKEN) return undefined;
  limiter = new Ratelimit({
    redis: new Redis({ url: UPSTASH_REDIS_REST_URL, token: UPSTASH_REDIS_REST_TOKEN }),
    prefix: "lettre:ip",
    limiter: Ratelimit.slidingWindow(20, "1 h"),
    timeout: 1000,
  });
  return limiter;
}

/** Fails open, as `/api/ask`: a degraded Redis must not take the letter down. */
async function withinQuota(limits: Ratelimit, key: string): Promise<boolean> {
  try {
    const { success } = await limits.limit(key);
    return success;
  } catch (cause) {
    console.error("[lettre] rate limiter degraded", cause);
    return true;
  }
}

/** Constant-time comparison: the token must not leak through response timings. */
function tokenMatches(header: string | null, expected: string): boolean {
  if (!header?.startsWith("Bearer ")) return false;
  const digest = (value: string): Buffer => createHash("sha256").update(value).digest();
  return timingSafeEqual(digest(header.slice("Bearer ".length)), digest(expected));
}

function deny(status: number, error: string): Response {
  return json({ error }, { status, headers: { "cache-control": "private, no-store" } });
}

export const POST: RequestHandler = async ({ request }) => {
  if (!LETTER_TOKEN) return deny(503, "unavailable");
  if (!tokenMatches(request.headers.get("authorization"), LETTER_TOKEN)) {
    return deny(401, "unauthorized");
  }

  const limits = getLimiter();
  if (limits && !(await withinQuota(limits, await ipKey(clientIp(request.headers))))) {
    return deny(429, "too-many");
  }

  const declared = Number(request.headers.get("content-length") ?? 0);
  if (declared > MAX_BODY_BYTES) return deny(413, "too-long");

  const body = (await request.json().catch(() => null)) as { text?: unknown } | null;
  const text = typeof body?.text === "string" ? body.text : "";
  const parsed = parseLetter(text);
  if (!parsed.ok) return deny(400, parsed.error);

  const pdf = await renderLetterPdf(parsed.letter, new Date());
  const filename = letterFilename(parsed.letter);
  return new Response(new Blob([pdf], { type: "application/pdf" }), {
    headers: {
      "content-length": String(pdf.byteLength),
      "content-disposition": `attachment; filename="${filename}"`,
      "cache-control": "no-store",
    },
  });
};
