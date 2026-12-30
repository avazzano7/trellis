import { useState } from "react";
import { sendMessage } from "../python_bridge";
import "./conversation.css";

export default function Conversation() {
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState("");
  const [working, setWorking] = useState(false);

  function addToLastMessage(text) {
    setMessages((current) => {
      const last = current[current.length - 1];
      return [...current.slice(0, -1), { ...last, text: last.text + text }];
    });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (!draft.trim() || working) return;

    setMessages((current) => [
      ...current,
      { speaker: "You", text: draft },
      { speaker: "Lead", text: "" },
    ]);
    setDraft("");
    setWorking(true);
    try {
      await sendMessage(draft, addToLastMessage);
    } catch (error) {
      addToLastMessage("Something went wrong: " + error);
    }
    setWorking(false);
  }

  return (
    <section className="conversation">
      <div className="messages">
        {messages.map((message, index) => (
          <div key={index} className="message">
            <strong>{message.speaker}</strong>
            <p>{message.text || "Thinking…"}</p>
          </div>
        ))}
      </div>
      <form onSubmit={handleSubmit}>
        <input
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          placeholder="Message the Lead"
        />
        <button disabled={working}>Send</button>
      </form>
    </section>
  );
}