import { useEffect, useEffectEvent, useState } from "react";

const SWIPES = ["up", "up", "down", "down", "left", "right", "left", "right"];
const KEYS = [...SWIPES.map((direction) => `arrow${direction}`), "b", "a"];

/** The end of the code, which a touch screen needs buttons for. */
export type KonamiButton = "b" | "a";

/** How far a finger must move, in pixels, for a swipe instead of a tap. */
const SWIPE_DISTANCE = 30;

/** Follow a code as it is entered, and return how much of it is in place. */
function createProgress(code: string[]): (input: string) => number {
  let inputs: string[] = [];
  return (input) => {
    inputs = [...inputs, input].slice(-code.length);
    // A wrong input can still be part of a new start, as in up, up, up, down.
    while (inputs.some((entered, i) => entered !== code[i])) {
      inputs = inputs.slice(1);
    }
    const progress = inputs.length;
    if (progress === code.length) {
      inputs = [];
    }
    return progress;
  };
}

function getSwipe(x: number, y: number): string | null {
  if (Math.max(Math.abs(x), Math.abs(y)) < SWIPE_DISTANCE) {
    return null;
  }
  if (Math.abs(x) > Math.abs(y)) {
    return x > 0 ? "right" : "left";
  }
  return y > 0 ? "down" : "up";
}

/**
 * Listen for the Konami code: up, up, down, down, left, right, left, right, B
 * and A on a keyboard. On a touch screen, swipes come first. After them, the
 * button to press next is returned, with a function that presses a button.
 */
export function useKonamiCode(
  onEnter: () => void
): [next: KonamiButton | null, press: (button: KonamiButton) => void] {
  const handleEnter = useEffectEvent(onEnter);
  const [next, setNext] = useState<KonamiButton | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    const addKey = createProgress(KEYS);
    const addSwipe = createProgress(SWIPES);
    let start: Touch | null = null;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.altKey || event.ctrlKey || event.metaKey || event.repeat) {
        return;
      }
      if (addKey(event.key.toLowerCase()) === KEYS.length) {
        handleEnter();
      }
    };
    const handleTouchStart = ({ touches }: TouchEvent) => {
      start = touches.length === 1 ? touches[0] : null;
    };
    const handleTouchCancel = () => {
      start = null;
    };
    const handleTouchEnd = ({ changedTouches: [end] }: TouchEvent) => {
      const swipe =
        start &&
        getSwipe(end.clientX - start.clientX, end.clientY - start.clientY);
      start = null;
      if (!swipe) {
        return;
      }
      const progress = addSwipe(swipe);
      // The swipes also scroll. Keep the ones down from reloading the page.
      root.style.overscrollBehavior =
        progress >= 2 && progress < SWIPES.length ? "contain" : "";
      // Another swipe takes the buttons away again.
      setNext(progress === SWIPES.length ? "b" : null);
    };

    // Passive, so that the page scrolls as smoothly as without the code.
    const options = { passive: true };
    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("touchstart", handleTouchStart, options);
    window.addEventListener("touchend", handleTouchEnd, options);
    window.addEventListener("touchcancel", handleTouchCancel, options);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("touchstart", handleTouchStart);
      window.removeEventListener("touchend", handleTouchEnd);
      window.removeEventListener("touchcancel", handleTouchCancel);
      root.style.overscrollBehavior = "";
    };
  }, []);

  function press(button: KonamiButton) {
    if (button !== next) {
      return;
    }
    if (button === "b") {
      setNext("a");
    } else {
      setNext(null);
      onEnter();
    }
  }

  return [next, press];
}
