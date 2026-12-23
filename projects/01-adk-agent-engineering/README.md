# 01 · Engineering AI Agents with Google ADK

**English** · [Tiếng Việt](README.vi.md) · [Live walkthrough](https://sylvandao.github.io/portfolio/cloud-run-ai-agents/#p1)

The lab scenario: I'm an agent engineer at *Cymbal Travel* and need to repair three broken agent prototypes.
Each fix shows a core pattern in the Agent Development Kit (ADK).

| Agent | Problem | Fix | ADK pattern |
|---|---|---|---|
| `travel_scout` | Answered from stale model memory | Added the built-in `google_search` tool | Tool calling / grounding |
| `geo_validator` | Returned free-form sentences that broke the booking engine | Pydantic `output_schema` (`extra="forbid"`), no agent transfers | Structured output |
| `brochure_auditor` | Pipeline stopped after criticism | Registered `reviser_agent`, passed the critique through session state (`output_key` → `{critique}`) | Multi-agent `SequentialAgent` |

```mermaid
flowchart LR
  U[Brochure text] --> C[critic_agent<br/>google_search]
  C -- "state['critique']" --> R[reviser_agent]
  R --> O[Corrected copy + change list]
```

## Run it locally (free)

```bash
cd projects/01-adk-agent-engineering
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
cp .env.example travel_scout/.env   # add a free Gemini API key from aistudio.google.com/apikey
cp .env.example geo_validator/.env
cp .env.example brochure_auditor/.env

adk web                              # dev UI: pick an agent in the dropdown
adk run travel_scout                 # or chat in the terminal
python3 geo_validator/agent.py Japan # -> {"capital":"Tokyo"}
```

Try this in `brochure_auditor`: *"Double check this: You can take a direct train from Hawaii to Japan."*

## Tests (no API key needed)

```bash
pip install pytest pytest-asyncio && pytest -q
```

The tests swap in a scripted fake `BaseLlm`. They check three things:

- the structured-output contract rejects prose and extra keys;
- the agents are wired as the lab requires;
- the critic's verdict really reaches the reviser's instruction through session state.

## Notes

- The lab used Qwiklabs Agent Platform credentials (`GOOGLE_GENAI_USE_ENTERPRISE=true`). Locally, an AI Studio API key on the free tier is enough.
- In ADK 2.17, `SequentialAgent` is deprecated in favour of `Workflow`. I kept `SequentialAgent` to stay faithful to the lab.
