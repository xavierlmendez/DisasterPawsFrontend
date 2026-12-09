'use client';

import { useEffect, useState } from 'react';
import { getReunionCount, listOpenDisasters } from '@/lib/api/disasters';
import type { Disaster } from '@/lib/types/common';

type Line = { disaster: Pick<Disaster, 'id' | 'name'>; count: number };

/**
 * "Pets home: N" for the disaster the queue is showing. The queue has no disaster picker yet and shows every
 * open disaster, so there is one line per open disaster, named when there is more than one. If anything fails
 * to load, nothing is shown: the count is not worth an error on this page.
 */
export function PetsHome() {
  const [lines, setLines] = useState<Line[] | null>(null);

  useEffect(() => {
    let current = true;
    void (async () => {
      const disasters = await listOpenDisasters();
      if (disasters.type !== 'ok') return;
      const counts = await Promise.all(disasters.data.map((d) => getReunionCount(d.id)));
      const loaded: Line[] = [];
      disasters.data.forEach((d, i) => {
        const c = counts[i];
        if (c.type === 'ok') loaded.push({ disaster: d, count: c.data.count });
      });
      if (current) setLines(loaded);
    })();
    return () => {
      current = false;
    };
  }, []);

  if (!lines || lines.length === 0) return null;
  const named = lines.length > 1;
  return (
    <ul className="mb-6 flex flex-col gap-1 text-base text-muted">
      {lines.map((l) => (
        <li key={l.disaster.id}>{named ? `Pets home in ${l.disaster.name}: ${l.count}` : `Pets home: ${l.count}`}</li>
      ))}
    </ul>
  );
}
