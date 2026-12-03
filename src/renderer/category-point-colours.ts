const CATEGORY_COLOUR_TOKENS = [
  "--accent",
  "--success",
  "--ink",
  "--accent-dark",
  "--success-dark",
  "--ink-light",
  "--colour-info-darker",
  "--colour-primary-darker",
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
