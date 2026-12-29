// backend/tests/integration/careFollowUp.test.js
// Favoris, documents, notifications et export calendrier, contre la base
// mediconnect_test (voir testDb.js). S'appuie sur le jeu d'essai : Nadia
// Ferreira (patient 1) a un rendez-vous terminé avec Yohann Perret
// (médecin 4) et un rendez-vous en attente avec Amandine Corre (médecin 1).

const fs = require("fs/promises");
const path = require("path");

const request = require("supertest");

const { app, pool } = require("./testDb");
const { DOCUMENTS_DIR } = require("../../utils/documentStorage");

const PDF = Buffer.from("%PDF-1.4\n%%EOF\n");

const login = async (email, password) => {
  const response = await request(app).post("/api/auth/login").send({ email, password });
  return response.body.token;
};

const call = (method, url, token) =>
  request(app)[method](`/api${url}`).set("Authorization", `Bearer ${token}`);

let patient;
let otherPatient;
let doctor;
let otherDoctor;
let admin;
let completedId;
let pendingId;

beforeAll(async () => {
  [patient, otherPatient, doctor, otherDoctor, admin] = await Promise.all([
    login("nadia.ferreira@integration-test.local", "PatientTest123!"),
    login("hugo.lemoine@integration-test.local", "PatientTest123!"),
    login("yohann.perret@integration-test.local", "MedecinTest123!"),
    login("amandine.corre@integration-test.local", "MedecinTest123!"),
    login("admin.test@integration-test.local", "AdminTest123!"),
  ]);

  const [[completed]] = await pool.query(
    "SELECT id FROM rendez_vous WHERE patient_id = 1 AND medecin_id = 4 AND statut = 'TERMINE' LIMIT 1",
  );
  const [[pending]] = await pool.query(
    "SELECT id FROM rendez_vous WHERE patient_id = 1 AND medecin_id = 1 AND statut = 'EN_ATTENTE' LIMIT 1",
  );
  completedId = completed.id;
  pendingId = pending.id;
});

afterAll(async () => {
  const [files] = await pool.query("SELECT nom_fichier FROM documents");
  await Promise.all(
    files.map((file) => fs.unlink(path.join(DOCUMENTS_DIR, file.nom_fichier)).catch(() => {})),
  );
  await pool.query("DELETE FROM documents");
  await pool.query("DELETE FROM favoris");
  await pool.end();
});

describe("Favoris", () => {
  it("ajoute, liste sans doublon puis retire un médecin", async () => {
    expect((await call("put", "/favorites/2", patient)).status).toBe(200);
    expect((await call("put", "/favorites/2", patient)).status).toBe(200);

    const list = await call("get", "/favorites", patient);
    expect(list.body.doctors.map((item) => item.doctor_id)).toEqual([2]);
    expect((await call("get", "/favorites", otherPatient)).body.doctors).toEqual([]);

    await call("delete", "/favorites/2", patient);
    expect((await call("get", "/favorites", patient)).body.doctors).toEqual([]);
  });

  it("refuse un médecin inexistant et un compte médecin", async () => {
    expect((await call("put", "/favorites/9999", patient)).status).toBe(404);
    expect((await call("get", "/favorites", doctor)).status).toBe(403);
  });
});

describe("Documents", () => {
  const upload = (token, appointmentId, content = PDF, filename = "résultats.pdf") =>
    call("post", `/documents/appointment/${appointmentId}`, token)
      .field("category", "prescription")
      .attach("document", content, filename);

  it("transmet un document au patient, qui peut le télécharger", async () => {
    const created = await upload(doctor, completedId);
    expect(created.status).toBe(201);
    expect(created.body.documents[0]).toMatchObject({
      category: "prescription",
      name: "résultats.pdf",
    });
    expect(created.body.documents[0]).not.toHaveProperty("stored_name");

    const list = await call("get", "/documents", patient);
    const file = await call("get", `/documents/${list.body.documents[0].id}/file`, patient);
    expect(file.status).toBe(200);
    expect(file.headers["content-type"]).toBe("application/pdf");
    expect(file.headers["content-disposition"]).toMatch(/^attachment/);
    expect(Buffer.compare(file.body, PDF)).toBe(0);
  });

  it("refuse l'accès à toute autre personne, administrateur compris", async () => {
    const list = await call("get", "/documents", patient);
    const { id } = list.body.documents[0];

    expect((await call("get", `/documents/${id}/file`, otherPatient)).status).toBe(404);
    expect((await call("get", `/documents/${id}/file`, otherDoctor)).status).toBe(404);
    expect((await call("get", `/documents/${id}/file`, admin)).status).toBe(403);
    expect((await call("delete", `/documents/${id}`, otherDoctor)).status).toBe(404);
    expect((await request(app).get(`/api/documents/${id}/file`)).status).toBe(401);
    expect(
      (await call("get", `/documents/appointment/${completedId}`, otherPatient)).status,
    ).toBe(403);
  });

  it("refuse un faux PDF, un rendez-vous non terminé et un autre médecin", async () => {
    const fake = await upload(doctor, completedId, Buffer.from("<script>"), "faux.pdf");
    expect(fake.status).toBe(400);
    expect((await upload(otherDoctor, pendingId)).status).toBe(400);
    expect((await upload(otherDoctor, completedId)).status).toBe(403);
    expect((await upload(patient, completedId)).status).toBe(403);
  });

  it("supprime la ligne et le fichier", async () => {
    const list = await call("get", "/documents", patient);
    const { id } = list.body.documents[0];
    const [[row]] = await pool.query("SELECT nom_fichier FROM documents WHERE id = ?", [id]);

    expect((await call("delete", `/documents/${id}`, doctor)).status).toBe(200);
    await expect(fs.access(path.join(DOCUMENTS_DIR, row.nom_fichier))).rejects.toThrow();
  });
});

describe("Calendrier et notifications", () => {
  it("exporte le rendez-vous à ses participants uniquement", async () => {
    const calendar = await call("get", `/appointments/${pendingId}/calendar`, patient);
    expect(calendar.status).toBe(200);
    expect(calendar.headers["content-type"]).toMatch(/text\/calendar/);
    expect(calendar.text).toContain("SUMMARY:Rendez-vous Dr Amandine Corre");

    expect(
      (await call("get", `/appointments/${pendingId}/calendar`, otherPatient)).status,
    ).toBe(403);
  });

  it("marque toutes ses notifications comme lues, sans toucher à celles des autres", async () => {
    await pool.query(
      `INSERT INTO notifications (utilisateur_id, type, titre, message)
       VALUES (2, 'test', 'A', 'A'), (3, 'test', 'B', 'B')`,
    );

    expect((await call("patch", "/notifications/read-all", patient)).status).toBe(200);

    const mine = await call("get", "/notifications", patient);
    expect(mine.body.notifications.every((item) => item.is_read)).toBe(true);
    const others = await call("get", "/notifications", otherPatient);
    expect(others.body.notifications.some((item) => !item.is_read)).toBe(true);

    await pool.query("DELETE FROM notifications WHERE type = 'test'");
  });
});
