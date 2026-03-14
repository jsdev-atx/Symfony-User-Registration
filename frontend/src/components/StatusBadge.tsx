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
    color: "#166534",
    backgroundColor: "#dcfce7",
  },
  [UserStatus.Pending]: {
    label: "Pending",
    color: "#854d0e",
    backgroundColor: "#fef9c3",
  },
  [UserStatus.Inactive]: {
    label: "Inactive",
    color: "#991b1b",
    backgroundColor: "#fee2e2",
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
