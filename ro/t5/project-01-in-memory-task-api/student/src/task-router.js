import { Router } from "express";

/*
 * T5 P1 - Documentarea depanarii
 *
 * Defect reprodus conform spec.md:
 * Eliminarea deliberata a instructiunii return dupa
 * raspunsul de validare din ruta POST.
 *
 * Cauza:
 * Trimiterea unui raspuns HTTP nu opreste automat
 * executarea functiei JavaScript. Fara return,
 * executia poate continua catre repository si poate
 * incerca trimiterea unui al doilea raspuns.
 *
 * Commit defect:
 * https://github.com/irinabaragoi-csie/web-live-irina-baragoi/commit/f5be9e6bc2664b071e210e4df9ef47968f39347b
 *
 * Commit remediere:
 * https://github.com/irinabaragoi-csie/web-live-irina-baragoi/commit/e6431d92de0fb6b24ac46e6a1beee64d4e2ad134
 *
 * Solutie:
 * Restaurarea instructiunii return dupa validare.
 *
 * Test experimental: 6/7.
 * Test dupa remediere: 7/7.
 * Cerere invalida: HTTP 400, repository nemodificat.
 * Verificare ulterioara /health: HTTP 200.
 */

// Functie auxiliara pentru raspunsurile de eroare.
function sendError(response, status, code, message) {
  return response.status(status).json({
    error: { code, message },
  });
}

// Verificam daca body este un obiect JSON simplu.
function isPlainObject(body) {
  return body !== null &&
    typeof body === "object" &&
    Object.getPrototypeOf(body) === Object.prototype;
}

// Verificam tipul media al cererii.
function isJson(request) {
  const contentType = request.get("content-type") ?? "";
  return contentType.split(";")[0].trim().toLowerCase() === "application/json";
}

export function createTaskRouter({ repository }) {
  const router = Router();

  // Cerinta 1: GET - listarea tuturor sarcinilor.
  router.get("/", async (request, response) => {
    const tasks = await repository.list();

    return response.status(200).json({ data: tasks });
  });

  // Cerinta 2: GET - obtinerea unei sarcini dupa ID.
  router.get("/:taskId", async (request, response) => {
    const task = await repository.findById(request.params.taskId);

    if (!task) {
      return sendError(
        response, 404, "task_not_found",
        "Sarcina nu a fost găsită"
      );
    }

    return response.status(200).json({ data: task });
  });

  // Cerinta 3: POST - crearea unei sarcini noi.
  router.post("/", async (request, response) => {

    if (!isJson(request)) {
      return sendError(
        response, 415, "json_required",
        "Content-Type trebuie să fie application/json"
      );
    }

    const body = request.body;

    // Validam structura si campurile primite.
    if (!isPlainObject(body) ||
        Object.keys(body).some(key => key !== "title")) {
       return sendError(
        response, 400, "validation_failed",
        "Corpul trebuie să conțină doar câmpul title"
      );
    }

    // Titlul trebuie sa fie un sir de caractere nevid.
    if (typeof body.title !== "string" || !body.title.trim()) {
      return sendError(
        response, 400, "validation_failed",
        "Titlul este obligatoriu"
      );
    }

    const task = await repository.create({
      title: body.title.trim(),
      completed: false,
    });

    return response
      .status(201)
      .location(`/api/tasks/${task.id}`)
      .json({ data: task });
  });

  // Cerinta 4: PATCH - modificarea partiala a unei sarcini.
  router.patch("/:taskId", async (request, response) => {

    if (!isJson(request)) {
      return sendError(
        response, 415, "json_required",
        "Content-Type trebuie să fie application/json"
      );
    }

    const body = request.body;

    // Acceptam doar title si completed, cel putin un camp.
    if (!isPlainObject(body) ||
        Object.keys(body).length === 0 ||
        Object.keys(body).some(
          key => key !== "title" && key !== "completed"
        )) {
      return sendError(
        response, 400, "validation_failed",
        "Corpul trebuie să conțină title sau completed"
      );
    }

    const changes = {};

    // Validam titlul numai daca a fost transmis.
    if (Object.hasOwn(body, "title")) {
      if (typeof body.title !== "string" || !body.title.trim()) {
        return sendError(
          response, 400, "validation_failed",
          "Titlul este obligatoriu"
        );
      }

      changes.title = body.title.trim();
    }

    // Validam completed numai daca a fost transmis.
    if (Object.hasOwn(body, "completed")) {
      if (typeof body.completed !== "boolean") {
        return sendError(
          response, 400, "validation_failed",
          "Completed trebuie să fie boolean"
        );
      }

      changes.completed = body.completed;
    }

    const task = await repository.update(
      request.params.taskId, changes
    );

    if (!task) {
      return sendError(
        response, 404, "task_not_found",
        "Sarcina nu a fost găsită"
      );
    }

    return response.status(200).json({ data: task });
  });

  // Cerinta 5: DELETE - eliminarea unei sarcini.
  router.delete("/:taskId", async (request, response) => {
    const removed = await repository.remove(request.params.taskId);

    if (!removed) {
      return sendError(
        response, 404, "task_not_found",
        "Sarcina nu a fost găsită"
      );
    }

    // Statusul 204 nu contine corp de raspuns.
    return response.status(204).end();
  });

  return router;
}