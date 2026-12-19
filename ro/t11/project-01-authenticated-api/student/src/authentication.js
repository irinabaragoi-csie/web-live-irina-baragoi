import { toPrincipal } from "./repository.js";

// Acelasi raspuns pentru toate refuzurile de autentificare.
function denyAccess(response) {
  response.set("WWW-Authenticate", "Bearer");
  return response.status(401).json({
    error: {
      code: "authentication_required",
      message: "Autentificare necesară"
    }
  });
}

export function createAuthentication({ repository, now = () => new Date() }) {
  return async function authenticate(request, response, next) {
    // Cerinta 1 - Acceptam tokenul numai din antetul Authorization.
    const header = request.get("Authorization");

    if (typeof header !== "string") {
      return denyAccess(response);
    }

    const match = /^Bearer ([A-Za-z0-9_-]{43})$/i.exec(header);

    if (!match) {
      return denyAccess(response);
    }

    try {
      // Cerinta 2 - Cautam tokenul dupa hash in SQLite.
      const token = await repository.findToken(match[1]);

      if (!token || token.revokedAt != null) {
        return denyAccess(response);
      }

      // Cerinta 3 - Verificam expirarea tokenului.
      const expiresAt = new Date(token.expiresAt);

      if (!(expiresAt > now())) {
        return denyAccess(response);
      }

      // Cerinta 4 - Recitim utilizatorul si rolul la fiecare cerere.
      const user = await repository.findUserById(token.userId);

      if (!user || !user.enabled) {
        return denyAccess(response);
      }

      // Cerinta 5 - Pastram identitatea publica si ID-ul tokenului.
      request.principal = toPrincipal(user);
      request.authenticatedTokenId = token.id;

    } catch (error) {
      // Cerinta 6 - Transmitem erorile catre tratarea centralizata.
      return next(error);
    }

    return next();
  };
}

/*
 * Depanare / extensie - Independenta tokenurilor
 *
 * Am autentificat acelasi utilizator in doua tab-uri diferite,
 * obtinand doua tokenuri distincte.
 *
 * Am revocat tokenul din primul tab si am repetat cererea
 * GET /api/me in ambele tab-uri.
 *
 * Rezultate obtinute:
 * - Primul tab, token revocat: 401 Unauthorized.
 * - Al doilea tab, token valid: 200 OK.
 * - Al doilea tab, dupa eliminarea tokenului local: 401 Unauthorized.
 *
 * Explicatie:
 * Revocarea afecteaza numai tokenul prezentat.
 * Fiecare cerere protejata este autentificata independent,
 * prin verificarea tokenului si reincarcarea utilizatorului
 * din baza de date.
 *
 * O cerere autentificata anterior nu garanteaza accesul
 * unei cereri ulterioare fara token.
 *
 * Identitatea si rolul sunt preluate din baza de date,
 * iar eventualele valori declarate de client sunt ignorate.
 */