import {
  DataTypes,
  UniqueConstraintError,
} from "sequelize";

import {
  ConferenceEntityNotFoundError,
  RegistrationExistsError,
} from "./errors.js";

/*
 * T7 P1 - Documentarea depanarii
 *
 * Defect reprodus:
 * Inversarea foreignKey si otherKey in asocierea
 * Attendee.belongsToMany(Session).
 *
 * Mapare corecta:
 * Session -> Attendee:
 *   foreignKey = sessionId
 *   otherKey = attendeeId
 *
 * Attendee -> Session:
 *   foreignKey = attendeeId
 *   otherKey = sessionId
 *
 * Commit defect:
 * https://github.com/irinabaragoi-csie/web-live-irina-baragoi/commit/593dc6f982e276a34e07dc6bdb678bff97b2d4ea
 *
 * Commit remediere:
 * https://github.com/irinabaragoi-csie/web-live-irina-baragoi/commit/b5e8db35fece525005f43f845d3fd3b88e0f2aac
 *
 * Verificari efectuate:
 * - Metadatele Sequelize au evidentiat defectul.
 * - Testele obiectiv au detectat asocierea gresita.
 * - Cheile corecte au fost restaurate.
 * - Teste automate dupa remediere: 8/8.
 * - Verificari HTTP suplimentare: 7/7.
 */

// Cerinta 1: definirea celor patru modele.
export function defineConferenceModel(sequelize) {

  // Modelul Conference.
  const Conference = sequelize.define("Conference", {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    slug: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true,
    },
  });

  // Modelul Session.
  const Session = sequelize.define("Session", {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    title: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    startsAt: {
      type: DataTypes.DATE,
      allowNull: false,
    },
    conferenceId: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
  });

  // Modelul Attendee.
  const Attendee = sequelize.define("Attendee", {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    email: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true,
    },
  });

  // Cerinta 2: modelul de legatura Registration.
  const Registration = sequelize.define("Registration", {
    sessionId: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      allowNull: false,
    },
    attendeeId: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      allowNull: false,
    },
    ticketType: {
      type: DataTypes.STRING,
      allowNull: false,
      validate: {
        isIn: [["standard", "student", "speaker"]],
      },
    },
    registeredAt: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
  }, {
    timestamps: false,
  });

  // Cerinta 3: relatia unu-la-mai-multi.
  Conference.hasMany(Session, {
    as: "sessions",
    foreignKey: "conferenceId",
    onDelete: "CASCADE",
  });

  Session.belongsTo(Conference, {
    as: "conference",
    foreignKey: "conferenceId",
    onDelete: "CASCADE",
  });

  // Cerinta 4: relatia multi-la-multi.
  Session.belongsToMany(Attendee, {
    through: Registration,
    as: "attendees",
    foreignKey: "sessionId",
    otherKey: "attendeeId",
    onDelete: "CASCADE",
  });

// Cerinta 4: asocierea inversa multi-la-multi.
// foreignKey identifica modelul sursa (Attendee).
// otherKey identifica modelul tinta (Session).
Attendee.belongsToMany(Session, {
  through: Registration,
  as: "sessions",
  foreignKey: "attendeeId",
  otherKey: "sessionId",
  onDelete: "CASCADE",
});

  // Cerinta 5: asocierea directa cu inscrierile.
  Session.hasMany(Registration, {
    as: "registrations",
    foreignKey: "sessionId",
    onDelete: "CASCADE",
  });

  Registration.belongsTo(Session, {
    as: "session",
    foreignKey: "sessionId",
  });

  Attendee.hasMany(Registration, {
    as: "registrations",
    foreignKey: "attendeeId",
    onDelete: "CASCADE",
  });

  Registration.belongsTo(Attendee, {
    as: "attendee",
    foreignKey: "attendeeId",
  });

  return {
    Conference,
    Session,
    Attendee,
    Registration,
  };
}

 // Cerinta 6: listarea sesiunilor cu participantii inscrisi.
 export async function listSessionsWithRegistrations(
   models,
   { conferenceId }
 ) {
   const { Session, Attendee } = models;

   // Filtram sesiunile dupa conferinta solicitata.
   return await Session.findAll({
     attributes: [
       "id",
       "title",
       "startsAt",
       "conferenceId",
     ],

     where: {
       conferenceId,
     },

     // Incarcam participantii prin asocierea definita.
     include: [{
       model: Attendee,
       as: "attendees",
       attributes: ["id", "email"],

       // Pastram informatiile din tabelul de legatura.
       through: {
         attributes: ["ticketType", "registeredAt"],
       },

       // Pastram si sesiunile fara participanti.
       required: false,
     }],

     // Sortam sesiunile si participantii determinist.
     order: [
       ["startsAt", "ASC"],
       ["id", "ASC"],
       [
         { model: Attendee, as: "attendees" },
         "id",
         "ASC",
       ],
     ],
   });
 }


// Cerinta 7: inscrierea unui participant la o sesiune.
export async function registerAttendee(
  models,
  { sessionId, attendeeId, ticketType }
) {
  const { Session, Attendee, Registration } = models;

  // Cerinta 7.1: verificam existenta sesiunii.
  const session = await Session.findByPk(sessionId);

  if (!session) {
    throw new ConferenceEntityNotFoundError("session");
  }

  // Cerinta 7.2: verificam existenta participantului.
  const attendee = await Attendee.findByPk(attendeeId);

  if (!attendee) {
    throw new ConferenceEntityNotFoundError("attendee");
  }

  try {
    // Cerinta 7.3: salvam o singura inscriere.
    const registration = await Registration.create({
      sessionId,
      attendeeId,
      ticketType,
    });

    // Cerinta 7.4: returnam date simple, nu instanta ORM.
    return registration.get({ plain: true });

  } catch (error) {

    // Cerinta 7.5: identificam inscrierile duplicate.
    if (error instanceof UniqueConstraintError) {
      throw new RegistrationExistsError();
    }

    // Cerinta 7.6: pastram erorile neasteptate.
    throw error;
  }
}