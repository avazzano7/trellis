# Trellis

A desktop app for building a team of Claude agents and working with them. You talk with the Lead, who builds the team, briefs each agent and reports back.

## How Trellis saves your work

Everything is kept in one SQLite file on your own computer: `%LOCALAPPDATA%\Trellis\trellis.db`.

Each conversation is saved in two ways:

- **A photo:** how things are right now, such as the team and its models. There is one per conversation, and it is replaced whenever something changes.
- **A diary:** everything that happened, in order. Each line is one event. Lines are only ever added, never changed.

When you reopen a conversation, Trellis puts the team back on the canvas from the photo. Then it reads the diary from top to bottom to bring back the messages, each agent's work and anything left unfinished.

### Tables

```mermaid
erDiagram
    conversations ||--o{ events : "has many"
    conversations ||--|| photo : "photo column (JSON)"
    photo ||--o{ agent : "agents"
    saved_teams ||--o{ agent : "team column (JSON)"

    conversations {
        integer id PK
        text title
        json photo "how things are now"
        text created_at
        text updated_at
    }
    events {
        integer id PK
        integer conversation_id FK
        text event_type
        json data "what happened"
        text created_at
    }
    saved_teams {
        integer id PK
        text name UK
        json team "a list of agents"
        text created_at
    }
    photo {
        list agents
        text lead_model
        text lead_session_id "the Lead's memory"
        object agent_session_ids "each agent's memory"
        list known_team "the team as the Lead last saw it"
        list notes "to tell the Lead next"
        boolean is_unfinished "the last reply or run was cut off"
        boolean can_continue "some agents still have work to do"
    }
    agent {
        text id "stays the same when renamed"
        text name
        text kind "sets the icon and color"
        text model
        text job
        list tools "what it can use, such as web"
        list needs "names of the agents it uses work from"
        object place "only if its card was moved"
    }
```

Only `conversations`, `events` and `saved_teams` are real tables. `photo` and `agent` show what is inside the JSON columns.

### Kinds of event

| `event_type` | What happened | What `data` holds |
|---|---|---|
| `message` | Someone said something | `speaker`, `text`, and sometimes `kind` or `to` |
| `run_started` | The Lead put the team to work | `team`, as it was at that moment |
| `status` | An agent moved on | `id`, `status` |
| `brief` | An agent was given its work | `id`, `brief`, and `received`, the full text it got |
| `work` | An agent wrote something | `id`, `text` |
| `lookup` | An agent searched the web or read a page | `id`, `lookup` |
| `usage` | The Lead or an agent finished a turn | `name`, `kind`, `model`, and the tokens `read` and `written` |
| `question` | An agent asked you something | `speaker`, `kind`, `agentId`, `text` |
| `answer` | You answered | `agentId`, `answer`, and `told_agents`, the text the team got |

An agent's status is `waiting`, `working`, `asking`, `done`, `stopped` or `failed`.

### Example

You ask for a welcome email. A Writer drafts it, and an Editor who uses the Writer's work improves it.

**The photo**, once they have finished:

```json
{
  "agents": [
    {
      "id": "w1",
      "name": "Writer",
      "kind": "writer",
      "model": "sonnet",
      "job": "Writes the full piece.",
      "tools": [],
      "needs": []
    },
    {
      "id": "e1",
      "name": "Editor",
      "kind": "checker",
      "model": "haiku",
      "job": "Makes it clearer and warmer.",
      "tools": [],
      "needs": ["Writer"],
      "place": { "left": 40, "top": 392 }
    }
  ],
  "known_team": ["the same two agents, without id and place"],
  "notes": [],
  "is_unfinished": false,
  "can_continue": false,
  "lead_model": "opus",
  "lead_session_id": "5f0c…",
  "agent_session_ids": { "w1": "a81d…", "e1": "c27b…" }
}
```

`"needs": ["Writer"]` is the line on the canvas from the Writer to the Editor.

**The diary**, shortened to the important parts:

| `id` | `event_type` | `data` |
|---|---|---|
| 1 | `message` | You: "Write a welcome email for new volunteers." |
| 2 | `message` | Lead: "The team is starting." |
| 3 | `run_started` | Writer and Editor, with the line between them |
| 4 | `status` | Writer: waiting |
| 5 | `status` | Editor: waiting |
| 6 | `brief` | Writer: "Keep it short and friendly." |
| 7 | `status` | Writer: working |
| 8 | `work` | Writer: "Hi and welcome…" |
| 9 | `status` | Writer: done |
| 10 | `brief` | Editor: "Make it warmer." It also received the Writer's work |
| 11 | `status` | Editor: working |
| 12 | `status` | Editor: asking |
| 13 | `question` | Editor: "Should it be signed by one person or the whole team?" |
| 14 | `answer` | You: "The whole team." |
| 15 | `status` | Editor: working |
| 16 | `work` | Editor: "Hello and welcome…" |
| 17 | `status` | Editor: done |
| 18 | `message` | Lead: "Here's your email…" |

If you had closed Trellis after line 9, the Writer would still be done and the Editor would show as stopped. **Continue the team's work** would then run only the Editor.
