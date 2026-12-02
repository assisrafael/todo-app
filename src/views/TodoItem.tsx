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
      <span
        class="title"
        hx-get={`/todos/${todo.id}/edit`}
        hx-trigger="dblclick"
        hx-target={`#todo-${todo.id}`}
        hx-swap="outerHTML"
      >
        {todo.title}
      </span>
      <button
        type="button"
        hx-delete={`/todos/${todo.id}`}
        hx-target={`#todo-${todo.id}`}
        hx-swap="outerHTML"
        aria-label="Delete"
      >
        Delete
      </button>
    </li>
  );
}
