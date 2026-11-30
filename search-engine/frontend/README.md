# Quickdex frontend

The Next.js web app: the search engine (home page), the Indexer, the Manual, and the About page.
It sends
searches to the [Java backend](../backend), which answers from its own KWIC index built from
[`corpus.txt`](../backend/src/main/resources/corpus.txt).

## Requirements

Node.js 20 or newer, and a running [backend](../backend).

## Run

From this folder:

```bash
npm install   # first time only
npm run dev   # start the app on http://localhost:3000
```

| Command | Purpose |
| ------- | ------- |
| `npm run dev` | Development server, reloads on save |
| `npm run build` | Production build (type-checks too) |
| `npm start` | Serve the production build |
| `npm run lint` | Lint the code |

## Configuration

Copy [`.env.example`](.env.example) to `.env.local` to change these settings:

| Variable | Default | Purpose |
| -------- | ------- | ------- |
| `QUICKDEX_BACKEND_URL` | `http://localhost:8080` | Where the Java backend runs |

## Online sources

Online search is off by default. To try Wikipedia and Hacker News, set
`QUICKDEX_WEB_SOURCES=wikipedia,hackernews` in `.env.local` and restart the web app.
Other supported sources are `stackexchange` (Stack Overflow), `arxiv`, and `brave`.
Brave requires `BRAVE_API_KEY`. Stack Overflow accepts an optional `STACKEXCHANGE_KEY`.

Submitting a query to the shared index searches the local KWIC index and the enabled sources
concurrently. The engine adds eligible new URLs in Grow mode and applies the same matching,
ordering and pagination settings to the combined index. A source timeout leaves results from
the other sources available. Searches of an index created in the Indexer tab stay local.

## Code layout

```
src/
├── app/                    # Pages and routes (Next.js App Router)
│   ├── page.tsx            # Search tab: the search engine (home page)
│   ├── indexer/            # Indexer tab: build an index and watch it update line by line
│   ├── manual/             # Manual tab: preliminary user manual
│   ├── about/              # About tab: project, architecture, and team
│   ├── api/                # Routes the browser calls: search, suggest, index, export
│   └── layout.tsx          # Page layout and navbar
├── components/             # Navbar, and the search box with suggestions
└── services/
    ├── engine/             # Calls to the Java backend (backend.ts) and shared types (client.ts)
    └── web-search/         # Online sources and concurrent search of the shared index
public/                     # Static files served at the site root
```

### Structure: model, view and controller

The system has two layers, and together they follow model-view-controller:

- **Model:** the Java engine's data: the stored pages, the KWIC index, and the click and bid counts.
- **Controller:** the Java engine's `MasterControl` and HTTP server, which take requests, change the model and answer.
- **View:** this app's pages and components. The web app forwards requests to the engine through a proxy. For shared searches,
  it also queries the configured online sources. The Java engine maintains the index and ranks results.

The view follows the model by Observer. The engine tells its listeners (`ModelListener`) when
pages are added or deleted, or a click or bid changes. The server passes each change to the
browser as a server-sent event (`/events`, through `app/api/events`), and
`components/live-updates.tsx` refreshes the page's data when one arrives. A change made in one
tab shows up in the others without a reload.

Only the shared web index sends changes. An index built in the Indexer tab belongs to one page,
which already updates line by line as it is built.

## Deployment

The app deploys to Vercel from `main`, with the Vercel project's root directory set to
`search-engine/frontend`. Set `QUICKDEX_BACKEND_URL` in Vercel to a hosted backend.
