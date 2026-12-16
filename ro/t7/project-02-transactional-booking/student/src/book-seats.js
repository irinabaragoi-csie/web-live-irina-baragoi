import { UniqueConstraintError } from "sequelize";

import {
  BookingExistsError,
  BookingValidationError,
  EventNotFoundError,
  SoldOutError,
} from "./errors.js";

// Cerinta 1: rezervarea locurilor intr-o tranzactie.
export async function bookSeats(
  { sequelize, Event, Booking, BookingAudit },
  { eventId, attendeeId, seats, afterBookingCreated = async () => {} }
) {

  // Cerinta 2: validam locurile inaintea tranzactiei.
  if (!Number.isInteger(seats) || seats <= 0) {
    throw new BookingValidationError();
  }

  try {

    // Cerinta 3: folosim o singura tranzactie gestionata.
    return await sequelize.transaction(async (transaction) => {

      // Cerinta 4: cautam evenimentul in tranzactie.
      const event = await Event.findByPk(eventId, {
        transaction,
      });

      if (!event) {
        throw new EventNotFoundError();
      }

      // Cerinta 5: verificam locurile disponibile.
      if (event.availableSeats < seats) {
        throw new SoldOutError();
      }

      // Cerinta 6: verificam daca exista deja rezervarea.
      const existingBooking = await Booking.findOne({
        where: {
          eventId,
          attendeeId,
        },
        transaction,
      });

      if (existingBooking) {
        throw new BookingExistsError();
      }

      // Cerinta 7: actualizam numarul de locuri.
      event.availableSeats -= seats;

      await event.save({
        transaction,
      });

      // Cerinta 8: cream rezervarea in aceeasi tranzactie.
      const booking = await Booking.create(
        {
          eventId,
          attendeeId,
          seats,
        },
        {
          transaction,
        }
      );

      // Cerinta 9: executam callback-ul de verificare.
      // Daca acesta esueaza, tranzactia este anulata.
      await afterBookingCreated({
        booking,
        transaction,
      });

      // Cerinta 10: salvam auditul in aceeasi tranzactie.
      await BookingAudit.create(
       {
        bookingId: booking.id,
        eventId,
        attendeeId,
        seats,
        action: "created",
      },
      {
        transaction,
      }
      );

      // Cerinta 11: returnam obiecte simple.
      // Rezultatul este disponibil dupa confirmarea tranzactiei.
      return {
        booking: booking.get({ plain: true }),
        event: event.get({ plain: true }),
      };

    });

  } catch (error) {

    // Cerinta 12: clasificam erorile de unicitate.
    if (error instanceof UniqueConstraintError) {
      throw new BookingExistsError();
    }

    // Cerinta 13: pastram celelalte erori neschimbate.
    throw error;
  }
}