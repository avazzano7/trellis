import os
import sqlite3
from contextlib import contextmanager
from pathlib import Path

DATA_FOLDER = Path(os.environ.get("LOCALAPPDATA", Path.home())) / "Trellis"
DATABASE_FILE = DATA_FOLDER / "trellis.db"


@contextmanager
def open_database():
    """Open the database, save what changed at the end, and close it again."""
    database = sqlite3.connect(DATABASE_FILE)
    database.row_factory = sqlite3.Row
    database.execute("PRAGMA foreign_keys = ON")
    try:
        with database:
            yield database
    finally:
        database.close()
