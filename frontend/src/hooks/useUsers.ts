import { useState, useEffect, useCallback } from "react";
import { getUsers } from "../api/userApi";
import type { User, PaginatedResponse, ApiError } from "../types";

interface UseUsersReturn {
  users: User[];
  meta: PaginatedResponse<User>["meta"] | null;
  loading: boolean;
  error: ApiError | null;
  refetch: () => void;
}

export function useUsers(page: number, limit: number): UseUsersReturn {
  const [users, setUsers] = useState<User[]>([]);
  const [meta, setMeta] = useState<PaginatedResponse<User>["meta"] | null>(
    null,
  );
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<ApiError | null>(null);
  const [fetchTrigger, setFetchTrigger] = useState<number>(0);

  const refetch = useCallback(() => {
    setFetchTrigger((prev) => prev + 1);
  }, []);

  useEffect(() => {
    let cancelled = false;

    const fetchUsers = async () => {
      setLoading(true);
      setError(null);

      try {
        const response = await getUsers(page, limit);
        if (!cancelled) {
          setUsers(response.data);
          setMeta(response.meta);
        }
      } catch (err: unknown) {
        if (!cancelled) {
          const apiError: ApiError = (err as { response?: { data?: ApiError } })
            ?.response?.data ?? {
            message: "An unexpected error occurred",
          };
          setError(apiError);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    fetchUsers();

    return () => {
      cancelled = true;
    };
  }, [page, limit, fetchTrigger]);

  return { users, meta, loading, error, refetch };
}
