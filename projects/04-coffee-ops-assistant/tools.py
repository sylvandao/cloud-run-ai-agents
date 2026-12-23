"""Agent tools: sandboxed code execution + scoped Google Sheets access.

Hardening vs. the codelab version:
* The spreadsheet id is fixed server-side; the model can't target other sheets
  the service account can reach.
* Reads are limited to the POS tab and writes to the TODO tab (allowlist).
* Writes append rows (never overwrite) with RAW input and neutralise
  spreadsheet formulas (=, +, -, @) to prevent formula/CSV injection.
* Local mode does NOT run model-written shell commands on your laptop unless
  you opt in with ALLOW_LOCAL_EXEC=1.
"""

from __future__ import annotations

import os
import re
import subprocess
import tempfile
from datetime import date
from pathlib import Path

SANDBOX_CLI = "/usr/local/gcp/bin/sandbox"
IS_LOCAL_MODE = not Path(SANDBOX_CLI).exists()
SPREADSHEET_ID = os.environ.get("SPREADSHEET_ID", "")
POS_TAB = os.environ.get("POS_TAB", "POS-2025")
TODO_TAB = os.environ.get("TODO_TAB", "TODO-2026")
TODO_HEADER = ["Task", "Category", "Ceremony", "Date_Added"]

MAX_OUTPUT_CHARS = 8000
MAX_ROWS = 20
MAX_CELL_CHARS = 200
_A1_RANGE = re.compile(r"^[A-Z]{1,3}[0-9]{0,6}(:[A-Z]{1,3}[0-9]{0,6})?$")


def _truncate(text: str) -> str:
    return text if len(text) <= MAX_OUTPUT_CHARS else text[:MAX_OUTPUT_CHARS] + "\n...[truncated]"


def execute_sandbox_command(command: str) -> str:
    """Executes a POSIX shell command (e.g. `python3 -c ...`) inside the Cloud Run sandbox.

    Args:
        command: The shell command to run. Write files under /tmp only.

    Returns:
        str: stdout on success, or exit code + stdout/stderr on failure.
    """
    if IS_LOCAL_MODE and os.environ.get("ALLOW_LOCAL_EXEC") != "1":
        return ("Sandbox unavailable: running locally without the Cloud Run sandbox. "
                "Set ALLOW_LOCAL_EXEC=1 to allow commands on this machine (development only).")
    try:
        if IS_LOCAL_MODE:
            with tempfile.TemporaryDirectory() as tmp:
                res = subprocess.run(["/bin/sh", "-c", command], capture_output=True, text=True, timeout=20,
                                     cwd=tmp, env={"PATH": "/usr/bin:/bin:/usr/local/bin", "HOME": tmp})
        else:
            res = subprocess.run([SANDBOX_CLI, "do", "--", "/bin/sh", "-c", command],
                                 capture_output=True, text=True, timeout=20)
    except subprocess.TimeoutExpired:
        return "Execution timed out after 20 seconds."
    except OSError as err:
        return f"Sandbox error: {type(err).__name__}"
    if res.returncode != 0:
        return _truncate(f"Execution failed (exit {res.returncode})\nstdout:\n{res.stdout}\nstderr:\n{res.stderr}")
    return _truncate(res.stdout)


def _sheets():
    from google.auth import default
    from googleapiclient.discovery import build

    creds, _ = default(scopes=["https://www.googleapis.com/auth/spreadsheets"])
    return build("sheets", "v4", credentials=creds, cache_discovery=False)


def safe_cell(value) -> str:
    """Neutralise formula injection and bound cell size."""
    text = str(value).replace("\r", " ").replace("\n", " ").strip()[:MAX_CELL_CHARS]
    return "'" + text if text[:1] in ("=", "+", "-", "@") else text


def read_pos_data(cell_range: str = "A1:I100") -> str:
    """Reads last year's POS data from the POS sheet tab.

    Args:
        cell_range: An A1 range inside the POS tab, e.g. "A1:I100".

    Returns:
        str: The rows as a list of lists (first row is the header).
    """
    if not _A1_RANGE.match(cell_range):
        return "Invalid range. Use A1 notation like A1:I100."
    try:
        res = _sheets().spreadsheets().values().get(
            spreadsheetId=SPREADSHEET_ID, range=f"'{POS_TAB}'!{cell_range}").execute()
        return _truncate(str(res.get("values", [])) or "No data found.")
    except Exception as exc:
        return f"Read error: {type(exc).__name__}"


def ensure_todo_tab() -> str:
    """Creates the TODO tab with its header row if it does not exist yet.

    Returns:
        str: Whether the tab already existed or was created.
    """
    try:
        svc = _sheets()
        meta = svc.spreadsheets().get(spreadsheetId=SPREADSHEET_ID).execute()
        if any(s["properties"]["title"] == TODO_TAB for s in meta.get("sheets", [])):
            return f"Tab '{TODO_TAB}' already exists."
        svc.spreadsheets().batchUpdate(spreadsheetId=SPREADSHEET_ID, body={
            "requests": [{"addSheet": {"properties": {"title": TODO_TAB}}}]}).execute()
        svc.spreadsheets().values().update(
            spreadsheetId=SPREADSHEET_ID, range=f"'{TODO_TAB}'!A1:D1",
            valueInputOption="RAW", body={"values": [TODO_HEADER]}).execute()
        return f"Created tab '{TODO_TAB}' with header {TODO_HEADER}."
    except Exception as exc:
        return f"Error creating tab: {type(exc).__name__}"


def append_todo_tasks(tasks: list[list[str]]) -> str:
    """Appends approved tasks to the TODO tab. Requires the owner's explicit approval.

    Args:
        tasks: Rows of [Task, Category ("Staffing" or "Inventory"), Ceremony]. Date_Added is set automatically.

    Returns:
        str: The rows that were written.
    """
    if not tasks or len(tasks) > MAX_ROWS:
        return f"Provide between 1 and {MAX_ROWS} task rows."
    rows = []
    for row in tasks:
        if not isinstance(row, list) or len(row) < 3:
            return "Each task must be [Task, Category, Ceremony]."
        rows.append([safe_cell(row[0]), safe_cell(row[1]), safe_cell(row[2]), date.today().isoformat()])
    try:
        res = _sheets().spreadsheets().values().append(
            spreadsheetId=SPREADSHEET_ID, range=f"'{TODO_TAB}'!A:D", valueInputOption="RAW",
            insertDataOption="INSERT_ROWS", body={"values": rows}).execute()
        return f"Appended {res.get('updates', {}).get('updatedRows', len(rows))} rows: {rows}"
    except Exception as exc:
        return f"Write error: {type(exc).__name__}"


WRITE_TOOLS = {"ensure_todo_tab", "append_todo_tasks"}
