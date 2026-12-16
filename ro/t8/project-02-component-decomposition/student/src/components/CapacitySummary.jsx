
import React from "react";

// Cerinta 2: afisam capacitatea atelierului.
// Locurile ramase sunt calculate direct din props.
export default function CapacitySummary({
  usedSeats,
  capacity,
}) {
  const remainingSeats = capacity - usedSeats;

  return (
    <p role="status">
      {usedSeats} din {capacity} locuri ocupate;{" "}
      {remainingSeats} rămase.
    </p>
  );
}
