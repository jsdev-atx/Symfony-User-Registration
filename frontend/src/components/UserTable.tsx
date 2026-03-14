import { useMemo, useCallback } from "react";
import { AgGridReact } from "ag-grid-react";
import type { ColDef, ICellRendererParams } from "ag-grid-community";
import { StatusBadge } from "./StatusBadge";
import type { User, UserStatus, PaginatedResponse } from "../types";
import "ag-grid-community/styles/ag-grid.css";
import "ag-grid-community/styles/ag-theme-quartz.css";

interface UserTableProps {
  users: User[];
  meta: PaginatedResponse<User>["meta"] | null;
  loading: boolean;
  page: number;
  onPageChange: (page: number) => void;
  onEdit: (user: User) => void;
  onDelete: (user: User) => void;
}

export function UserTable({
  users,
  meta,
  loading,
  page,
  onPageChange,
  onEdit,
  onDelete,
}: UserTableProps) {
  const columnDefs = useMemo<ColDef<User>[]>(
    () => [
      { field: "firstName", headerName: "First Name", sortable: true, flex: 1 },
      { field: "lastName", headerName: "Last Name", sortable: true, flex: 1 },
      { field: "email", headerName: "Email", sortable: true, flex: 1.5 },
      { field: "role", headerName: "Role", sortable: true, flex: 0.7 },
      {
        field: "status",
        headerName: "Status",
        sortable: true,
        flex: 0.8,
        cellRenderer: (params: ICellRendererParams<User, UserStatus>) => {
          if (!params.value) return null;
          return <StatusBadge status={params.value} />;
        },
      },
      {
        field: "createdAt",
        headerName: "Created At",
        sortable: true,
        flex: 1,
        valueFormatter: (params) => {
          if (!params.value) return "";
          return new Date(params.value as string).toLocaleDateString();
        },
      },
      {
        headerName: "Actions",
        sortable: false,
        flex: 0.8,
        cellRenderer: (params: ICellRendererParams<User>) => {
          if (!params.data) return null;
          const user = params.data;
          return (
            <div className='action-cell'>
              <button
                type='button'
                className='btn-action-edit'
                onClick={() => onEdit(user)}
              >
                Edit
              </button>
              <button
                type='button'
                className='btn-action-delete'
                onClick={() => onDelete(user)}
              >
                Delete
              </button>
            </div>
          );
        },
      },
    ],
    [onEdit, onDelete],
  );

  const defaultColDef = useMemo<ColDef>(() => ({ resizable: true }), []);

  const handlePrev = useCallback(() => {
    if (page > 1) onPageChange(page - 1);
  }, [page, onPageChange]);

  const handleNext = useCallback(() => {
    if (meta && page < meta.totalPages) onPageChange(page + 1);
  }, [page, meta, onPageChange]);

  return (
    <div>
      <div
        className='ag-theme-quartz'
        style={{ width: "100%", height: "500px" }}
      >
        <AgGridReact<User>
          rowData={loading ? [] : users}
          columnDefs={columnDefs}
          defaultColDef={defaultColDef}
          overlayNoRowsTemplate={
            loading ? "Loading users..." : "No users found"
          }
        />
      </div>
      {meta && (
        <div className='pagination-bar'>
          <span>
            Page {meta.page} of {meta.totalPages} ({meta.total} total users)
          </span>
          <div className='pagination-buttons'>
            <button
              type='button'
              className='btn-page'
              onClick={handlePrev}
              disabled={page <= 1}
            >
              Previous
            </button>
            <button
              type='button'
              className='btn-page'
              onClick={handleNext}
              disabled={page >= meta.totalPages}
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
