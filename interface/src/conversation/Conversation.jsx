import { useEffect, useState } from "react";
import { listenToPython, sendMessage, stopWork } from "../python_bridge";
import "./conversation.css";

export default function Conversation() {
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState("");
  const [working, setWorking] = useState(false);

  function startMessage(speaker, text = "") {
    setMessages((current) => [...current, { speaker, text }]);
  }

  function addToMessage(text) {
    setMessages((current) => {
      const last = current[current.length - 1];
      return [...current.slice(0, -1), { ...last, text: last.text + text }];
    });
  }

  useEffect(() => {
    listenToPython({ startMessage, addToMessage });
  }, []);

  async function handleSubmit(event) {
    event.preventDefault();
    if (!draft.trim() || working) return;

    startMessage("You", draft);
    setDraft("");
    setWorking(true);
    try {
      await sendMessage(draft);
    } catch (error) {
      startMessage("Trellis", "Something went wrong: " + error);
    }
    setWorking(false);
  }

  // A message with no text yet only shows while its speaker is working on it.
  const visibleMessages = messages.filter(
    (message, index) => message.text || (working && index === messages.length - 1),
  );

  return (
    <section className="conversation">
      <div className="messages">
        <div>
          {visibleMessages.map((message, index) => (
            <div key={index} className="message">
              <strong>{message.speaker}</strong>
              <p>{message.text || "Thinking…"}</p>
            </div>
          ))}
        </div>
      </div>
      <form onSubmit={handleSubmit}>
        <input
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          placeholder="Message the Lead"
        />
        {working ? (
          <button key="stop" type="button" onClick={stopWork}>
            Stop
          </button>
        ) : (
          <button key="send">Send</button>
        )}
      </form>
    </section>
  );
}
