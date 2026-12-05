// WHAT: Guess weekly topics from syllabus “teaching plan” text for plan import.
// HOW: Week number + topic line parsers; filters noise (labs, TLO lines).
// SCREEN: Ingest / plan setup when confirming syllabus weeks.
// EDIT: isPlanNoiseLine and week header regexes for new syllabus layouts.
// KEEP: Returns ExtractedPlanWeek[] only — persistence is in services.
// RISK: Low.

/**
 * Heuristic plan-week extraction from syllabus text — PURE.
 * Supports classic "Week N: topic", "Week A-B." ranges, CSU "N Week(s)" blocks,
 * and legacy GE "Lesson N" rows.
 */

import { limits } from "@/lib/config/limits";

export type ExtractedPlanWeek = {
  weekNumber: number;
  topic: string;
};

function cleanTopic(raw: string): string {
  return raw
    .replace(/\s{2,}/g, " ")
    .replace(/[|;:]+$/g, "")
    .replace(/^●\s*/, "")
    .trim();
}

function isSpecialPlanTopic(line: string): boolean {
  return (
    /^(MIDTERM|FINAL)\s*EXAM$/i.test(line) ||
    /^ACADEMIC\s*BREAK$/i.test(line) ||
    /^INTERVENTION(?:\s*WEEK)?$/i.test(line) ||
    /^Summative\s*Assessment\b/i.test(line)
  );
}

/** Assessment / activity lines that must not become week topics. */
function isPlanNoiseLine(line: string): boolean {
  return (
    /^TLO\d/i.test(line) ||
    /^[1-9]$/.test(line) ||
    /^[●•▪]/.test(line) ||
    /^\d+\.\s/.test(line) ||
    /^[a-z]/.test(line) ||
    /^Laboratory$/i.test(line) ||
    /^(Discussion|Output|Laboratory\s*(?:Worksheet|Activity)|Lab\s*(?:Worksheet|Activity)|Long\s*Quiz|Midterm|Final\s*Exam|Software\s*Project|Interactive|Learning\s*Material|Video\s*Lecture|Flipped|Topic\s*Discussion|Online|Problem-based|Collaborative|Guided|Materials\s*uploaded)/i.test(
      line,
    )
  );
}

/**
 * Range lines: "Week 1-4. Functions, Limits…" → expand to weeks 1..4 (same topic).
 */
export function extractWeekRangeLines(text: string): ExtractedPlanWeek[] {
  const found = new Map<number, string>();
  const re =
    /(?:^|\n)\s*(?:week|wk)\s*[#:]?\s*(\d{1,2})\s*[-–—]\s*(\d{1,2})\s*[.:]\s*([^\n]{2,200})/gi;
  let match: RegExpExecArray | null;
  while ((match = re.exec(text)) !== null) {
    const start = Number(match[1]);
    const end = Number(match[2]);
    if (
      !Number.isFinite(start) ||
      !Number.isFinite(end) ||
      start < limits.MIN_PLAN_WEEK ||
      end < start ||
      end > limits.MAX_PLAN_WEEKS
    ) {
      continue;
    }
    const topic = cleanTopic(match[3] ?? "");
    if (topic.length < 2) continue;
    for (let w = start; w <= end; w++) {
      if (!found.has(w)) found.set(w, topic.slice(0, 500));
      if (found.size >= limits.MAX_PLAN_WEEKS) break;
    }
  }
  return [...found.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([weekNumber, topic]) => ({ weekNumber, topic }));
}

/**
 * Classic: Week 1: Orientation · WEEK 02 - JSON · W3. APIs
 * Skips "Week 1-4." ranges (handled separately).
 */
function extractClassicWeekLines(text: string): ExtractedPlanWeek[] {
  const found = new Map<number, string>();
  const lineRe =
    /(?:^|\n)\s*(?:week|wk|w)\s*[#:]?\s*(\d{1,2})(?!\s*[-–—]\s*\d)(?:\s*(?:[:.\-–—|]|\s)+)([^\n]{2,200})/gi;

  let match: RegExpExecArray | null;
  while ((match = lineRe.exec(text)) !== null) {
    const weekNumber = Number(match[1]);
    if (
      !Number.isFinite(weekNumber) ||
      weekNumber < limits.MIN_PLAN_WEEK ||
      weekNumber > limits.MAX_PLAN_WEEKS
    ) {
      continue;
    }
    const topic = cleanTopic(match[2] ?? "");
    if (topic.length < 2) continue;
    if (!found.has(weekNumber)) {
      found.set(weekNumber, topic.slice(0, 500));
    }
  }

  return [...found.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([weekNumber, topic]) => ({ weekNumber, topic }));
}

/**
 * Legacy GE: "• Lesson 12 Exile in Dapitan" → weekNumber = lesson index.
 */
export function extractLessonPlanWeeks(text: string): ExtractedPlanWeek[] {
  const scheduleAt = text.search(/Course\s*Schedule/i);
  const scope =
    scheduleAt >= 0
      ? text.slice(
          scheduleAt,
          (() => {
            const end = text.search(
              /\n\s*PART\s*IV|\n\s*Course\s*Management|\n\s*References\b/i,
            );
            return end > scheduleAt ? end : undefined;
          })(),
        )
      : text;

  const found = new Map<number, string>();
  const re =
    /(?:^|\n)\s*[•●▪]?\s*Lesson\s+(\d{1,2})\s+([A-Za-z][^\n•●▪]{2,160})/gi;
  let match: RegExpExecArray | null;
  while ((match = re.exec(scope)) !== null) {
    const weekNumber = Number(match[1]);
    if (
      !Number.isFinite(weekNumber) ||
      weekNumber < limits.MIN_PLAN_WEEK ||
      weekNumber > limits.MAX_PLAN_WEEKS
    ) {
      continue;
    }
    let topic = cleanTopic(match[2] ?? "");
    /* Join wrapped title on the next line when cut mid-phrase ("… in the"). */
    const after = scope.slice((match.index ?? 0) + match[0].length);
    const nextLine = after.match(/^\s*\n\s*([A-Za-z][^\n•●▪]{2,80})/);
    if (
      nextLine?.[1] &&
      /\b(the|and|of|to|in|for|:)$/i.test(topic) &&
      !/^Online|^PDF|^Group|^Resources/i.test(nextLine[1])
    ) {
      topic = cleanTopic(`${topic} ${nextLine[1]}`);
    }
    topic = topic
      .replace(/\s+Resources:.*$/i, "")
      .replace(/\s+•\s*Online.*$/i, "")
      .trim();
    if (topic.length < 3) continue;
    if (!found.has(weekNumber)) {
      found.set(weekNumber, topic.slice(0, 500));
    }
  }
  return [...found.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([weekNumber, topic]) => ({ weekNumber, topic }));
}

/**
 * Pick a topic title from a CSU "N Week(s)" teaching-plan block.
 */
function topicFromCsuWeekBlock(block: string): string | null {
  const lines = block
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length === 0) return null;

  /* F-CID-009 / F-CID-010: "CO1 Review…", "CO# 4 Trees", "CO4 Non-Linear…". */
  for (const line of lines) {
    if (/^CO\s*#?\s*\d+\s+\S/i.test(line)) {
      const topic = cleanTopic(line.replace(/^CO\s*#?\s*\d+\s+/i, ""));
      if (topic.length >= 4) return topic.slice(0, 500);
    }
  }

  /* CSC 103: "1 Number Theory", "2 Probability", "3 Graph Theory…" */
  for (let i = 0; i < lines.length; i++) {
    const m = lines[i]!.match(/^([1-9])\s+([A-Za-z].{2,120})$/);
    if (!m?.[2]) continue;
    if (isPlanNoiseLine(m[2])) continue;
    if (/^(Week|Hours?)$/i.test(m[2])) continue;
    if (/^[●•▪]/.test(m[2]) || /^\d+\.\s/.test(m[2])) continue;
    let title = m[2];
    /* Wrapped title: "…Automata, and" + "Grammars" */
    const next = lines[i + 1];
    if (
      next &&
      /,\s*and$/i.test(title) &&
      /^[A-Z][A-Za-z'’ &\-]{2,40}$/.test(next) &&
      !isPlanNoiseLine(next)
    ) {
      title = `${title} ${next}`;
    }
    return cleanTopic(title).slice(0, 500);
  }

  /* Prefer titled topic after a lone CO digit (1–9) line. */
  for (let i = 0; i < lines.length - 1; i++) {
    if (/^[1-9]$/.test(lines[i]!)) {
      const next = cleanTopic(lines[i + 1]!);
      if (
        next.length >= 4 &&
        !/^[1-9]$/.test(next) &&
        !isPlanNoiseLine(next) &&
        !isSpecialPlanTopic(next)
      ) {
        return next.slice(0, 500);
      }
    }
  }

  /* TLO line as topic when no title line. */
  const tlo = lines.find((l) => /^TLO\d+\s*:/i.test(l));
  if (tlo) {
    const topic = cleanTopic(tlo.replace(/^TLO\d+\s*:\s*/i, ""));
    if (topic.length >= 8) return topic.slice(0, 500);
  }

  /* Orientation marker (often the TOPIC column when LOs are bullets). */
  for (const line of lines) {
    if (/^VM[,.]?\s*Quality\s*Policy/i.test(line)) {
      return "Orientation / Course Syllabus".slice(0, 500);
    }
    if (/oriented with the course/i.test(line)) {
      return cleanTopic(line).slice(0, 500);
    }
  }

  /*
   * Summative / break — only when the block is primarily that row.
   * Do not steal "Midterm Exam" from assessment columns of content weeks.
   */
  const hasCoTopic = lines.some(
    (l) =>
      /^CO\s*#?\s*\d+\s+\S/i.test(l) ||
      /^[1-9]\s+[A-Za-z]/.test(l) ||
      /^[●•▪]/.test(l) ||
      /^\d+\.\s/.test(l),
  );
  if (!hasCoTopic) {
    for (const line of lines) {
      if (isSpecialPlanTopic(line)) {
        return cleanTopic(line).slice(0, 500);
      }
    }
  }

  /* First substantial prose line (orientation week). */
  for (const line of lines) {
    if (isPlanNoiseLine(line)) continue;
    if (isSpecialPlanTopic(line)) continue;
    const topic = cleanTopic(line);
    if (topic.length >= 8) return topic.slice(0, 500);
  }

  return null;
}

/**
 * CSU PART III teaching plan: "N Week(s)" duration rows → sequential week numbers.
 * Expands 2/3-week blocks (and same-line summative rows) into multiple plan weeks.
 */
export function extractCsuOneWeekBlocks(text: string): ExtractedPlanWeek[] {
  const part3 = text.search(/PART\s*III/i);
  const part4 = text.search(/PART\s*IV/i);
  const section =
    part3 >= 0
      ? text.slice(part3, part4 > part3 ? part4 : undefined)
      : text;

  if (!/\d+\s*Weeks?/i.test(section)) return [];

  const all = [
    ...section.matchAll(/(?:^|\n)\s*(\d{1,2})\s*Weeks?\b[ \t]*([^\n]*)/gi),
  ];
  const ranges: Array<{ duration: number; sameLine: string; body: string }> =
    [];
  for (let i = 0; i < all.length; i++) {
    const cur = all[i]!;
    const duration = Number(cur[1]);
    if (!Number.isFinite(duration) || duration < 1 || duration > 8) continue;
    const matchStart = cur.index ?? 0;
    const afterMarker = matchStart + cur[0].length;
    const nextStart =
      i + 1 < all.length ? (all[i + 1]!.index ?? section.length) : section.length;
    ranges.push({
      duration,
      sameLine: cleanTopic(cur[2] ?? ""),
      body: section.slice(afterMarker, nextStart),
    });
  }

  const weeks: ExtractedPlanWeek[] = [];
  for (const range of ranges) {
    if (weeks.length >= limits.MAX_PLAN_WEEKS) break;
    let topic: string | null = null;
    /* Same-line specials (MIDTERM EXAM) win; LO lines like "1. Use arrays…"
       must defer to CO titles in the block body (F-CID-009 column jam). */
    if (isSpecialPlanTopic(range.sameLine)) {
      topic = range.sameLine.slice(0, 500);
    } else {
      topic = topicFromCsuWeekBlock(
        [range.sameLine, range.body].filter(Boolean).join("\n"),
      );
    }
    if (!topic) continue;
    const count = Math.min(range.duration, 30 - weeks.length);
    for (let i = 0; i < count; i++) {
      weeks.push({ weekNumber: weeks.length + 1, topic });
    }
  }
  return weeks;
}

/**
 * Pull plan weeks: ranges → classic → CSU N-Week → legacy Lesson rows.
 */
export function extractPlanWeeksFromText(text: string): ExtractedPlanWeek[] {
  if (!text.trim()) return [];

  const ranges = extractWeekRangeLines(text);
  if (ranges.length > 0) return ranges;

  const classic = extractClassicWeekLines(text);
  if (classic.length > 0) return classic;

  const csu = extractCsuOneWeekBlocks(text);
  if (csu.length > 0) return csu;

  return extractLessonPlanWeeks(text);
}
