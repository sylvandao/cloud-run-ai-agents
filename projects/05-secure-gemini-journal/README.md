# 05 · Secure Personal Gemini Journal: AI Studio Custom Instructions + Firebase + Cloud Run

**English** · [Tiếng Việt](README.vi.md) · [Try the Firestore rules simulator](https://sylvandao.github.io/portfolio/cloud-run-ai-agents/#p5)

**Full source:** [sylvandao/gemini-reflections-journal](https://github.com/sylvandao/gemini-reflections-journal) (Next.js app, *BetterHuman*)

This was the Cloud Run Build & Deploy social challenge. Before generating a single line of code, I configured **Google AI Studio** to *think like a security engineer*.
Then I used it to build and grow an authenticated AI journaling app.

## Deliverables

| Phase | Deliverable | Where |
|---|---|---|
| 1 | AI Studio "constitution": threat modeling, OWASP (Web + LLM), Firestore isolation, secret hygiene, reviewer persona, test walkthroughs, README generator | [`custom-instructions.md`](custom-instructions.md) |
| 2 | Personal Gemini Journal: Google Sign-In, multi-turn Gemini, owner-isolated Firestore, Secret Manager | [app repo](https://github.com/sylvandao/gemini-reflections-journal) |
| 3 | Original features beyond the spec (below) | [app repo](https://github.com/sylvandao/gemini-reflections-journal) |

```mermaid
flowchart LR
  B[Browser<br/>Next.js UI] -- Google Sign-In --> FA[Firebase Auth]
  B -- ID token --> API[Next.js API routes<br/>Cloud Run]
  API -- verify RS256 ID token<br/>Google public certs --> FA
  API -- rate limit + size limit --> G[Gemini API]
  API --> FS[(Firestore<br/>users/uid/...)]
  SM[Secret Manager] -. runtime secrets .-> API
```

## Phase 3: my feature enhancements

- **Bring-your-own-key, multi-provider AI.** Gemini (recommended), OpenAI, Anthropic and OpenRouter for reflections and summaries. Keys live **only in tab memory**: never in cookies, storage, Firestore or logs.
- **Live Voice**: one consolidated voice-conversation launcher, plus a separate inline dictation input.
- **Hardened RBAC rules**: users can't give themselves `role: admin`. There is an append-only audit log, and everything else is denied by default ([`firestore.rules`](firestore.rules)).
- **Authenticated, rate-limited API routes** with bounded request sizes and sanitised provider errors.
- **Google Maps** place search and geocoding, proxied server-side so the Maps key stays in Secret Manager.
- **Notifications and weekly digest** via Slack, Discord and Gmail webhooks, with webhook URLs kept as secrets.
- **Admin overview** behind RBAC, plus **4 UI languages** (EN, VI, ZH, KO).
- **Production Cloud Run config**: standalone container, `cloudbuild.yaml`, health check, custom domain mapping.

## Threat summary (from the AI Studio threat-model step)

| Threat zone | Risk | Countermeasure |
|---|---|---|
| Input surfaces | Oversized or malicious prompts | Bounded request sizes, rate limits |
| Planning & reasoning | Prompt injection in journal text | Entries are treated as data; system instructions sit server-side |
| Tool execution | Server-side abuse of AI routes | Firebase ID token verified on every route server-side (RS256 signature against Google's public certs, plus `aud`, `iss` and `exp` checks); `401` otherwise |
| Memory & state | Cross-user reads | Owner-bound rules `request.auth.uid == userId`, default deny |
| Inter-system | API key leakage | Secret Manager / env injection; BYOK keys in memory only; `NEXT_PUBLIC_` prefix forbidden for secrets |

## Firestore isolation in one rule

```javascript
match /users/{userId}/entries/{entryId} {
  allow read, write: if request.auth != null && request.auth.uid == userId;
}
```

The [GitHub Pages simulator](https://sylvandao.github.io/portfolio/cloud-run-ai-agents/#p5) lets you pick a signed-in user and a document path and see whether the rule allows or denies the request.

## Deploy & verify

Follow the [app README](https://github.com/sylvandao/gemini-reflections-journal#cloud-run-deployment) (`gcloud builds submit --config cloudbuild.yaml`).
Then add the challenge verification label:

```bash
gcloud run services update gemini-reflections-journal \
  --update-labels=dev-tutorial=cloud-run-ai-challenge --region=asia-southeast1
```

> **Cost note:** this service is configured with `min-instances 1`, which bills continuously. For a free portfolio, scale to zero (`--min-instances 0`) or delete the service and rely on this write-up and the static demos.
