# eywaria-tpl-mfip

A program that runs on a person's own machine with **three faces** - a desktop window (the
default), a CLI, and a browser view - and **no daemon**: the runtime that owns the state
(settings, toolchains, the Eywaria connection, the app's services) lives inside the process of the
face that uses it, and nothing outlives that face.

```text
 CLI command ──── opens the runtime in its own process, calls the control directly, ends with it
 (status, settings, toolchains)        no socket · no token · nothing written to say it runs

 start / --web ─── runs the runtime in the foreground until Ctrl+C
                   serves 127.0.0.1:4470:  /control (LiteRPC, token or cookie) · /session · / (web face)

 desktop window ── Rust shell ──owns──▶ child: cli.js start --view parent --port 0
 (Tauri)            reads its handoff line (URL + token) on stdout, hands it to the webview;
                    closing the window closes the child's stdin, and the child stops
```

## When to choose it

| Choose | When |
| --- | --- |
| `in-process` (this one) | the app does its work while a person uses it - a tool opened, used and closed. Nothing runs between uses, nothing has to be found, stopped or registered with the operating system, and a crash of a face leaves nothing behind |
| [`default`](../default/README.md) | the app must keep working between uses - stay connected to Eywaria, run scheduled or long jobs, be reachable by the ecosystem at any time - or several faces must see one live state at once. It runs one daemon every face is a client of, and can be registered as an operating-system service |

Moving between them is mostly mechanical: the two share the `core` contract, the pages, the web
delivery, the settings and toolchain declarations and the failure codes; what differs is listed in
[What differs from `default`](#what-differs-from-default).

## The faces

| Face | How it starts | Where its runtime is |
| --- | --- | --- |
| CLI | `app --cli <command>`, or `pnpm cli <command>` in development | in the CLI's own process: `openEywariaTplMfip` builds it, the command calls `EywariaTplMfipControl` directly, and it stops when the command ends |
| Browser | `app --web` (= `start --view browser`) | in that foreground process, which serves the page and prints a one-time link `http://127.0.0.1:4470/#ticket=...`; the page redeems it for an HttpOnly cookie, signed with a key kept in the home (`control-session.key`) so it survives a restart |
| Desktop | the app with no flag (double-click, dock) | in a child the Rust shell owns (`src-tauri/src/runtime_child.rs`): started on the first connect, on a free port, ended when the window closes - or by the operating system closing its stdin, if the shell dies |

The rule "no flag → window, `--cli`/`--web` first → that face with the rest" is app-platform's
`launch` (`resolveLaunch`); the shell implements it in `src-tauri/src/launch.rs` and hands
`--cli`/`--web` to the Node program unchanged, inheriting the terminal, with no window.

The window's child speaks app-platform's `owned-process` protocol: it prints one line,
`eywaria-handoff {"controlUrl":…,"webUrl":…,"token":…}`, and stops when its stdin closes. No
record file is written, so nothing stale is left for a later start to find.

### CLI

```sh
pnpm cli                                    # a terminal: the interactive shell
pnpm cli status [--json]                    # this command's runtime: toolchains, activity; eywaria `idle`
pnpm cli settings explain|get|set|unset [--layer user|workspace]
pnpm cli toolchains list|ensure <id>
pnpm cli start                              # the app here until Ctrl+C, its state redrawn on every change
pnpm cli start --view browser               # = --web: serve the web face and print a one-time link
pnpm cli start --view none                  # print where it listens and stay quiet
```

Scripted use is non-interactive: `--json` puts the result on stdout, `--no-input` never prompts,
and nothing prompts without a terminal.

| Exit | Means |
| --- | --- |
| 0 | done |
| 1 | a fault - a bug, or a failure nobody named; reported with its stack |
| 2 | the command line was wrong |
| 4 | the runtime refused: its sentence on stderr (`{ error, exitCode }` under `--json`), no stack |

The numbers are `default`'s; its `3` (no daemon runs) and `5` (the service manager refused) have
nothing to report here. A refusal is recognised in one place: the runtime throws
`EywariaTplMfipFailure` with a code, and the CLI declares `runtimeRefusalAsCliError` as cli-kit's
`expectedError`. A secret a command needs is never an argument - asked for hidden at a terminal,
or piped in (`readPipedInput` of cli-kit).

## Two faces at once

Each face that runs holds its own runtime. What they share is the app's home, and each shared
thing is safe to share:

| Shared | What happens |
| --- | --- |
| settings files | a write re-reads the file and replaces it atomically (app-platform `jsonFileLayer`), so two processes changing different settings both keep their change; the same setting: the last write wins. Every running face watches the files (app-platform `watchSettingsFiles`, which also follows a settings folder created after start), so a `settings set` in a terminal reaches an open window at once |
| toolchains | installed into a staging folder and renamed into place; a second process finding it installed uses it |
| the Eywaria connection | one per running face, each its own **instance** of the app's standalone eywarian (`RUNTIME_INSTANCE_KEY`: `cli`, `web`, `desktop`), so neither takes the other over; the same face started twice (two windows) is one instance, and the newer process takes it over - the older one's state says so |
| port 4470 | `start` / `--web` listen on it; a second one is refused with the reason (`--port` picks another). The window's child takes a free port, so it never collides |
| `control-session.key` | one key for every process, so a page's session cookie is good for whichever of them serves it |

A CLI command never connects to Eywaria: it ends before a connection would be of use, so its
state reads `idle`. A capability the ecosystem must reach while nobody uses the app is the reason
to choose `default`.

## Distributions

The desktop installer needs a desktop. A server or a CI box runs the same program from a CLI
distribution: `pnpm build:cli-dist` packs `dist/cli.js` with the web face beside it through
app-platform's `distribution` - an npm package for machines with Node, and per-platform archives
carrying Node for the rest (`packages/cli/scripts/pack-dist.mjs` only names the files). On such a
machine `<app-id> start --view browser --host 0.0.0.0 --expose` runs the app headless until it is
stopped; nothing registers it with the operating system - an app that must run unattended
wants `default`'s `service`.

## Settings

Declared once in `packages/runtime/src/settings/EYWARIA_TPL_MFIP_SETTINGS.ts`, read through
app-platform's layers, lowest first:

| Layer | Where |
| --- | --- |
| `defaults` | the declaration |
| `user` | `~/.eywaria/<app-id>/config.json` |
| `workspace` | `<folder the face was started in>/.eywaria/<app-id>.json`, committed and shared |
| `env` | `<APP_ID>__CONTROL__PORT=4470`: the app id in capitals, `-` as `_` |
| `flags` | `start --port 4470` |

`settings explain` and the Settings page show every value with the layer that decided it. A hand
edit of either file is picked up by every running face.

Every `settings` command takes a key inside a `record` or `json` setting as well as a declared
setting (`settings set <record>.<entry>.enabled false`), and speaks about that key, never the value
around it: `set` and `unset` say what they wrote or removed, in which file, and what the key
resolves to now and which layer decides it (core's `settingViewAt`, with the merge rules: in a
record the highest layer that said something about the key decides it, and a `null` on the way to
it removes it).

## Toolchains

Declared in `packages/runtime/src/toolchains/EYWARIA_TPL_MFIP_TOOLCHAINS.ts` (Node to start with). The
machine's copy is used when it is good enough; otherwise app-platform's provisioner installs the
publisher's build, verified, into `~/.eywaria/<app-id>/toolchains/` on first use. They are surveyed
the first time something asks for them, so a command that only reads a setting runs no program.

## The control endpoint

`EywariaTplMfipControl` (`packages/core/src/control/`) is the one contract every face calls - the
CLI directly, the window and the browser over `@eywaria/control-endpoint` (LiteRPC on a WebSocket
at `/control`). Its `changed` event carries the whole new `RuntimeState` on every change - no face
asks on a timer. A client presents the token the process made for itself (the window gets it from
the handoff line) or a session cookie it set from its own origin. It listens on loopback;
`start --host 0.0.0.0 --expose` listens beyond it and still requires the token or the cookie - the
socket is not encrypted, so expose it only on a network you trust.

## Eywaria

A running face registers as a **standalone** eywarian (`eywaria.registration.json`), signing in
with its own key from `~/.eywaria/<app-id>/keys/` or `EYWARIA_API_KEY`, as the instance its face
names. That connection is the runtime's alone: nothing in a face touches it. The faces are a second
eywarian, an **app** one (`<app-id>-face` in the manifest, `FACE_INFO` in core), which signs a _person_
in with an account - see Accounts below. `eywaria.connect` (a setting) turns the runtime's connection
off; it does not affect the faces' accounts.

## Accounts

Several accounts can be signed in at once, in the desktop window and in the browser tab alike, through
the one shared implementation: the sign-in, register, forgot and reset password, verify email, confirm
email change, profile and provider-return pages are the account kit's (`@eywaria-libs/ui-integrations`),
never a flow of this template's own. The decisions, each with its reason:

| Decision | Why |
| --- | --- |
| The faces are their own **app** eywarian (`FACE_INFO.id`), registered beside the runtime's standalone one | The runtime signs in with a key of its own and must keep doing so; an app signs a person in and holds no key. One id cannot be both, and the account pages need an Eywaria client of their own in the page (`clientId`, the origins mailed links return to) |
| The wiring is once, in `packages/app` (`src/account/`), so both faces get it | The window and the browser run the same pages; `mount.tsx` mounts `AccountsRoot`, `app.tsx` routes `/account/*` and puts `AccountEntry` in the header |
| Accounts are `optional` (`account-access.json`, basis `local-only`): a link, never a gate | Every page is drawn from the runtime, so the app is fully usable with no account and no Eywaria server. A signed-out visitor sees **Sign in**, an account holder the account menu (Profile, Sign out, Add account, Switch), and no page ever waits for either |
| The browser host is `app/src/account/loadBrowserClientHost.ts`, not `packages/client` | `client` is the runtime's Node connection (its index reaches `@eywaria/eywaria-client/node`), which a page cannot import |
| The definition is `eywarian/src/face`, reached as `@eywaria-tpl-mfip/eywarian/face` | The package root reaches the agent and tool runtimes and is the runtime's; a page imports only this browser-safe subpath. It publishes no operations - the product's API is the runtime's, over the control endpoint |
| `clientId` and the storage namespace are `FACE_INFO.id`, the manifest's `eywarianId` | Mailed links return to the origins the manifest lists for that id; local storage is shared by every page of an origin, so the namespace is the app's own |
| The runtime's static server needs no change for `/account/*` | It answers any path that names no file with `index.html` (`serveStaticFile` of `@eywaria/control-endpoint`), so a mailed link and a reload land on the app; under Vite the dev server does the same. `startEywariaTplMfip.accountRoute.test.ts` holds it |
| The Tauri CSP's `connect-src` adds `http://localhost:*`, `http://127.0.0.1:*`, `https:` and `wss:` | The window's page dials the Eywaria server (its session route over http(s), its socket over ws(s)); it only reached the runtime's loopback socket before |
| The runtime keeps no table of people | Per-person data a runtime later holds is keyed by the Eywaria principal id the server attached to the call (`currentCaller()`), never by an email or an id the client sent; every security step (hashing, tokens, mail, provider exchanges) is the server's, the page holds none |

**Origins.** `eywaria.registration.json` lists 4470 (the runtime, which serves the built face), 4473 (the browser face under Vite) and 4471 (the desktop webview under Vite), on `localhost` and `127.0.0.1`, plus the
window's own (`tauri://localhost`, `http://tauri.localhost` on Windows). The window's origin is never
accepted as a mail-link return origin (only https, or http on a loopback host, is), so a person signs
in with a password in the window, and the three mail-link pages (verify email, reset password,
confirm email change) complete in the browser face. A `--port` other than 4470 is an origin to add.

**Which server the page dials.** Under a development server it is the local Eywaria server
(`ws://localhost:4000/ws`). A **production** build of the web face is served by the runtime, not by an
Eywaria server, so nothing derives the endpoint from the page: build it with
`VITE_EYWARIA_SERVER_WEB_SOCKET_URL=wss://<your server>/ws` (see `.env.example`). Set it for every production build of the web face and of the
window, in `packages/web/.env` and `packages/desktop/.env`; it is a build-time value, read by Vite and not by the app's own settings.

**Who can register: `"users": "owner-reach"`.** The manifest entry admits only the accounts its owner can reach: a person who registers on their own is refused at sign-in, and the sign-in and register pages ask the server whether registration is open for this app's `clientId`, so they show no Register link and the register form says it is closed. That is the right start for an app still being built, and nobody can sign up to it by accident. To let anyone create an account, set `"users": "any"` on the entry and run the `apply` above; the Register link, the form and the social "create account" buttons then appear with no change to the code.

**Staying signed in (session resumption).** The Tauri webview is cross-site to the Eywaria server, which neither stores nor sends the `SameSite=Strict` session cookie there, so without help a relaunch signs the person out. The accounts mount is given `sessionResumption={shellSessionResumption()}` (`AccountsRoot`): inside the Tauri webview (`tauri://localhost`, `http://tauri.localhost`, all in `origins` of `eywaria.registration.json`) it is the shell's store, in a browser tab it is nothing and the cookie applies. The credential is a bearer secret good for days, so it belongs in the OS keychain (a keyring or Stronghold plugin), never `localStorage`; this template declares no keyring or Stronghold plugin (it needs its native side registered, which the template check builds neither of), so `account/secureStoreOfShell.ts` is the one seam to fill and, until it is, it keeps nothing and throws the typed `NoSecureStoreSuppliedError` - which stops the sign-in flow before the server issues a credential nobody could keep, and leaves the app exactly as it was: the person signs in again at each start. `account-access.json` records the store as `unsupplied-secure-store` with that reason; change it to the real one when you fill the seam. The seam also holds the install's device id (`readDeviceId` / `writeDeviceId`, kept apart from the credential so a sign-out leaves it): the server issues a credential only to the device the sign-in named, so a store filled in without them makes every start a new device. The model and the per-shell table: `eywaria/technical-docs/architecture/session-resumption-for-native-shells.md`.

## What differs from `default`

| In `default` | Here | Why |
| --- | --- | --- |
| `DaemonState`, `DaemonIdentity`, `DaemonStateStore` | `RuntimeState`, `RuntimeIdentity`, `RuntimeStateStore` (+ `setEndpoint`) | there is no daemon; a free port is known only after listening |
| `controlUrl`, `webUrl` always set | absent for a CLI command's runtime | a command serves no face |
| `EYWARIA_CONNECTION_STATUS` | adds `IDLE` | a command holds no connection, and saying `disabled` would blame the setting |
| `startEywariaTplMfip` claims `daemon.json` | `startEywariaTplMfip` writes nothing; `openEywariaTplMfip` serves one command | whoever started the process is told where it listens |
| `DaemonService`, `composeDaemonServices` | `RuntimeService`, `composeRuntimeServices`; the context adds `instanceKey` | two faces at once are two eywarian instances |
| CLI `withDaemon`, `ensureDaemon`, `connectToDaemon`, … | `withRuntime` | the command holds the runtime |
| `start --detach`, `stop`, `open`, `service`, `status --watch` | gone; `--web` = `start --view browser`; `start` is the live view; `--view parent` | nothing outlives a face |
| app `DaemonSession`, `DaemonGate`, `connectDaemon` | `RuntimeSession`, `RuntimeGate`, `connectRuntime` - same pages, same states | names only |
| Rust `daemon.rs`, `daemon_record.rs`, `app_home.rs` | `runtime_child.rs`, `handoff.rs` | the shell owns a child instead of finding a daemon, and reads no file in the home |
| eywarian api `daemon.status()` | `runtime.status()` | names only |
| ports 4460-4463 | 4470-4473 | each template owns its block (`ports.json`) |

## Where to add things

| To add | Do this |
| --- | --- |
| a capability every face can call | a method on `EywariaTplMfipControl` (core), its implementation in `createEywariaTplMfipControl` (runtime), a command, and a page where a person needs it |
| something the app runs while open | a `RuntimeService` in `runtime/src/app/composeRuntimeServices.ts`; it writes what it does to the state store |
| a setting | one line in `EYWARIA_TPL_MFIP_SETTINGS`; the CLI and the Settings page list it |
| a toolchain | a `ToolchainSpec` in `EYWARIA_TPL_MFIP_TOOLCHAINS` |
| a CLI command | a `CommandSpec` file under `cli/src/commands/`, listed in `EYWARIA_TPL_MFIP_COMMANDS` |
| a page | a module under `app/src/pages/`, its path in `APP_ROUTES`, a row in `app.tsx` |
| what the runtime serves, on home | `app/src/overview/ProductBoard.tsx`: drawn between the link to Eywaria and the machine strip; empty until the app fills it |

## Packages

| Package | Owns |
| --- | --- |
| `core` | the domain with no I/O: `RuntimeState`, `EywariaTplMfipControl`, the state store, `APP_INFO` - read by the runtime and the webviews |
| `runtime` | the runtime: settings, toolchains, the Eywaria connection, and for a serving face the control endpoint |
| `cli` | the CLI face, and the one bundled program (`dist/cli.js`) the window's child and a release run |
| `app` | the pages both the window and the browser show, behind the `AppHost` port, and the faces' account surface (`src/account/`) |
| `web` | the browser delivery the runtime serves |
| `desktop` | the Tauri shell, its runtime child, and its webview delivery |
| `eywarian`, `client` | the runtime's Eywaria entity and its Node connection, as in every template; `eywarian/face` is the faces' browser-safe one |
| `test` | every test, the window's child included (`src/desktop/`) |

## Development

Ports (`ports.json` at the container root): 4470 the app with its web face, 4471 desktop Vite,
4472 inspector, 4473 web Vite. A port lives in `EYWARIA_TPL_MFIP_SETTINGS` (4470),
`packages/web/vite.config.ts` (4473, and its proxy to 4470), `packages/cli/package.json`
(`--allow-origin`, inspector), `packages/desktop/vite.config.ts` and `src-tauri/tauri.conf.json`
(4471).

```sh
pnpm dev            # the app with its web face, restarted on change, admitting the web Vite origin
pnpm dev:web        # the web face with hot reload on 4473 - open http://localhost:4473/ directly
pnpm dev:desktop    # the Tauri window over 4471; its child runs packages/cli/dist/cli.js (pnpm build:cli first; Rust: pnpm setup:rust)
pnpm build          # web face (fails over its delivery budget: packages/web/README.md) + dist/cli.js
pnpm build:desktop  # + the Node sidecar (packages/desktop/scripts/fetch-node-sidecar.mjs) + tauri build
pnpm build:cli-dist # + the CLI distributions
pnpm test | typecheck | lint | format:check
```

A release bundles Node as a Tauri `externalBin` sidecar and `cli.js` plus the web face as
resources under `runtime/` (`src-tauri/tauri.bundle.conf.json`, merged only by `bundle`, so `cargo
check` needs no sidecar). A debug build of the shell uses the `node` on PATH and
`packages/cli/dist/cli.js`.

### Starting each mode to try it

Start the scripts from devhub - its panel, or `devhub up <this package> <script>` - or with
`pnpm <script>` in this folder:

| Mode | Start | Then |
| --- | --- | --- |
| Browser, hot reload | `dev` (the app with its web face, 4470) and `dev:web` (4473), either order | open http://localhost:4473/ any way - devhub's open button, a bookmark, a reload in a new tab. The dev server opens the page's session itself, signed with the key every process of the app signs with (`~/.eywaria/<app-id>/control-session.key`), so the ticket `dev` prints is not needed; a page left open across a restart of `dev` connects when you return to it |
| Browser, as shipped | `build:web`, then `dev` | the one-time link `dev` prints (4470): the app serves `packages/web/dist`, and that page, like a release's, refuses a visit with no ticket or cookie |
| CLI | nothing | `pnpm cli status`, `pnpm cli settings explain`, ... - each command holds its own runtime |
| Desktop | `build:cli`, then `dev:desktop` (Rust first: `pnpm setup:rust`) | the Tauri window over 4471, its runtime a child it owns |

The session route the dev server adds (`POST /session/development`, from `@eywaria/control-endpoint/vite`)
answers only a page it served on localhost or 127.0.0.1, and exists only under `vite serve`. If
the page says the app does not admit it, the app was started some other way than `dev` (`--web`,
a release) and does not allow the dev server's origin: stop it and start `dev`.
