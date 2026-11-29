
export function transformTasks(tasks, options = {}) {
  // Task 1: verificăm dacă intrarea este un tablou.
  if (!Array.isArray(tasks)) {
    throw new TypeError('tasks trebuie să fie un tablou');
  }

  // TEST TEMPORAR: sortarea directă a tabloului original.
  tasks.sort((a, b) => b.estimate - a.estimate);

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
