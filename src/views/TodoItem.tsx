import type { Todo } from '../db.js';

export function TodoItem({ todo }: { todo: Todo }) {
  return (
    <li id={`todo-${todo.id}`} class={todo.completed ? 'completed' : undefined}>
      <span class="title">{todo.title}</span>
    </li>
  );
}
