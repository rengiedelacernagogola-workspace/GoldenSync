// WHAT: Unit-weighted semester GWA from estimated subject numerical grades.
// HOW: sum(grade × units) / sum(units); pass when GWA ≤ 3.0.
// SCREEN: Dashboard This week strip — semester label + GWA (green/red).
// EDIT: Passing threshold and rounding; keep Philippine lower-is-better scale.
// RISK: Low.

/**
 * Semester GWA helpers for the dashboard This week strip.
 */

export type SemesterGwaSubjectInput = {
  units: number;
  /** Numerical grade (1.0–5.0); null when no scores / unusable. */
  numerical: number | null;
};

export type SemesterGwaSummary = {
  gwa: number | null;
  gwaLabel: string;
  subjectsWithGrades: number;
  subjectsTotal: number;
  /** true = pass (≤ 3.0), false = fail (> 3.0), null = no graded subjects. */
  passing: boolean | null;
};

/** Minimum passing GWA on the 1.0–5.0 scale (lower is better). */
export const SEMESTER_GWA_PASS_MAX = 3;

/** Round half-up to 2 decimals via decimal exponent shift (avoids 1.275 → 1.27). */
function roundGwa(n: number): number {
  const [intPart, fracPart = ""] = n.toString().split(".");
  const padded = (fracPart + "000").slice(0, 3);
  const hundredths = Number(padded.slice(0, 2));
  const thousandths = Number(padded.slice(2, 3));
  let rounded = hundredths + (thousandths >= 5 ? 1 : 0);
  let whole = Number(intPart);
  if (rounded >= 100) {
    whole += 1;
    rounded = 0;
  }
  return whole + rounded / 100;
}

/**
 * WHAT: Unit-weighted GWA across subjects with scores and positive units.
 * HOW: Exclude unscored / units ≤ 0; pass when gwa ≤ SEMESTER_GWA_PASS_MAX.
 */
export function computeSemesterGwa(
  subjects: SemesterGwaSubjectInput[],
): SemesterGwaSummary {
  const subjectsTotal = subjects.length;
  let weightSum = 0;
  let gradeWeightSum = 0;
  let subjectsWithGrades = 0;

  for (const s of subjects) {
    const units = Number(s.units);
    const numerical = s.numerical;
    if (!Number.isFinite(units) || units <= 0) continue;
    if (numerical == null || !Number.isFinite(numerical)) continue;
    weightSum += units;
    gradeWeightSum += numerical * units;
    subjectsWithGrades += 1;
  }

  if (weightSum <= 0 || subjectsWithGrades === 0) {
    return {
      gwa: null,
      gwaLabel: "—",
      subjectsWithGrades: 0,
      subjectsTotal,
      passing: null,
    };
  }

  const gwa = roundGwa(gradeWeightSum / weightSum);
  return {
    gwa,
    gwaLabel: gwa.toFixed(2),
    subjectsWithGrades,
    subjectsTotal,
    passing: gwa <= SEMESTER_GWA_PASS_MAX,
  };
}
