# demo-todo-app

A todo app built with Hono and htmx. Built by the ai-works task pool.

## Bulk actions

- `POST /todos/toggle-all` marks all todos completed if any is active, otherwise all active. Returns the list for the current filter (taken from `HX-Current-URL`) plus out-of-band counter and "Clear completed" button.
- `DELETE /todos/completed` removes completed todos and returns the same fragments. The button is hidden when nothing is completed.
