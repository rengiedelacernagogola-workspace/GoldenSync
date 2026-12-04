// WHAT: One-off server PDF text parse (proto / Q-002) — not the production ingest pipeline.
// HOW: multipart field `file`; uses parseSyllabusPdf on server only.
// KEEP: Requires Clerk auth via withApi — never leave this route public.
// RISK: High — processes uploaded files; auth + rate limit required.

/**
 * POST /api/parse-syllabus — server PDF parse (Q-002).
 * Body: multipart form field `file` (application/pdf).
 * RULE: pdf-parse only here / lib/pdf — never in client components.
 */

import { NextResponse } from "next/server";

import { isPdfMagic } from "@/lib/domain/pdf-magic";
import { parseSyllabusPdf } from "@/lib/pdf/syllabus-parser";
import { unauthenticated, withApi } from "@/lib/http";

// WHAT: POST /api/parse-syllabus — returns preview text or error JSON (auth required).
export const POST = withApi(
  { auth: "required", rateLimit: "write" },
  async (ctx) => {
    if (!ctx.userId) throw unauthenticated();

    try {
      const form = await ctx.request.formData();
      const file = form.get("file");

      if (!(file instanceof File)) {
        return NextResponse.json(
          { ok: false, code: "invalid", message: "Missing file field." },
          { status: 400, headers: { "X-Request-Id": ctx.requestId } },
        );
      }

      if (file.type && file.type !== "application/pdf") {
        return NextResponse.json(
          { ok: false, code: "invalid", message: "PDF only." },
          { status: 400, headers: { "X-Request-Id": ctx.requestId } },
        );
      }

      const buffer = Buffer.from(await file.arrayBuffer());

      // WHAT: Checks the real file header, not just the browser-declared type.
      // HOW: A PDF must start with the bytes "%PDF-". RISK: Low — rejects renamed non-PDF files.
      if (!isPdfMagic(buffer)) {
        return NextResponse.json(
          { ok: false, code: "invalid", message: "File is not a valid PDF." },
          { status: 400, headers: { "X-Request-Id": ctx.requestId } },
        );
      }

      const result = await parseSyllabusPdf(buffer);

      if (!result.ok) {
        const status =
          result.code === "toolarge"
            ? 413
            : result.code === "encrypted"
              ? 422
              : 400;
        return NextResponse.json(result, {
          status,
          headers: { "X-Request-Id": ctx.requestId },
        });
      }

      return NextResponse.json(
        {
          ok: true,
          pages: result.pages,
          previewLines: result.previewLines,
          /* Truncate full text for response size; proto form uses preview */
          textPreview: result.text.slice(0, 4000),
        },
        { headers: { "X-Request-Id": ctx.requestId } },
      );
    } catch (err) {
      const message = err instanceof Error ? err.message : "Parse failed.";
      return NextResponse.json(
        { ok: false, code: "error", message },
        { status: 500, headers: { "X-Request-Id": ctx.requestId } },
      );
    }
  },
);
