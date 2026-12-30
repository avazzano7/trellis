import { useEffect, useState } from "react";

export default function Timer({ progress }) {
  const [now, setNow] = useState(Date.now);
  const isRunning = progress?.status === "working";

  useEffect(() => {
    if (!isRunning) return;
    setNow(Date.now());
    const clock = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(clock);
  }, [isRunning]);

  if (isRunning) return showTime((now - progress.startedAt) / 1000);
  return progress?.seconds === undefined ? null : showTime(progress.seconds);
}

function showTime(seconds) {
  const whole = Math.max(0, Math.round(seconds));
  if (whole < 60) return `${whole}s`;
  return `${Math.floor(whole / 60)}m ${whole % 60}s`;
}
