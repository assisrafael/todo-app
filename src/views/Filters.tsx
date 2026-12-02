import type { Filter } from '../db.js';

const LINKS: { filter: Filter; label: string }[] = [
  { filter: 'all', label: 'All' },
  { filter: 'active', label: 'Active' },
  { filter: 'completed', label: 'Completed' },
];

export const parseFilter = (value: string | undefined): Filter =>
  value === 'active' || value === 'completed' ? value : 'all';

export function Filters({ selected, oob = false }: { selected: Filter; oob?: boolean }) {
  return (
    <ul id="filters" hx-swap-oob={oob ? 'true' : undefined}>
      {LINKS.map(({ filter, label }) => {
        const url = filter === 'all' ? '/' : `/?filter=${filter}`;
        return (
          <li>
            <a
              href={url}
              class={filter === selected ? 'selected' : undefined}
              hx-get={url}
              hx-target="#todo-list"
              hx-swap="outerHTML"
              hx-push-url="true"
            >
              {label}
            </a>
          </li>
        );
      })}
    </ul>
  );
}
