import { render, screen, fireEvent } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import fc from "fast-check";
import { UserFormModal } from "../components/UserFormModal";

/**
 * Tests that client-side form validation catches invalid input.
 */

// Mock the useUserMutations hook so the form renders without real API calls
vi.mock("../hooks/useUserMutations", () => ({
  useUserMutations: () => ({
    createUser: vi.fn(),
    updateUser: vi.fn(),
    deleteUser: vi.fn(),
    loading: false,
    error: null,
  }),
}));

describe("Client-side form validation", () => {
  const noop = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  // Generator for whitespace-only or empty strings
  const emptyOrWhitespaceArb = fc.oneof(
    fc.constant(""),
    fc.stringOf(fc.constant(" "), { minLength: 1, maxLength: 10 }),
    fc.stringOf(fc.constantFrom(" ", "\t", "\n"), {
      minLength: 1,
      maxLength: 5,
    }),
  );

  // Generator for invalid email formats
  const invalidEmailArb = fc.oneof(
    fc.constant(""),
    fc.stringOf(fc.constant(" "), { minLength: 1, maxLength: 5 }),
    // Missing @
    fc
      .string({ minLength: 1, maxLength: 20 })
      .filter((s) => !s.includes("@") && s.trim().length > 0),
    // Missing domain part
    fc
      .string({ minLength: 1, maxLength: 10 })
      .map((s) => `${s.replace(/@/g, "")}@`),
    // Missing local part
    fc
      .string({ minLength: 1, maxLength: 10 })
      .map((s) => `@${s.replace(/@/g, "")}`),
  );

  it("should show error when firstName is empty/whitespace", () => {
    fc.assert(
      fc.property(emptyOrWhitespaceArb, (invalidFirstName) => {
        const { unmount } = render(
          <UserFormModal
            isOpen={true}
            onClose={noop}
            onSuccess={noop}
          />,
        );

        const firstNameInput = screen.getByLabelText("First Name");
        const lastNameInput = screen.getByLabelText("Last Name");
        const emailInput = screen.getByLabelText("Email");

        fireEvent.change(firstNameInput, {
          target: { value: invalidFirstName },
        });
        fireEvent.change(lastNameInput, { target: { value: "Doe" } });
        fireEvent.change(emailInput, { target: { value: "test@example.com" } });

        fireEvent.click(screen.getByText("Create"));

        expect(screen.getByText("First name is required")).toBeTruthy();

        unmount();
      }),
      { numRuns: 20 },
    );
  });

  it("should show error when lastName is empty/whitespace", () => {
    fc.assert(
      fc.property(emptyOrWhitespaceArb, (invalidLastName) => {
        const { unmount } = render(
          <UserFormModal
            isOpen={true}
            onClose={noop}
            onSuccess={noop}
          />,
        );

        const firstNameInput = screen.getByLabelText("First Name");
        const lastNameInput = screen.getByLabelText("Last Name");
        const emailInput = screen.getByLabelText("Email");

        fireEvent.change(firstNameInput, { target: { value: "John" } });
        fireEvent.change(lastNameInput, { target: { value: invalidLastName } });
        fireEvent.change(emailInput, { target: { value: "test@example.com" } });

        fireEvent.click(screen.getByText("Create"));

        expect(screen.getByText("Last name is required")).toBeTruthy();

        unmount();
      }),
      { numRuns: 20 },
    );
  });

  it("should show error when email is empty/whitespace or invalid format", () => {
    fc.assert(
      fc.property(invalidEmailArb, (invalidEmail) => {
        const { unmount } = render(
          <UserFormModal
            isOpen={true}
            onClose={noop}
            onSuccess={noop}
          />,
        );

        const firstNameInput = screen.getByLabelText("First Name");
        const lastNameInput = screen.getByLabelText("Last Name");
        const emailInput = screen.getByLabelText("Email");

        fireEvent.change(firstNameInput, { target: { value: "John" } });
        fireEvent.change(lastNameInput, { target: { value: "Doe" } });
        fireEvent.change(emailInput, { target: { value: invalidEmail } });

        fireEvent.click(screen.getByText("Create"));

        // Should show either "Email is required" or "Email format is invalid"
        const errorMessages = screen.queryAllByText(
          /Email is required|Email format is invalid/,
        );
        expect(errorMessages.length).toBeGreaterThan(0);

        unmount();
      }),
      { numRuns: 20 },
    );
  });
});
