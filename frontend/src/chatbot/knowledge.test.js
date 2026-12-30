import { describe, expect, it } from "vitest";

import {
  findAlert,
  findCity,
  findDoctorName,
  findGeneralTopic,
  findSpecialties,
  findTopic,
} from "./knowledge";

const SPECIALTIES = ["Cardiologie", "Dermatologie", "Médecine générale", "ORL"].map((name) => ({ name }));
const namesFor = (text) => findSpecialties(text, SPECIALTIES).map(({ name }) => name);

describe("connaissances de l'assistant", () => {
  it.each([
    ["J'ai une douleur dans la poitrine", "15"],
    ["mon père respire mal", "15"],
    ["c'est urgent", "15"],
    ["J'ai envie de mourir", "3114"],
  ])("oriente « %s » vers le %s", (text, number) => {
    expect(findAlert(text)).toContain(number);
  });

  it("ne voit pas d'urgence dans une demande ordinaire", () => {
    expect(findAlert("je veux un rendez-vous chez un dermato à Lyon")).toBeNull();
  });

  it.each([
    ["Je veux annuler mon rdv", "chooseCancellation"],
    ["changer la date de mon rendez-vous", "chooseReschedule"],
    ["C'est quand mon prochain rendez-vous ?", "listAppointments"],
  ])("comprend « %s »", (text, action) => {
    expect(findTopic(text).action).toBe(action);
  });

  it.each([
    ["où sont mes ordonnances ?", "Mes documents"],
    ["j'ai oublié mon mot de passe", "Mot de passe"],
    ["supprimer mon compte", "Mon profil"],
    ["combien ça coûte ?", "tarif"],
  ])("répond à « %s »", (text, excerpt) => {
    expect(findTopic(text).text).toContain(excerpt);
  });

  it("reconnaît les spécialités sans confondre médecin et médecine générale", () => {
    expect(namesFor("un dermato svp")).toEqual(["Dermatologie"]);
    expect(namesFor("généraliste")).toEqual(["Médecine générale"]);
    expect(namesFor("orl")).toEqual(["ORL"]);
    expect(namesFor("je cherche un médecin")).toEqual([]);
  });

  it("repère une ville et un nom de médecin", () => {
    expect(findCity("dermato à Saint-Étienne")).toBe("Saint-Étienne");
    expect(findCity("à demain")).toBeNull();
    expect(findDoctorName("rdv avec le Dr Amandine Corre")).toBe("Amandine Corre");
    expect(findDoctorName("dr corre")).toBe("corre");
    expect(findDoctorName("je cherche un docteur")).toBeNull();
  });

  it("ne donne pas d'avis médical", () => {
    expect(findGeneralTopic("j'ai mal au dos").text).toContain("pas donner d’avis médical");
  });
});
