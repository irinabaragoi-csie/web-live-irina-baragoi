import { UniqueConstraintError, ValidationError } from "sequelize";

import {
  PersistenceConflictError,
  PersistenceValidationError,
} from "./errors.js";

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