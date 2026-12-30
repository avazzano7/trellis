import { useEffect, useState } from "react";
import { deleteConversation, listConversations, renameConversation } from "../python_bridge";

export default function ConversationList({ currentId, onOpen, onRename, onDelete, onClose }) {
  const [conversations, setConversations] = useState([]);
  const [renamingId, setRenamingId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  useEffect(() => {
    listConversations().then(setConversations);
  }, []);

  async function handleRename(event, id) {
    event.preventDefault();
    const title = new FormData(event.currentTarget).get("title").trim();
    setRenamingId(null);
    if (!title) return;
    await renameConversation(id, title);
    onRename(id, title);
    setConversations(await listConversations());
  }

  async function handleDelete(id) {
    await deleteConversation(id);
    setConversations(await listConversations());
    onDelete(id);
  }

  return (
    <>
      <div className="click-away" onClick={onClose} />
      <div className="conversation-list">
        {conversations.length === 0 && <p>Your conversations will show up here.</p>}
        {conversations.map(({ id, title, updated_at }) =>
          renamingId === id ? (
            <form key={id} onSubmit={(event) => handleRename(event, id)}>
              <input
                name="title"
                defaultValue={title}
                maxLength={80}
                aria-label="Title"
                autoFocus
              />
              <button>Save</button>
            </form>
          ) : (
            <div key={id} className={id === currentId ? "row current" : "row"}>
              <button className="open" onClick={() => onOpen(id)}>
                <span>{title}</span>
                <small>{showDate(updated_at)}</small>
              </button>
              <button onClick={() => setRenamingId(id)}>Rename</button>
              {deletingId === id ? (
                <button className="delete" onClick={() => handleDelete(id)}>
                  Delete for good?
                </button>
              ) : (
                <button onClick={() => setDeletingId(id)}>Delete</button>
              )}
            </div>
          ),
        )}
      </div>
    </>
  );
}

function showDate(time) {
  return new Date(time).toLocaleString([], { dateStyle: "medium", timeStyle: "short" });
}
