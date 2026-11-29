export async function loadDashboard({ fetchImpl = fetch, render }) {
  // Cerința 1: afișăm imediat starea de încărcare.
  const loading = { state: "loading" };
  render(loading);

  // Cerința 2: definim cele trei surse de date.
  const paths = [
    "/data/profile.json",
    "/data/tasks.json",
    "/data/notices.json",
  ];


  /*
   * Depanare T3 P1 - tratarea erorilor HTTP 404
   *
   * Defect: fetch() nu respinge automat promisiunea la HTTP 404.
   * Fără verificarea response.ok, răspunsul JSON de eroare
   * poate fi interpretat greșit ca date valide.
   *
   * Am reprodus defectul folosind notices-missing.json
   * și am verificat comportamentul în Chrome DevTools.
   *
   * Commit reproducere:
   * https://github.com/irinabaragoi-csie/web-live-irina-baragoi/commit/91f5eaf050fb1a041d0766fb54242342d72411f9
   *
   * Commit remediere:
   * https://github.com/irinabaragoi-csie/web-live-irina-baragoi/commit/885028ea25a07ac2f9cd9f114c167e96962baa0c
   *
   * Experimentul este păstrat pe ramura t3-p1-debug-http-404.
   */


  try {
    // Cerința 3: pornim toate cererile în paralel.
    const requests = paths.map(async (path) => {
      const response = await fetchImpl(path);

      // Cerința 4: verificăm răspunsul HTTP.
      if (!response.ok) {
        throw new Error(
          `request failed: ${path} (${response.status})`
        );
      }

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
