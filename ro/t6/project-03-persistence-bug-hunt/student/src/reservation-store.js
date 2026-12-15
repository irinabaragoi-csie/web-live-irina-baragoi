import { UniqueConstraintError, ValidationError } from "sequelize";

import {
  PersistenceConflictError,
  PersistenceValidationError,
} from "./errors.js";

/*
 * T6 P3 - Documentarea depanarii
 *
 * Defecte identificate in implementarea initiala:
 * 1. Codul rezervarii nu era obligatoriu sau unic.
 * 2. Formatul codului nu era validat.
 * 3. Numele permitea valori goale.
 * 4. Numarul locurilor nu era restrictionat.
 * 5. Spatiile marginale nu erau eliminate.
 * 6. Store-ul returna instante Sequelize.
 * 7. Lipsa await ocolea catch-ul local.
 *
 * Commit diagnosticare:
 * https://github.com/irinabaragoi-csie/web-live-irina-baragoi/commit/dc9138c88d8eaa78b57b63a938f556afe3337a4e
 *
 * Commit remediere:
 * https://github.com/irinabaragoi-csie/web-live-irina-baragoi/commit/3def5bc2556bfa7c0e6079e11e04b3e5d4163be5
 *
 * Remedieri:
 * - Validare Sequelize pentru code, guestName si seats.
 * - Normalizare prin setteri.
 * - Constrangere unique pentru code.
 * - Salvare asincrona cu await.
 * - Returnare de obiecte simple.
 * - Clasificarea erorilor de validare si unicitate.
 *
 * Verificari:
 * - Teste initiale: 5/13.
 * - Teste dupa remediere: 13/13.
 * - Cod duplicat: HTTP 409, fara inserare.
 * - Scriere valida ulterioara: HTTP 201.
 * - Numar final de rezervari in test: 2.
 */

// Cerinta 5: asteptam finalizarea salvarii in baza de date.
export async function createReservation(Reservation, input) {
  try {
    const reservation = await Reservation.create(input);

    // Cerinta 6: returnam obiect simplu, nu instanta ORM.
    return reservation.get({ plain: true });

  } catch (error) {

    // Cerinta 7: cod duplicat - conflict HTTP 409.
    if (error instanceof UniqueConstraintError) {
      throw new PersistenceConflictError();
    }

    // Cerinta 8: date invalide - eroare HTTP 400.
    if (error instanceof ValidationError) {
      throw new PersistenceValidationError();
    }

    // Cerinta 9: pastram erorile neasteptate.
    throw error;
  }
}