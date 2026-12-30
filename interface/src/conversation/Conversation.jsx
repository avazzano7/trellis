import { useEffect, useState } from "react";
import { answerQuestion, listenToPython, sendMessage, stopWork } from "../python_bridge";
import AgentIcon from "../shared/AgentIcon";
import FormattedText from "../shared/FormattedText";
import ThinkingDots from "../shared/ThinkingDots";
import Question from "./Question";
import "./conversation.css";

export default function Conversation({ working, workingAgents, setWorking }) {
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState("");
  const [collapsed, setCollapsed] = useState(false);
  const [width, setWidth] = useState("33%");
  const [seenCount, setSeenCount] = useState(0);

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
    listenToPython({
      startMessage,
      addToMessage,
      showQuestion({ id, name, kind, question }) {
        setMessages((current) => [
          ...current,
          { speaker: name, kind, agentId: id, text: question, isQuestion: true },
        ]);
        setCollapsed(false);
      },
    });
  }, []);

  // Nobody is waiting for an answer once the work has ended or been stopped.
  function closeOpenQuestions() {
    setMessages((current) =>
      current.map((message) =>
        message.isQuestion && message.answer === undefined
          ? { ...message, isClosed: true }
          : message,
      ),
    );
  }

  function answer(question, text) {
    setMessages((current) =>
      current.map((message) => (message === question ? { ...message, answer: text } : message)),
    );
    answerQuestion(question.agentId, text);
  }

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
    closeOpenQuestions();
    setWorking(false);
  }

  function handleKeyDown(event) {
    if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) return;
    event.preventDefault();
    event.currentTarget.form.requestSubmit();
  }

  function handleResize(event) {
    if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
    setWidth(window.innerWidth - event.clientX);
  }

  function collapse() {
    setSeenCount(messages.length);
    setCollapsed(true);
  }

  // A message with no text yet only shows while its speaker is working on it.
  const visibleMessages = messages.filter(
    (message, index) => message.text || (working && index === messages.length - 1),
  );

  if (collapsed) {
    const hasUnread = messages.length > seenCount;
    return (
      <section className="conversation collapsed">
        <button className={hasUnread ? "unread" : ""} onClick={() => setCollapsed(false)}>
          Conversation{hasUnread && " · new"}
        </button>
      </section>
    );
  }

  return (
    <section className="conversation" style={{ width }}>
      <div
        className="resize-handle"
        title="Drag to resize"
        onPointerDown={(event) => event.currentTarget.setPointerCapture(event.pointerId)}
        onPointerMove={handleResize}
      />
      <header>
        <h2>Conversation</h2>
        <button onClick={collapse}>Hide</button>
      </header>
      <div className="messages">
        <div>
          {visibleMessages.map((message, index) =>
            message.isQuestion ? (
              <Question key={index} message={message} onAnswer={(text) => answer(message, text)} />
            ) : (
              <Message key={index} message={message} />
            ),
          )}
          {working &&
            workingAgents.map((agent) => (
              <div key={agent.id} className="activity" data-kind={agent.kind}>
                <AgentIcon kind={agent.kind} />
                {agent.name} is working
                <ThinkingDots />
              </div>
            ))}
        </div>
      </div>
      <form onSubmit={handleSubmit}>
        <textarea
          rows={1}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Message the Lead"
          aria-label="Message the Lead"
        />
        {working ? (
          <button key="stop" type="button" onClick={stopWork}>
            Stop
          </button>
        ) : (
          <button key="send" className="send">
            Send
          </button>
        )}
      </form>
    </section>
  );
}

function Message({ message }) {
  if (message.speaker === "You") {
    return <div className="message from-you">{message.text}</div>;
  }

  return (
    <div className="message">
      <div className="speaker">
        {message.speaker === "Lead" && <AgentIcon kind="lead" />}
        {message.speaker}
      </div>
      {message.text ? (
        <FormattedText text={message.text} />
      ) : (
        <span className="thinking" data-kind="lead">
          Thinking
          <ThinkingDots />
        </span>
      )}
    </div>
  );
}
