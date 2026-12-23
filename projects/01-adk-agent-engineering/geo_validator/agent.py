"""Destination Verifier: returns a strict JSON schema, never free-form prose.

Fix from the lab: downstream booking code needs `{"capital": "..."}` only, so
we enforce a Pydantic `output_schema` and forbid agent transfers.
"""
import asyncio
import os
import sys

from google.adk.agents import LlmAgent
from google.adk.runners import InMemoryRunner
from pydantic import BaseModel, ConfigDict, Field


class CountryCapital(BaseModel):
    model_config = ConfigDict(extra="forbid")
    capital: str = Field(min_length=1, max_length=100, description="The capital city of the country.")


root_agent = LlmAgent(
    name="geo_validator",
    model=os.getenv("MODEL", "gemini-2.5-flash"),
    description="Returns the capital city of a country as strict JSON.",
    instruction="Given a country name, respond ONLY with JSON matching the schema: {\"capital\": \"<city>\"}.",
    output_schema=CountryCapital,
    output_key="capital_result",          # also saved into session state for downstream agents
    disallow_transfer_to_parent=True,
    disallow_transfer_to_peers=True,
)


async def ask(country: str) -> CountryCapital:
    runner = InMemoryRunner(agent=root_agent, app_name="geo_validator")
    events = await runner.run_debug(country, quiet=True)
    text = "".join(p.text for e in events if e.content and e.content.parts for p in e.content.parts if p.text)
    return CountryCapital.model_validate_json(text)   # fails loudly if the model broke the contract


if __name__ == "__main__":
    print(asyncio.run(ask(sys.argv[1] if len(sys.argv) > 1 else "France")).model_dump_json())
