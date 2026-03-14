import { renderHook, act } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { useUserMutations } from "../hooks/useUserMutations";
import type { User, UserFormData } from "../types";
import { UserRole, UserStatus } from "../types";

/**
 * Unit tests for useUserMutations hook
 */

vi.mock("../api/userApi", () => ({
  createUser: vi.fn(),
  updateUser: vi.fn(),
  deleteUser: vi.fn(),
}));

import {
  createUser as apiCreateUser,
  updateUser as apiUpdateUser,
  deleteUser as apiDeleteUser,
} from "../api/userApi";

const mockApiCreate = vi.mocked(apiCreateUser);
const mockApiUpdate = vi.mocked(apiUpdateUser);
const mockApiDelete = vi.mocked(apiDeleteUser);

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

const formData: UserFormData = {
  firstName: "Jane",
  lastName: "Doe",
  email: "jane@example.com",
  role: UserRole.Admin,
  status: UserStatus.Active,
};

describe("useUserMutations", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("createUser", () => {
    it("should create a user successfully and call onSuccess", async () => {
      const onSuccess = vi.fn();
      mockApiCreate.mockResolvedValueOnce({ data: mockUser });

      const { result } = renderHook(() => useUserMutations(onSuccess));

      let createdUser: User | undefined;
      await act(async () => {
        createdUser = await result.current.createUser(formData);
      });

      expect(createdUser).toEqual(mockUser);
      expect(onSuccess).toHaveBeenCalledOnce();
      expect(result.current.loading).toBe(false);
      expect(result.current.error).toBeNull();
    });

    it("should set error state on create failure", async () => {
      const apiError = {
        response: {
          data: {
            message: "Validation failed",
            errors: { email: ["Email already exists"] },
          },
        },
      };
      mockApiCreate.mockRejectedValueOnce(apiError);

      const { result } = renderHook(() => useUserMutations());

      let thrownError: unknown;
      await act(async () => {
        try {
          await result.current.createUser(formData);
        } catch (e) {
          thrownError = e;
        }
      });

      expect(thrownError).toEqual(apiError.response.data);
      expect(result.current.error).toEqual(apiError.response.data);
      expect(result.current.loading).toBe(false);
    });
  });

  describe("updateUser", () => {
    it("should update a user successfully and call onSuccess", async () => {
      const onSuccess = vi.fn();
      const updatedUser = { ...mockUser, firstName: "Updated" };
      mockApiUpdate.mockResolvedValueOnce({ data: updatedUser });

      const { result } = renderHook(() => useUserMutations(onSuccess));

      let returnedUser: User | undefined;
      await act(async () => {
        returnedUser = await result.current.updateUser(1, formData);
      });

      expect(returnedUser).toEqual(updatedUser);
      expect(onSuccess).toHaveBeenCalledOnce();
      expect(result.current.loading).toBe(false);
      expect(result.current.error).toBeNull();
    });

    it("should set error state on update failure", async () => {
      const apiError = {
        response: {
          data: { message: "User not found" },
        },
      };
      mockApiUpdate.mockRejectedValueOnce(apiError);

      const { result } = renderHook(() => useUserMutations());

      let thrownError: unknown;
      await act(async () => {
        try {
          await result.current.updateUser(999, formData);
        } catch (e) {
          thrownError = e;
        }
      });

      expect(thrownError).toEqual(apiError.response.data);
      expect(result.current.error).toEqual(apiError.response.data);
      expect(result.current.loading).toBe(false);
    });
  });

  describe("deleteUser", () => {
    it("should delete a user successfully and call onSuccess", async () => {
      const onSuccess = vi.fn();
      mockApiDelete.mockResolvedValueOnce(undefined);

      const { result } = renderHook(() => useUserMutations(onSuccess));

      await act(async () => {
        await result.current.deleteUser(1);
      });

      expect(onSuccess).toHaveBeenCalledOnce();
      expect(result.current.loading).toBe(false);
      expect(result.current.error).toBeNull();
    });

    it("should set error state on delete failure", async () => {
      const apiError = {
        response: {
          data: { message: "User not found" },
        },
      };
      mockApiDelete.mockRejectedValueOnce(apiError);

      const { result } = renderHook(() => useUserMutations());

      let thrownError: unknown;
      await act(async () => {
        try {
          await result.current.deleteUser(999);
        } catch (e) {
          thrownError = e;
        }
      });

      expect(thrownError).toEqual(apiError.response.data);
      expect(result.current.error).toEqual(apiError.response.data);
      expect(result.current.loading).toBe(false);
    });
  });
});
