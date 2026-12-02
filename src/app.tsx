import { Hono, type Context } from 'hono';
import { serveStatic } from '@hono/node-server/serve-static';
import {
  createDb,
  clearCompleted,
  countActive,
  countCompleted,
  createTodo,
  deleteTodo,
  getTodo,
  listTodos,
  setAllCompleted,
  setCompleted,
  updateTodoTitle,
  type Db,
} from './db.js';
import { ClearCompleted, ToggleAll } from './views/BulkActions.js';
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

  const counters = () => (
    <>
      <TodoCount count={countActive(db)} oob />
      <ClearCompleted count={countCompleted(db)} oob />
    </>
  );

  // The filter in effect is the one in the page URL htmx sends along.
  const currentFilter = (c: Context) => {
    try {
      const url = new URL(c.req.header('HX-Current-URL') ?? '', 'http://localhost');
      return parseFilter(url.searchParams.get('filter') ?? undefined);
    } catch {
      return parseFilter(undefined);
    }
  };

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
          <ClearCompleted count={countCompleted(db)} oob />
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
        <ToggleAll />
        <TodoList todos={todos} />
        <footer>
          <TodoCount count={countActive(db)} />
          <Filters selected={filter} />
          <ClearCompleted count={countCompleted(db)} />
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
        {counters()}
      </>,
      201,
    );
  });

  app.post('/todos/toggle-all', (c) => {
    setAllCompleted(db, countActive(db) > 0);
    return c.html(
      <>
        <TodoList todos={listTodos(db, currentFilter(c))} />
        {counters()}
      </>,
    );
  });

  app.delete('/todos/completed', (c) => {
    clearCompleted(db);
    return c.html(
      <>
        <TodoList todos={listTodos(db, currentFilter(c))} />
        {counters()}
      </>,
    );
  });

  app.post('/todos/:id/toggle', (c) => {
    const todo = getTodo(db, Number(c.req.param('id')));
    if (!todo) return c.text('Not found', 404);
    const updated = setCompleted(db, todo.id, !todo.completed)!;
    return c.html(
      <>
        <TodoItem todo={updated} />
        {counters()}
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
    return c.html(counters());
  });

  return app;
}
