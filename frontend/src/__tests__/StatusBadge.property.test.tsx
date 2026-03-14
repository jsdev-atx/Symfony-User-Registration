import { render, screen } from "@testing-library/react";
import { describe, it, expect } from "vitest";
import fc from "fast-check";
import { StatusBadge } from "../components/StatusBadge";
import { UserStatus } from "../types";

/**
 * Tests that the StatusBadge renders the correct colors for each status.
 */
describe("Status badge color mapping", () => {
  // jsdom converts hex colors to rgb() format
  const expectedColors: Record<
    UserStatus,
    { color: string; backgroundColor: string; label: string }
  > = {
    [UserStatus.Active]: {
      color: "rgb(22, 101, 52)",
      backgroundColor: "rgb(220, 252, 231)",
      label: "Active",
    },
    [UserStatus.Pending]: {
      color: "rgb(133, 77, 14)",
      backgroundColor: "rgb(254, 249, 195)",
      label: "Pending",
    },
    [UserStatus.Inactive]: {
      color: "rgb(153, 27, 27)",
      backgroundColor: "rgb(254, 226, 226)",
      label: "Inactive",
    },
  };

  const userStatusArb = fc.constantFrom(
    UserStatus.Active,
    UserStatus.Pending,
    UserStatus.Inactive,
  );

  it("should render correct color and background for any UserStatus value", () => {
    fc.assert(
      fc.property(userStatusArb, (status) => {
        const { unmount } = render(<StatusBadge status={status} />);
        const badge = screen.getByTestId(`status-badge-${status}`);

        const expected = expectedColors[status];
        expect(badge.style.color).toBe(expected.color);
        expect(badge.style.backgroundColor).toBe(expected.backgroundColor);
        expect(badge.textContent).toBe(expected.label);

        unmount();
      }),
      { numRuns: 20 },
    );
  });
});
