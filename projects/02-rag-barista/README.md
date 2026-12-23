# 02 · RAG AI Barista: ADK + Streamlit + Cloud Run

**English** · [Tiếng Việt](README.vi.md) · [Try the retrieval demo](https://sylvandao.github.io/portfolio/cloud-run-ai-agents/#p2)

This is an AI barista that recommends drinks and pastries **only from the real menu**. It uses Retrieval-Augmented Generation (RAG).
The agent never sees the whole world: it calls a retrieval tool and must ground its answer in what comes back.

```mermaid
flowchart LR
  U[Customer] --> S[Streamlit chat<br/>Cloud Run]
  S --> A[ADK LlmAgent<br/>Gemini]
  A -- tool call --> F["find_menu_items(query, exclude_allergens)"]
  F --> J[(menu.json)]
  F -. optional .-> V[(Firestore<br/>Vector Search)]
  F -- allergen-safe items --> A
  A --> S
```

## What I changed from the codelab

| Codelab | This repo | Why |
|---|---|---|
| `get_menu()` returns the whole menu; the prompt asks the model to respect allergies | `find_menu_items()` **filters allergens in code** before the model sees the items ("lactose intolerant" → excludes `dairy`) | A prompt rule can be ignored; a code filter can't |
| No tests | 9 offline tests covering the codelab's 3 manual checks (strong + hot → Espresso, off-menu trap, lactose) | Checks are repeatable and run in CI |
| Error strings include the raw exception | Only the exception type is returned | Avoids leaking internals |
| `st.markdown(..., unsafe_allow_html=True)` near model output | HTML is allowed only for the static header; model text is escaped | Prevents XSS from LLM output |

The same scoring logic is ported to JavaScript for the [GitHub Pages demo](https://sylvandao.github.io/portfolio/cloud-run-ai-agents/#p2), so you can watch retrieval and allergen filtering happen in the browser.

## Run locally (free)

```bash
cd projects/02-rag-barista
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
export GOOGLE_GENAI_USE_VERTEXAI=FALSE GOOGLE_API_KEY=<free key from aistudio.google.com/apikey>
streamlit run app.py
pytest -q          # no key needed
```

## Deploy to Cloud Run (optional, needs billing; under $1 per the codelab)

```bash
gcloud iam service-accounts create barista-agent-sa
gcloud projects add-iam-policy-binding $PROJECT_ID \
  --member="serviceAccount:barista-agent-sa@$PROJECT_ID.iam.gserviceaccount.com" --role="roles/aiplatform.user"

gcloud run deploy coffee-barista --source . --region $REGION --allow-unauthenticated \
  --labels dev-tutorial=codelab-streamlit-rag-adk \
  --command "/cnb/lifecycle/launcher" \
  --args "sh,-c,python3 -m streamlit run app.py --server.port=\$PORT --server.address=0.0.0.0" \
  --service-account "barista-agent-sa@$PROJECT_ID.iam.gserviceaccount.com" \
  --max-instances 1 \
  --set-env-vars GOOGLE_GENAI_USE_VERTEXAI=TRUE,GOOGLE_CLOUD_PROJECT=$PROJECT_ID,GOOGLE_CLOUD_LOCATION=global
```

I use a dedicated service account with only `roles/aiplatform.user` (least privilege) instead of the default Compute Engine account, which has Editor rights.

**Optional Firestore Vector Search:** create the `coffee-menu` database, run `python3 seed.py`, create the vector index (dimension 768) and deploy with `MENU_BACKEND=firestore`.
The allergen filter still runs on top of the vector results.

## Cleanup

```bash
gcloud run services delete coffee-barista --region $REGION --quiet
gcloud iam service-accounts delete barista-agent-sa@$PROJECT_ID.iam.gserviceaccount.com --quiet
```
