# The OpenAI bridge

Lets Claude, as lead developer, ask an OpenAI model for creative ideas, alternatives or a critique, judge the answer
and carry on, with nobody copying text between apps.

**State: NOT LIVE.** `config.json` has `"enabled": false`, no key is configured, and no real call has ever been made.

## How it works

Claude writes a short brief → `consult.mjs` sends one request to the official Responses API
(`POST https://api.openai.com/v1/responses`) → the answer comes back marked as untrusted → Claude decides.

| File | What |
|---|---|
| `bridge.mjs` | all the logic: checks, limits, the one request, reading the reply |
| `consult.mjs` | the command line |
| `config.json` | on/off, how it signs in, the model, the limits |
| `bridge.test.mjs` | offline tests with a fake `fetch` |
| `.state/` | call counters (empty files, ignored by git) |
| `/.claude/skills/consult-openai/SKILL.md` | tells Claude when and how to use it |

It uses only what Node has built in. Nothing in the game imports it.

## Connect it

### In the Claude cloud environment: a network secret (recommended)

The key stays outside the session's machine. Anthropic's agent proxy adds `Authorization: Bearer <key>` to requests for
`api.openai.com` after they leave it
([documentation](https://code.claude.com/docs/en/cloud-environments#add-network-secrets)). The bridge sends no
Authorization header of its own on this route, and ignores `OPENAI_API_KEY`.

1. On the OpenAI platform: create a project for this only, add billing, set a low budget, and create a key in it. If
   the key's permissions can be narrowed, allow only the Responses API.
2. In Claude Code on the web: edit the environment this repository's sessions use → **Network secrets** → **Add secret**:
   - Secret type: **Bearer**
   - Allowed websites: `api.openai.com`
   - Header `Authorization`, prefix `Bearer` (already filled in); the key goes in **Value**
   - **Add**. Never paste the key into a chat.
3. That also lets the environment's sessions reach `api.openai.com`; it need not be added to Allowed domains.
4. Set `"enabled": true` in `config.json` and commit it.
5. Ask Claude to make ONE small real call. Only when that works is the bridge live; then update "State" above.

A network secret applies to every session in that environment, and any program in those sessions can make requests
with it, not only this bridge. So the OpenAI project's own budget matters.

### On your own machine: an environment variable (fallback)

Set `OPENAI_API_KEY` and `OPENAI_BRIDGE_AUTH=env` in the shell that starts Claude Code, then steps 1, 4 and 5 above.
Don't put the key in a file in the repository. In a cloud environment a plain variable can be read by every command in
the session, so use the network secret there. The two routes never fall back to each other.

`--use-env-proxy` needs Node 22.21 or later. Without a proxy (most home machines) leave that flag out.

## Settings

| Setting | Default | Highest allowed |
|---|---|---|
| `maxCallsPerTask` | 3 | 5 |
| `maxCallsPerDay` (UTC, all tasks) | 10 | 20 |
| `timeoutMs` (the whole request) | 90 s | 180 s |
| `maxBriefChars` | 6,000 | 12,000 |
| `maxOutputTokens` (includes the model's hidden reasoning) | 3,000 | 8,000 |
| `maxReplyChars` | 12,000 | 30,000 |

`model` (or the `OPENAI_BRIDGE_MODEL` variable) is any Responses API model. `reasoningEffort` may be `null` to leave it
out if a model rejects it. The address is fixed in the code, so the key can't be sent elsewhere.

## Costs

OpenAI bills per token, reasoning tokens included. Prices found by web search on 2026-12-23, per million tokens. The
pages themselves could not be opened from this session, so check the
[pricing page](https://developers.openai.com/api/docs/pricing) first.

| Model | In | Out | A call at the default limits |
|---|---|---|---|
| `gpt-6.1-sol` (default) | $2.00 | $10.00 | about 3.5 cents at most; 35 cents for a full day of ten |
| `gpt-5.6-luna` | $0.20 | $1.20 | about 0.4 cents at most |

For `gpt-5.6-luna`, an OpenAI announcement gave higher prices ($1 / $6) than the pricing page. The estimates assume
about 2,000 tokens in, for English text.

## Stop it

- Now, for good: `"enabled": false` in `config.json`.
- For one shell or environment: `OPENAI_BRIDGE_OFF=1` (in a cloud environment, a running session doesn't see it).
- Cut access: delete the network secret, and revoke the key on the OpenAI platform. Revoking is the sure one.
- Remove it: delete `tools/openai-bridge/` and `.claude/skills/consult-openai/`.

## What is sent, and what isn't

- Sent: a fixed instruction, the brief Claude wrote, the model name and the limits. Nothing from the repository is
  attached automatically. `--dry-run` prints the exact body without sending it.
- A brief is refused if it contains what looks like a key, an email address, a path on the machine or a claude.ai
  link. This catches obvious slips only.
- Nothing is logged: the counters are empty files, and errors never show the key. The reply does appear in the
  Claude session's transcript.
- `store: false` is sent. OpenAI's data-controls page says API data isn't used for training unless you opt in, and
  that abuse-monitoring logs may be kept for up to 30 days even so.
- Replies are stripped of control characters and fenced as untrusted. That lowers the risk of the reply steering
  Claude; it can't remove it.

## Tests

```bash
node --test tools/openai-bridge/bridge.test.mjs
```

They are offline: `fetch` is a fake, the key is made up, and counters go to a temporary folder that is removed.
Last run 2026-12-23: 24 of 24 passed. `consult.mjs` itself is not covered by them and has not been run.

They can't show that the network secret is attached, that the host is reachable, that the key and model work, or that
the live API matches the fakes. Only the first real call can.

## Limitations

- **This is not your ChatGPT.** The API has its own account billing: a ChatGPT subscription doesn't pay for it. It can't
  see your ChatGPT chats, memory, projects or custom GPTs, and these calls won't appear in the ChatGPT app.
- Each call stands alone: the model has no memory of earlier ones and can't open the repository.
- The counters live on one machine. A new cloud container starts from zero, and parallel sessions count separately.
  A different task id gets a new per-task allowance (the daily limit still holds). The OpenAI project's budget is the
  real spending guard.
- A call that fails or times out is counted, may be billed, and is never retried.
- The API's shape was taken from web search results of OpenAI's documentation, not from reading the pages.
- Whether a newly saved secret reaches a session already running isn't stated on the documentation page. If the first
  call gets a 401, wait a minute or start a new session.
