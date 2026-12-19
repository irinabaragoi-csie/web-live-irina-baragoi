import { permissionsByRole, knownPermissions } from "./permissions.js";

const knownRoles = Object.keys(permissionsByRole);

// 1. Verificam configuratia la crearea middleware-ului.
function validate(names, allowedNames) {
  if (names.length === 0 || !names.every(name => allowedNames.includes(name))) {
    throw new TypeError("Lista este goală sau conține un nume necunoscut.");
  }
}

// 2. Folosim doar identitatea stabilita de autentificare.
function authorize(hasAccess) {
  return function (request, response, next) {
    const principal = request.principal;

    // 3. Fara identitate, cerem autentificare Bearer.
    if (!principal) {
      response.set("WWW-Authenticate", "Bearer");
      return response.status(401).json({
        error: {
          code: "authentication_required",
          message: "Autentificare Bearer necesară"
        }
      });
    }

    // 4. Refuzam rolurile necunoscute sau fara drept de acces.
    const role = principal.role;

    if (!knownRoles.includes(role) || !hasAccess(role)) {
      return response.status(403).json({
        error: {
          code: "forbidden",
          message: "Acces interzis"
        }
      });
    }

    return next();
  };
}

// 5. Este suficient oricare dintre rolurile cerute.
export function requireRole(...roles) {
  validate(roles, knownRoles);
  return authorize(role => roles.includes(role));
}

// 6. Rolul trebuie sa aiba toate permisiunile cerute.
export function requirePermission(...permissions) {
  validate(permissions, knownPermissions);

  return authorize(role => {
    const granted = permissionsByRole[role];
    return permissions.every(permission => granted.includes(permission));
  });
}

/*
 * Depanare / extensie - Modificarea rolului dupa autentificare
 *
 * Am autentificat utilizatorul ada@example.test si am pastrat
 * acelasi token pe toata durata experimentului.
 *
 * Am modificat rolul utilizatorului in baza de date SQLite
 * temporara si am repetat cererea GET /api/admin/users.
 *
 * Rezultate obtinute:
 * - Rol initial member: 403 Forbidden.
 * - Rol modificat admin: 200 OK.
 * - Rol restaurat member: 403 Forbidden.
 *
 * Explicatie:
 * Middleware-ul de autentificare reincarca utilizatorul
 * din baza de date la fiecare cerere.
 * Astfel, modificarea rolului produce efect imediat,
 * fara a fi necesara emiterea unui token nou.
 *
 * requireRole verifica daca utilizatorul are unul dintre
 * rolurile acceptate, iar requirePermission verifica daca
 * detine toate permisiunile solicitate.
 *
 * Identitatea si rolul provin din request.principal.
 * Valorile declarate de client sunt ignorate.
 *
 * Ascunderea unui buton administrativ in interfata nu
 * impiedica trimiterea directa a unei cereri HTTP.
 * Autorizarea trebuie verificata pe server, inainte de
 * executarea operatiei protejate.
 */