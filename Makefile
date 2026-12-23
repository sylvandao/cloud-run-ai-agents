PROJECTS := 01-adk-agent-engineering 02-rag-barista 03-bigquery-mcp-agent 04-coffee-ops-assistant
PY ?= python3

.PHONY: test pytest parity data-sync site snapshot

test: pytest parity data-sync

pytest:
	@for p in $(PROJECTS); do echo "== $$p"; (cd projects/$$p && $(PY) -m pytest -q) || exit 1; done

parity:
	$(PY) tests/parity/expected.py > tests/parity/expected.json
	node tests/parity/check.mjs

# The static site ships copies of the project data; make sure they never drift.
data-sync:
	cmp projects/02-rag-barista/menu.json docs/data/menu.json
	cmp projects/04-coffee-ops-assistant/data/pos_2025.csv docs/data/pos_2025.csv
	@echo "docs/data in sync"

site:
	cd docs && $(PY) -m http.server 8000

snapshot:
	$(PY) projects/03-bigquery-mcp-agent/scripts/snapshot_citibike.py docs/data/citibike_stations.json
