import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import Chatbot from "./Chatbot";
import AuthContext from "../context/AuthContext";
import api from "../services/api";
import { toIsoDate } from "../utils/format";

vi.mock("../services/api", () => ({
  default: { get: vi.fn(), post: vi.fn(), patch: vi.fn() },
}));

const PATIENT = { id: 7, firstname: "Léa", role: "patient" };
const TODAY = toIsoDate(new Date());
const APPOINTMENT = {
  id: 12,
  doctor_id: 42,
  doctor_name: "Dr Amandine Corre",
  scheduled_on: TODAY,
  start_time: "14:00:00",
  status: "confirmed",
};

const withUser = (user) => (
  <AuthContext.Provider value={{ user, isLoading: false }}>
    <MemoryRouter>
      <Chatbot />
    </MemoryRouter>
  </AuthContext.Provider>
);

const click = async (user, name) => user.click(await screen.findByRole("button", { name }));

const openChat = async (account) => {
  const user = userEvent.setup();
  const view = render(withUser(account));
  await click(user, /besoin d’aide/i);
  await screen.findByRole("dialog");
  return { user, view };
};

const pickSlot = async (user) => {
  await click(user, "Prendre rendez-vous");
  await click(user, "Dermatologie");
  await click(user, /Dr Amandine Corre/);
  await click(user, /1 créneau/);
  await click(user, "09 h 30");
  await click(user, "Consultation de suivi");
};

beforeEach(() => {
  vi.resetAllMocks();
  api.get.mockImplementation((url, options) => {
    if (url === "/specialties") return Promise.resolve({ data: { specialties: [{ name: "Dermatologie" }] } });
    if (url === "/doctors") {
      return Promise.resolve({
        data: {
          doctors: [{ doctor_id: 42, full_name: "Dr Amandine Corre", city: "Lyon" }],
          pagination: { total: 1 },
        },
      });
    }
    if (url === "/doctors/42/availability") {
      const { date } = options.params;
      return Promise.resolve({ data: { date, slots: date === TODAY ? ["09:30"] : [] } });
    }
    if (url === "/appointments") return Promise.resolve({ data: { appointments: [APPOINTMENT] } });
    return Promise.reject(new Error(`URL inattendue : ${url}`));
  });
});

describe("Chatbot", () => {
  it("réserve seulement après confirmation", async () => {
    api.post.mockResolvedValue({ data: {} });
    const { user } = await openChat(PATIENT);

    await pickSlot(user);
    await screen.findByRole("button", { name: "Confirmer le rendez-vous" });
    expect(api.post).not.toHaveBeenCalled();

    await click(user, "Confirmer le rendez-vous");
    expect(await screen.findByText(/C’est noté/)).toBeInTheDocument();
    expect(api.post).toHaveBeenCalledExactlyOnceWith("/appointments", {
      doctorId: 42,
      scheduledOn: TODAY,
      startTime: "09:30",
      reason: "Consultation de suivi",
    });
  });

  it("propose un autre créneau quand celui choisi vient d'être pris", async () => {
    api.post.mockRejectedValue({
      response: { status: 409, data: { message: "Ce créneau n'est plus disponible." } },
    });
    const { user } = await openChat(PATIENT);

    await pickSlot(user);
    await click(user, "Confirmer le rendez-vous");

    expect(await screen.findByText("Ce créneau n'est plus disponible.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Choisir un autre créneau" })).toBeInTheDocument();
  });

  it("annule seulement après confirmation", async () => {
    api.patch.mockResolvedValue({ data: {} });
    const { user } = await openChat(PATIENT);

    await user.type(screen.getByLabelText("Votre message"), "je veux annuler{Enter}");
    await click(user, /Dr Amandine Corre/);
    await screen.findByRole("button", { name: "Oui, annuler" });
    expect(api.patch).not.toHaveBeenCalled();

    await click(user, "Oui, annuler");
    expect(await screen.findByText(/Rendez-vous annulé/)).toBeInTheDocument();
    expect(api.patch).toHaveBeenCalledExactlyOnceWith("/appointments/12/cancel");
  });

  it("garde le choix d'un visiteur jusqu'à sa connexion", async () => {
    const { user, view } = await openChat(null);

    await pickSlot(user);
    const loginLink = await screen.findByRole("link", { name: "Se connecter" });
    expect(loginLink).toHaveAttribute("href", "/connexion");
    expect(screen.queryByRole("button", { name: "Confirmer le rendez-vous" })).not.toBeInTheDocument();

    // Le panneau s'efface devant le formulaire, puis revient une fois connecté.
    await user.click(loginLink);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    view.rerender(withUser(PATIENT));
    expect(screen.getByRole("button", { name: "Confirmer le rendez-vous" })).toBeInTheDocument();
  });

  it("efface la conversation à la déconnexion", async () => {
    const { user, view } = await openChat(PATIENT);
    await click(user, "Voir mes rendez-vous");
    await screen.findByText(/Votre prochain rendez-vous/);

    view.rerender(withUser(null));
    await click(user, /besoin d’aide/i);
    expect(await screen.findByText(/^Bonjour !/)).toBeInTheDocument();
    expect(screen.queryByText(/Dr Amandine Corre/)).not.toBeInTheDocument();
  });

  it("n'apparaît pas pour un médecin", () => {
    render(withUser({ id: 3, role: "doctor" }));
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
});
