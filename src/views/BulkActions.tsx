export function ToggleAll() {
  return (
    <button
      type="button"
      id="toggle-all"
      hx-post="/todos/toggle-all"
      hx-target="#todo-list"
      hx-swap="outerHTML"
    >
      Mark all complete
    </button>
  );
}

export function ClearCompleted({ count, oob = false }: { count: number; oob?: boolean }) {
  return (
    <button
      type="button"
      id="clear-completed"
      hidden={count === 0}
      hx-delete="/todos/completed"
      hx-target="#todo-list"
      hx-swap="outerHTML"
      hx-swap-oob={oob ? 'true' : undefined}
    >
      Clear completed
    </button>
  );
}
