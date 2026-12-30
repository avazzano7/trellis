import { useEffect, useRef, useState } from "react";
import { getSignInStatus, signIn } from "../python_bridge";

// status: "checking", "signed_out", "waiting" (for the browser), "missing" or "ready"
export function useSignIn() {
  const [status, setStatus] = useState("checking");
  const latestTry = useRef(0);

  useEffect(() => {
    getSignInStatus().then(setStatus);
  }, []);

  // Trying again cancels the try before it, so only the newest one counts.
  async function startSignIn() {
    const thisTry = ++latestTry.current;
    setStatus("waiting");
    const result = await signIn();
    if (thisTry === latestTry.current) setStatus(result);
    return result === "ready";
  }

  return { status, startSignIn };
}
