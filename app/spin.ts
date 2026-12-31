/** How long a spin takes, in milliseconds. */
export const SPIN_DURATION = 6000;
/** How many times a spin goes all the way round before it slows to a week. */
export const SPIN_ROUNDS = 4;

/** Any week of the year but the selected one, by index. */
export function getRandomWeek(selected: number, weekCount: number): number {
  const steps = 1 + Math.floor(Math.random() * (weekCount - 1));
  return (selected + steps) % weekCount;
}

/** Draw what is left of a movement, from 1 to 0. Returns a way to stop it. */
export function animate(
  duration: number,
  draw: (remaining: number) => void,
  onEnd?: () => void
): () => void {
  let startedAt: number | null = null;
  let frame = 0;
  const step = (now: number) => {
    startedAt ??= now;
    const progress = Math.min(1, (now - startedAt) / duration);
    draw((1 - progress) ** 3);
    if (progress < 1) {
      frame = requestAnimationFrame(step);
    } else {
      onEnd?.();
    }
  };
  draw(1);
  frame = requestAnimationFrame(step);
  return () => cancelAnimationFrame(frame);
}
