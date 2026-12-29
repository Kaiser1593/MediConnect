// backend/tests/reminderService.test.js

jest.mock("../models/appointmentModel");
jest.mock("../services/emailService");
jest.mock("../services/notificationService");

const appointmentModel = require("../models/appointmentModel");
const emailService = require("../services/emailService");
const notificationService = require("../services/notificationService");
const { sendDueReminders } = require("../services/reminderService");

const APPOINTMENT = {
  id: 1,
  scheduled_on: "2026-08-20",
  start_time: "09:00:00",
  patient_user_id: 2,
  patient_firstname: "Nadia",
  patient_email: "nadia@integration-test.local",
  doctor_name: "Dr Amandine Corre",
};

// 10 h à Paris (UTC+2 en août).
const MORNING = new Date("2026-08-19T08:00:00Z");

beforeEach(() => {
  jest.clearAllMocks();
  delete process.env.REMINDER_EMAILS_ENABLED;
  appointmentModel.getDueReminders.mockResolvedValue([APPOINTMENT]);
  appointmentModel.claimReminder.mockResolvedValue(true);
});

describe("sendDueReminders", () => {
  it("cherche les rendez-vous du lendemain, à l'heure de Paris", async () => {
    // 22 h 30 UTC le 18 = 0 h 30 le 19 à Paris : trop tôt pour envoyer.
    await sendDueReminders(new Date("2026-08-18T22:30:00Z"));
    expect(appointmentModel.getDueReminders).not.toHaveBeenCalled();

    await sendDueReminders(MORNING);
    expect(appointmentModel.getDueReminders).toHaveBeenCalledWith("2026-08-20");
  });

  it("n'envoie pas d'e-mail tant que l'option n'est pas activée", async () => {
    expect(await sendDueReminders(MORNING)).toBe(1);
    expect(notificationService.notifyAppointmentReminder).toHaveBeenCalledTimes(1);
    expect(emailService.sendAppointmentReminderEmail).not.toHaveBeenCalled();
  });

  it("envoie aussi l'e-mail quand l'option est activée", async () => {
    process.env.REMINDER_EMAILS_ENABLED = "true";
    await sendDueReminders(MORNING);

    expect(emailService.sendAppointmentReminderEmail).toHaveBeenCalledWith(
      expect.objectContaining({ to: APPOINTMENT.patient_email }),
    );
  });

  it("ne renvoie pas un rappel déjà pris en charge par une autre instance", async () => {
    appointmentModel.claimReminder.mockResolvedValue(false);

    expect(await sendDueReminders(MORNING)).toBe(0);
    expect(notificationService.notifyAppointmentReminder).not.toHaveBeenCalled();
  });
});
