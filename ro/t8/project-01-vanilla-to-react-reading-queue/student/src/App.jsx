import React, { useEffect, useState } from "react";

/*
 * T8 P1 - Documentarea depanarii React
 *
 * Defect reprodus:
 * Adaugarea lui filter in dependentele useEffect
 * provoca scrieri inutile in stocare la schimbarea
 * filtrului, fara modificarea colectiei de carti.
 *
 * Versiunea cu defect:
 * https://github.com/irinabaragoi-csie/web-live-irina-baragoi/commit/fb91d243edd49a67bdb1c44f21b6b8600fe277a1
 *
 * Versiunea reparata:
 * https://github.com/irinabaragoi-csie/web-live-irina-baragoi/commit/5b28762247b480461ebaf32f86b960135470f436
 *
 * Remediere:
 * useEffect foloseste dependentele [items, storage].
 * Filtrarea modifica doar vederea, nu datele salvate.
 *
 * Verificari:
 * - Cu defectul introdus: 5/6 teste obiectiv.
 * - Dupa remediere: 6/6 teste obiectiv.
 * - Toate testele automate: 8/8.
 * - Build Vite: reusit.
 * - Functionalitatile verificate si in browser.
 */

const STORAGE_KEY = "reading-queue";

// Cerinta 1: initializam lista din storage.
// Daca datele lipsesc sau sunt invalide, folosim initialItems.
function loadInitialItems(storage, initialItems) {
  try {
    const stored = storage.getItem(STORAGE_KEY);

    if (stored !== null) {
      const parsed = JSON.parse(stored);

      const valid = Array.isArray(parsed) &&
        parsed.every((item) =>
          item !== null &&
          typeof item === "object" &&
          !Array.isArray(item) &&
          typeof item.id === "string" &&
          item.id.trim() !== "" &&
          typeof item.title === "string" &&
          item.title.trim() !== "" &&
          typeof item.read === "boolean"
        );

      if (valid) {
        return parsed.map((item) => ({ ...item }));
      }
    }
  } catch {
    // Datele stocate nu pot fi citite sau parsate.
    // Folosim lista initiala.
  }

  return initialItems.map((item) => ({ ...item }));
}

// Cerinta 2: formular cu input controlat.
function QueueForm({ onAdd }) {
  const [title, setTitle] = useState("");

  function handleSubmit(event) {
    event.preventDefault();

    const normalizedTitle = title.trim();

    // Ignoram titlurile goale.
    if (normalizedTitle === "") {
      return;
    }

    onAdd(normalizedTitle);
    setTitle("");
  }

  return (
    <form onSubmit={handleSubmit}>
      <label>
        Titlul cărții
        <input
          name="title"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
        />
      </label>

      <button type="submit">
        Adaugă cartea
      </button>
    </form>
  );
}

// Cerinta 3: filtre cu numaratori si stare activa.
function QueueFilter({ filter, counts, onFilterChange }) {
  const filters = [
    { value: "all", label: "Toate" },
    { value: "remaining", label: "Rămase" },
    { value: "read", label: "Citite" },
  ];

  return (
    <div className="filters" aria-label="Filtre de lectură">
      {filters.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={filter === option.value}
          onClick={() => onFilterChange(option.value)}
        >
          {option.label} ({counts[option.value]})
        </button>
      ))}
    </div>
  );
}

// Cerinta 4: afisam o singura carte.
function QueueItem({ item, onToggle, onRemove }) {
  return (
    <li>
      <label>
        <input
          type="checkbox"
          checked={item.read}
          onChange={() => onToggle(item.id)}
        />
        <span className={item.read ? "read" : undefined}>
          {item.title}
        </span>
      </label>

      <button
        type="button"
        onClick={() => onRemove(item.id)}
      >
        Elimină {item.title}
      </button>
    </li>
  );
}

// Cerinta 5: lista de carti cu chei stabile.
function QueueList({ items, onToggle, onRemove }) {
  if (items.length === 0) {
    return (
      <div className="list">
        <p role="status">
          Nu există cărți în această vedere.
        </p>
      </div>
    );
  }

  return (
    <div className="list">
      <ul>
        {items.map((item) => (
          <QueueItem
            key={item.id}
            item={item}
            onToggle={onToggle}
            onRemove={onRemove}
          />
        ))}
      </ul>
    </div>
  );
}

// Cerinta 6: componenta principala detine lista si filtrul.
export default function ReadingQueue({
  storage,
  initialItems,
  createItemId,
}) {
  const [items, setItems] = useState(() =>
    loadInitialItems(storage, initialItems)
  );

  const [filter, setFilter] = useState("all");

  // Cerinta 7: numaratori derivate din lista completa.
  const counts = {
    all: items.length,
    remaining: items.filter((item) => !item.read).length,
    read: items.filter((item) => item.read).length,
  };

  // Cerinta 8: filtram doar lista afisata.
  const visibleItems = items.filter((item) => {
    if (filter === "all") return true;
    if (filter === "read") return item.read;
    return !item.read;
  });


  // Cerinta 9: sincronizam lista completa cu storage.
  // Persistenta depinde de items, nu de filtrul de afisare.
    useEffect(() => {
    storage.setItem(STORAGE_KEY, JSON.stringify(items));
  }, [items, storage]);


  // Cerinta 10: adaugam o carte fara sa modificam
  // direct tabloul existent.
  function handleAdd(title) {
    const newItem = {
      id: createItemId(),
      title,
      read: false,
    };

    setItems((current) => [...current, newItem]);
  }

  // Cerinta 11: comutam starea citita/necitita.
  // Cream un tablou nou si un obiect nou pentru cartea modificata.
  function handleToggle(id) {
  setItems((current) =>
    current.map((item) =>
      item.id === id
        ? { ...item, read: !item.read }
        : item
      )
    );
  }

// Cerinta 12: eliminam cartea selectata.
// filter() creeaza un tablou nou, fara cartea eliminata.
function handleRemove(id) {
  setItems((current) =>
    current.filter((item) => item.id !== id)
  );
}


  return (
    <main>
      <h1>Coada de lectură</h1>

      <QueueForm onAdd={handleAdd} />

      <QueueFilter
        filter={filter}
        counts={counts}
        onFilterChange={setFilter}
      />

      <QueueList
        items={visibleItems}
        onToggle={handleToggle}
        onRemove={handleRemove}
      />
    </main>
  );
}