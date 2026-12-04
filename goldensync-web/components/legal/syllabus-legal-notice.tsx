/**
 * WHAT: Unofficial / outdated syllabus notice + report link for uploads and overview.
 * SCREEN: Add Subject upload, Overview, syllabus resync.
 * RISK: Low — disclosure UI.
 */

import {
  DPO_CONTACT_EMAIL,
  SYLLABUS_OUTDATED_NOTICE,
} from "@/lib/legal/constants";
import { cn } from "@/lib/utils";

export function SyllabusLegalNotice({
  className,
  courseCode,
}: {
  className?: string;
  courseCode?: string | null;
}) {
  const subject = encodeURIComponent(courseCode?.trim() || "unknown");
  const mailto = `mailto:${DPO_CONTACT_EMAIL}?subject=${encodeURIComponent(
    `Syllabus report — ${courseCode?.trim() || "GoldenSync"}`,
  )}&body=${encodeURIComponent(
    `I want to report a syllabus copy in GoldenSync.\n\nCourse code: ${courseCode?.trim() || "(unknown)"}\nReason:\n`,
  )}`;

  return (
    /* WHAT: Floating tinted glass disclaimer notice (auto-flattens to plain tint if nested inside a modal). RISK: Low */
    <aside
      data-slot="gs-syllabus-legal-notice"
      className={cn(
        "gs-glass rounded-[14px] px-3 py-2 text-[11px] leading-snug text-text-secondary sm:rounded-[18px] sm:px-4 sm:py-2.5 sm:text-caption",
        className,
      )}
    >
      <p>{SYLLABUS_OUTDATED_NOTICE}</p>
      <p className="mt-0.5">
        Report or request takedown:{" "}
        <a
          href={mailto}
          className="break-all underline underline-offset-2 hover:text-text-primary"
          data-course={subject}
        >
          {DPO_CONTACT_EMAIL}
        </a>
        .
      </p>
    </aside>
  );
}
