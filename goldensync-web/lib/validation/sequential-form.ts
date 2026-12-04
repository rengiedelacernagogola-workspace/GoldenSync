// WHAT: Pure helper enforcing sequential required-field unlocking across forms.
// HOW: Walks ordered form steps; once a required step is invalid/empty, all later steps are disabled
//      with a neutral prerequisite reason ("Complete <label> first."). Optional steps never block.
// RISK: Low — pure client-side UX helper.

export interface SequentialStep {
  key: string;
  label: string;
  /** Defaults to true. Optional steps (required: false) unlock after prior required steps and never block later steps. */
  required?: boolean;
  /** True when the field has a valid value. */
  valid: boolean;
}

export interface SequentialLocks<K extends string = string> {
  disabled: Record<K, boolean>;
  reason: Record<K, string | undefined>;
}

export function getSequentialLocks<const T extends readonly SequentialStep[]>(
  steps: T,
): SequentialLocks<T[number]["key"]> {
  const disabled = {} as Record<T[number]["key"], boolean>;
  const reason = {} as Record<T[number]["key"], string | undefined>;
  let blockerLabel: string | null = null;

  for (const step of steps) {
    const k = step.key as T[number]["key"];
    if (blockerLabel) {
      disabled[k] = true;
      reason[k] = `Complete ${blockerLabel} first.`;
    } else {
      disabled[k] = false;
      reason[k] = undefined;
      if (step.required !== false && !step.valid) {
        blockerLabel = step.label;
      }
    }
  }

  return { disabled, reason };
}
