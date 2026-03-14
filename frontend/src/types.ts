export enum UserRole {
  Admin = "admin",
  Manager = "manager",
  User = "user",
}

export enum UserStatus {
  Active = "active",
  Inactive = "inactive",
  Pending = "pending",
}

export interface User {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  role: UserRole;
  status: UserStatus;
  createdAt: string;
  updatedAt: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export interface UserFormData {
  firstName: string;
  lastName: string;
  email: string;
  role: UserRole;
  status: UserStatus;
}

export interface ApiError {
  message: string;
  errors?: Record<string, string[]>;
}
