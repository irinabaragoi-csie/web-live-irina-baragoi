import React, { useState } from "react";
import {
  Link,
  Navigate,
  Route,
  Routes,
  useNavigate,
  useParams
} from "react-router-dom";

/*
 * T9 P1 - Documentarea depanarii
 *
 * Defect reprodus
 * Am pastrat noteId in starea locala a componentei
 * folosind useState, desi valoarea era disponibila
 * prin parametrul rutei.
 *
 * La navigarea directa intre doua notite in modul
 * de editare, formularul pastra identitatea notitei
 * anterioare, desi URL-ul se modificase.
 *
 * Prima incercare - componenta NoteDetails
 * https://github.com/irinabaragoi-csie/web-live-irina-baragoi/commit/3aa0f2c6de1ac16015fe455053996b8e7d71645d
 *
 * Reproducerea defectului in EditNote
 * https://github.com/irinabaragoi-csie/web-live-irina-baragoi/commit/f9947c8c6bc6a8db4d78abdc523435ca9a0e2bcf
 *
 * Commit remediere
 * https://github.com/irinabaragoi-csie/web-live-irina-baragoi/commit/f68d98e17153bfa1da0cc82428dbed989b12bd2c
 *
 * Remediere
 * Am eliminat starea redundanta si am folosit
 * direct parametrul obtinut prin useParams.
 * URL-ul ramane unica sursa de adevar pentru
 * identitatea notitei.
 *
 * Verificari
 * - Defect experimental - 5/7 teste obiectiv.
 * - Dupa remediere - 7/7 teste obiectiv.
 * - Suita completa - 9/9 teste.
 * - Build Vite - reusit.
 * - Verificari manuale in browser - 8/8.
 * - Verificari prin acces direct la URL - 4/4.
 * - Audit productie - 0 vulnerabilitati.
 * - Audit complet - 6 vulnerabilitati.
 *
 * Dependentele furnizate au fost pastrate conform
 * restrictiilor din specificatia proiectului.
 */

// Cerinta 1 - Afisarea listei de notite
function NotesList({ store }) {
  const notes = store.list();

  return (
    <main>
      <h1>Notițe</h1>

      <Link to="/notes/new">Notiță nouă</Link>

      {notes.length === 0 ? (
        <p>Nu există notițe.</p>
      ) : (
        <ul>
          {notes.map((note) => (
            <li key={note.id}>
              <Link to={`/notes/${note.id}`}>
                {note.title}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}

// Cerinta 2 - Tratarea unei notite inexistente
function NoteNotFound() {
  return (
    <main>
      <h1>Notița nu a fost găsită</h1>
      <Link to="/notes">Înapoi la notițe</Link>
    </main>
  );
}

// Cerinta 3 - Afisarea detaliilor unei notite
function NoteDetails({ store }) {
  const { noteId } = useParams();
  const note = store.get(noteId);

  if (!note) {
    return <NoteNotFound />;
  }

  return (
    <main>
      <h1>{note.title}</h1>
      <p>{note.body}</p>

      <nav>
        <Link to={`/notes/${noteId}/edit`}>
          Editează notița
        </Link>

        {" | "}

        <Link to="/notes">Înapoi la notițe</Link>
      </nav>
    </main>
  );
}

// Cerinta 4 - Formular comun pentru creare si editare
function NoteForm({ store, note }) {
  const navigate = useNavigate();

  const [title, setTitle] = useState(note?.title ?? "");
  const [body, setBody] = useState(note?.body ?? "");
  const [error, setError] = useState("");

  // Cerinta 5 - Validarea si salvarea datelor
  function handleSubmit(event) {
    event.preventDefault();

    const input = {
      title: title.trim(),
      body: body.trim()
    };

    if (input.title === "") {
      setError("Titlul este obligatoriu.");
      return;
    }

    let savedNote;

    if (note) {
      savedNote = store.update(note.id, input);
    } else {
      savedNote = store.create(input);
    }

    if (!savedNote) {
      setError("Notița nu a putut fi salvată.");
      return;
    }

    // Cerinta 6 - Inlocuirea formularului in istoric
    navigate(`/notes/${savedNote.id}`, {
      replace: true
    });
  }

  return (
    <main>
      <h1>
        {note ? "Editează notița" : "Notiță nouă"}
      </h1>

      <form onSubmit={handleSubmit}>
        <label>
          Titlu
          <input
            value={title}
            onChange={(event) => {
              setTitle(event.target.value);
              setError("");
            }}
          />
        </label>

        <label>
          Conținut
          <textarea
            value={body}
            onChange={(event) => setBody(event.target.value)}
          />
        </label>

        {error && <p role="alert">{error}</p>}

        <button type="submit">
          Salvează notița
        </button>

        {/* Cerinta 7 - Anularea fara modificarea datelor */}
        <Link to={note ? `/notes/${note.id}` : "/notes"}>
          Anulează
        </Link>
      </form>
    </main>
  );
}

// Cerinta 8 - Identificarea notitei din URL
function EditNote({ store }) {
  const { noteId } = useParams();
  const note = store.get(noteId);

  if (!note) {
    return <NoteNotFound />;
  }

  // Reinitializam formularul la schimbarea notitei
  return (
    <NoteForm
      key={noteId}
      store={store}
      note={note}
    />
  );
}

// Cerinta 9 - Tratarea rutelor necunoscute
function PageNotFound() {
  return (
    <main>
      <h1>Pagina nu a fost găsită</h1>
      <Link to="/notes">Înapoi la notițe</Link>
    </main>
  );
}

// Cerinta 10 - Definirea rutelor aplicatiei
export default function NotesApp({ store }) {
  return (
    <Routes>
      <Route
        path="/"
        element={<Navigate to="/notes" replace />}
      />

      <Route
        path="/notes"
        element={<NotesList store={store} />}
      />

      <Route
        path="/notes/new"
        element={<NoteForm store={store} />}
      />

      <Route
        path="/notes/:noteId"
        element={<NoteDetails store={store} />}
      />

      <Route
        path="/notes/:noteId/edit"
        element={<EditNote store={store} />}
      />

      <Route
        path="*"
        element={<PageNotFound />}
      />
    </Routes>
  );
}