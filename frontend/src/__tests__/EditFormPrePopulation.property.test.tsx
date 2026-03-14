import { render, screen } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";
import fc from "fast-check";
import { UserFormModal } from "../components/UserFormModal";
import { UserRole, UserStatus } from "../types";
import type { User } from "../types";

/**
 * Tests that the edit form is pre-populated with the user's existing values.
 */

vi.mock("../hooks/useUserMutations", () => ({
  useUserMutations: () => ({
    createUser: vi.fn(),
    updateUser: vi.fn(),
    deleteUser: vi.fn(),
    loading: false,
    error: null,
  }),
}));

describe("Edit form pre-population", () => {
  const noop = vi.fn();

  // Generator for a valid non-empty trimmed string (for names)
  const nameArb = fc
    .string({ minLength: 1, maxLength: 50 })
    .filter(
      (s) => s.trim().length > 0 && !s.includes("\n") && !s.includes("\r"),
    );

  // Generator for a valid email
  const emailArb = fc
    .tuple(
      fc
        .string({ minLength: 1, maxLength: 15 })
        .filter((s) => /^[a-z0-9]+$/i.test(s)),
      fc
        .string({ minLength: 1, maxLength: 10 })
        .filter((s) => /^[a-z0-9]+$/i.test(s)),
      fc.constantFrom("com", "org", "net", "io"),
    )
    .map(([local, domain, tld]) => `${local}@${domain}.${tld}`);

  const roleArb = fc.constantFrom(
    UserRole.Admin,
    UserRole.Manager,
    UserRole.User,
  );
  const statusArb = fc.constantFrom(
    UserStatus.Active,
    UserStatus.Inactive,
    UserStatus.Pending,
  );

  // Generator for a random User object
  const userArb: fc.Arbitrary<User> = fc
    .tuple(
      fc.nat({ max: 10000 }),
      nameArb,
      nameArb,
      emailArb,
      roleArb,
      statusArb,
    )
    .map(([id, firstName, lastName, email, role, status]) => ({
      id: id + 1,
      firstName,
      lastName,
      email,
      role,
      status,
      createdAt: "2024-01-01T00:00:00+00:00",
      updatedAt: "2024-01-01T00:00:00+00:00",
    }));

  it("should pre-populate all form fields with the user's values when editing", () => {
    fc.assert(
      fc.property(userArb, (user) => {
        const { unmount } = render(
          <UserFormModal
            isOpen={true}
            onClose={noop}
            onSuccess={noop}
            user={user}
          />,
        );

        const firstNameInput = screen.getByLabelText(
          "First Name",
        ) as HTMLInputElement;
        const lastNameInput = screen.getByLabelText(
          "Last Name",
        ) as HTMLInputElement;
        const emailInput = screen.getByLabelText("Email") as HTMLInputElement;
        const roleSelect = screen.getByLabelText("Role") as HTMLSelectElement;
        const statusSelect = screen.getByLabelText(
          "Status",
        ) as HTMLSelectElement;

        expect(firstNameInput.value).toBe(user.firstName);
        expect(lastNameInput.value).toBe(user.lastName);
        expect(emailInput.value).toBe(user.email);
        expect(roleSelect.value).toBe(user.role);
        expect(statusSelect.value).toBe(user.status);

        unmount();
      }),
      { numRuns: 20 },
    );
  });
});
