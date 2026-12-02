import { Hono } from 'hono';
import { serveStatic } from '@hono/node-server/serve-static';
import {
  createDb,
  countActive,
  createTodo,
  deleteTodo,
  getTodo,
  listTodos,
  setCompleted,
  updateTodoTitle,
  type Db,
} from './db.js';
import { Filters, parseFilter } from './views/Filters.js';
import { ErrorMessage } from './views/ErrorMessage.js';
import { validateTitle, MAX_TITLE_LENGTH } from './validation.js';
import { Layout } from './views/Layout.js';
import { TodoEdit } from './views/TodoEdit.js';
import { TodoCount } from './views/TodoCount.js';
import { TodoItem } from './views/TodoItem.js';
import { TodoList } from './views/TodoList.js';

export interface Deps {
  db: Db;
}

export function createApp(deps: Partial<Deps> = {}) {
  const db = deps.db ?? createDb();
  const app = new Hono();

  app.use(
    '/static/*',
    serveStatic({ root: './public', rewriteRequestPath: (p) => p.replace(/^\/static/, '') }),
  );

  app.get('/', (c) => {
    const filter = parseFilter(c.req.query('filter'));
    const todos = listTodos(db, filter);
    const isHtmx = c.req.header('HX-Request') === 'true';
    if (isHtmx && c.req.header('HX-History-Restore-Request') !== 'true') {
      return c.html(
        <>
          <TodoList todos={todos} />
          <Filters selected={filter} oob />
          <TodoCount count={countActive(db)} oob />
        </>,
      );
    }
    return c.html(
      <Layout>
        <h1>Todos</h1>
        <form
          hx-post="/todos"
          hx-target="#todo-list"
          hx-swap="beforeend"
          hx-on--after-request="if (event.detail.successful) this.reset()"
        >
          <input
            type="text"
            name="title"
            placeholder="What needs to be done?"
            maxlength={MAX_TITLE_LENGTH}
            autofocus
            required
          />
          <button type="submit">Add</button>
        </form>
        <ErrorMessage />
        <TodoList todos={todos} />
        <footer>
          <TodoCount count={countActive(db)} />
          <Filters selected={filter} />
        </footer>
      </Layout>,
    );
  });

  app.post('/todos', async (c) => {
    const body = await c.req.parseBody();
    const result = validateTitle(body.title);
    if (!result.ok) {
      c.header('HX-Retarget', '#error');
      c.header('HX-Reswap', 'outerHTML');
      return c.html(<ErrorMessage message={result.error} />, 422);
    }
    return c.html(
      <>
        <TodoItem todo={createTodo(db, result.title)} />
        <TodoCount count={countActive(db)} oob />
      </>,
      201,
    );
  });

  app.post('/todos/:id/toggle', (c) => {
    const todo = getTodo(db, Number(c.req.param('id')));
    if (!todo) return c.text('Not found', 404);
    const updated = setCompleted(db, todo.id, !todo.completed)!;
    return c.html(
      <>
        <TodoItem todo={updated} />
        <TodoCount count={countActive(db)} oob />
      </>,
    );
  });

  app.get('/todos/:id/edit', (c) => {
    const todo = getTodo(db, Number(c.req.param('id')));
    if (!todo) return c.text('Not found', 404);
    return c.html(<TodoEdit todo={todo} />);
  });

  app.get('/todos/:id', (c) => {
    const todo = getTodo(db, Number(c.req.param('id')));
    if (!todo) return c.text('Not found', 404);
    return c.html(<TodoItem todo={todo} />);
  });

  app.put('/todos/:id', async (c) => {
    const id = Number(c.req.param('id'));
    if (!getTodo(db, id)) return c.text('Not found', 404);
    const body = await c.req.parseBody();
    const result = validateTitle(body.title);
    if (!result.ok) {
      c.header('HX-Retarget', `#error-${id}`);
      c.header('HX-Reswap', 'outerHTML');
      return c.html(<ErrorMessage id={`error-${id}`} message={result.error} />, 422);
    }
    return c.html(<TodoItem todo={updateTodoTitle(db, id, result.title)!} />);
  });

  app.delete('/todos/:id', (c) => {
    if (!deleteTodo(db, Number(c.req.param('id')))) return c.text('Not found', 404);
    return c.html(<TodoCount count={countActive(db)} oob />);
  });

  return app;
}
