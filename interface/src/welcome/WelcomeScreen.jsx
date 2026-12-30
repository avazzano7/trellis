import { useEffect, useState } from "react";
import Logo from "../shared/Logo";
import ThinkingDots from "../shared/ThinkingDots";
import "./welcome.css";

const CLAUDE_CODE_PAGE = "https://code.claude.com/docs";

export default function WelcomeScreen({ status, onSignIn }) {
  const [isGone, setIsGone] = useState(false);

  // Leave once the fade out has finished.
  useEffect(() => {
    if (status !== "ready") return;
    const leaving = setTimeout(() => setIsGone(true), 800);
    return () => clearTimeout(leaving);
  }, [status]);

  if (isGone) return null;

  return (
    <section className={`welcome ${status}`}>
      <Logo
        key={status === "waiting" ? "waiting" : "growing"}
        size={210}
        className={status === "waiting" ? "waiting" : "growing"}
      />
      <div className="welcome-words" aria-live="polite">
        {status === "signed_out" && (
          <>
            <h1>Build a team of Claude agents</h1>
            <p>Trellis runs on your own Claude account.</p>
            <button className="send" onClick={onSignIn}>
              Sign in with your browser
            </button>
          </>
        )}
        {status === "waiting" && (
          <>
            <h1>Finish signing in</h1>
            <p>
              Your browser should be open now
              <ThinkingDots />
            </p>
            <button onClick={onSignIn}>Try again</button>
          </>
        )}
        {status === "missing" && (
          <>
            <h1>Trellis needs Claude Code</h1>
            <p>Install it, then open Trellis again.</p>
            <a href={CLAUDE_CODE_PAGE} target="_blank" rel="noreferrer">
              Get Claude Code
            </a>
          </>
        )}
      </div>
      {["signed_out", "waiting"].includes(status) && (
        <footer>You sign in with Anthropic. Trellis never sees your password.</footer>
      )}
    </section>
  );
}
