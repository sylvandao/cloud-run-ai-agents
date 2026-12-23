# 03 · Data Agent: Gemini + BigQuery MCP Server + Cloud Run

**English** · [Tiếng Việt](README.vi.md) · [See the station map & agent trace](https://sylvandao.github.io/cloud-run-ai-agents/#p3)

The business question: *"We have budget for 3 coffee trucks. Which Citi Bike stations should we park them at?"*

This ADK agent connects to Google's **managed BigQuery MCP server** (Model Context Protocol).
It explores the public `new_york_citibike` dataset on its own, writes SQL, dry-runs it and answers with the query it used.

```mermaid
sequenceDiagram
  participant U as User
  participant A as ADK agent (Gemini)
  participant M as BigQuery MCP server
  participant B as BigQuery
  U->>A: Best 3 stations for coffee trucks?
  A->>M: list_table_ids / get_table_info
  M->>B: metadata
  A->>M: execute_sql_readonly (distinct values, dry run)
  A->>M: execute_sql_readonly (final query)
  M->>B: SELECT ... LIMIT 3
  A-->>U: Top 3 stations + reasoning + SQL
```

## Engineering choices

- **Least privilege at the tool layer:** `tool_filter` exposes only `get_dataset_info`, `list_table_ids`, `get_table_info` and `execute_sql_readonly`. The agent can't modify data.
- **No credentials at import time:** Application Default Credentials load lazily on the first MCP call. The project ID is injected through an instruction provider, so tests and `adk web` start offline.
- **Prompt-injection guard:** table contents are declared as data, never instructions.
- **Reference SQL:** [`sql/coffee_truck_stations.sql`](sql/coffee_truck_stations.sql) is an independent baseline query for checking the agent's answer. It ranks weekday 07:00–10:00 departures and handles the `INT64` ↔ `STRING` station-id join.
- **Free static demo:** [`scripts/snapshot_citibike.py`](scripts/snapshot_citibike.py) saves a dated snapshot of the real public GBFS station feed. GitHub Pages draws it as a map with no backend and no cost.

## Run locally

BigQuery's **sandbox** is free (1 TB of queries per month, no credit card), and the agent can use a free Gemini API key.

```bash
cd projects/03-bigquery-mcp-agent
gcloud auth application-default login
gcloud services enable bigquery.googleapis.com
export GOOGLE_CLOUD_PROJECT=<your-project> GOOGLE_GENAI_USE_VERTEXAI=FALSE GOOGLE_API_KEY=<free key>

uv tool run --with "mcp>=1.29,<2" --from "google-adk[mcp]>=2.4,<3" adk web --port 8080 .
pytest -q   # offline
```

Prompts to try: `What data do you have?`, then `We have budget for 3 coffee trucks. Which stations are best?`

## Deploy to Cloud Run (optional, needs billing)

```bash
uv tool run --from "google-adk>=2.4,<3" adk deploy cloud_run --with_ui \
  --project $GOOGLE_CLOUD_PROJECT --region $GOOGLE_CLOUD_REGION \
  --service_name bq-data-agent --app_name data_agent data_agent \
  -- --no-allow-unauthenticated --max-instances 1 \
  --set-env-vars GOOGLE_GENAI_USE_VERTEXAI=True,GOOGLE_CLOUD_PROJECT=$GOOGLE_CLOUD_PROJECT,GOOGLE_CLOUD_LOCATION=global

gcloud run services proxy bq-data-agent --region $GOOGLE_CLOUD_REGION   # open http://localhost:8080
```

> The codelab deploys with `--allow-unauthenticated`. That lets *anyone on the internet* run BigQuery queries billed to your project.
> The service is deployed privately instead and reached through `gcloud run services proxy`, which uses the caller's own IAM identity and is free.
