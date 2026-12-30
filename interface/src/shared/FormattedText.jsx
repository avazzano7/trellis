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

export default function FormattedText({ text }) {
  return (
    <div className="formatted-text">
      <Markdown remarkPlugins={[remarkGfm]} components={COMPONENTS} disallowedElements={["img"]}>
        {text}
      </Markdown>
    </div>
  );
}
