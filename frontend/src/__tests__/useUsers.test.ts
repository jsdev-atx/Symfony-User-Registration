import { renderHook, waitFor, act } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { useUsers } from "../hooks/useUsers";
import type { PaginatedResponse, User } from "../types";
import { UserRole, UserStatus } from "../types";

/**
 * Unit tests for useUsers hook
 */

vi.mock("../api/userApi", () => ({
  getUsers: vi.fn(),
}));

import { getUsers } from "../api/userApi";
const mockGetUsers = vi.mocked(getUsers);

const mockUser: User = {
  id: 1,
  firstName: "Jane",
  lastName: "Doe",
  email: "jane@example.com",
  role: UserRole.Admin,
  status: UserStatus.Active,
  createdAt: "2024-01-15T10:30:00+00:00",
  updatedAt: "2024-01-15T10:30:00+00:00",
};

const mockResponse: PaginatedResponse<User> = {
  data: [mockUser],
  meta: { total: 1, page: 1, limit: 10, totalPages: 1 },
};

describe("useUsers", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should start in loading state", () => {
    mockGetUsers.mockReturnValue(new Promise(() => {})); // never resolves
    const { result } = renderHook(() => useUsers(1, 10));

    expect(result.current.loading).toBe(true);
    expect(result.current.users).toEqual([]);
    expect(result.current.meta).toBeNull();
    expect(result.current.error).toBeNull();
  });

  it("should return users on successful fetch", async () => {
    mockGetUsers.mockResolvedValueOnce(mockResponse);

    const { result } = renderHook(() => useUsers(1, 10));

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(result.current.users).toEqual([mockUser]);
    expect(result.current.meta).toEqual(mockResponse.meta);
    expect(result.current.error).toBeNull();
    expect(mockGetUsers).toHaveBeenCalledWith(1, 10);
  });

  it("should set error state on failed fetch", async () => {
    mockGetUsers.mockRejectedValueOnce({
      response: { data: { message: "Server error" } },
    });

    const { result } = renderHook(() => useUsers(1, 10));

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(result.current.error).toEqual({ message: "Server error" });
    expect(result.current.users).toEqual([]);
  });

  it("should set fallback error when response has no data", async () => {
    mockGetUsers.mockRejectedValueOnce(new Error("Network error"));

    const { result } = renderHook(() => useUsers(1, 10));

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(result.current.error).toEqual({
      message: "An unexpected error occurred",
    });
  });

  it("should refetch when refetch is called", async () => {
    mockGetUsers.mockResolvedValueOnce(mockResponse);

    const { result } = renderHook(() => useUsers(1, 10));

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    const updatedUser = { ...mockUser, firstName: "Updated" };
    const updatedResponse: PaginatedResponse<User> = {
      data: [updatedUser],
      meta: mockResponse.meta,
    };
    mockGetUsers.mockResolvedValueOnce(updatedResponse);

    act(() => {
      result.current.refetch();
    });

    await waitFor(() => {
      expect(result.current.users).toEqual([updatedUser]);
    });

    expect(mockGetUsers).toHaveBeenCalledTimes(2);
  });
});
