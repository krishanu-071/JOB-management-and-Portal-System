# Job Portal

A simple job portal web app implemented as a college project. The goal of this repository is to demonstrate practical uses of data structures and algorithms for search, matching and recommendations in a small, file-backed Node.js application.

This README explains how to run the project, the available features, and — most importantly — the algorithms and data structures used for:
- the search engine (prefix trie)
- job matching (Jaccard-based skill similarity)
- recommendation engine (collaborative filtering over applications)

This is intentionally lightweight and educational rather than production-ready.

---

## Quick start

Prerequisites

- Node.js 14+ (the code uses ES modules)

Run locally

```powershell
# from project root
npm install   # (optional; project has no external deps but run if you add any)
npm run dev   # starts server with node --watch server.js
# or
npm start     # runs node server.js
```

Open http://localhost:3000 in your browser.

---

## Main features

- User registration and login (simple, file-backed)
- Employers: create / edit / delete job posts (modal UI)
- Job seekers: browse/search jobs, apply for jobs, track applications, edit profile (skills)
- Search API (prefix search + advanced filters)
- Job matching (skill-based matching)
- Recommendations (simple collaborative filtering + popularity fallback)

---

## Project layout (important files)

- `server.js` — tiny HTTP server + API routing
- `main.js` — core business logic (JobPortal class)
- `utils/FileDB.js` — JSON file-based storage used for `data/*.json`
- `algorithms/SearchEngine.js` — trie-based search index and advanced filters
- `algorithms/JobMatcher.js` — job matching algorithm (skill similarity)
- `algorithms/RecommendationEngine.js` — collaborative filtering recommendations
- `public/` — frontend (plain HTML/CSS/vanilla JS)
- `data/` — JSON files used as the database (jobs.json, users.json, applications.json)

---

## Data persistence

This project uses a tiny file-backed database implemented in `utils/FileDB.js`. Each collection is a JSON file in `data/` (e.g. `users.json`, `jobs.json`). `FileDB` provides simple CRUD (insert/find/findOne/update/delete) and generates integer IDs.

Notes:

- This approach is fine for a demo or a classroom project but is not suitable for concurrent production use.
- The data files are human-readable and easy to inspect / seed with `scripts/initDatabase.js`.

---

## Algorithms and data structures (dive deep)

This section documents the main algorithms and data structures used in the project. Since this is the educational focus of the project, I describe them with rationale and complexity notes.

### 1) Search Engine — Prefix Trie (used for fast token/prefix lookup)

File: `algorithms/SearchEngine.js`

Summary

- The search index is a character-level prefix trie implemented using nested `Map` objects. Each node is a `Map` keyed by characters; nodes also contain a special key (`'jobs'`) that stores a `Set` of job IDs that have tokens going through that node. The engine indexes multiple job fields: `title`, `company`, `category`, `description` and `requirements`.

Why a trie?

- Tries make prefix lookups very fast (O(m) where m is length of the query token). For example, typing "Rea" will match tokens like `react` because job IDs are stored at every intermediate node.

How it works

1. Tokenization: strings are tokenized using a regex that extracts word-like tokens (alphanumeric), and tokens are lower-cased. Example: "Senior Frontend (React)" -> ["senior","frontend","react"].
2. Indexing: each token is inserted into the trie character-by-character. At each node we keep a `Set` of job IDs that include a word with that prefix.
3. Searching: a query is split into words; each word is walked down the trie. If the node exists and has a `jobs` set, those job IDs are returned (unioned across words).
4. Advanced filtering: after retrieving candidate job IDs via the trie search, additional filters are applied (location, category, min/max salary, and a skills filter which matches if the job requirements include at least one requested skill).

Snapshot & debugging helpers

- The engine exposes `visualizeTrie(options)` and `printTrie(options)` to inspect the trie; this is helpful when debugging or demonstrating how prefixes map to job IDs.

Complexity

- Index build: O(total_characters_in_tokens)
- Single token search: O(m) where m is token length (walk down trie)
- Memory: roughly proportional to total characters across tokens plus bookkeeping for job ID sets.

Limitations

- This in-memory trie is rebuilt on job changes and is not persisted. For large datasets a persistent inverted index or database-backed search (Elasticsearch, etc.) would be required.

### 2) Job Matching — Skill overlap (Jaccard similarity)

File: `algorithms/JobMatcher.js`

Summary

- Matching is performed by comparing the job's requirements against the user's skills using a similarity score based on the Jaccard index (|intersection| / |union|). The result is a score between 0 and 1; higher values indicate better matches.

Why Jaccard?

- Jaccard is a simple, interpretable set-similarity metric that works well when both job requirements and user skills are represented as sets of discrete tokens (skill names).

How it works

1. Normalize strings to lowercase.
2. Convert job requirements and user skills into sets.
3. Compute intersection and union and return intersection_size / union_size.
4. Jobs are scored and sorted; the code returns the top N matches.

Notes on implementation

- The implementation includes a small `quickSort` helper (recursive) to sort matches by score; after sorting the top-N items are returned.

Complexity

- Scoring one job: O(r + s) where r = number of requirements, s = number of user skills.
- Ranking over all jobs: O(n * (r + s) + n log n) dominated by scoring and sorting.

Limitations and extensions

- The simple Jaccard score treats all skills equally. A weighted scheme (e.g., required vs preferred skills, or TF-IDF style weighting) could improve quality.

### 3) Recommendation Engine — Collaborative filtering over applications

File: `algorithms/RecommendationEngine.js`

Summary

- Recommendations are based on collaborative filtering using application history. If a user has no applications, a popularity-based fallback (jobs with most applications) is returned.

How it works

1. Gather the set of job IDs the current user has applied for.
2. For each other user, compute a Jaccard similarity between the sets of applied job IDs.
3. Take the most similar users (top-k), collect jobs they applied to that the current user hasn't, and return those jobs (top-N).

Complexity

- Let A be total applications, U be number of users. Computing similarity requires scanning applications per user; complexity is roughly O(U * avg_apps_per_user) to compute similarities.

Limitations

- This is a simple user-based collaborative filter. It assumes past applications are a meaningful signal of preference. It can be improved with item-based collaborative filtering, matrix-factorization, or hybrid models mixing content similarity (skills) with collaborative signals.

---

## API (selected endpoints)

- `POST /api/register` — create a user
- `POST /api/login` — login (returns user object)
- `GET /api/jobs` — search jobs (query params: query, location, skills, minSalary, maxSalary, category)
- `POST /api/jobs` — create a job (employer)
- `POST /api/jobs/update` — update job (employer)
- `POST /api/jobs/delete` — delete job (employer)
- `POST /api/apply` — apply for a job
- `GET /api/applications` — get a user's applications
- `POST /api/users/update` — update user profile (name, password, skills)

Refer to `server.js` for complete routing logic.

---

## Frontend

- The frontend is plain HTML/CSS/vanilla JS in `public/`. It demonstrates a minimal SPA-like navigation (`public/js/ui.js`) and modular JS for auth, jobs, and employer actions.

UX notes

- Job posting / editing is done with a modal.
- Search uses the trie index on the server; additional filters are applied after trie lookup.

---

## Limitations (important for grading)

- File-based persistence (`data/*.json`) — not safe for concurrent writes.
- No authentication tokens / sessions — the server returns user objects directly (for a student demo). In a production app you'd use sessions or JWT with password hashing.
- Simple algorithms (intentionally) — educational focus, clear interfaces for replacing with more advanced models.

---

## Suggested next steps (optional)

- Add password hashing and session/JWT-based auth
- Replace FileDB with a proper database (SQLite/Postgres) or add optimistic locking
- Improve recommendation quality by mixing content-based matching (skills) with collaborative filtering
- Persist search index or move to a proper search engine if dataset grows

---

## Credits

College student project. Author: Krishanu Das

Enjoy exploring the algorithms — this repo is intentionally simple so you can read and modify core components easily.
