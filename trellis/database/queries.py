import json

from trellis.database.connection import open_database

NEW_TITLE = "New conversation"
NOW = "strftime('%Y-%m-%dT%H:%M:%fZ')"
HAS_CONTENT = """(
    EXISTS (SELECT 1 FROM events WHERE conversation_id = conversations.id)
    OR json_array_length(photo, '$.agents') > 0
)"""


def create_conversation(photo):
    with open_database() as database:
        return database.execute(
            "INSERT INTO conversations (title, photo) VALUES (?, ?)",
            (NEW_TITLE, json.dumps(photo)),
        ).lastrowid


def find_latest_conversation():
    with open_database() as database:
        row = database.execute(
            "SELECT id FROM conversations ORDER BY updated_at DESC, id DESC LIMIT 1"
        ).fetchone()
        return row and row["id"]


def find_empty_conversation():
    with open_database() as database:
        row = database.execute(
            f"SELECT id FROM conversations WHERE NOT {HAS_CONTENT} LIMIT 1"
        ).fetchone()
        return row and row["id"]


def list_conversations():
    with open_database() as database:
        rows = database.execute(
            f"SELECT id, title, updated_at FROM conversations WHERE {HAS_CONTENT} "
            "ORDER BY updated_at DESC"
        ).fetchall()
        return [dict(row) for row in rows]


def read_conversation(conversation_id):
    with open_database() as database:
        row = database.execute(
            "SELECT id, title, photo FROM conversations WHERE id = ?", (conversation_id,)
        ).fetchone()
        return {**dict(row), "photo": json.loads(row["photo"])}


def read_events(conversation_id):
    with open_database() as database:
        rows = database.execute(
            "SELECT event_type, data, created_at FROM events WHERE conversation_id = ? ORDER BY id",
            (conversation_id,),
        ).fetchall()
        return [{**dict(row), "data": json.loads(row["data"])} for row in rows]


def add_event(conversation_id, event_type, data):
    with open_database() as database:
        database.execute(
            "INSERT INTO events (conversation_id, event_type, data) VALUES (?, ?, ?)",
            (conversation_id, event_type, json.dumps(data)),
        )


def add_up_recent_usage(days):
    """What every conversation together has used in the last few days."""
    with open_database() as database:
        row = database.execute(
            "SELECT total(data ->> 'read') AS read, total(data ->> 'written') AS written "
            "FROM events "
            "WHERE event_type = 'usage' AND datetime(created_at) > datetime('now', ?)",
            (f"-{days} days",),
        ).fetchone()
        return dict(row)


def save_photo(conversation_id, photo):
    with open_database() as database:
        database.execute(
            f"UPDATE conversations SET photo = ?, updated_at = {NOW} WHERE id = ?",
            (json.dumps(photo), conversation_id),
        )


def rename_conversation(conversation_id, title):
    with open_database() as database:
        database.execute(
            "UPDATE conversations SET title = ? WHERE id = ?", (title, conversation_id)
        )


def delete_conversation(conversation_id):
    with open_database() as database:
        database.execute("DELETE FROM conversations WHERE id = ?", (conversation_id,))


def list_saved_teams():
    with open_database() as database:
        rows = database.execute("SELECT id, name, team FROM saved_teams ORDER BY name").fetchall()
        return [{**dict(row), "team": json.loads(row["team"])} for row in rows]


def save_team(name, team):
    with open_database() as database:
        database.execute(
            "INSERT INTO saved_teams (name, team) VALUES (?, ?) "
            "ON CONFLICT (name) DO UPDATE SET team = excluded.team",
            (name, json.dumps(team)),
        )


def delete_saved_team(saved_team_id):
    with open_database() as database:
        database.execute("DELETE FROM saved_teams WHERE id = ?", (saved_team_id,))
