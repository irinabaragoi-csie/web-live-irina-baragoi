
/*
 * Depanare T2 P3 - validarea datelor calendaristice
 *
 * Defect: Date.parse() acceptă anumite date imposibile,
 * de exemplu 2026-02-30, normalizându-le automat.
 *
 * Am creat un test care reproduce defectul (9/10 teste),
 * apoi am adăugat validarea calendaristică (10/10 teste).
 *
 * Commit reproducere:
 * https://github.com/irinabaragoi-csie/web-live-irina-baragoi/commit/65d39b6a3a5e4c8caa0c75aa6a40dc301bdb6605
 *
 * Commit remediere:
 * https://github.com/irinabaragoi-csie/web-live-irina-baragoi/commit/b4a1038697ce01cd638b8d7e42115a24a2027012
 *
 * Testul experimental este păstrat pe ramura:
 * t2-p3-debug-invalid-date
 */

function isValidCalendarDate(value) {
  // Extragem partea calendaristică YYYY-MM-DD.
  const datePart = value.slice(0, 10);

  // Verificăm formatul componentei calendaristice.
  if (!/^\d{4}-\d{2}-\d{2}$/.test(datePart)) {
    return false;
  }

  // Interpretăm ziua la miezul nopții UTC.
  const timestamp = Date.parse(`${datePart}T00:00:00Z`);

  if (Number.isNaN(timestamp)) {
    return false;
  }

  // Respingem datele normalizate automat de JavaScript.
  return new Date(timestamp).toISOString().slice(0, 10) === datePart;
}

export function normalizeEvents(events) {
  // Cerința 1: verificăm dacă intrarea este un tablou.
  if (!Array.isArray(events)) {
    throw new TypeError('events trebuie să fie un tablou');
  }

  // Cerința 2: validăm fiecare eveniment și construim obiecte noi.
  const normalized = events.map((event, index) => {
    const fields = ['id', 'occurredAt', 'active', 'durationMs'];

    // Evenimentul trebuie să fie un obiect, nu null sau tablou.
    const validObject =
      event !== null &&
      typeof event === 'object' &&
      !Array.isArray(event);

    // Fiecare câmp obligatoriu trebuie să aparțină obiectului.
    const ownFields =
      validObject &&
      fields.every((field) => Object.hasOwn(event, field));

    // Cerința 3: validăm tipurile fără conversii automate.
    if (!ownFields ||
        typeof event.id !== 'string' ||
        typeof event.occurredAt !== 'string' ||
        Number.isNaN(Date.parse(event.occurredAt)) ||
        !isValidCalendarDate(event.occurredAt) ||
        typeof event.active !== 'boolean' ||
        typeof event.durationMs !== 'number' ||
        !Number.isFinite(event.durationMs)) {
      throw new TypeError(`eveniment invalid la indexul ${index}`);
    }

    // Cerința 4: copiem doar câmpurile acceptate.
    // Nu păstrăm referințe la obiectul de intrare.
    return {
      id: event.id,
      occurredAt: event.occurredAt,
      active: event.active,
      durationMs: event.durationMs,
    };
  });

  // Cerința 5: sortăm tabloul nou, fără a modifica intrarea.
  normalized.sort((a, b) => {
    const difference =
      Date.parse(a.occurredAt) - Date.parse(b.occurredAt);

    if (difference !== 0) {
      return difference;
    }

    // La aceeași dată, ordonăm după ID.
    return a.id.localeCompare(b.id);
  });

  // Cerința 6: returnăm evenimentele validate și ordonate.
  return normalized;
}

export function summarizeEvents(events) {
  // Cerința 1: agregăm evenimentele deja normalizate.
  return events.reduce(
    (summary, event) => {
      // Cerința 2: numărăm doar evenimentele active.
      if (event.active === true) {
        summary.activeCount += 1;
      }

      // Cerința 3: adunăm duratele numerice.
      summary.totalDurationMs += event.durationMs;

      return summary;
    },

    // Cerința 4: valorile inițiale ale sumarului.
    {
      activeCount: 0,
      totalDurationMs: 0,
    }
  );
}
