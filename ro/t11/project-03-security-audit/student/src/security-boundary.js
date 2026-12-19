// Functie auxiliara pentru validarea URL-urilor.
function parseUrl(value) {
  try {
    return new URL(value);
  } catch {
    return null;
  }
}

// Cerinta 1 - Configurarea secretului si a originilor permise.
export function loadSecurityConfig(env) {
  const secret = env.APP_SESSION_SECRET;
  const list = env.APP_TRUSTED_ORIGINS;

  if (typeof secret !== "string" || !secret.trim() ||
      Buffer.byteLength(secret, "utf8") < 32) {
    throw new Error("Secret de sesiune invalid");
  }

  if (typeof list !== "string" || !list.trim()) {
    throw new Error("Lipsește lista de origini");
  }

  const trustedOrigins = new Set();

  for (const item of list.split(",")) {
    const origin = item.trim();
    const url = parseUrl(origin);

    if (!url || !["http:", "https:"].includes(url.protocol) ||
        url.origin !== origin || url.hostname.includes("*")) {
      throw new Error("Origine invalidă");
    }

    trustedOrigins.add(origin);
  }

  // Secretul ramane accesibil serverului, dar nu apare in JSON.
  return Object.defineProperty({ trustedOrigins }, "sessionSecret", {
    value: secret
  });
}

// Cerinta 2 - CORS cu verificarea exacta a originii.
export function corsForTrustedOrigin({ trustedOrigins }) {
  return function (request, response, next) {
    const origin = request.get("Origin");
    response.vary("Origin");

    // Cererile fara Origin pot continua.
    if (origin === undefined) {
      return next();
    }

    // Respingem originile care nu apar in lista permisa.
    if (!trustedOrigins.has(origin)) {
      return response.status(403).json({
        error: {
          code: "origin_forbidden",
          message: "Origine nepermisă"
        }
      });
    }

    response.set("Access-Control-Allow-Origin", origin);
    response.set("Access-Control-Allow-Credentials", "true");

    // Tratarea cererilor preflight.
    if (request.method === "OPTIONS") {
      response.set(
        "Access-Control-Allow-Methods",
        "GET, HEAD, PATCH, OPTIONS"
      );

      response.set(
        "Access-Control-Allow-Headers",
        "Content-Type, Authorization, X-CSRF-Token"
      );

      return response.status(204).end();
    }

    return next();
  };
}

// Cerinta 3 - Protectia CSRF pentru autentificarea prin cookie.
export function requireCsrf({ compareTokens }) {
  return function (request, response, next) {
    const safe = ["GET", "HEAD", "OPTIONS", "TRACE"]
      .includes(request.method);

    if (safe || request.authMethod !== "cookie") {
      return next();
    }

    const expected = request.sessionCsrfToken;
    const supplied = request.get("X-CSRF-Token") ?? "";

    // Folosim comparatorul furnizat de profesor.
    if (!expected || !compareTokens(expected, supplied)) {
      return response.status(403).json({
        error: {
          code: "csrf_failed",
          message: "Token CSRF invalid"
        }
      });
    }

    return next();
  };
}

// Cerinta 4 - Prevenirea SQL Injection prin parametrizare.
export function buildProfileSearch(term) {
  const text = typeof term === "string" ? term.trim() : "";

  if (!text || text.length > 80) {
    const error = new Error("Termen de căutare invalid");
    error.status = 400;
    throw error;
  }

  return {
    sql: "SELECT id, name, biography, avatar_url AS avatarUrl FROM profiles WHERE name LIKE ? ORDER BY name",
    parameters: [`%${text}%`]
  };
}

// Cerinta 5 - Codificarea caracterelor speciale din textul HTML.
function escapeText(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

// Randarea profilului si prevenirea XSS.
export function renderProfileCard(profile) {
  const url = parseUrl(profile.avatarUrl);

  // Acceptam doar URL-uri HTTPS sau imaginea locala implicita.
  const avatar = url?.protocol === "https:"
    ? url.href
    : "/assets/avatar-placeholder.svg";

  // Codificarea suplimentara pentru atributul HTML.
  const src = escapeText(avatar)
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");

  return `<article><img src="${src}"><h2>${escapeText(profile.name)}</h2><p>${escapeText(profile.biography)}</p></article>`;
}

/*
 * Depanare / extensie - Validarea originii CORS
 *
 * Ramura experimentala: t11-p3-debug-cors
 *
 * Commit implementare corecta: f0c33cb
 * Commit cu greseala intentionata: a2137e0
 *
 * Am inlocuit temporar verificarea exacta a originii
 * cu o verificare bazata pe sufix, folosind metoda endsWith.
 *
 * Rezultatele experimentului izolat:
 *
 * https://app.example.test
 * - Verificare prin sufix: true
 * - Verificare exacta: true
 *
 * https://notexample.test
 * - Verificare prin sufix: true
 * - Verificare exacta: false
 *
 * Explicatie:
 * Verificarea prin sufix accepta inclusiv domenii diferite
 * care se termina cu aceeasi secventa de caractere.
 * Astfel, o origine care nu apartine listei de incredere
 * poate fi acceptata incorect.
 *
 * Dupa introducerea greselii, doar 1 din cele 3 teste
 * de regresie a trecut.
 *
 * Remediere:
 * Am restaurat verificarea exacta prin trustedOrigins.has,
 * care compara originea completa, inclusiv protocolul,
 * numele gazdei si portul.
 *
 * Rezultate dupa remediere:
 * - Baseline: 3/3
 * - Objective: 6/6
 * - Regression: 3/3
 * - Total: 12/12
 */