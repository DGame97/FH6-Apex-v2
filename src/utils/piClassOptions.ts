import { FH6_CLASS_PI_CAPS, PIClass } from '../data/cars';

/**
 * Single source of truth for PI classes displayed by the Autoshow and footer.
 * Object insertion order follows the intended FH6 class progression.
 */
export const PI_CLASS_OPTIONS: readonly PIClass[] = Object.freeze(
  Object.keys(FH6_CLASS_PI_CAPS) as PIClass[]
);

/** Formats the footer's class-cap summary directly from the canonical PI caps. */
export function formatClassCapsLabel(): string {
  return PI_CLASS_OPTIONS.map((piClass) => `${piClass} ${FH6_CLASS_PI_CAPS[piClass]}`).join(' · ');
}
