import { Fragment } from "react";

import { formatReference } from "./liturgicalDay";

/** A Bible reference that breaks between words, never inside a verse range. */
export function Reference({ text }: { text: string }) {
  return formatReference(text)
    .split(" ")
    .map((word, i) => (
      // biome-ignore lint/suspicious/noArrayIndexKey: the words never reorder.
      <Fragment key={i}>
        {i > 0 && " "}
        <span className="reference-word">{word}</span>
      </Fragment>
    ));
}
