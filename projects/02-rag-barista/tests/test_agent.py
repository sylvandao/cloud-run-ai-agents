import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

import agent  # noqa: E402


def test_agent_wiring():
    assert agent.app.root_agent is agent.barista_agent
    tool_names = {t.__name__ for t in agent.barista_agent.tools}
    assert tool_names == {"find_menu_items", "get_menu"}


def test_tool_returns_json_safe_items():
    items = json.loads(agent.find_menu_items("dairy free", ["dairy"]))
    assert items and all("dairy" not in i["allergens"] for i in items)
