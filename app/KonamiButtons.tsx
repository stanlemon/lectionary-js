import type { KonamiButton } from "./useKonamiCode";

const BUTTONS: KonamiButton[] = ["b", "a"];

/** The B and A that end the Konami code, for a screen without a keyboard. */
export function KonamiButtons({
  next,
  onPress,
}: {
  next: KonamiButton;
  onPress: (button: KonamiButton) => void;
}) {
  return (
    <fieldset aria-label="Finish the code" className="konami-buttons">
      {BUTTONS.map((button) => (
        <button
          aria-pressed={button === "b" && next === "a"}
          key={button}
          onClick={() => onPress(button)}
          type="button"
        >
          {button.toUpperCase()}
        </button>
      ))}
    </fieldset>
  );
}
