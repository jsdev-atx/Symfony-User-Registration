import apiClient from "./apiClient";
import type { User, UserFormData, PaginatedResponse } from "../types";

export async function getUsers(
  page: number,
  limit: number,
): Promise<PaginatedResponse<User>> {
  const response = await apiClient.get<PaginatedResponse<User>>("/api/users", {
    params: { page, limit },
  });
  return response.data;
}

export async function getUser(id: number): Promise<{ data: User }> {
  const response = await apiClient.get<{ data: User }>(`/api/users/${id}`);
  return response.data;
}

export async function createUser(data: UserFormData): Promise<{ data: User }> {
  const response = await apiClient.post<{ data: User }>("/api/users", data);
  return response.data;
}

export async function updateUser(
  id: number,
  data: UserFormData,
): Promise<{ data: User }> {
  const response = await apiClient.put<{ data: User }>(
    `/api/users/${id}`,
    data,
  );
  return response.data;
}

export async function deleteUser(id: number): Promise<void> {
  await apiClient.delete(`/api/users/${id}`);
}
