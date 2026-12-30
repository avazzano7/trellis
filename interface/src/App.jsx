import { useState } from "react";
import { sendMessage } from "./python_bridge";

export default function App() {
  const [message, setMessage] = useState("");
  const [reply, setReply] = useState("");
  const [working, setWorking] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setReply("");
    setWorking(true);
    try {
      await sendMessage(message, (text) => setReply((current) => current + text));
    } catch (error) {
      setReply("Something went wrong: " + error);
    }
    setWorking(false);
  }

  return (
    <main style={{ padding: 40, fontFamily: "Segoe UI" }}>
      <h1>Trellis</h1>
      <form onSubmit={handleSubmit}>
        <input
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          placeholder="Message the Lead"
          style={{ width: 400, padding: 8 }}
        />
        <button disabled={working}>Send</button>
      </form>
      <p style={{ whiteSpace: "pre-wrap" }}>{reply}</p>
    </main>
  );
}