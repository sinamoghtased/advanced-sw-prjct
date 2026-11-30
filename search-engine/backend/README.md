# Quickdex backend

The Java backend: the KWIC engine and search engine, built with the Abstract Data Type architecture
described in [`../docs/Arch-design-decisions.md`](../docs/Arch-design-decisions.md), and a small HTTP
API that the [frontend](../frontend) calls. It uses only the Java standard library; JUnit is used
for tests.

## Requirements

Java 21 or newer, and Maven.

## Build, run, and test

From this folder:

```bash
mvn package -DskipTests            # build target/quickdex-engine.jar
java -jar target/quickdex-engine.jar   # start the HTTP API on port 8080
mvn test                           # run the automated tests
```

The server is ready when it prints `Quickdex engine listening on http://localhost:8080`. To use
another port, pass it as an argument (`java -jar target/quickdex-engine.jar 9090`) or set `PORT`.

The engine also runs from the command line, without the web page (NFR3.0):

```bash
echo "Descent of Man" | java -cp target/quickdex-engine.jar edu.utdallas.quickdex.MasterControl
java -cp target/quickdex-engine.jar edu.utdallas.quickdex.MasterControl input.txt --search man
java -cp target/quickdex-engine.jar edu.utdallas.quickdex.MasterControl input.txt --csv
```

## Configuration

| Setting | Default | Purpose |
| ------- | ------- | ------- |
| `PORT` (or the first argument) | `8080` | Port for the HTTP API |
| `QUICKDEX_CORPUS` | [`corpus.txt`](src/main/resources/corpus.txt) | File of pages for the web index at startup: one per line, a URL then its description |
| `QUICKDEX_STATE_FILE` | `quickdex-state.properties` in the working directory | Writable file for shared URL deletions and click counts. Use the same path across restarts and a persistent volume for containers. |
| `QUICKDEX_ADMIN_KEY` | none (admin actions are open) | Secret that deleting a page (`DELETE /pages`) and setting a bid (`POST /bid`) need in the `X-Admin-Key` header. Always set it on a public server |

On startup the server rebuilds the shared index from the corpus, skips deleted URLs and restores click counts. Manually adding a deleted URL makes it eligible again with zero clicks. Online searches skip deleted URLs. Bids and temporary indexes last for the current process.

## Design patterns

Gang of Four patterns in the engine, each named in the class's Javadoc:

| Pattern | Where | What it gives |
| ------- | ----- | ------------- |
| Facade | `MasterControl` | One entry point (`run`, `search`, `suggest`, `delete`, `export`) for the server, the command line and the tests |
| Strategy (enum form) | `ResultOrder`, `SearchMode`, `Alphabetizer.Order` | Search and ordering rules chosen by a setting, with one `switch` to extend |
| Bridge | `InputMedium` and `OutputMedium` | The same pipeline behind the web page, the command line and the tests |
| Decorator | `LoggingMedium` in `MasterControl` | Logging around the real output, without changing it |
| Observer | `ModelListener`, with `MasterControl` as the subject | The model tells listeners when pages, clicks or bids change; `ChangeStream` passes each change to open browser pages (`GET /events`) |

The web app's Proxy and its model-view-controller structure are described in the
[frontend README](../frontend/README.md).

## Deploying

The [frontend](../frontend)'s live Vercel deployment needs a publicly reachable backend (Vercel
only builds and hosts the Next.js app). A [`Dockerfile`](Dockerfile) and a
[Render Blueprint](../../render.yaml) are included to deploy this backend to
[Render](https://render.com):

1. Push this repo to GitHub (already done) and sign in to Render with GitHub.
2. **New +** → **Blueprint** → pick this repository. Render reads [`render.yaml`](../../render.yaml)
   at the repo root, builds `search-engine/backend` with its `Dockerfile`, and deploys it as a free
   web service named `quickdex-backend`.
   Render asks for a value for `QUICKDEX_ADMIN_KEY`: choose a long random secret and keep it
   somewhere safe. Administrators type it into the Search page's admin tools.
3. Once it's live, copy its URL (e.g. `https://quickdex-backend.onrender.com`).
4. In the Vercel project's **Settings → Environment Variables**, set `QUICKDEX_BACKEND_URL` to that
   URL for the Production environment, then redeploy the frontend (a new env var needs a rebuild).

Render's free tier sleeps after inactivity, so the first request after a while can take a few
seconds to wake it. The same `Dockerfile` works on any container host (Railway, Fly.io, a VPS,
etc.) if you'd rather use one of those instead: build the image from `search-engine/backend`, run
it with the platform's `PORT` env var set, and point `QUICKDEX_BACKEND_URL` at it the same way.

## HTTP API

| Method and path | Purpose |
| --------------- | ------- |
| `GET /search?q=WORDS` | Pages that match the search words, best first, `limit` at a time (default 10) from `offset`. Add `index=ID` to search an index built with `POST /index`. |
| `GET /suggest?q=TYPED` | Suggested searches that complete what the user typed |
| `POST /pages` | Adds pages (one "URL description" line each) to the web index; known URLs are skipped |
| `POST /index` | Builds a new index from the posted text and streams an update after every line, as newline-delimited JSON. `delay=MS` slows it down for demos. |
| `GET /export?index=ID&format=csv\|txt` | Downloads an index as a file |
| `GET /stats` | Number of pages and index entries (add `index=ID` for a built index) |
| `GET /events` | Stays open and sends a server-sent event when pages are added or deleted, or a click or bid changes in the web index |
| `GET /health` | Reports that the server is running |

## Code layout

```
src/main/java/edu/utdallas/quickdex/
├── MasterControl.java      # Calls the other components once per line; logs each line
├── Input.java              # Reads, validates, and stores lines
├── LineStorage.java        # Stores the characters and words of every line
├── CircularShift.java      # Generates the circular shifts of each line
├── Alphabetizer.java       # Merges each line's shifts into the sorted index
├── Output.java             # Shows the index after every line; exports it
├── SearchEngine.java       # Finds and ranks matching pages; suggests searches
├── InputMedium.java, OutputMedium.java, TextInputMedium.java, QueueInputMedium.java
├── KwicEntry.java, PlacedEntry.java, SearchResult.java
└── api/                    # HTTP API: EngineServer, WebOutputMedium, Json
src/main/resources/corpus.txt   # Pages in the web index at startup
src/test/java/                  # JUnit tests, one class per component plus the HTTP API
```
