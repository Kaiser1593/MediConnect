// backend/tests/calendar.test.js

const { buildAppointmentCalendar } = require("../utils/calendar");

const appointment = {
  id: 7,
  scheduled_on: "2026-08-20",
  start_time: "09:30:00",
  end_time: "10:00:00",
  status: "confirmed",
  reason: "Douleur ; aiguë, depuis hier\nMerci",
  patient_name: "Nadia Ferreira",
  doctor_name: "Dr Amandine Corre",
  specialty: "Médecine générale",
  address: "3 rue de la Santé",
  postal_code: "75013",
  city: "Paris",
};

const unfold = (calendar) => calendar.replace(/\r\n /g, "");

describe("buildAppointmentCalendar", () => {
  it("garde l'heure locale du rendez-vous, rattachée au fuseau de Paris", () => {
    const calendar = buildAppointmentCalendar(appointment, { forPatient: true });

    expect(calendar).toContain("DTSTART;TZID=Europe/Paris:20260820T093000\r\n");
    expect(calendar).toContain("DTEND;TZID=Europe/Paris:20260820T100000\r\n");
  });

  it("échappe les caractères réservés du texte saisi par le patient", () => {
    const calendar = unfold(buildAppointmentCalendar(appointment, { forPatient: false }));

    expect(calendar).toContain("DESCRIPTION:Douleur \\; aiguë\\, depuis hier\\nMerci\r\n");
  });

  it("n'inscrit pas le motif de consultation dans l'agenda du patient", () => {
    const calendar = unfold(buildAppointmentCalendar(appointment, { forPatient: true }));

    expect(calendar).not.toContain("aiguë");
  });

  it("replie les lignes de plus de 75 octets sans couper un caractère accentué", () => {
    const calendar = buildAppointmentCalendar(
      { ...appointment, address: "é".repeat(120) },
      { forPatient: true },
    );

    calendar.split("\r\n").forEach((line) => {
      expect(Buffer.byteLength(line)).toBeLessThanOrEqual(75);
    });
    expect(unfold(calendar)).toContain("é".repeat(120));
  });
});
