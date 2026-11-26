export function normalizeContract(operation, legacyResult) {
  if (operation === 'list') {
    // Păstrăm datele și corectăm tipul de conținut în copia pentru client.
    return {
      ...legacyResult,
      headers: {
        ...legacyResult.headers,
        'content-type': 'application/json; charset=utf-8',
      },
    };
  }

  if (operation === 'missing') {
    // Traducem rezultatul intern în eroarea publică pentru un indiciu lipsă.
    return {
      status: 404,
      headers: {},
      body: {
        error: {
          code: 'clue_not_found',
          message: 'Indiciul nu a fost găsit',
        },
      },
    };
  }

  // Crearea reușită are deja formatul cerut.
  return legacyResult;
}