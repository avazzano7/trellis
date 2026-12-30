import { useState } from "react";
import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";
import "./formatted_text.css";

// Links open in the person's browser, so they never replace Trellis itself.
const COMPONENTS = {
  a: ({ href, children }) => (
    <a href={href} target="_blank" rel="noreferrer">
      {children}
    </a>
  ),
};

const ITEM = /<item title="([^"]*)">\n?([\s\S]*?)(?:<\/item>|$)/g;
// Hides a tag that is still being written.
const UNFINISHED_TAG = /<(i(t(e(m( [^<>]*)?)?)?)?)?$/;
const CODE_FILE =
  /\.(py|js|jsx|ts|tsx|sql|sh|ps1|json|ya?ml|toml|css|html?|csv|java|go|rs|cs|php|rb|r)$/i;

export default function FormattedText({ text }) {
  return <div className="formatted-text">{splitIntoParts(text).map(showPart)}</div>;
}

function showPart(part, index) {
  if (part.title !== undefined) return <ItemCard key={index} {...part} />;
  return <FormattedMarkdown key={index} text={part.text} />;
}

function splitIntoParts(text) {
  const parts = [];
  let end = 0;
  for (const match of text.matchAll(ITEM)) {
    parts.push({ text: text.slice(end, match.index) });
    parts.push({ title: match[1], content: withoutCodeFence(match[2]) });
    end = match.index + match[0].length;
  }
  parts.push({ text: text.slice(end).replace(UNFINISHED_TAG, "") });
  return parts.filter((part) => part.title !== undefined || part.text.trim());
}

function withoutCodeFence(content) {
  return content.trimEnd().replace(/^```\w*\n([\s\S]*?)\n?```$/, "$1");
}

function ItemCard({ title, content }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    await navigator.clipboard.writeText(content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <section className="item-card">
      <header>
        <strong>{title}</strong>
        <button type="button" onClick={copy}>
          {copied ? "Copied" : "Copy"}
        </button>
      </header>
      <div className="item-content">
        {CODE_FILE.test(title) ? (
          <pre>
            <code>{content}</code>
          </pre>
        ) : (
          <FormattedMarkdown text={content} />
        )}
      </div>
    </section>
  );
}

function FormattedMarkdown({ text }) {
  return (
    <Markdown remarkPlugins={[remarkGfm]} components={COMPONENTS} disallowedElements={["img"]}>
      {text}
    </Markdown>
  );
}
