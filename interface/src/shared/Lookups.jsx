import WebIcon from "./WebIcon";
import "./lookups.css";

// The searches made and pages read for a reply.
export default function Lookups({ lookups }) {
  if (!lookups?.length) return null;

  return (
    <details className="lookups">
      <summary>
        <WebIcon />
        {describeLookup(lookups.at(-1))}
        {lookups.length > 1 && ` and ${lookups.length - 1} more`}
      </summary>
      <ul>
        {lookups.map((lookup, index) => (
          <li key={index}>
            {/^https?:\/\//.test(lookup.text) ? (
              <a href={lookup.text} target="_blank" rel="noreferrer">
                {lookup.text}
              </a>
            ) : (
              describeLookup(lookup)
            )}
          </li>
        ))}
      </ul>
    </details>
  );
}

export function describeLookup({ type, text }) {
  if (type === "search") return `Searched for “${text}”`;
  return `Read ${text.replace(/^https?:\/\/(www\.)?/, "").split("/")[0]}`;
}
