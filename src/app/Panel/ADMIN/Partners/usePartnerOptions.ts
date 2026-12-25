import { useMemo } from "react";
import { useGetCall } from "@/hooks";
import { SERVICE } from "@/constants/services";
import type { ApiJson } from "@/components/Partners/types";

/** Partner dropdown options ({value,label}) for the ledger/purchase filters. */
export const usePartnerOptions = () => {
  const { data } = useGetCall(SERVICE.PARTNERS, { query: { pageSize: 1000, pageNo: 1 } });
  return useMemo(
    () =>
      (data?.data ?? []).map((p: ApiJson) => ({
        value: String(p.id),
        label: `${p.company_name} (${p.partner_code})`,
      })),
    [data]
  );
};
