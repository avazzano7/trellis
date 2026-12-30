import { useState } from "react";
import AgentIcon from "../shared/AgentIcon";
import FormattedText from "../shared/FormattedText";

export default function Question({ message, onAnswer }) {
  const [draft, setDraft] = useState("");
  const isOpen = message.answer === undefined && !message.isClosed;

  function handleSubmit(event) {
    event.preventDefault();
    if (draft.trim()) onAnswer(draft);
  }

  function handleKeyDown(event) {
    if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) return;
    event.preventDefault();
    event.currentTarget.form.requestSubmit();
  }

  return (
    <div className="message">
      <div className="speaker">
        <AgentIcon kind={message.kind} />
        {message.speaker} asks
      </div>
      <FormattedText text={message.text} />
      {isOpen && (
        <form className="answer" onSubmit={handleSubmit}>
          <textarea
            rows={2}
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Type your answer"
            aria-label={`Answer ${message.speaker}`}
          />
          <button className="send">Answer</button>
          <button type="button" onClick={() => onAnswer("")}>
            Use your best judgment
          </button>
        </form>
      )}
      {message.answer !== undefined && (
        <div className="from-you">{message.answer || "Use your best judgment."}</div>
      )}
      {message.isClosed && <p className="not-answered">Not answered</p>}
    </div>
  );
}
