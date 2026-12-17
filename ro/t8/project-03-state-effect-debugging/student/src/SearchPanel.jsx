import React, { useEffect, useState } from "react";

/*
 * T8 P3 - Documentarea depanarii
 *
 * Defect reprodus
 * Am eliminat temporar verificarea variabilei active,
 * pastrand mecanismul de anulare AbortController.
 *
 * Cererea veche, desi abandonata, s-a rezolvat dupa
 * cererea noua si a suprascris rezultatele acesteia.
 *
 * Commit defect
 * https://github.com/irinabaragoi-csie/web-live-irina-baragoi/commit/ea91239ee7149d82fc66b55a2a2272770e746eb5
 *
 * Commit remediere
 * https://github.com/irinabaragoi-csie/web-live-irina-baragoi/commit/e05449d1e2498446e95f7fc24ea45747dde93f88
 *
 * Remediere
 * Am restabilit verificarea variabilei active.
 * AbortController solicita anularea cererii, iar
 * verificarea suplimentara impiedica publicarea
 * rezultatelor invechite.
 *
 * Verificari
 * - Defect experimental - 5/6 teste obiectiv.
 * - Dupa remediere - 6/6 teste obiectiv.
 * - Suita completa - 8/8 teste.
 * - Build Vite - reusit.
 * - Verificari manuale in browser - 4/4.
 * - Audit productie - 0 vulnerabilitati.
 * - Audit complet - 6 vulnerabilitati.
 *
 * Dependentele furnizate au fost pastrate conform
 * restrictiilor din specificatia proiectului.
 */

export default function SearchPanel({
  search,
  debounceMs = 300,
  minimumLength = 2,
  onUnexpectedError = console.error
}) {
  // Cerinta 1 - Starea textului introdus si a cererii
  const [query, setQuery] = useState("");

  const [request, setRequest] = useState({
    status: "idle",
    results: [],
    error: null
  });

  // Cerinta 2 - Gestionarea cautarii printr-un singur efect
  useEffect(() => {
    const text = query.trim();

    // Resetarea cautarilor prea scurte
    if (text.length < minimumLength) {
      setRequest({
        status: "idle",
        results: [],
        error: null
      });

      return;
    }

    let active = true;
    let controller;

    setRequest({
      status: "loading",
      results: [],
      error: null
    });

    // Cerinta 3 - Aplicarea mecanismului debounce
    const timer = setTimeout(async () => {
      controller = new AbortController();

      try {
        const results = await search(text, {
          signal: controller.signal
        });

    // Cerinta 4 - Ignorarea raspunsurilor invechite
      if (!active) {
        return;
     }

        setRequest({
          status: "success",
          results: results,
          error: null
        });
      } catch (error) {
        // Ignorarea cererilor abandonate
        if (!active || controller.signal.aborted ||
            error?.name === "AbortError") {
          return;
        }

        // Cerinta 5 - Tratarea erorilor neasteptate
        onUnexpectedError(error);

        setRequest({
          status: "error",
          results: [],
          error: "Căutarea nu este disponibilă."
        });
      }
    }, debounceMs);

    // Cerinta 6 - Curatarea timerului si abandonarea cererii
    return () => {
      active = false;
      clearTimeout(timer);

      if (controller) {
        controller.abort();
      }
    };
  }, [query, search, debounceMs, minimumLength, onUnexpectedError]);

  // Cerinta 7 - Calcularea rezultatelor la randare
  const { status, results, error } = request;

  let message = "";

  if (status === "idle") {
    message = `Introduceți cel puțin ${minimumLength} caractere.`;
  } else if (status === "loading") {
    message = "Se caută...";
  } else if (status === "success") {
    message = results.length === 0
      ? "Niciun rezultat."
      : `${results.length} rezultate.`;
  }

  // Cerinta 8 - Afisarea accesibila a interfetei
  return (
    <section>
      <h1>Căutare în curs</h1>

      <label>
        Caută subiecte
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
      </label>

      {status === "error" ? (
        <p role="alert">{error}</p>
      ) : (
        <p role="status">{message}</p>
      )}

      <ul>
        {results.map((result) => (
          <li key={result.id}>{result.title}</li>
        ))}
      </ul>
    </section>
  );
}