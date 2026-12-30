import { useEffect, useState } from "react";
import { stopWork } from "../python_bridge";
import AgentIcon from "../shared/AgentIcon";
import FormattedText from "../shared/FormattedText";
import Lookups from "../shared/Lookups";
import MessageBox from "../shared/MessageBox";
import ThinkingDots from "../shared/ThinkingDots";
import ConversationList from "./ConversationList";
import Question from "./Question";
import "./conversation.css";

export default function Conversation({ conversation, team, progress, onNew, onOpen }) {
  const { messages, working, canContinue } = conversation;
  const [collapsed, setCollapsed] = useState(false);
  const [listIsOpen, setListIsOpen] = useState(false);
  const [width, setWidth] = useState("33%");
  const [seenCount, setSeenCount] = useState(0);

  const statusOf = (agent) => progress[agent.id]?.status;
  const workingAgents = team.filter((agent) => statusOf(agent) === "working");
  const finishedCount = team.filter((agent) => statusOf(agent) === "done").length;

  const openQuestionCount = messages.filter(
    (message) => message.isQuestion && message.answer === undefined && !message.isClosed,
  ).length;

  useEffect(() => {
    if (openQuestionCount > 0) setCollapsed(false);
  }, [openQuestionCount]);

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
        <button
          className="title"
          title="Your conversations"
          disabled={working}
          aria-expanded={listIsOpen}
          onClick={() => setListIsOpen(!listIsOpen)}
        >
          <h2>{conversation.title || "Conversation"}</h2>
          <span aria-hidden="true">▾</span>
        </button>
        <button disabled={working} onClick={onNew}>
          New
        </button>
        <button onClick={collapse}>Hide</button>
        {listIsOpen && (
          <ConversationList
            currentId={conversation.id}
            onOpen={(id) => {
              setListIsOpen(false);
              onOpen(id);
            }}
            onRename={(id, title) => id === conversation.id && conversation.setTitle(title)}
            onDelete={(id) => id === conversation.id && onNew()}
            onClose={() => setListIsOpen(false)}
          />
        )}
      </header>
      <div className="messages">
        <div>
          {visibleMessages.map((message, index) =>
            message.isQuestion ? (
              <Question
                key={index}
                message={message}
                onAnswer={(text) => conversation.answer(message, text)}
              />
            ) : (
              <Message key={index} message={message} onSignIn={conversation.signInAgain} />
            ),
          )}
          {working && workingAgents.length > 0 && (
            <div className="activities">
              {workingAgents.map((agent) => (
                <div key={agent.id} className="activity" data-kind={agent.kind}>
                  <AgentIcon kind={agent.kind} />
                  {agent.name} is working
                  <ThinkingDots />
                </div>
              ))}
              {finishedCount} of {team.length} agents done
            </div>
          )}
          {!working && canContinue && (
            <button onClick={conversation.continueWork}>Continue the team's work</button>
          )}
        </div>
      </div>
      <MessageBox label="Message the Lead" disabled={working} onSend={conversation.send}>
        {working ? (
          <button key="stop" type="button" onClick={stopWork}>
            Stop
          </button>
        ) : (
          <button key="send" className="send">
            Send
          </button>
        )}
      </MessageBox>
    </section>
  );
}

function Message({ message, onSignIn }) {
  if (message.speaker === "You") {
    return (
      <div className="message from-you">
        {message.to && <small>To {message.to}</small>}
        {message.text}
      </div>
    );
  }

  return (
    <div className="message">
      <div className="speaker">
        {message.kind && <AgentIcon kind={message.kind} />}
        {message.speaker}
      </div>
      <Lookups lookups={message.lookups} />
      {message.text ? (
        <FormattedText text={message.text} />
      ) : (
        <span className="thinking" data-kind={message.kind}>
          Thinking
          <ThinkingDots />
        </span>
      )}
      {message.needsSignIn && (
        <button className="sign-in-again" onClick={onSignIn}>
          Sign in again
        </button>
      )}
    </div>
  );
}
