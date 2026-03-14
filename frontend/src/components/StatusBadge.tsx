import { UserStatus } from "../types";

interface StatusBadgeProps {
  status: UserStatus;
}

const statusConfig: Record<
  UserStatus,
  { label: string; color: string; backgroundColor: string }
> = {
  [UserStatus.Active]: {
    label: "Active",
    color: "#065f46",
    backgroundColor: "#d1fae5",
  },
  [UserStatus.Pending]: {
    label: "Pending",
    color: "#7c5e10",
    backgroundColor: "#fef3c7",
  },
  [UserStatus.Inactive]: {
    label: "Inactive",
    color: "#9f1239",
    backgroundColor: "#ffe4e6",
  },
};

export function StatusBadge({ status }: StatusBadgeProps) {
  const config = statusConfig[status];

  return (
    <span
      data-testid={`status-badge-${status}`}
      className='status-badge'
      style={{
        color: config.color,
        backgroundColor: config.backgroundColor,
      }}
    >
      {config.label}
    </span>
  );
}
