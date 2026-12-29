// src/components/layout/NotificationBell.test.jsx

import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import NotificationBell from "./NotificationBell";
import api from "../../services/api";

vi.mock("../../services/api", () => ({ default: { get: vi.fn(), patch: vi.fn() } }));

const NOTIFICATIONS = [
  {
    id: 1,
    type: "document_available",
    title: "Nouveau document",
    message: "Dr Corre vous a transmis un document.",
    is_read: 0,
    created_at: new Date().toISOString(),
  },
  {
    id: 2,
    type: "appointment_confirmed",
    title: "Rendez-vous confirmé",
    message: "Votre rendez-vous a été confirmé.",
    is_read: 1,
    created_at: new Date().toISOString(),
  },
];

const renderBell = () =>
  render(
    <MemoryRouter>
      <NotificationBell role="patient" />
      <Routes>
        <Route path="/" element={null} />
        <Route path="/patient/documents" element={<p>Page documents</p>} />
      </Routes>
    </MemoryRouter>,
  );

describe("NotificationBell", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    api.get.mockResolvedValue({ data: { notifications: NOTIFICATIONS } });
    api.patch.mockResolvedValue({});
  });

  it("annonce les non lues, puis ouvre la bonne page et marque la notification comme lue", async () => {
    const user = userEvent.setup();
    renderBell();

    await user.click(await screen.findByRole("button", { name: "Notifications, 1 non lue" }));
    await user.click(screen.getByRole("button", { name: /nouveau document/i }));

    expect(api.patch).toHaveBeenCalledWith("/notifications/1/read");
    expect(screen.getByText("Page documents")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Notifications" })).toBeInTheDocument();
  });

  it("marque tout comme lu", async () => {
    const user = userEvent.setup();
    renderBell();

    await user.click(await screen.findByRole("button", { name: "Notifications, 1 non lue" }));
    await user.click(screen.getByRole("button", { name: "Tout marquer comme lu" }));

    expect(api.patch).toHaveBeenCalledWith("/notifications/read-all");
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Notifications" })).toBeInTheDocument(),
    );
  });
});
