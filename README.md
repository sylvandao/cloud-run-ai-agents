# AI Agents on Google Cloud: 5 production-minded projects

**English** · [Tiếng Việt](README.vi.md) · **[▶ Live interactive showcase](https://sylvandao.github.io/portfolio/cloud-run-ai-agents/)**

[![CI](https://github.com/sylvandao/cloud-run-ai-agents/actions/workflows/ci.yml/badge.svg)](https://github.com/sylvandao/cloud-run-ai-agents/actions/workflows/ci.yml)
![Python](https://img.shields.io/badge/Python-3.12-3776AB?logo=python&logoColor=white)
![Google ADK](https://img.shields.io/badge/Google-ADK-4285F4?logo=google&logoColor=white)
![Gemini](https://img.shields.io/badge/Gemini-API-8E75B2?logo=googlegemini&logoColor=white)
![Cloud Run](https://img.shields.io/badge/Cloud%20Run-ready-4285F4?logo=googlecloud&logoColor=white)

I built these projects while working through Google's **Gen AI Academy (APAC)** codelabs on Cloud Run.
Each one goes beyond the tutorial in the same ways an engineering team would expect:

- **Security first.** Least-privilege tools and service accounts, human approval enforced in code, prompt-injection and XSS defences, no public endpoints that bill your project.
- **Deterministic tests.** 33 offline tests run in CI with **no API keys**. Scripted fake models drive the real ADK `Runner`.
- **Explainable.** Every project has an interactive demo on GitHub Pages (free hosting). The demos run in your browser on real data, and the browser logic is checked against the Python on every push.

[![Showcase preview](docs/assets/img/cards/showcase.jpg)](https://sylvandao.github.io/portfolio/cloud-run-ai-agents/)

## Projects

| # | Project | What it shows | What I added beyond the codelab |
|---|---|---|---|
| 01 | [**Engineering AI agents with ADK**](projects/01-adk-agent-engineering) | Tool calling (Google Search), Pydantic structured output, critic → reviser multi-agent pipeline | Strict `extra="forbid"` contract; fake-LLM tests prove state flows between agents |
| 02 | [**RAG AI barista**](projects/02-rag-barista) | Retrieval-augmented agent in Streamlit on Cloud Run; optional Firestore Vector Search | Allergen filtering moved **from prompt to code**; codelab checks turned into tests |
| 03 | [**BigQuery MCP data agent**](projects/03-bigquery-mcp-agent) | ADK agent using Google's managed BigQuery MCP server for text-to-SQL | Read-only tool allowlist, lazy credentials, private deployment, reference SQL, real station-map snapshot |
| 04 | [**Ops assistant with sandbox + Sheets**](projects/04-coffee-ops-assistant) | Agent writes and runs Python in a Cloud Run sandbox, proposes tasks, writes to Google Sheets | **Human-in-the-loop gate enforced in code**, formula-injection defence, scoped sheet access, sanitised UI |
| 05 | [**Secure Gemini journal**](projects/05-secure-gemini-journal) | AI Studio custom instructions → authenticated app with Firebase Auth, Firestore isolation, Secret Manager | BYOK multi-provider AI, Live Voice, hardened RBAC rules, 4 languages ([app repo](https://github.com/sylvandao/gemini-reflections-journal)) |

<table>
<tr>
<td width="50%"><a href="https://sylvandao.github.io/portfolio/cloud-run-ai-agents/#p2"><img src="docs/assets/img/cards/rag.jpg" alt="RAG retrieval demo"></a><br><sub><b>02</b> · Retrieval and allergen filtering, live in the browser</sub></td>
<td width="50%"><a href="https://sylvandao.github.io/portfolio/cloud-run-ai-agents/#p3"><img src="docs/assets/img/cards/bigquery-mcp.jpg" alt="BigQuery MCP agent plan and station map"></a><br><sub><b>03</b> · Agent tool plan, reference SQL, 2,521 real Citi Bike stations</sub></td>
</tr>
<tr>
<td><a href="https://sylvandao.github.io/portfolio/cloud-run-ai-agents/#p4"><img src="docs/assets/img/cards/ops-hitl.jpg" alt="POS dashboard and playbook findings"></a><br><sub><b>04</b> · POS analytics, playbook findings, approval gate</sub></td>
<td><a href="https://sylvandao.github.io/portfolio/cloud-run-ai-agents/#p5"><img src="docs/assets/img/cards/secure-journal.jpg" alt="Firestore rules simulator"></a><br><sub><b>05</b> · Firestore rules simulator and threat model</sub></td>
</tr>
</table>

## Architecture at a glance

```mermaid
flowchart TB
  subgraph Client
    UI[Streamlit / WebSocket / Next.js UI]
  end
  subgraph CloudRun[Cloud Run · least-privilege service account]
    AG[ADK LlmAgent<br/>Gemini]
    CB{{before_tool_callback<br/>policy gates}}
  end
  UI --> AG
  AG --> CB
  CB --> T1[google_search]
  CB --> T2[Retrieval tool<br/>menu.json / Firestore vectors]
  CB --> T3[BigQuery MCP server<br/>read-only tools]
  CB --> T4[Cloud Run sandbox<br/>python3]
  CB --> T5[Google Sheets<br/>append-only, approval required]
  SM[(Secret Manager)] -.-> CloudRun
```

## Run everything locally for free

```bash
git clone https://github.com/sylvandao/cloud-run-ai-agents && cd cloud-run-ai-agents
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements-dev.txt

make test        # all 33 Python tests + JS-vs-Python parity check, no keys needed
make site        # serve the showcase at http://localhost:8000
```

To talk to the real agents, get a **free** Gemini API key at [aistudio.google.com/apikey](https://aistudio.google.com/apikey) and follow each project's README.
Cloud Run deployment is optional; every README lists the exact `gcloud` commands and the cleanup steps.

## Repository layout

```
projects/
  01-adk-agent-engineering/   travel_scout · geo_validator · brochure_auditor
  02-rag-barista/             agent.py · retrieval.py · app.py (Streamlit) · seed.py (Firestore)
  03-bigquery-mcp-agent/      data_agent/ · sql/ · scripts/snapshot_citibike.py
  04-coffee-ops-assistant/    main.py (FastAPI + ADK) · tools.py · analysis.py · static/
  05-secure-gemini-journal/   custom-instructions.md · firestore.rules · write-up
docs/                         GitHub Pages site (vanilla HTML/CSS/JS, no build step)
tests/parity/                 proves the browser demos match the Python tools
```

## Credits

Based on Google Codelabs by Smitha Kolan, Balaji Subramaniam, Aron Eidelman and the Google Cloud DevRel team.
I extended the code, the tests, the security hardening and the showcase site.
Citi Bike station data © Lyft Bikes and Scooters, LLC, used under the [Citi Bike Data License Agreement](https://citibikenyc.com/data-sharing-policy).

**Tung (Sylvan) Dao** · [sylvandao.github.io](https://sylvandao.github.io/) · [LinkedIn](https://www.linkedin.com/in/sylvandao/)
