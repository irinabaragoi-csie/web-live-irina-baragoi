
export function transformTasks(tasks, options = {}) {
  // Task 1: verificăm dacă intrarea este un tablou.
  if (!Array.isArray(tasks)) {
    throw new TypeError('tasks trebuie să fie un tablou');
  }

  // Preluăm filtrele. Dacă lipsesc, folosim valorile implicite.
  const { owner = null, minimumEstimate = 0 } = options;

  // Task 2: selectăm sarcinile care respectă condițiile.
  const selectedTasks = tasks.filter((task) =>
    task.status === 'open' &&
    task.estimate >= minimumEstimate &&
    (owner === null || task.owner === owner)
  );

  // Task 3: construim obiecte noi și eliminăm spațiile din titluri.
  const transformedTasks = selectedTasks.map((task) => ({
    id: task.id,
    title: task.title.trim(),
    owner: task.owner,
    estimate: task.estimate,
  }));

  // Depanare T2 P1:
  // Am reprodus o eroare TypeError folosind tasks.sort()
  // pe un tablou protejat prin Object.freeze().
  //
  // Commit reproducere:
  // https://github.com/irinabaragoi-csie/web-live-irina-baragoi/commit/5f03fed646723d82e908075e56f0aa32496ce11f
  //
  // Commit remediere:
  // https://github.com/irinabaragoi-csie/web-live-irina-baragoi/commit/521047ddc8210d1ad05b9f0db32950e81db50fd8
  //
  // Soluție: sortăm tabloul nou creat prin map(),
  // fără să modificăm datele originale.

  // Task 4: sortăm descrescător după estimare,
  // apoi crescător, după id în caz de egalitate.
  transformedTasks.sort((a, b) =>
    b.estimate - a.estimate || a.id.localeCompare(b.id)
  );

  // Task 5: calculăm suma estimărilor.
  const totalEstimate = transformedTasks.reduce(
    (total, task) => total + task.estimate,
    0
  );

  // Task 6: extragem proprietarii unici și îi ordonăm alfabetic.
  const owners = [...new Set(transformedTasks.map((task) => task.owner))]
    .sort((a, b) => a.localeCompare(b));

  // Task 7: returnăm sumarul complet.
  return {
    tasks: transformedTasks,
    count: transformedTasks.length,
    totalEstimate,
    owners,
  };
}
