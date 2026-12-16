import React, { useState } from "react";

import WorkshopToolbar from "./components/WorkshopToolbar.jsx";
import CapacitySummary from "./components/CapacitySummary.jsx";
import RegistrationForm from "./components/RegistrationForm.jsx";
import AttendeeList from "./components/AttendeeList.jsx";

/*
 * T8 P2 - Documentarea depanarii
 *
 * Defect reprodus:
 * remainingSeats era pastrat intr-o stare React
 * separata si sincronizat ulterior printr-un efect.
 *
 * Aceasta implementare introducea o sursa redundanta
 * de adevar si putea afisa temporar valori vechi.
 *
 * Commit defect:
 * https://github.com/irinabaragoi-csie/web-live-irina-baragoi/commit/73b13ac073c51ada0dc831baba226f786a7dddda
 *
 * Commit remediere:
 * https://github.com/irinabaragoi-csie/web-live-irina-baragoi/commit/ed1e71a5762be65ab597a23d4b9867260d1c8348
 *
 * Remediere:
 * remainingSeats este calculat direct din
 * capacity si usedSeats la fiecare randare.
 *
 * Verificari:
 * - Defect experimental: 3/4 teste obiectiv.
 * - Dupa remediere: 4/4 teste obiectiv.
 * - Suita completa: 6/6 teste.
 * - Build Vite: reusit.
 *
 * Componenta originala din evidence ramane
 * nemodificata in istoricul Git.
 */


// Cerinta 1: componenta principala detine starea aplicatiei.
export default function WorkshopDashboard({
  initialWorkshops,
  createRegistrationId,
}) {

  // Cerinta 2: initializam atelierele si selectia.
  const [workshops, setWorkshops] = useState(() =>
    structuredClone(initialWorkshops)
  );

  const [selectedId, setSelectedId] = useState(
    initialWorkshops[0].id
  );

  const [filter, setFilter] = useState("");

  // Cerinta 3: starea formularului controlat.
  const [name, setName] = useState("");
  const [seats, setSeats] = useState("1");
  const [error, setError] = useState("");

  // Cerinta 4: calculam atelierele filtrate.
  const filteredWorkshops = workshops.filter((workshop) =>
    workshop.title.toLowerCase().includes(filter.toLowerCase())
  );

  // Cerinta 5: identificam atelierul selectat.
  const selected = workshops.find(
    (workshop) => workshop.id === selectedId
  );

  // Cerinta 6: calculam locurile ocupate.
  // Nu folosim o stare React separata pentru aceasta valoare.
  const usedSeats = selected.registrations.reduce(
    (sum, registration) => sum + registration.seats,
    0
  );

  // Cerinta 7: schimbarea filtrului.
  function handleFilterChange(value) {
    setFilter(value);

    const matches = workshops.filter((workshop) =>
      workshop.title.toLowerCase().includes(value.toLowerCase())
    );

    // Daca atelierul selectat nu mai corespunde filtrului,
    // selectam primul atelier care corespunde.
    if (
      matches.length > 0 &&
      !matches.some((workshop) => workshop.id === selectedId)
    ) {
      setSelectedId(matches[0].id);
    }
  }

  // Cerinta 8: inregistrarea unui participant.
  function handleSubmit(event) {
    event.preventDefault();

    const normalizedName = name.trim();
    const count = Number(seats);

    // Validam numele si numarul locurilor.
    if (
      !normalizedName ||
      !Number.isInteger(count) ||
      count < 1
    ) {
      setError(
        "Introduceți un nume și un număr valid de locuri."
      );
      return;
    }

    // Verificam daca atelierul are suficiente locuri.
    if (count > selected.capacity - usedSeats) {
      setError("Nu au rămas suficiente locuri.");
      return;
    }

    // Cream inregistrarea cu un ID stabil.
    const registration = {
      id: createRegistrationId(),
      name: normalizedName,
      seats: count,
    };

    // Actualizam imuabil atelierul selectat.
    setWorkshops((current) =>
      current.map((workshop) =>
        workshop.id === selectedId
          ? {
              ...workshop,
              registrations: [
                ...workshop.registrations,
                registration,
              ],
            }
          : workshop
      )
    );

    // Golim formularul dupa o inregistrare reusita.
    setName("");
    setSeats("1");
    setError("");
  }

  // Cerinta 9: eliminarea unui participant.
  function handleRemove(id) {
    setWorkshops((current) =>
      current.map((workshop) =>
        workshop.id === selectedId
          ? {
              ...workshop,
              registrations: workshop.registrations.filter(
                (registration) => registration.id !== id
              ),
            }
          : workshop
      )
    );
  }

  // Cerinta 10: randam componentele prin props explicite.
  return (
    <main>
      <h1>Panoul atelierelor</h1>

      <WorkshopToolbar
        filter={filter}
        filteredWorkshops={filteredWorkshops}
        selectedId={selectedId}
        onFilterChange={handleFilterChange}
        onSelectWorkshop={setSelectedId}
      />

      {filteredWorkshops.length === 0 ? (
        <p role="status">
          Niciun atelier nu corespunde.
        </p>
      ) : (
        <>
          <h2>{selected.title}</h2>

          <CapacitySummary
            usedSeats={usedSeats}
            capacity={selected.capacity}
          />

          <RegistrationForm
            name={name}
            seats={seats}
            error={error}
            onNameChange={setName}
            onSeatsChange={setSeats}
            onSubmit={handleSubmit}
          />

          <AttendeeList
            registrations={selected.registrations}
            onRemove={handleRemove}
          />
        </>
      )}
    </main>
  );
}