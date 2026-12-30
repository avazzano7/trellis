import { useEffect, useState } from "react";
import {
  answerQuestion,
  continueWork,
  listenToPython,
  sendMessage,
  talkToAgent,
} from "../python_bridge";

export function useConversation(startSignIn) {
  const [id, setId] = useState(null);
  const [title, setTitle] = useState("");
  const [messages, setMessages] = useState([]);
  const [working, setWorking] = useState(false);
  const [talkingAgentId, setTalkingAgentId] = useState(null);
  const [canContinue, setCanContinue] = useState(false);

  function startMessage(message) {
    setMessages((current) => [...current, { text: "", ...message }]);
  }

  function addToMessage(text) {
    setMessages((current) => {
      const last = current[current.length - 1];
      return [...current.slice(0, -1), { ...last, text: last.text + text }];
    });
  }

  function addLookup(lookup) {
    setMessages((current) => {
      const last = current[current.length - 1];
      return [...current.slice(0, -1), { ...last, lookups: [...(last.lookups ?? []), lookup] }];
    });
  }

  useEffect(() => {
    listenToPython({
      startMessage,
      addToMessage,
      addLookup,
      showCanContinue: setCanContinue,
      showSignedOut: () =>
        startMessage({
          speaker: "Trellis",
          text: "You've been signed out. Your conversation is still here.",
          needsSignIn: true,
        }),
      showQuestion: (question) => startMessage({ ...question, isQuestion: true }),
      showTitle: setTitle,
    });
  }, []);

  async function work(startWork) {
    setWorking(true);
    try {
      await startWork();
    } catch (error) {
      startMessage({ speaker: "Trellis", text: "Something went wrong: " + error });
    }
    setMessages(closeOpenQuestions);
    setWorking(false);
  }

  return {
    id,
    title,
    setTitle,
    load(saved) {
      setId(saved.id);
      setTitle(saved.title);
      setMessages(saved.messages);
      setCanContinue(saved.canContinue);
    },
    messages,
    working,
    canContinue,
    talkingAgentId,
    send(text) {
      startMessage({ speaker: "You", text });
      return work(() => sendMessage(text));
    },
    async sendToAgent(agent, text) {
      startMessage({ speaker: "You", to: agent.name, text });
      setTalkingAgentId(agent.id);
      await work(() => talkToAgent(agent.id, text));
      setTalkingAgentId(null);
    },
    continueWork: () => work(continueWork),
    async signInAgain() {
      const isSignedIn = await startSignIn();
      if (!isSignedIn) return;
      setMessages((current) => current.map((message) => ({ ...message, needsSignIn: false })));
      startMessage({
        speaker: "Trellis",
        text: "You're signed in again. Send your message again to carry on.",
      });
    },
    answer(question, text) {
      setMessages((current) =>
        current.map((message) => (message === question ? { ...message, answer: text } : message)),
      );
      answerQuestion(question.agentId, text);
    },
  };
}

// Nobody is waiting for an answer once the work has ended or been stopped.
function closeOpenQuestions(messages) {
  return messages.map((message) =>
    message.isQuestion && message.answer === undefined ? { ...message, isClosed: true } : message,
  );
}
