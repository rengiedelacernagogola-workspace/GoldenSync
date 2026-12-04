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
        "gs-glass rounded-[24px] p-space-4 text-body-sm text-text-secondary sm:p-space-6",
        className,
      )}
    >
      <p>{SYLLABUS_OUTDATED_NOTICE}</p>
      <p className="mt-space-1">
        Report or request takedown:{" "}
        <a
          href={mailto}
          className="underline underline-offset-2 hover:text-text-secondary"
          data-course={subject}
        >
          {DPO_CONTACT_EMAIL}
        </a>
        .
      </p>
    </aside>
  );
}
