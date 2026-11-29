export function renderTasks(tasks, { document, list }) {
  // Cerința 1: golim lista înainte de fiecare randare.
  list.replaceChildren();

  // Cerința 2: afișăm un mesaj dacă nu există sarcini.
  if (tasks.length === 0) {
    const emptyRow = document.createElement("li");
    emptyRow.className = "empty";
    emptyRow.textContent = "Nu există sarcini.";

    list.append(emptyRow);
    return;
  }

  // Cerința 3: parcurgem fiecare sarcină.
  for (const task of tasks) {
    // Creăm rândul și asociem ID-ul sarcinii.
    const row = document.createElement("li");
    row.dataset.taskId = task.id;

    // Cerința 4: marcăm sarcinile finalizate.
    if (task.completed) {
      row.classList.add("completed");
    }

    // Cerința 5: creăm checkbox-ul.
    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.checked = task.completed;
    checkbox.dataset.action = "toggle";

    // Cerința 6: afișăm titlul ca text, în siguranță.
    const title = document.createElement("span");
    title.textContent = task.title;

    // Cerința 7: creăm butonul de ștergere.
    const deleteButton = document.createElement("button");
    deleteButton.type = "button";
    deleteButton.dataset.action = "delete";
    deleteButton.textContent = "Șterge";

    // Cerința 8: adăugăm elementele în rând.
    row.append(checkbox, title, deleteButton);

    // Cerința 9: adăugăm rândul în listă.
    list.append(row);
  }
}


export function bindTaskEvents({ form, list, onAdd, onToggle, onDelete }) {
  // Cerința 1: tratăm trimiterea formularului.
  function handleSubmit(event) {
    // Împiedicăm reîncărcarea paginii.
    event.preventDefault();

    // Eliminăm spațiile inutile.
    const title = form.elements.title.value.trim();

    // Cerința 2: nu adăugăm sarcini cu titlu gol.
    if (title === "") {
      return;
    }

    // Cerința 3: transmitem titlul către model.
    onAdd(title);

    // Resetăm formularul după adăugarea validă.
    form.reset();
  }

  // Cerința 4: tratăm clickurile delegate pe listă.
  function handleClick(event) {
    // Identificăm elementul care definește acțiunea.
    const actionElement = event.target.closest("[data-action]");

    if (!actionElement) {
      return;
    }

    /*
     * Depanare T3 P2 - delegarea evenimentelor
     *
     * Defect: event.currentTarget indica lista ul,
     * nu randul li care contine identificatorul sarcinii.
     * Prin urmare, dataset.taskId era undefined.
     *
     * Solutie: identificam randul pornind de la tinta
     * evenimentului, folosind closest("[data-task-id]").
     *
     * Commit reproducere:
     * https://github.com/irinabaragoi-csie/web-live-irina-baragoi/commit/55c0b2a085a9da8c1e72ad9c177169915e320484
     *
     * Commit remediere:
     * https://github.com/irinabaragoi-csie/web-live-irina-baragoi/commit/c4fe3e0f3a79a5840380b39d9e779bec012a956b
     *
     * Ramura experimentala: t3-p2-debug-currenttarget
     */

    // Cerința 5: identificăm rândul sarcinii.
    const row = actionElement.closest("[data-task-id]");

    if (!row) {
      return;
    }

    // Cerința 5: identificăm ID-ul sarcinii din rândul corect.
    const id = row.dataset.taskId;

    // Cerința 6: bifăm sau debifăm sarcina.
    if (actionElement.dataset.action === "toggle") {
      onToggle(id);
    }

    // Cerința 7: ștergem sarcina selectată.
    if (actionElement.dataset.action === "delete") {
      onDelete(id);
    }
  }

  // Cerința 8: înregistrăm doar doi ascultători.
  form.addEventListener("submit", handleSubmit);
  list.addEventListener("click", handleClick);

  // Cerința 9: returnăm funcția de curățare.
  return function unbind() {
    form.removeEventListener("submit", handleSubmit);
    list.removeEventListener("click", handleClick);
  };
}

