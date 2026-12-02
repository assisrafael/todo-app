import type { Todo } from '../db.js';
import { MAX_TITLE_LENGTH } from '../validation.js';
import { ErrorMessage } from './ErrorMessage.js';

export function TodoEdit({ todo }: { todo: Todo }) {
  const target = `#todo-${todo.id}`;
  return (
    <li id={`todo-${todo.id}`} class="editing">
      <form
        hx-put={`/todos/${todo.id}`}
        hx-target={target}
        hx-swap="outerHTML"
        hx-trigger="submit, focusout from:find input"
      >
        <input
          type="text"
          name="title"
          value={todo.title}
          aria-label="Title"
          maxlength={MAX_TITLE_LENGTH}
          required
          autofocus
          onfocus="this.setSelectionRange(this.value.length, this.value.length)"
          hx-get={`/todos/${todo.id}`}
          hx-trigger="keydown[key=='Escape'] consume"
          hx-target={target}
          hx-swap="outerHTML"
        />
      </form>
      <ErrorMessage id={`error-${todo.id}`} />
    </li>
  );
}
