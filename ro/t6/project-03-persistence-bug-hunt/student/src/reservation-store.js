/*
 * T6 P3 - Diagnosticarea implementarii initiale
 *
 * Defecte identificate in codul furnizat:
 *
 * 1. Campul code nu este obligatoriu sau unic.
 * 2. Formatul code nu este validat.
 * 3. guestName permite valori goale.
 * 4. seats nu este limitat la intregi intre 1 si 8.
 * 5. Spatiile marginale nu sunt eliminate.
 * 6. createReservation returneaza instanta Sequelize.
 * 7. Lipsa await permite erorilor asincrone sa
 *    ocoleasca blocul catch local.
 *
 * Acest commit pastreaza implementarea defecta,
 * pentru documentarea investigatiei initiale.
 */

import { UniqueConstraintError, ValidationError } from "sequelize";
import { PersistenceConflictError, PersistenceValidationError } from "./errors.js";

export function createReservation(Reservation, input) {
  try {
    return Reservation.create(input);
  } catch (error) {
    if (error instanceof UniqueConstraintError) throw new PersistenceConflictError();
    if (error instanceof ValidationError) throw new PersistenceValidationError();
    throw error;
  }
}
