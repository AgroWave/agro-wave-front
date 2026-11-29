import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "../../app/App";
import { t } from "../../i18n";

const mockUser = {
  id: "user-123",
  name: "Juan Pérez",
  email: "juan@example.com",
  role: "USER",
  email_confirmed: true,
};

/** Builds an unsigned JWT whose payload carries the given `exp` (seconds since epoch). */
function makeJwt(expSeconds: number): string {
  const encode = (value: object) =>
    btoa(JSON.stringify(value)).replace(/=+$/, "").replace(/\+/g, "-").replace(/\//g, "_");
  return `${encode({ alg: "HS256", typ: "JWT" })}.${encode({ sub: "user-123", exp: expSeconds })}.sig`;
}

describe("INC-08 session expiry", () => {
  beforeEach(() => {
    sessionStorage.clear();
    vi.restoreAllMocks();
    sessionStorage.setItem("agrowave_user", JSON.stringify(mockUser));
    window.history.pushState({}, "", "/profiles");
  });

  it("ac08_04 redirects to login on 401", async () => {
    sessionStorage.setItem("agrowave_token", makeJwt(Math.floor(Date.now() / 1000) + 600));
    vi.spyOn(global, "fetch").mockResolvedValue({
      ok: false,
      status: 401,
      json: async () => ({ detail: "Invalid or expired access token" }),
    } as Response);

    render(<App />);

    expect(await screen.findByText(t("auth.session_expired"))).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: t("auth.login_title") })).toBeInTheDocument();
    expect(sessionStorage.getItem("agrowave_token")).toBeNull();
  });

  it("ac08_05 logs out when token exp is reached", async () => {
    sessionStorage.setItem("agrowave_token", makeJwt(Math.floor(Date.now() / 1000) - 5));
    const fetchSpy = vi.spyOn(global, "fetch");

    render(<App />);

    expect(await screen.findByText(t("auth.session_expired"))).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: t("auth.login_title") })).toBeInTheDocument();
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});
