export type AccessRole = "ADMIN" | "MANAGER" | "SALES_REP";

export type Employee = {
  id: string;
  name: string;
  /** Job title, e.g. "Account Executive". */
  role: string;
  email: string;
  phone: string;
  department: "Sales" | "Success" | "Marketing" | "Ops";
  accessRole: AccessRole;
  active: boolean;
  /** Win rate: won deals / (won + lost), in percent. Calculated, not entered. */
  performance: number;
  assignedLeads: number;
  closedDeals: number;
  /** Value of deals won this month. */
  monthlyRevenue: number;
  joinedAt: string;
};

export const accessRoles: { value: AccessRole; label: string }[] = [
  { value: "ADMIN", label: "Admin" },
  { value: "MANAGER", label: "Manager" },
  { value: "SALES_REP", label: "Sales Rep" },
];

export const accessRoleLabel = (r: string) => accessRoles.find((a) => a.value === r)?.label ?? r;

export const departments: Employee["department"][] = ["Sales", "Success", "Marketing", "Ops"];
