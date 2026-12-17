import React, { useEffect, useRef, useState } from "react";

/*
 * T9 P2 - Documentarea depanarii
 *
 * Defect reprodus
 * Am eliminat temporar verificarea identitatii
 * celei mai recente cereri de reimprospatare,
 * pastrand mecanismul AbortController.
 *
 * O cerere mai veche, finalizata dupa cea noua,
 * a suprascris datele actualizate ale serverului.
 *
 * Commit defect
 * https://github.com/irinabaragoi-csie/web-live-irina-baragoi/commit/8815f9b3d1a3c2913312251c404058aa2609d950
 *
 * Commit remediere
 * https://github.com/irinabaragoi-csie/web-live-irina-baragoi/commit/f346c234a2221ef57395b729beca04011c164705
 *
 * Remediere
 * Am restabilit verificarea latestRequest.current
 * inainte de actualizarea listei de notite.
 * Numai cea mai recenta cerere poate publica date.
 *
 * Verificari
 * - Defect experimental - 4/5 teste obiectiv.
 * - Dupa remediere - 5/5 teste obiectiv.
 * - Teste client - 8/8.
 * - Teste server - 3/3.
 * - Suita completa - 11/11.
 * - Build Vite - reusit.
 * - Verificari manuale CRUD - 9/9.
 * - Simularea indisponibilitatii serverului - 4/4.
 * - Audit complet - 9 vulnerabilitati.
 * - Audit productie - 5 vulnerabilitati.
 *
 * Vulnerabilitatile raportate raman neremediate.
 * Dependentele furnizate au fost pastrate conform
 * restrictiilor din specificatia proiectului.
 */

// Formularul initial pentru o notita noua
const emptyForm = {
  id: null,
  title: "",
  body: ""
};

export default function NotesWorkspace({ api }) {

  // Cerinta 1 - Starea datelor confirmate de server
  const [notes, setNotes] = useState([]);

  // Cerinta 2 - Starea locala a interfetei
  const [form, setForm] = useState(emptyForm);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [refresh, setRefresh] = useState(0);

  const latestRequest = useRef(null);

  // Cerinta 3 - Incarcarea si reimprospatarea notitelor
  useEffect(() => {
    const controller = new AbortController();
    latestRequest.current = controller;

    async function loadNotes() {
      setLoading(true);
      setError("");

      try {
        const data = await api.list({
          signal: controller.signal
        });

        // Cerinta 4 - Ignorarea raspunsurilor invechite
        if (latestRequest.current !== controller) {
          return;
        }

        setNotes(data);

        // Pastram selectia doar daca notita mai exista
        setForm((current) => {
          if (current.id === null) {
            return current;
          }

          const selected = data.find(
            (note) => note.id === current.id
          );

          return selected ? { ...selected } : emptyForm;
        });
      } catch (err) {
        if (controller.signal.aborted ||
            err?.name === "AbortError") {
          return;
        }

        setError("Notițele nu au putut fi încărcate.");
      } finally {
        if (latestRequest.current === controller) {
          setLoading(false);
        }
      }
    }

    loadNotes();

    // Curatarea cererii anterioare
    return () => {
      latestRequest.current = null;
      controller.abort();
    };
  }, [api, refresh]);

  // Cerinta 5 - Selectarea unei notite pentru editare
  function selectNote(note) {
    setForm({ ...note });
    setError("");
  }

  // Cerinta 6 - Resetarea formularului
  function newNote() {
    setForm(emptyForm);
    setError("");
  }

  // Cerinta 7 - Validarea formularului
  async function handleSubmit(event) {
    event.preventDefault();

    if (submitting || loading) {
      return;
    }

    const input = {
      title: form.title.trim(),
      body: form.body.trim()
    };

    if (input.title === "") {
      setError("Titlul este obligatoriu.");
      return;
    }

    const request = latestRequest.current;

    setSubmitting(true);
    setError("");

    try {
      let savedNote;

      // Cerinta 8 - Crearea sau actualizarea notitei
      if (form.id === null) {
        savedNote = await api.create(input);
      } else {
        savedNote = await api.update(form.id, input);
      }

      if (latestRequest.current !== request) {
        return;
      }

      // Actualizam lista numai dupa confirmarea serverului
      if (form.id === null) {
        setNotes((current) => [...current, savedNote]);
      } else {
        setNotes((current) =>
          current.map((note) =>
            note.id === savedNote.id ? savedNote : note
          )
        );
      }

      setForm({ ...savedNote });
    } catch (err) {
      if (latestRequest.current === request &&
          err?.name !== "AbortError") {
        setError("Notița nu a putut fi salvată.");
      }
    } finally {
      if (latestRequest.current === request) {
        setSubmitting(false);
      }
    }
  }

  // Cerinta 9 - Stergerea unei notite
  async function handleDelete() {
    if (form.id === null || submitting || loading) {
      return;
    }

    const request = latestRequest.current;

    setSubmitting(true);
    setError("");

    try {
      await api.remove(form.id);

      if (latestRequest.current !== request) {
        return;
      }

      // Eliminam notita numai dupa confirmarea serverului
      setNotes((current) =>
        current.filter((note) => note.id !== form.id)
      );

      setForm(emptyForm);
    } catch (err) {
      if (latestRequest.current === request &&
          err?.name !== "AbortError") {
        setError("Notița nu a putut fi ștearsă.");
      }
    } finally {
      if (latestRequest.current === request) {
        setSubmitting(false);
      }
    }
  }

  // Cerinta 10 - Reimprospatarea manuala
  function refreshNotes() {
    setRefresh((current) => current + 1);
  }

  // Cerinta 11 - Afisarea interfetei
  return (
    <main>
      <h1>Notițe full-stack</h1>

      <button
        type="button"
        onClick={refreshNotes}
        disabled={submitting}
      >
        Reîmprospătează notițele
      </button>

      {loading && (
        <p role="status">Se încarcă notițele...</p>
      )}

      {submitting && (
        <p role="status">Se trimit datele...</p>
      )}

      {error && (
        <p role="alert">{error}</p>
      )}

      <div className="workspace">
        <section>
          <h2>Lista notițelor</h2>

          <button
            type="button"
            onClick={newNote}
            disabled={submitting || loading}
          >
            Notiță nouă
          </button>

          {!loading && !error && notes.length === 0 && (
            <p>Nu există notițe.</p>
          )}

          <ul>
            {notes.map((note) => (
              <li key={note.id}>
                <button
                  type="button"
                  onClick={() => selectNote(note)}
                  disabled={submitting || loading}
                >
                  {note.title}
                </button>
              </li>
            ))}
          </ul>
        </section>

        <section>
          <h2>
            {form.id === null
              ? "Creare notiță"
              : "Editare notiță"}
          </h2>

          <form onSubmit={handleSubmit}>
            <label>
              Titlu
              <input
                value={form.title}
                disabled={submitting || loading}
                onChange={(event) =>
                  setForm({
                    ...form,
                    title: event.target.value
                  })
                }
              />
            </label>

            <label>
              Conținut
              <textarea
                value={form.body}
                disabled={submitting || loading}
                onChange={(event) =>
                  setForm({
                    ...form,
                    body: event.target.value
                  })
                }
              />
            </label>

            <button
              type="submit"
              disabled={submitting || loading}
            >
              Salvează notița
            </button>

            {form.id !== null && (
              <button
                type="button"
                onClick={handleDelete}
                disabled={submitting || loading}
              >
                Șterge notița
              </button>
            )}
          </form>
        </section>
      </div>
    </main>
  );
}