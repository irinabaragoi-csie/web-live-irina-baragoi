import assert from 'node:assert/strict';
import test from 'node:test';
import { normalizeEvents } from '../src/safe-normalizer.js';

test('respinge data calendaristica imposibila', () => {
  const event = {
    id: 'D-1',
    occurredAt: '2026-02-30T00:00:00Z',
    active: true,
    durationMs: 1
  };

  // Demonstrăm că Date.parse acceptă data invalidă.
  assert.equal(Number.isNaN(Date.parse(event.occurredAt)), false);

  // Contractul dorit: normalizarea trebuie să o respingă.
  assert.throws(
    () => normalizeEvents([event]),
    /eveniment invalid la indexul 0/
  );
});
