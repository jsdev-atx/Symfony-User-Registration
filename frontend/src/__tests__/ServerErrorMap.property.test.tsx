import { render, fireEvent, waitFor, cleanup } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import fc from "fast-check";
import { UserFormModal } from "../components/UserFormModal";
import type { ApiError } from "../types";

/**
 * Tests that server-side validation errors are displayed on the correct form fields.
 */

const mockCreateUser = vi.fn();

vi.mock("../hooks/useUserMutations", () => ({
  useUserMutations: () => ({
    createUser: mockCreateUser,
    updateUser: vi.fn(),
    deleteUser: vi.fn(),
    loading: false,
    error: null,
  }),
}));

describe("Server-side error mapping to form fields", () => {
  const noop = vi.fn();
  const formFields = ["firstName", "lastName", "email"] as const;

  const serverErrorArb = fc
    .subarray([...formFields], { minLength: 1 })
    .map((fields) => {
      const errors: Record<string, string[]> = {};
      fields.forEach((field) => {
        errors[field] = [`${field} server validation error`];
      });
      return errors;
    });

  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    cleanup();
  });

  it("should display server-side errors on the correct form fields", async () => {
    await fc.assert(
      fc.asyncProperty(serverErrorArb, async (serverErrors) => {
        cleanup();

        const apiError: ApiError = {
          message: "Validation failed",
          errors: serverErrors,
        };
        mockCreateUser.mockRejectedValueOnce(apiError);

        const { container, unmount } = render(
          <UserFormModal
            isOpen={true}
            onClose={noop}
            onSuccess={noop}
          />,
        );

        const firstNameInput = container.querySelector(
          "#firstName",
        ) as HTMLInputElement;
        const lastNameInput = container.querySelector(
          "#lastName",
        ) as HTMLInputElement;
        const emailInput = container.querySelector(
          "#email",
        ) as HTMLInputElement;

        fireEvent.change(firstNameInput, { target: { value: "John" } });
        fireEvent.change(lastNameInput, { target: { value: "Doe" } });
        fireEvent.change(emailInput, { target: { value: "john@example.com" } });

        const submitBtn = container.querySelector(
          'button[type="submit"]',
        ) as HTMLButtonElement;
        fireEvent.click(submitBtn);

        await waitFor(() => {
          for (const [field, messages] of Object.entries(serverErrors)) {
            const input = container.querySelector(`#${field}`) as HTMLElement;
            expect(input).not.toBeNull();
            const fieldDiv = input.closest("div")!;
            const errorSpan = fieldDiv.querySelector("span");
            expect(errorSpan).not.toBeNull();
            expect(errorSpan!.textContent).toContain(messages[0]);
          }
        });

        unmount();
      }),
      { numRuns: 20 },
    );
  });
});
