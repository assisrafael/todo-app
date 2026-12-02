export function TodoCount({ count, oob = false }: { count: number; oob?: boolean }) {
  return (
    <span id="todo-count" hx-swap-oob={oob ? 'true' : undefined}>
      <strong>{count}</strong> {count === 1 ? 'item' : 'items'} left
    </span>
  );
}
