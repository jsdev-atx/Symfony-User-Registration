import { useState, useEffect, type FormEvent } from "react";
import { UserRole, UserStatus } from "../types";
import type { User, UserFormData, ApiError } from "../types";
import { useUserMutations } from "../hooks/useUserMutations";

interface UserFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  user?: User;
}

type FormErrors = Record<string, string[]>;

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validateForm(data: UserFormData): FormErrors {
  const errors: FormErrors = {};

  if (!data.firstName.trim()) {
    errors.firstName = ["First name is required"];
  }
  if (!data.lastName.trim()) {
    errors.lastName = ["Last name is required"];
  }
  if (!data.email.trim()) {
    errors.email = ["Email is required"];
  } else if (!EMAIL_REGEX.test(data.email)) {
    errors.email = ["Email format is invalid"];
  }

  return errors;
}

const initialFormData: UserFormData = {
  firstName: "",
  lastName: "",
  email: "",
  role: UserRole.User,
  status: UserStatus.Pending,
};

export function UserFormModal({
  isOpen,
  onClose,
  onSuccess,
  user,
}: UserFormModalProps) {
  const [formData, setFormData] = useState<UserFormData>(initialFormData);
  const [errors, setErrors] = useState<FormErrors>({});
  const [successMessage, setSuccessMessage] = useState<string>("");
  const { createUser, updateUser, loading } = useUserMutations();

  const isEditMode = !!user;

  useEffect(() => {
    if (isOpen) {
      setErrors({});
      setSuccessMessage("");
      if (user) {
        setFormData({
          firstName: user.firstName,
          lastName: user.lastName,
          email: user.email,
          role: user.role,
          status: user.status,
        });
      } else {
        setFormData(initialFormData);
      }
    }
  }, [isOpen, user]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrors({});
    setSuccessMessage("");

    const clientErrors = validateForm(formData);
    if (Object.keys(clientErrors).length > 0) {
      setErrors(clientErrors);
      return;
    }

    try {
      if (isEditMode && user) {
        await updateUser(user.id, formData);
        setSuccessMessage("User updated successfully");
      } else {
        await createUser(formData);
        setSuccessMessage("User created successfully");
      }
      setTimeout(() => {
        onSuccess();
        onClose();
      }, 600);
    } catch (err: unknown) {
      const apiError = err as ApiError;
      if (apiError.errors) {
        setErrors(apiError.errors);
      } else {
        setErrors({
          _general: [apiError.message || "An unexpected error occurred"],
        });
      }
    }
  };

  const handleChange = (field: keyof UserFormData, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className='modal-overlay'
      onClick={onClose}
    >
      <div
        className='modal-card'
        onClick={(e) => e.stopPropagation()}
      >
        <h2>{isEditMode ? "Edit User" : "Add User"}</h2>

        {successMessage && (
          <div className='alert-success'>{successMessage}</div>
        )}

        {errors._general && (
          <div className='alert-error'>{errors._general.join(", ")}</div>
        )}

        <form onSubmit={handleSubmit}>
          <div className='form-group'>
            <label
              className='form-label'
              htmlFor='firstName'
            >
              First Name
            </label>
            <input
              id='firstName'
              type='text'
              className={`form-input ${errors.firstName ? "form-input-error" : ""}`}
              value={formData.firstName}
              onChange={(e) => handleChange("firstName", e.target.value)}
            />
            {errors.firstName && (
              <span className='form-error'>{errors.firstName.join(", ")}</span>
            )}
          </div>

          <div className='form-group'>
            <label
              className='form-label'
              htmlFor='lastName'
            >
              Last Name
            </label>
            <input
              id='lastName'
              type='text'
              className={`form-input ${errors.lastName ? "form-input-error" : ""}`}
              value={formData.lastName}
              onChange={(e) => handleChange("lastName", e.target.value)}
            />
            {errors.lastName && (
              <span className='form-error'>{errors.lastName.join(", ")}</span>
            )}
          </div>

          <div className='form-group'>
            <label
              className='form-label'
              htmlFor='email'
            >
              Email
            </label>
            <input
              id='email'
              type='text'
              className={`form-input ${errors.email ? "form-input-error" : ""}`}
              value={formData.email}
              onChange={(e) => handleChange("email", e.target.value)}
            />
            {errors.email && (
              <span className='form-error'>{errors.email.join(", ")}</span>
            )}
          </div>

          <div className='form-group'>
            <label
              className='form-label'
              htmlFor='role'
            >
              Role
            </label>
            <select
              id='role'
              className='form-select'
              value={formData.role}
              onChange={(e) => handleChange("role", e.target.value)}
            >
              <option value={UserRole.User}>User</option>
              <option value={UserRole.Manager}>Manager</option>
              <option value={UserRole.Admin}>Admin</option>
            </select>
          </div>

          <div className='form-group'>
            <label
              className='form-label'
              htmlFor='status'
            >
              Status
            </label>
            <select
              id='status'
              className='form-select'
              value={formData.status}
              onChange={(e) => handleChange("status", e.target.value)}
            >
              <option value={UserStatus.Pending}>Pending</option>
              <option value={UserStatus.Active}>Active</option>
              <option value={UserStatus.Inactive}>Inactive</option>
            </select>
          </div>

          <div className='form-actions'>
            <button
              type='button'
              className='btn-secondary'
              onClick={onClose}
            >
              Cancel
            </button>
            <button
              type='submit'
              className='btn-primary'
              disabled={loading}
            >
              {loading ? "Saving..." : isEditMode ? "Update" : "Create"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
