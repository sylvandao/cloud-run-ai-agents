"""Offline tests using scripted fake models (no API key, no network)."""
import sys
from pathlib import Path
from typing import AsyncGenerator

import pytest
from pydantic import ValidationError

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from google.adk.agents import SequentialAgent  # noqa: E402
from google.adk.models import BaseLlm, LlmRequest, LlmResponse  # noqa: E402
from google.adk.runners import InMemoryRunner  # noqa: E402
from google.genai import types  # noqa: E402

from brochure_auditor import agent as auditor  # noqa: E402
from geo_validator import agent as geo  # noqa: E402
from travel_scout import agent as scout  # noqa: E402


class ScriptedLlm(BaseLlm):
    """Returns a fixed reply; records the system instruction it was given."""

    model: str = "scripted"
    reply: str = ""
    seen_instructions: list = []

    async def generate_content_async(self, llm_request: LlmRequest, stream: bool = False) -> AsyncGenerator[LlmResponse, None]:
        self.seen_instructions.append(str(llm_request.config.system_instruction))
        yield LlmResponse(content=types.Content(role="model", parts=[types.Part(text=self.reply)]))


async def run(agent, text):
    runner = InMemoryRunner(agent=agent, app_name="test")
    events = await runner.run_debug(text, quiet=True)
    return events, runner


# ---------- Task 2: Travel Scout ----------
def test_travel_scout_has_google_search():
    assert [t.name for t in scout.root_agent.tools] == ["google_search"]


# ---------- Task 4: structured output ----------
def test_geo_validator_contract():
    a = geo.root_agent
    assert a.output_schema is geo.CountryCapital
    assert a.disallow_transfer_to_parent and a.disallow_transfer_to_peers


def test_schema_rejects_prose_and_extra_keys():
    assert geo.CountryCapital.model_validate_json('{"capital": "Paris"}').capital == "Paris"
    for bad in ['The capital of France is Paris.', '{"capital": "Paris", "note": "x"}', '{"capital": ""}']:
        with pytest.raises(ValidationError):
            geo.CountryCapital.model_validate_json(bad)


@pytest.mark.asyncio
async def test_geo_validator_end_to_end_with_fake_model():
    agent = geo.root_agent.clone(update={"model": ScriptedLlm(reply='{"capital": "Hanoi"}')})
    events, _ = await run(agent, "Vietnam")
    text = "".join(p.text for e in events if e.content and e.content.parts for p in e.content.parts if p.text)
    assert geo.CountryCapital.model_validate_json(text).capital == "Hanoi"


# ---------- Task 5: multi-agent pipeline ----------
def test_auditor_pipeline_includes_reviser():
    assert isinstance(auditor.root_agent, SequentialAgent)
    assert [a.name for a in auditor.root_agent.sub_agents] == ["critic_agent", "reviser_agent"]
    assert auditor.critic_agent.output_key == "critique"
    assert "{critique}" in auditor.reviser_agent.instruction


@pytest.mark.asyncio
async def test_critique_flows_into_reviser_via_state():
    critic = auditor.critic_agent.clone(update={"tools": [], "model": ScriptedLlm(
        reply="claim: direct train Hawaii->Japan | Inaccurate | no rail link across the Pacific")})
    reviser_llm = ScriptedLlm(reply="Fly from Honolulu to Tokyo in about 8 hours.", seen_instructions=[])
    reviser = auditor.reviser_agent.clone(update={"model": reviser_llm})
    pipeline = SequentialAgent(name="audit_test", sub_agents=[critic, reviser])

    events, _ = await run(pipeline, "Double check this: You can take a direct train from Hawaii to Japan.")
    authors = [e.author for e in events if e.content and e.content.parts]
    assert authors[-2:] == ["critic_agent", "reviser_agent"]
    assert "no rail link across the Pacific" in reviser_llm.seen_instructions[-1]
