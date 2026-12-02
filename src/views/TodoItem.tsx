import type { Todo } from '../db.js';

export function TodoItem({ todo }: { todo: Todo }) {
  return (
    <li id={`todo-${todo.id}`} class={todo.completed ? 'completed' : undefined}>
      <input
        type="checkbox"
        checked={todo.completed}
        hx-post={`/todos/${todo.id}/toggle`}
        hx-target={`#todo-${todo.id}`}
        hx-swap="outerHTML"
        aria-label="Completed"
      />
      <span class="title">{todo.title}</span>
    </li>
  );
}
