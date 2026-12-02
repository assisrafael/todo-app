# demo-todo-app

A small todo app: server-rendered HTML with [htmx](https://htmx.org) for the interactivity. You can add, edit inline, complete and delete todos, filter them (all / active / completed), toggle everything at once and clear the completed ones. Built by the ai-works task pool.

## Tech stack

- [Hono](https://hono.dev) web framework, served with `@hono/node-server`
- Hono JSX for server-side rendered views (no client framework)
- [htmx](https://htmx.org) for partial page updates (served from `public/`)
- SQLite through Node's built-in `node:sqlite` module (no native dependency)
- TypeScript, run with `tsx`; tests with `node:test`; ESLint and Prettier

## Setup

Requires a Node.js version that ships `node:sqlite` (Node 22.5+; Node 24+ recommended) and npm.

```sh
npm install
npm start        # http://localhost:3000
```

## Scripts

| Script                 | What it does                                                       |
| ---------------------- | ------------------------------------------------------------------ |
| `npm run dev`          | Start the server with file watching and restart on changes (`tsx`) |
| `npm start`            | Start the server (`tsx src/index.ts`)                              |
| `npm run build`        | Compile TypeScript to `dist/` with `tsc`                           |
| `npm run typecheck`    | Type-check without emitting (`tsc --noEmit`)                       |
| `npm test`             | Run the test suite (`node --test` through `tsx`)                   |
| `npm run lint`         | Lint with ESLint                                                   |
| `npm run format`       | Format all files with Prettier (writes changes)                    |
| `npm run format:check` | Check formatting without writing                                   |

`npm start` runs the TypeScript sources directly, so `build` is only needed to check that the project compiles; `dist/` is not used to run the app.

## Environment variables

| Variable  | Default    | Meaning                                          |
| --------- | ---------- | ------------------------------------------------ |
| `PORT`    | `3000`     | Port the HTTP server listens on                  |
| `DB_PATH` | `todos.db` | Path of the SQLite file (created on first start) |

Example: `PORT=8080 DB_PATH=/tmp/todos.db npm start`

## Project structure

```
src/
  index.ts        Entry point: reads PORT and starts the server
  app.tsx         createApp(): routes and htmx response fragments
  db.ts           SQLite access: schema and todo queries
  validation.ts   Title validation (trimming, length limit)
  views/          Hono JSX components (Layout, TodoList, TodoItem, TodoEdit,
                  Filters, TodoCount, BulkActions, ErrorMessage)
public/           Static assets served under /static (htmx, app.js, styles.css)
test/             Route and database tests
```

## Routes

| Method   | Path                | Description                                                                                  |
| -------- | ------------------- | -------------------------------------------------------------------------------------------- |
| `GET`    | `/`                 | The page. `?filter=active` or `completed` filters the list; htmx requests get only fragments |
| `POST`   | `/todos`            | Create a todo from the `title` form field (`422` with an error message if invalid)           |
| `POST`   | `/todos/toggle-all` | Mark all completed if any is active, otherwise all active                                    |
| `DELETE` | `/todos/completed`  | Remove all completed todos                                                                   |
| `POST`   | `/todos/:id/toggle` | Toggle one todo's completed state (`404` if unknown)                                         |
| `GET`    | `/todos/:id`        | Render one todo (used to cancel an edit)                                                     |
| `GET`    | `/todos/:id/edit`   | Render the inline edit form for a todo                                                       |
| `PUT`    | `/todos/:id`        | Update the title from the `title` form field (`422` if invalid, `404` if unknown)            |
| `DELETE` | `/todos/:id`        | Delete a todo (`404` if unknown)                                                             |
| `GET`    | `/static/*`         | Static files from `public/`                                                                  |

Bulk actions (`toggle-all`, `completed`) return the list for the current filter, taken from the `HX-Current-URL` header, plus out-of-band updates of the items-left counter and the "Clear completed" button (hidden when nothing is completed).
