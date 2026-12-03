const CATEGORY_COLOUR_TOKENS = [
  "--accent",
  "--ink",
  "--accent-dark",
  "--ink-light",
  "--colour-primary-darker",
  "--colour-secondary-darker",
  "--accent-light",
  "--colour-secondary-lighter",
] as const;

export function categoryPointColour(
  categoryIndex: number,
  root: HTMLElement = document.documentElement,
): string {
  const token = CATEGORY_COLOUR_TOKENS[categoryIndex % CATEGORY_COLOUR_TOKENS.length];
  if (!token) {
    return "#000";
  }

  const styles = getComputedStyle(root);
  return styles.getPropertyValue(token).trim() || "#000";
}
