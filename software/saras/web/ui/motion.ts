/**
 * Plays, on a node that is on screen, the animation its sheet gives one of its classes, and says when it is over:
 * at once where the sheet gives none, as it does for a reader who asked for less motion. The node answers nothing meanwhile.
 */
export async function played(node: Element | null | undefined, name: string): Promise<void> {
  if (!node?.isConnected) return;
  node.classList.add(name);
  node.toggleAttribute('inert', true);
  await Promise.allSettled(node.getAnimations().map((animation) => animation.finished));
}
