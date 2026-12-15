import { useCallback, useEffect, useState } from "react";
import { customersService, employeesService } from "@/services/crm";

export type Option = { id: string; name: string };

/** Employees (users) for "assigned to" pickers. */
export function useEmployeeOptions() {
  const [options, setOptions] = useState<Option[]>([]);
  const reload = useCallback(async () => {
    try {
      const res = await employeesService.list();
      setOptions(
        (res.data as any[])
          .filter((u) => u.active !== false)
          .map((u) => ({ id: String(u.id), name: u.fullName }))
          .sort((a, b) => a.name.localeCompare(b.name)),
      );
    } catch (e) {
      console.error("Failed to load employees", e);
    }
  }, []);
  useEffect(() => {
    reload();
  }, [reload]);
  return { options, reload };
}

/** Customers for customer pickers; the label includes the company to tell people apart. */
export function useCustomerOptions() {
  const [options, setOptions] = useState<Option[]>([]);
  useEffect(() => {
    customersService
      .list()
      .then((res) =>
        setOptions(
          (res.data as any[])
            .map((c) => ({
              id: String(c.id),
              name: c.company ? `${c.customerName} (${c.company})` : c.customerName,
            }))
            .sort((a, b) => a.name.localeCompare(b.name)),
        ),
      )
      .catch((e) => console.error("Failed to load customers", e));
  }, []);
  return options;
}
