
/*
 * T5 P2 - Documentarea depanarii
 *
 * Defect reprodus conform spec.md:
 * Inregistrarea listenerilor finish si close dupa next().
 *
 * Cauza:
 * Un handler sincron poate emite evenimentul de
 * finalizare inainte ca listenerii sa fie inregistrati.
 * Evenimentele deja emise nu sunt retransmise automat.
 *
 * Commit defect:
 * https://github.com/irinabaragoi-csie/web-live-irina-baragoi/commit/55cf0ab82ddfc4fbd9882e37abc965051510d500
 *
 * Commit remediere:
 * https://github.com/irinabaragoi-csie/web-live-irina-baragoi/commit/fb27a425b2d83699d15730fb0a48859aeea445d6
 *
 * Solutie:
 * Inregistrarea listenerilor inainte de next().
 *
 * Verificare determinista cu handler sincron:
 * Implementare corecta: 1 log.
 * Defect reprodus: 0 loguri.
 * Dupa remediere: 1 log.
 *
 * Teste automate dupa remediere: 6/6.
 */


export function createReportPipeline({
  clock,
  createRequestId,
  logger,
}) {

  // Cerinta 1: identificarea si observarea fiecarei cereri.
  function observe(request, response, next) {
    const receivedId = request.get("X-Request-Id")?.trim();
    const requestId = receivedId || createRequestId();

    request.requestId = requestId;
    response.setHeader("X-Request-Id", requestId);

    // Cerinta 2: incepem masurarea duratei.
    const startedAt = clock.now();
    const method = request.method;
    const path = request.path;

    let durationMs;
    let logged = false;

    // Calculam durata o singura data.
    function captureDuration() {
      if (durationMs === undefined) {
        durationMs = Math.max(0, clock.now() - startedAt);
      }

      return durationMs;
    }

    // Cerinta 3: stabilim durata inaintea trimiterii antetelor.
    const originalWriteHead = response.writeHead;

    response.writeHead = function (...args) {
      response.writeHead = originalWriteHead;

      this.setHeader(
        "X-Response-Time-Ms",
        String(captureDuration())
      );

      return originalWriteHead.apply(this, args);
    };

    // Cerinta 4: inregistram o singura finalizare.
    function finalize(outcome) {
      if (logged) {
        return;
      }

      logged = true;

      // Eliminam listenerii dupa finalizare.
      response.removeListener("finish", onFinish);
      response.removeListener("close", onClose);
      response.writeHead = originalWriteHead;

      try {
        logger.info({
          requestId,
          method,
          path,
          status: response.statusCode,
          durationMs: captureDuration(),
          outcome,
        });
      } catch (error) {
        next(error);
      }
    }

    function onFinish() {
      finalize("completed");
    }

    function onClose() {
      finalize(
        response.writableFinished ? "completed" : "aborted"
      );
    }

    // Cerinta 5: listenerii sunt instalati inainte de next().
    response.once("finish", onFinish);
    response.once("close", onClose);

    return next();
  }

  // Cerinta 6: acceptam numai application/json.
  function requireJson(request, response, next) {
    const contentType = request.get("content-type") ?? "";
    const mediaType = contentType.split(";")[0]
      .trim()
      .toLowerCase();

    if (mediaType !== "application/json") {
      return response.status(415).json({
        error: {
          code: "json_required",
          message: "Content-Type trebuie să fie application/json",
          requestId: request.requestId,
        },
      });
    }

    return next();
  }

  // Cerinta 7: validam si normalizam datele raportului.
  function validateReport(request, response, next) {
    const body = request.body;

    const isObject =
      body !== null &&
      typeof body === "object" &&
      Object.getPrototypeOf(body) === Object.prototype;

    const valid =
      isObject &&
      Object.keys(body).length === 2 &&
      Object.hasOwn(body, "summary") &&
      Object.hasOwn(body, "severity") &&
      typeof body.summary === "string" &&
      body.summary.trim().length > 0 &&
      ["low", "medium", "high"].includes(body.severity);

    if (!valid) {
      return response.status(400).json({
        error: {
          code: "validation_failed",
          message: "Raportul trebuie să conțină summary și severity valide",
          requestId: request.requestId,
        },
      });
    }

    // Cerinta 8: transmitem handlerului un obiect normalizat,
    // care nu mai poate fi modificat.
    request.body = Object.freeze({
      summary: body.summary.trim(),
      severity: body.severity,
    });

    return next();
  }

  // Cerinta 9: pastram ordinea explicita a middleware-urilor.
  return [
    observe,
    requireJson,
    validateReport,
  ];
}