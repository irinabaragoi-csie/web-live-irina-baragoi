import { Router } from "express";

export function createMeetingRouter({ store }) {
  const router = Router();

  // Cerinta 1: listarea intalnirilor cu sortare.
  router.get("/", (request, response) => {
    const { sort = "title", order = "asc" } = request.query;

    // Validam parametrii inainte de accesarea stocarii.
    if (sort !== "title" || (order !== "asc" && order !== "desc")) {
      return response.status(400).json({
        error: {
          code: "invalid_sort",
          message: "Use sort=title and order=asc or desc",
        },
      });
    }

    // Sortam o copie, fara sa modificam ordinea stocata.
    const meetings = [...store.list()];

    // Remediere defect 4: aplicam directia solicitata.
    const direction = order === "desc" ? -1 : 1;

    meetings.sort(
      (a, b) => direction *
        (a.title < b.title ? -1 : a.title > b.title ? 1 : 0)
    );

    return response.status(200).json({ data: meetings });
  });

  // Cerinta 2: citirea unei intalniri dupa ID.
  router.get("/:meetingId", (request, response) => {
    const meeting = store.find(request.params.meetingId);

    // Remediere defect 1: raspundem si pentru resursa absenta.
    if (!meeting) {
      return response.status(404).json({
        error: {
          code: "meeting_not_found",
          message: "Meeting not found",
        },
      });
    }

    // Remediere defect 3: folosim anvelopa standard data.
    return response.status(200).json({ data: meeting });
  });

  // Cerinta 3: acceptarea unei invitatii.
  router.post("/:meetingId/accept", (request, response) => {
    const meeting = store.find(request.params.meetingId);

    if (!meeting) {
      return response.status(404).json({
        error: {
          code: "meeting_not_found",
          message: "Meeting not found",
        },
      });
    }

    // Remediere defect 2: conflictul trebuie sa returneze 409.
    if (meeting.accepted) {
      return response.status(409).json({
        error: {
          code: "already_accepted",
          message: "Invitation already accepted",
        },
      });
    }

    return response.status(200).json({
      data: store.accept(meeting.id),
    });
  });

  return router;
}
