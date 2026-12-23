import { Fragment, type ReactNode } from "react";

/** Mark each pointing bar, and keep it with the syllable that follows it. */
function renderPointing(text: string): ReactNode[] {
  return text.split(/(\|\s*\S*)/).map((part, i) =>
    part.startsWith("|") ? (
      // biome-ignore lint/suspicious/noArrayIndexKey: the text never reorders.
      <span className="pointing" key={i}>
        <span aria-hidden="true" className="pointing-bar">
          |
        </span>{" "}
        {part.slice(1).trim()}
      </span>
    ) : (
      part
    )
  );
}

/** The datasets mark up text with only <i>, <b>, <br /> and &nbsp;. */
function renderMarkup(line: string): ReactNode[] {
  let isItalic = false;
  return line.split(/(<\/?[bi]>)/).map((part, i) => {
    if (/^<\/?[bi]>$/.test(part)) {
      if (part.endsWith("i>")) {
        isItalic = part === "<i>";
      }
      return null;
    }
    const content = renderPointing(part);
    // biome-ignore lint/suspicious/noArrayIndexKey: the text never reorders.
    return isItalic ? <i key={i}>{content}</i> : content;
  });
}

/** Split a bold label, such as "Psalm:", from any text on the same line. */
function splitLabel(line: string): { label: string; rest: string } | null {
  const [, before, bold, after] = /^(.*?)<b>(.*?)<\/b>(.*)$/s.exec(line) ?? [];
  if (bold === undefined || getPlainText(before) !== "") {
    return null;
  }
  return { label: getPlainText(bold).replace(/:$/, ""), rest: after };
}

function getPlainText(markup: string): string {
  return markup.replace(/<\/?[bi]>|&nbsp;/g, "").trim();
}

function renderLine(line: string, key: number): ReactNode {
  if (getPlainText(line) === "") {
    return <div className="proper-gap" key={key} />;
  }
  const labeled = splitLabel(line);
  if (labeled) {
    return (
      <Fragment key={key}>
        <div className="proper-heading">{labeled.label}</div>
        {getPlainText(labeled.rest) !== "" && renderLine(labeled.rest, key)}
      </Fragment>
    );
  }
  const isSecondHalf = /^\s*&nbsp;/.test(line);
  return (
    <div
      className={
        isSecondHalf ? "proper-line proper-line-second" : "proper-line"
      }
      key={key}
    >
      {renderMarkup(line.replaceAll("&nbsp;", " ").trim())}
    </div>
  );
}

/** Render a collect as prose, or an introit, gradual or verse line by line. */
export function ProperText({ text }: { text: string }) {
  const lines = text
    .trim()
    .replace(/(?:<br\s*\/?>\s*)+$/, "")
    .split(/<br\s*\/?>/);
  return lines.length === 1 ? (
    <p>{renderMarkup(lines[0])}</p>
  ) : (
    lines.map(renderLine)
  );
}
