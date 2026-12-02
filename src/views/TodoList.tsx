import type { Todo } from '../db.js';
import { TodoItem } from './TodoItem.js';

export function TodoList({ todos }: { todos: Todo[] }) {
  return (
    <ul id="todo-list">
      {todos.map((todo) => (
        <TodoItem todo={todo} />
      ))}
    </ul>
  );
}
