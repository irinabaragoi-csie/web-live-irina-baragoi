import React, { useEffect, useState } from "react";

// EXPERIMENT: pastram inutil locurile ramase in stare.
export default function CapacitySummary({
  usedSeats,
  capacity,
}) {

  // Starea dubleaza o valoare care poate fi calculata.
  const [remainingSeats, setRemainingSeats] = useState(
    capacity - usedSeats
  );

  // Efectul sincronizeaza ulterior valoarea derivata.
  useEffect(() => {
    const correctValue = capacity - usedSeats;

    // Diagnostic: surprindem valoarea veche.
    if (remainingSeats !== correctValue) {
      console.log("STALE_REMAINING_SEATS", {
        displayed: remainingSeats,
        correct: correctValue,
        capacity,
        usedSeats,
      });
    }

    setRemainingSeats(correctValue);

  }, [capacity, usedSeats]);

  return (
    <p role="status">
      {usedSeats} din {capacity} locuri ocupate;{" "}
      {remainingSeats} rămase.
    </p>
  );
}