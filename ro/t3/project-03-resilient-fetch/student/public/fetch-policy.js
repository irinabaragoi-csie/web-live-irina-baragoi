export async function singleAttempt(fetchImpl, url, signal) {
  let response;

  try {
    response = await fetchImpl(url, { signal });
  } catch (cause) {
    const error = new Error(cause.message, { cause });
    error.retryable = true;
    throw error;
  }

  if (!response.ok) {
    const error = new Error(`request failed: ${response.status}`);
    error.retryable = response.status >= 500;
    throw error;
  }

  return response.json();
}


export async function fetchWithPolicy(url, options = {}) {
  // Cerința 1: configurăm opțiunile și valorile implicite.
  const {
    fetchImpl = fetch,
    timeoutMs = 1000,
    retries = 2,
    sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
    createController = () => new AbortController(),
    setTimer = setTimeout,
    clearTimer = clearTimeout,
  } = options;

let lastError;

    // EXPERIMENT: controller creat o singură dată și reutilizat greșit.
    const controller = createController();

    // Cerința 2: executăm cel mult retries + 1 încercări.
    for (let attempt = 1; attempt <= retries + 1; attempt++) {

    // Cerința 4: anulăm cererea dacă depășește timeoutul.
    const timer = setTimer(() => {
      controller.abort();
    }, timeoutMs);

    try {
      // Cerința 5: executăm cererea folosind helperul furnizat.
      return await singleAttempt(fetchImpl, url, controller.signal);

    } catch (error) {
      // Cerința 6: nu reîncercăm erorile permanente.
      if (!error.retryable) {
        throw error;
      }

      // Reținem ultima eroare pentru cazul de epuizare.
      lastError = error;

    } finally {
      // Cerința 7: eliminăm timerul indiferent de rezultat.
      clearTimer(timer);
    }

    // Cerința 8: aplicăm backoff înaintea reîncercării.
    if (attempt <= retries) {
      const delay = 50 * 2 ** (attempt - 1);
      await sleep(delay);
    }
  }

  // Cerința 9: raportăm epuizarea tuturor încercărilor.
  throw new Error(
    `request failed after ${retries + 1} attempts: ${lastError.message}`,
    { cause: lastError }
  );
}

