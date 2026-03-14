import { useState, useCallback } from "react";
import { useUsers } from "./hooks/useUsers";
import { useUserMutations } from "./hooks/useUserMutations";
import { UserTable } from "./components/UserTable";
import { UserFormModal } from "./components/UserFormModal";
import { ConfirmDialog } from "./components/ConfirmDialog";
import type { User } from "./types";
import "./App.css";

function App() {
  const [page, setPage] = useState(1);
  const {
    users,
    meta,
    loading,
    error: fetchError,
    refetch,
  } = useUsers(page, 10);

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<User | undefined>(undefined);

  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [deletingUser, setDeletingUser] = useState<User | undefined>(undefined);

  const [notification, setNotification] = useState<{
    message: string;
    type: "error" | "success";
  } | null>(null);

  const showNotification = useCallback(
    (message: string, type: "error" | "success") => {
      setNotification({ message, type });
      setTimeout(() => setNotification(null), 4000);
    },
    [],
  );

  const { deleteUser } = useUserMutations();

  const handleAddUser = useCallback(() => {
    setEditingUser(undefined);
    setIsFormOpen(true);
  }, []);

  const handleEdit = useCallback((user: User) => {
    setEditingUser(user);
    setIsFormOpen(true);
  }, []);

  const handleDeleteClick = useCallback((user: User) => {
    setDeletingUser(user);
    setIsDeleteOpen(true);
  }, []);

  const handleConfirmDelete = useCallback(async () => {
    if (!deletingUser) return;
    try {
      await deleteUser(deletingUser.id);
      setIsDeleteOpen(false);
      setDeletingUser(undefined);
      showNotification("User deleted successfully", "success");
      refetch();
    } catch {
      setIsDeleteOpen(false);
      setDeletingUser(undefined);
      showNotification("Failed to delete user", "error");
    }
  }, [deletingUser, deleteUser, refetch, showNotification]);

  const handleCancelDelete = useCallback(() => {
    setIsDeleteOpen(false);
    setDeletingUser(undefined);
  }, []);

  const handleFormClose = useCallback(() => {
    setIsFormOpen(false);
    setEditingUser(undefined);
  }, []);

  const handleFormSuccess = useCallback(() => {
    refetch();
  }, [refetch]);

  return (
    <div className='app-container'>
      <header className='app-header'>
        <h1>User Management</h1>
        <button
          type='button'
          className='btn-primary'
          onClick={handleAddUser}
        >
          + Add User
        </button>
      </header>

      <main className='app-main'>
        {notification && (
          <div className={`notification notification-${notification.type}`}>
            {notification.message}
          </div>
        )}

        {fetchError && (
          <div className='notification notification-error'>
            {fetchError.message || "Failed to load users"}
          </div>
        )}

        <UserTable
          users={users}
          meta={meta}
          loading={loading}
          page={page}
          onPageChange={setPage}
          onEdit={handleEdit}
          onDelete={handleDeleteClick}
        />
      </main>

      <UserFormModal
        isOpen={isFormOpen}
        onClose={handleFormClose}
        onSuccess={handleFormSuccess}
        user={editingUser}
      />

      <ConfirmDialog
        isOpen={isDeleteOpen}
        message={
          deletingUser
            ? `Are you sure you want to delete ${deletingUser.firstName} ${deletingUser.lastName}?`
            : "Are you sure you want to delete this user?"
        }
        onConfirm={handleConfirmDelete}
        onCancel={handleCancelDelete}
      />
    </div>
  );
}

export default App;
