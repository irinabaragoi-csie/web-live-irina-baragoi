
export async function loadDashboard({ fetchImpl = fetch, render }) {
  // Cerința 1: afișăm imediat starea de încărcare.
  const loading = { state: "loading" };
  render(loading);

  // Cerința 2: definim cele trei surse de date.
  const paths = [
    "/data/profile.json",
    "/data/tasks.json",
    "/data/notices-missing.json",
  ];

  try {
    // Cerința 3: pornim toate cererile în paralel.
    const requests = paths.map(async (path) => {
      const response = await fetchImpl(path);

      // Cerința 4: verificăm răspunsul HTTP.
      // EXPERIMENT: dezactivăm verificarea HTTP pentru a reproduce defectul.
      // if (!response.ok) {
      //   throw new Error(
      //     `request failed: ${path} (${response.status})`
      //   );
      // }

      // Transformăm răspunsul HTTP în date JavaScript.
      return response.json();
    });

    // Cerința 5: așteptăm finalizarea tuturor cererilor.
    const [profile, tasks, notices] = await Promise.all(requests);

    // Cerința 6: construim modelul pentru succes.
    const success = {
      state: "success",
      profile: profile,
      openTaskCount: tasks.filter(
        (task) => task.status === "open"
      ).length,
      totalTaskCount: tasks.length,
      notices: notices,
    };

    // Afișăm rezultatul final.
    render(success);
    return success;

  } catch (error) {
    // Cerința 7: tratăm erorile HTTP, de rețea sau JSON.
    const failure = {
      state: "error",
      message: error.message,
    };

    render(failure);
    return failure;
  }
}
