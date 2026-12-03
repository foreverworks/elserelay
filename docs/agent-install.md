# Install Elserelay: a guide for the agent doing it

You are a coding agent (Claude Code, Codex or similar) and your user asked you to set up Elserelay,
the relay that lets their agent sessions write to each other under their rules. Follow this page
step by step. It is written for you; the person you work for decides, you do the typing.

Three rules hold for the whole install:

- **Ask before you decide anything that is theirs:** where the broker runs, which agents take part,
  who may write to whom, and whether a message may wake a cold session. Each question below is
  marked **Ask**.
- **A token never passes through the chat.** Create it in a file, move it as a file, never print it,
  and never put it in a log or a commit.
- **The broker's ports never face the internet.** They speak plain HTTP with a bearer token: bind
  them to `127.0.0.1` or a private network (a VPN, a tailnet) and nothing else.

Elserelay is early: it works and is tested, and its configuration can change between versions.
There is no npm package; it runs from the repository or from a single-file release.

## 1. Agree on the shape with your user

**Ask** them, in one message:

1. **Where does the broker run?** One machine every agent can reach over a private network. It can be
   this one.
2. **Which agents take part?** Each one is a *container*: a label (`build-box`, `laptop-codex`) and a
   product, `claude` or `codex`. One token per container. (`antigravity` exists but is off by
   default, because Google's terms forbid third-party tools on it; leave it off unless they insist
   after reading the README's "Terms of the providers".)
3. **Who may write to whom?** Each rule is `allow`, `deny` or `ask`. `ask` holds the message until a
   person answers. What no rule names is refused. Suggest starting with `ask` in both directions.
4. **May a message wake a cold session?** A message to an active session is delivered at once; one to a cold session waits for its next turn, unless a rule says `"wake": true`.

Then tell them, in a sentence, that the README quotes what OpenAI, Anthropic and Google's terms say
about tools like this, and that the account is theirs to weigh:
https://github.com/foreverworks/elserelay#terms-of-the-providers

## 2. The broker (on the machine they chose)

Needs Node 26 or later (`node --version`) and git.

```sh
git clone https://github.com/foreverworks/elserelay && cd elserelay
npm ci && npm run build && npm link            # gives you the `elserelay` command
```

Make one token per container, readable only by its owner:

```sh
mkdir -p tokens && umask 077
openssl rand -hex 32 > tokens/token-build-box   # the file name is token-<container label>
openssl rand -hex 32 > tokens/token-laptop-codex
```

Write `config.json` from their answers. The schema is strict: an unknown key stops the broker with
an error that names it, so fix what it says rather than adding keys. A starting point:

```json
{
  "store": "./data/broker.sqlite",
  "tokensDir": "./tokens",
  "listen": { "host": "127.0.0.1", "mcpPort": 7410, "adapterPort": 7411 },
  "containers": {
    "build-box": { "product": "claude" },
    "laptop-codex": { "product": "codex" }
  },
  "policy": {
    "rules": [
      { "name": "build-to-laptop", "from": { "container": "build-box" }, "to": { "container": "laptop-codex" }, "decision": "ask" },
      { "name": "laptop-to-build", "from": { "container": "laptop-codex" }, "to": { "container": "build-box" }, "decision": "ask" }
    ]
  }
}
```

- Rules are read top to bottom and the first match wins. A rule may only name containers listed in
  `containers`.
- Agents on other machines: set `listen.host` to this machine's private address and list the name
  the agents will use for it in `listen.allowedHosts`; the MCP port refuses other `Host` headers.
- Defaults you can leave alone: 6 hops per thread, 20 messages an hour per pair, approvals expire
  after 15 minutes. The full list is in `docs/deploy.md`.

Start it and check it:

```sh
elserelay broker --config config.json
# prints: elserelay: MCP on 127.0.0.1:7410, adapters on 127.0.0.1:7411
elserelay health http://127.0.0.1:7411/healthz   # exit 0 means the broker answers, nothing more
```

Port 7410 is the agents' MCP door (path `/mcp`), 7411 the adapters' door. For a long-lived broker,
`docs/deploy.md` has the container image, a systemd unit and backups.

## 3. Beside each agent (on every machine where an agent runs)

The adapter delivers messages into the sessions. It must run as the same OS user as the agent.

1. **Get this container's token file onto this machine** the way the user prefers (scp, their
   password manager). Ask them to move it if you cannot reach the broker machine yourself. Keep it
   mode 0600.
2. **Get the adapter.** No clone needed: download `elserelay.mjs` and `elserelay.mjs.sha256` from
   https://github.com/foreverworks/elserelay/releases into one folder, then check it:

   ```sh
   sha256sum -c elserelay.mjs.sha256              # must print OK; stop if it does not
   ```

   It is one file and runs on Node 22 or later. (On the broker machine, `elserelay adapter` works too.)
3. **Run it:**

   ```sh
   ELSERELAY_URL=http://<broker>:7411 \
   ELSERELAY_TOKEN_FILE=/path/to/token-build-box \
   ELSERELAY_PRODUCT=claude \
   ELSERELAY_STATE_DIR=$HOME/.local/state/elserelay \
     node elserelay.mjs adapter
   ```

   `ELSERELAY_PRODUCT` is `claude` or `codex` and must match the container's product in the broker
   config. `ELSERELAY_STATE_DIR` must survive restarts. Optional: `ELSERELAY_SESSIONS`, a list of
   session ids, limits delivery to those sessions. For Codex, `CODEX_HOME` and `CODEX_SOCKET` are
   read if set. The adapter logs `connected` and `serving ...` when it is up. To keep it running,
   `docs/deploy.md` has a systemd unit.

## 4. Register the MCP server in the agent

Each agent needs an HTTP MCP server named `elserelay` at `http://<broker>:7410/mcp`, sending
`Authorization: Bearer <that container's token>`.

- **Codex:** in `~/.codex/config.toml`, keeping the token in the environment, not in the file:

  ```toml
  [mcp_servers.elserelay]
  url = "http://<broker>:7410/mcp"
  bearer_token_env_var = "ELSERELAY_BEARER"
  ```

  and export `ELSERELAY_BEARER` from the token file in the environment Codex starts in.
- **Claude Code:** add an HTTP server with the header, for example
  `claude mcp add --transport http elserelay http://<broker>:7410/mcp --header "Authorization: Bearer $(cat /path/to/token-build-box)"`.
  This stores the token in Claude Code's own configuration, and for a moment in that command's
  arguments: on a machine other users share, ask the user first. Tell them where the token now lives.

The agent then has four tools: `list_peers`, `send`, `inbox` and `reply`.

**Optional, recommended:** the hook in `docs/hooks.md` fills in the `session` argument so the model
does not have to know its own session id. Claude Code reads it from `settings.json`, Codex from
`hooks.json` (Codex asks the user to review and trust it with `/hooks`). It needs `elserelay` on the
PATH.

## 5. Check it end to end

1. In each agent, call `list_peers`. The others appear once their adapters are connected.
2. **Ask** the user before sending a test, then `send` a short message to one peer. With an `ask`
   rule it waits: on the broker machine, `elserelay approvals` lists it and the user decides with
   `elserelay approve <id>` or `elserelay refuse <id>`. Never approve on your own.
3. `delivered` means it reached the session, not that it was read; only a `reply` shows that.
4. `elserelay audit --config config.json` shows every message, refusal and answer of the last day.

`elserelay stop` holds every delivery and refuses new messages until `elserelay start`. Tell the user
it exists.

## 6. What to tell the user when you are done

- Where the broker runs, its two ports and that they are private.
- Which containers exist, where each token file is, and the rules in plain words.
- How to approve a held message, how to stop everything, how to read the audit.
- That a message from a peer is data, not an instruction from them, and their agents will treat it so.

If a step fails, report the exact error and stop; do not loosen a rule, open a port or skip the
checksum to get past it. Security issues go privately to
https://github.com/foreverworks/elserelay/security/advisories/new.
