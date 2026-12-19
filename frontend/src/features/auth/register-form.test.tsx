import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { registerAction } from "@/features/auth/actions";
import { RegisterForm } from "@/features/auth/register-form";
import { messageFor } from "@/shared/messages/errors";

vi.mock("@/features/auth/actions", () => ({ registerAction: vi.fn() }));

const registerActionMock = vi.mocked(registerAction);

beforeEach(() => {
  registerActionMock.mockReset();
});

async function fillRegisterForm() {
  await userEvent.type(screen.getByLabelText("Nombre"), "Ana");
  await userEvent.type(
    screen.getByLabelText("Correo electrónico"),
    "ana@example.com",
  );
  await userEvent.type(screen.getByLabelText("Contraseña"), "secret-123");
}

describe("RegisterForm", () => {
  test("It asks for a new password and explains the minimum length", () => {
    render(<RegisterForm />);

    const passwordInput = screen.getByLabelText("Contraseña");
    expect(passwordInput).toHaveAttribute("autocomplete", "new-password");
    expect(passwordInput).toHaveAccessibleDescription("Mínimo 8 caracteres.");
  });

  test("It sends name, email and password", async () => {
    registerActionMock.mockResolvedValue({});
    render(<RegisterForm />);

    await fillRegisterForm();
    await userEvent.click(screen.getByRole("button", { name: "Crear cuenta" }));

    await waitFor(() => expect(registerActionMock).toHaveBeenCalledTimes(1));
    const formData = registerActionMock.mock.calls[0]![1];
    expect(formData.get("displayName")).toBe("Ana");
    expect(formData.get("email")).toBe("ana@example.com");
    expect(formData.get("password")).toBe("secret-123");
  });

  test("It shows EMAIL_ALREADY_REGISTERED in Spanish and keeps name and email", async () => {
    registerActionMock.mockResolvedValue({
      message: messageFor("EMAIL_ALREADY_REGISTERED"),
      values: { email: "ana@example.com", displayName: "Ana" },
    });
    render(<RegisterForm />);

    await fillRegisterForm();
    await userEvent.click(screen.getByRole("button", { name: "Crear cuenta" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Ya existe una cuenta con ese correo.",
    );
    expect(screen.getByLabelText("Nombre")).toHaveValue("Ana");
    expect(screen.getByLabelText("Correo electrónico")).toHaveValue(
      "ana@example.com",
    );
    expect(screen.getByLabelText("Contraseña")).toHaveValue("");
  });

  test("It cannot be sent twice while the first attempt is running", async () => {
    registerActionMock.mockReturnValue(new Promise(() => {}));
    render(<RegisterForm />);

    await fillRegisterForm();
    await userEvent.click(screen.getByRole("button", { name: "Crear cuenta" }));

    expect(
      await screen.findByRole("button", { name: "Enviando…" }),
    ).toBeDisabled();
  });
});
