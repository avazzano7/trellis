import { useState } from "react";

// A text box that sends with Enter and starts a new line with Shift + Enter.
export default function MessageBox({ label, disabled, onSend, children }) {
  const [draft, setDraft] = useState("");

  function handleSubmit(event) {
    event.preventDefault();
    if (!draft.trim() || disabled) return;
    onSend(draft);
    setDraft("");
  }

  function handleKeyDown(event) {
    if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) return;
    event.preventDefault();
    event.currentTarget.form.requestSubmit();
  }

  return (
    <form className="message-box" onSubmit={handleSubmit}>
      <textarea
        rows={1}
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        onKeyDown={handleKeyDown}
        placeholder={label}
        aria-label={label}
      />
      {children ?? (
        <button className="send" disabled={disabled}>
          Send
        </button>
      )}
    </form>
  );
}
