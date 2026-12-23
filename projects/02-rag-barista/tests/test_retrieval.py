"""Grounding & allergen-safety tests mirroring the codelab's manual RAG checks."""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

import retrieval  # noqa: E402

MENU = retrieval.load_menu()
NAMES = {m["name"] for m in MENU}


def names(items):
    return [i["name"] for i in items]


def test_menu_schema():
    for item in MENU:
        assert {"name", "description", "price", "tags", "allergens"} <= item.keys()
        assert item["price"] > 0


def test_strong_and_hot_recommends_espresso():
    assert names(retrieval.find_menu_items("Recommend a strong and hot drink"))[0] == "Espresso Solo"


def test_lactose_intolerant_never_gets_dairy():
    items = retrieval.find_menu_items("I'm lactose intolerant, what can I have?")
    assert items and all("dairy" not in i["allergens"] for i in items)


def test_explicit_exclusion_is_enforced():
    items = retrieval.find_menu_items("something sweet", exclude_allergens=["dairy", "wheat"])
    assert items and all(not ({"dairy", "wheat"} & set(i["allergens"])) for i in items)


def test_gluten_free_pastry_request_excludes_wheat():
    items = retrieval.find_menu_items("gluten free pastry")
    assert all("wheat" not in i["allergens"] for i in items)


def test_results_always_come_from_menu():
    for q in ["matcha frappuccino", "cold", "", "dragon fruit smoothie"]:
        assert set(names(retrieval.find_menu_items(q))) <= NAMES


def test_cold_strong_ranks_cold_brews():
    top = names(retrieval.find_menu_items("iced and strong"))[:2]
    assert set(top) == {"Cold Brew Coffee", "Nitro Cold Brew"}
