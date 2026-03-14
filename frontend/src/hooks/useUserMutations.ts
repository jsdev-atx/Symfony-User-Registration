import { useState, useCallback } from "react";
import {
  createUser as apiCreateUser,
  updateUser as apiUpdateUser,
  deleteUser as apiDeleteUser,
} from "../api/userApi";
import type { User, UserFormData, ApiError } from "../types";

interface UseUserMutationsReturn {
  createUser: (data: UserFormData) => Promise<User>;
  updateUser: (id: number, data: UserFormData) => Promise<User>;
  deleteUser: (id: number) => Promise<void>;
  loading: boolean;
  error: ApiError | null;
}

export function useUserMutations(
  onSuccess?: () => void,
): UseUserMutationsReturn {
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<ApiError | null>(null);

  const extractError = (err: unknown): ApiError => {
    return (
      (err as { response?: { data?: ApiError } })?.response?.data ?? {
        message: "An unexpected error occurred",
      }
    );
  };

  const createUser = useCallback(
    async (data: UserFormData): Promise<User> => {
      setLoading(true);
      setError(null);
      try {
        const response = await apiCreateUser(data);
        onSuccess?.();
        return response.data;
      } catch (err: unknown) {
        const apiError = extractError(err);
        setError(apiError);
        throw apiError;
      } finally {
        setLoading(false);
      }
    },
    [onSuccess],
  );

  const updateUser = useCallback(
    async (id: number, data: UserFormData): Promise<User> => {
      setLoading(true);
      setError(null);
      try {
        const response = await apiUpdateUser(id, data);
        onSuccess?.();
        return response.data;
      } catch (err: unknown) {
        const apiError = extractError(err);
        setError(apiError);
        throw apiError;
      } finally {
        setLoading(false);
      }
    },
    [onSuccess],
  );

  const deleteUser = useCallback(
    async (id: number): Promise<void> => {
      setLoading(true);
      setError(null);
      try {
        await apiDeleteUser(id);
        onSuccess?.();
      } catch (err: unknown) {
        const apiError = extractError(err);
        setError(apiError);
        throw apiError;
      } finally {
        setLoading(false);
      }
    },
    [onSuccess],
  );

  return { createUser, updateUser, deleteUser, loading, error };
}
