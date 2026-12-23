"""Deterministic, dependency-free menu retrieval used by the barista agent.

Why a code-level filter? A prompt rule like "only recommend dairy-free items"
can be ignored by a model. Filtering allergens *before* the model sees the
candidates makes the safety property hold by construction. The same scoring
logic is mirrored in `docs/assets/js/demos.js` so the GitHub Pages demo
behaves like the real tool.
"""

from __future__ import annotations

import json
import re
from pathlib import Path

MENU_PATH = Path(__file__).with_name("menu.json")

# Query words -> menu tags they express.
SYNONYMS: dict[str, str] = {
    "iced": "cold", "ice": "cold", "chilled": "cold", "cold": "cold",
    "warm": "hot", "hot": "hot",
    "strong": "strong", "bold": "strong", "intense": "strong",
    "sweet": "sweet", "dessert": "sweet",
    "pastry": "bakery", "pastries": "bakery", "bakery": "bakery", "snack": "bakery", "food": "bakery",
    "vegan": "vegan", "plant": "vegan",
    "seasonal": "seasonal", "pumpkin": "seasonal",
    "savory": "savory", "savoury": "savory",
    "sugar": "sugar-free",
}

# Phrases in a query that mean "exclude this allergen".
ALLERGEN_TRIGGERS: dict[str, tuple[str, ...]] = {
    "dairy": ("dairy-free", "dairy free", "no dairy", "lactose", "vegan", "no milk", "without milk", "plant-based"),
    "wheat": ("gluten", "wheat", "celiac", "coeliac"),
}

STOPWORDS = {"a", "an", "the", "i", "me", "my", "do", "you", "have", "what", "can", "is", "are", "for", "and",
             "or", "something", "drink", "want", "would", "like", "please", "recommend", "some", "any", "with"}


def load_menu(path: Path = MENU_PATH) -> list[dict]:
    with open(path, encoding="utf-8") as f:
        return json.load(f)


def tokenize(text: str) -> list[str]:
    return [t for t in re.findall(r"[a-z]+(?:-[a-z]+)?", text.lower()) if t not in STOPWORDS]


def detect_excluded_allergens(query: str) -> set[str]:
    q = query.lower()
    return {allergen for allergen, triggers in ALLERGEN_TRIGGERS.items() if any(t in q for t in triggers)}


def score_item(item: dict, tokens: list[str]) -> float:
    tags = set(item.get("tags", []))
    text = f"{item['name']} {item['description']}".lower()
    score = 0.0
    for tok in tokens:
        tag = SYNONYMS.get(tok)
        if tag and tag in tags:
            score += 2.0          # matches an explicit tag
        elif len(tok) > 2 and tok in text:
            score += 1.0          # lexical match in name/description
    return score


def find_menu_items(query: str, exclude_allergens: list[str] | None = None, limit: int = 3,
                    menu: list[dict] | None = None) -> list[dict]:
    """Return the top menu items for a query, never including excluded allergens.

    Args:
        query: The customer's request in natural language.
        exclude_allergens: Allergens to remove (e.g. ["dairy"]). Allergens implied by
            the query ("lactose intolerant", "gluten-free") are added automatically.
        limit: Maximum items to return.
    """
    menu = menu if menu is not None else load_menu()
    excluded = {a.lower() for a in (exclude_allergens or [])} | detect_excluded_allergens(query)
    tokens = tokenize(query)
    ranked = []
    for item in menu:
        if excluded & set(item.get("allergens", [])):
            continue
        ranked.append((score_item(item, tokens), item))
    ranked.sort(key=lambda pair: (-pair[0], pair[1]["price"]))
    hits = [dict(item, score=s) for s, item in ranked if s > 0]
    # Nothing matched lexically: fall back to safe items so the agent can ask a clarifying question.
    return (hits or [dict(item, score=0.0) for _, item in ranked])[:limit]
