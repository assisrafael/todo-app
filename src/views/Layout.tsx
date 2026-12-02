import type { Child } from 'hono/jsx';

export function Layout({ title = 'Todos', children }: { title?: string; children?: Child }) {
  return (
    <html lang="en">
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>{title}</title>
        <link rel="stylesheet" href="/static/styles.css" />
        <script src="/static/htmx.min.js"></script>
        <script src="/static/app.js" defer></script>
      </head>
      <body>
        <main>{children}</main>
      </body>
    </html>
  );
}
