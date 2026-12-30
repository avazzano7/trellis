import { useEffect, useState } from "react";
import { getRecentUsage } from "../python_bridge";
import { addUp, countTokens, groupByAgent, showReadAndWritten, showTokens } from "./usage_totals";
import "./usage_panel.css";

const LIMIT_NAMES = {
  five_hour: "5-hour limit",
  seven_day: "Weekly limit",
  seven_day_opus: "Weekly Opus limit",
  seven_day_sonnet: "Weekly Sonnet limit",
  overage: "Extra usage",
};

const LIMIT_STATUSES = {
  allowed: "Within the limit",
  allowed_warning: "Close to the limit",
  rejected: "Limit reached",
};

// The token count in the corner. Clicking it opens the details above it.
export default function UsagePanel({ usage, planLimits }) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const closeOnEscape = (event) => event.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [open]);

  return (
    <div className="usage">
      {open && (
        <>
          <div className="usage-click-away" onClick={() => setOpen(false)} />
          <UsageDetails usage={usage} planLimits={planLimits} />
        </>
      )}
      <button aria-expanded={open} onClick={() => setOpen(!open)}>
        {usage.length > 0 ? `${showTokens(addUp(usage))} tokens` : "Usage"}
      </button>
    </div>
  );
}

function UsageDetails({ usage, planLimits }) {
  const [recent, setRecent] = useState(null);
  const agents = groupByAgent(usage);
  const limits = Object.values(planLimits);

  useEffect(() => {
    getRecentUsage().then(setRecent);
  }, [usage]);

  return (
    <section className="usage-details" aria-label="Usage">
      <h3>This conversation</h3>
      <Total used={addUp(usage)} />
      {agents.map((agent) => (
        <div
          key={agent.name}
          title={showReadAndWritten(agent)}
          className="agent-usage"
          data-kind={agent.kind}
        >
          <strong>{agent.name}</strong>
          <small>{agent.model}</small>
          <span>{showTokens(agent)}</span>
          <div className="share">
            <div style={{ width: `${(countTokens(agent) / countTokens(agents[0])) * 100}%` }} />
          </div>
        </div>
      ))}

      <h3>All conversations, last 7 days</h3>
      {recent && <Total used={recent} />}

      {limits.length > 0 && <h3>Your Claude plan</h3>}
      {limits.map((limit) => (
        <p key={limit.type} className="plan-limit">
          <strong>{LIMIT_NAMES[limit.type] ?? "Plan limit"}</strong>
          <span>
            {limit.used == null
              ? LIMIT_STATUSES[limit.status]
              : `${Math.round(limit.used * 100)}% used`}
          </span>
          {limit.resetsAt && <small>Resets {showTime(limit.resetsAt)}</small>}
        </p>
      ))}

      <p className="usage-note">
        Claude reads the whole conversation again for every reply, so “read” grows fastest.
      </p>
    </section>
  );
}

function Total({ used }) {
  return (
    <p className="total">
      <strong>{showTokens(used)} tokens</strong>
      <small>{showReadAndWritten(used)}</small>
    </p>
  );
}

function showTime(seconds) {
  return new Date(seconds * 1000).toLocaleString([], {
    weekday: "short",
    hour: "numeric",
    minute: "2-digit",
  });
}
