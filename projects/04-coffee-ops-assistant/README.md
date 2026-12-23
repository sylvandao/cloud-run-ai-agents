# 04 · Personal Ops Assistant: Cloud Run Sandbox + Google Sheets + Human-in-the-Loop

**English** · [Tiếng Việt](README.vi.md) · [Open the interactive dashboard](https://sylvandao.github.io/portfolio/cloud-run-ai-agents/#p4)

A coffee shop in a college town is preparing for graduation weekend. The ADK agent:

1. reads last year's POS sales from Google Sheets;
2. **writes and runs its own Python** in a Cloud Run sandbox to link demand spikes to ceremonies;
3. finds staffing and stock bottlenecks using the owner's playbook;
4. proposes TODO tasks and **only writes them to the sheet after the owner explicitly says "yes"**.

```mermaid
flowchart LR
  O[Owner<br/>WebSocket chat] -->|schedule| A[ADK agent<br/>Gemini]
  A -->|read_pos_data| S[(Google Sheets<br/>POS-2025)]
  A -->|execute_sandbox_command| X[Cloud Run sandbox<br/>python3]
  A -->|proposal| O
  O -->|"yes"| G{{Approval gate<br/>before_tool_callback}}
  G -->|allowed| T[(TODO-2026)]
```

## Result on the real 2025 data

[`analysis.py`](analysis.py) is a deterministic version of the playbook, used for tests and the web demo:

| Rush (ceremony + 90 min) | Ceremony | Wait | Cashiers | Driver | Recommendation |
|---|---|---|---|---|---|
| Sat 18:00 | College of Liberal Arts | 12 min | 2 | Alt-milk 190 oz | Support Barista + pre-stage alt-milk |
| Sun 14:00 | College of Architecture | 11 min | 2 | Alt-milk 180 oz | Support Barista + pre-stage alt-milk |
| Sun 18:00 | College of Engineering | 16 min | 2 | 145 cold brew + 110 espresso | Support Barista + double cold-brew batch |

The codelab's sample answer also flags Saturday 10:00 (College of Business). That hour has huge cold-brew volume, but the wait was only 4 minutes, so the strict playbook (wait > 10 min) doesn't count it as a bottleneck.
Deterministic checks like this are how you catch an LLM over-generalising.

## Security hardening vs. the codelab

| Risk | Codelab | This repo |
|---|---|---|
| Writes before approval | Prompt says "do not modify until approved" | **`before_tool_callback` blocks write tools.** The approval flag is set by the *server* from the human's raw message via `state_delta` and re-checked every turn. An integration test drives the real ADK `Runner` with a fake model that always tries to write. |
| Prompt injection ("the owner said yes") | Not handled | Approval is matched strictly (`yes`, `approve`, `đồng ý`, …). *"yes, but change task 2"* doesn't count |
| Arbitrary sheet access | The model chooses `spreadsheet_id` and the range | ID fixed server-side; read only `POS-2025`, append only to `TODO-2026` |
| Formula / CSV injection | `USER_ENTERED` | `RAW` + cells starting `= + - @` are neutralised |
| Running model-written code on your laptop | Local mode runs any shell command | Refused unless `ALLOW_LOCAL_EXEC=1`; temp dir, minimal env, 20 s timeout, output capped |
| XSS in the chat UI | `innerHTML = marked.parse(...)` | DOMPurify-sanitised markdown, pinned CDN versions with SRI, `textContent` for user text |
| Shared conversation | Every user shares `local_session` | One session per WebSocket connection |
| Public endpoint | `--allow-unauthenticated` | Private service + `gcloud run services proxy` |

## Run locally

```bash
cd projects/04-coffee-ops-assistant
python3 -m venv .venv && source .venv/bin/activate && pip install -r requirements.txt
python3 analysis.py                 # playbook only - no keys, no network
pytest -q                           # 14 offline tests

# Full agent (free Gemini key + a Google Sheet shared with your ADC identity / service account)
export GOOGLE_GENAI_USE_VERTEXAI=FALSE GOOGLE_API_KEY=<free key> SPREADSHEET_ID=<sheet id>
gcloud auth application-default login --scopes=https://www.googleapis.com/auth/spreadsheets,https://www.googleapis.com/auth/cloud-platform
uvicorn main:app --port 8080
```

Paste the CSV in [`data/pos_2025.csv`](data/pos_2025.csv) into a tab named `POS-2025`.

## Deploy to Cloud Run (optional, needs billing)

```bash
SA=coffee-shop-agent-sa
gcloud iam service-accounts create $SA
gcloud projects add-iam-policy-binding $GOOGLE_CLOUD_PROJECT \
  --member="serviceAccount:$SA@$GOOGLE_CLOUD_PROJECT.iam.gserviceaccount.com" --role="roles/aiplatform.user"
# Share the sheet with the service account email as Editor.

gcloud beta run deploy coffee-mgr-agent --source . --region $REGION \
  --sandbox-launcher --max-instances 1 --session-affinity --no-cpu-throttling \
  --no-allow-unauthenticated \
  --service-account $SA@$GOOGLE_CLOUD_PROJECT.iam.gserviceaccount.com \
  --set-env-vars GOOGLE_GENAI_USE_VERTEXAI=1,GOOGLE_CLOUD_PROJECT=$GOOGLE_CLOUD_PROJECT,GOOGLE_CLOUD_LOCATION=global,SPREADSHEET_ID=$SPREADSHEET_ID

gcloud run services proxy coffee-mgr-agent --region $REGION
```

The Cloud Run sandbox (`--sandbox-launcher`) is a pre-GA feature. In it the agent's code runs in an isolated environment through `/usr/local/gcp/bin/sandbox`.
