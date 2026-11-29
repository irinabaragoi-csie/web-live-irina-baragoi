
export function compileRule(definition) {
  // Cerința 1: definiția trebuie să fie un obiect.
  if (definition === null ||
      typeof definition !== 'object' ||
      Array.isArray(definition)) {
    throw new TypeError('Regula trebuie să fie un obiect');
  }

  // Cerința 2: identificăm tipul regulii.
  const compositeTypes = ['all', 'any', 'not'].filter(
    (key) => Object.hasOwn(definition, key)
  );

  const hasLeafFields = ['field', 'operator', 'value'].some(
    (key) => Object.hasOwn(definition, key)
  );

  // O regulă nu poate combina forme incompatibile.
  if (compositeTypes.length > 1 ||
      (compositeTypes.length === 1 && hasLeafFields)) {
    throw new TypeError('Definiție de regulă ambiguă');
  }

  // Cerința 3: compilăm regulile compuse.
  if (compositeTypes.length === 1) {
    if (Object.keys(definition).length !== 1) {
      throw new TypeError('Forma regulii compuse este invalidă');
    }

    const type = compositeTypes[0];

    // NOT: inversăm rezultatul regulii copil.
    if (type === 'not') {
      const predicate = compileRule(definition.not);
      return (record) => !predicate(record);
    }

    const children = definition[type];

    // ALL și ANY trebuie să conțină cel puțin o regulă.
    if (!Array.isArray(children) || children.length === 0) {
      throw new TypeError('Lista de reguli nu poate fi goală');
    }

    // Compilăm regulile copil o singură dată.
    const predicates = children.map(
      (child) => compileRule(child)
    );

    
    // Depanare T2 P2:
    // Am înlocuit temporar every() cu forEach() pentru a reproduce defectul.
    // forEach() returnează undefined și nu oprește evaluarea la primul false.
    // Testul de regresie a demonstrat accesarea proprietății danger.

    // Commit reproducere:
    // https://github.com/irinabaragoi-csie/web-live-irina-baragoi/commit/e42a556cc1310e9ae482eb4edbba2b0a754ecf1c

    // Commit remediere:
    // https://github.com/irinabaragoi-csie/web-live-irina-baragoi/commit/6387e7cb4d2a1ee66f6a2544ff1c30b1033d1842

    // Soluție: every() returnează un boolean și scurtcircuitează evaluarea.
    if (type === 'all') {
      return (record) =>
        predicates.every((predicate) => predicate(record));
    }

    return (record) =>
      predicates.some((predicate) => predicate(record));
  }

  // Cerința 4: validăm structura unei reguli simple.
  if (Object.keys(definition).length !== 3 ||
      !Object.hasOwn(definition, 'field') ||
      !Object.hasOwn(definition, 'operator') ||
      !Object.hasOwn(definition, 'value') ||
      typeof definition.field !== 'string' ||
      definition.field.trim() === '') {
    throw new TypeError('Definiție de regulă simplă invalidă');
  }

  const { field, operator, value } = definition;

  // Cerința 5: egalitate strictă.
  if (operator === 'equals') {
    return (record) => record[field] === value;
  }

  // Cerința 6: comparație numerică, fără conversie.
  if (operator === 'atLeast') {
    if (!Number.isFinite(value)) {
      throw new TypeError('Valoarea trebuie să fie numerică');
    }

    return (record) =>
      typeof record[field] === 'number' &&
      record[field] >= value;
  }

  // Cerința 7: verificăm apartenența la un tablou.
  if (operator === 'includes') {
    return (record) =>
      Array.isArray(record[field]) &&
      record[field].includes(value);
  }

  // Orice alt operator este invalid.
  throw new TypeError('Operator neacceptat');
}



export function evaluateRecords(records, definition) {
  // Cerința 1: verificăm dacă înregistrările formează un tablou.
  if (!Array.isArray(records)) {
    throw new TypeError('records trebuie să fie un tablou');
  }

  // Cerința 2: compilăm regula o singură dată.
  const predicate = compileRule(definition);

  // Cerința 3: pregătim listele cu rezultatele.
  const matchedIds = [];
  const rejectedIds = [];

  // Cerința 4: evaluăm fiecare înregistrare în ordinea inițială.
  for (const record of records) {
    if (predicate(record)) {
      matchedIds.push(record.id);
    } else {
      rejectedIds.push(record.id);
    }
  }

  // Cerința 5: returnăm cele două liste.
  return {
    matchedIds,
    rejectedIds,
  };
}
