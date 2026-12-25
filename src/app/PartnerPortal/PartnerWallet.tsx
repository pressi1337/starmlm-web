import { useEffect, useState } from "react";
import { Wallet } from "lucide-react";
import { useQueryParams } from "@/hooks";
import { SERVICE } from "@/constants/services";
import DataTable from "@/components/DataTable";
import FilterTab from "@/components/FilterTab";
import { PurchaseStatusBadge, SignedAmount, TxnTypeBadge } from "@/components/Partners/PartnerUi";
import { formatINR } from "@/utils/money";
import { usePartnerAuth, usePartnerList } from "./partnerAuth";
import type { ListFilter, TableColumn, TxnRow } from "@/components/Partners/types";

/** This store's prepaid wallet: balance and every ledger entry. */
export default function PartnerWallet() {
  const { defaultFilter } = useQueryParams();
  const { refreshProfile } = usePartnerAuth();
  const [filter, setFilter] = useState({ ...defaultFilter });
  const { data, loading } = usePartnerList(SERVICE.PARTNER_WALLET_TRANSACTIONS, filter);

  // Keep the header balance in step with what this page shows.
  useEffect(() => {
    if (data) refreshProfile();
  }, [data]);

  const Columns: TableColumn<TxnRow>[] = [
    { title: "Date", key: "created_at", render: (_: unknown, row: TxnRow) => <span className="text-sm whitespace-nowrap">{row.created_at_formatted}</span> },
    { title: "Type", key: "type", render: (_: unknown, row: TxnRow) => <TxnTypeBadge type={row.type} /> },
    { title: "Amount", key: "amount", render: (_: unknown, row: TxnRow) => <SignedAmount amount={row.amount} direction={row.direction} /> },
    { title: "Balance After", key: "balance_after", render: (_: unknown, row: TxnRow) => <span className="text-sm whitespace-nowrap">{formatINR(row.balance_after)}</span> },
    {
      title: "Purchase",
      key: "purchase",
      render: (_: unknown, row: TxnRow) =>
        row.purchase ? (
          <div className="text-sm">
            <div className="font-mono text-xs">{row.purchase.purchase_ref}</div>
            <div className="text-xs text-gray-500">
              Bill {formatINR(row.purchase.amount)} · <PurchaseStatusBadge status={row.purchase.status_label} />
            </div>
          </div>
        ) : (
          "-"
        ),
    },
    {
      title: "Member",
      key: "user",
      render: (_: unknown, row: TxnRow) =>
        row.user ? (
          <div className="text-sm">
            <div>{row.user.name}</div>
            <div className="text-xs text-gray-500">{row.user.mobile}</div>
          </div>
        ) : (
          "-"
        ),
    },
    {
      title: "Reference / Remarks",
      key: "reference",
      render: (_: unknown, row: TxnRow) => (
        <div className="text-xs text-gray-700 max-w-[240px]">
          {row.reference && <div className="font-mono">{row.reference}</div>}
          {row.external_ref && <div className="font-mono">Return: {row.external_ref}</div>}
          {row.remarks && <div className="text-gray-500">{row.remarks}</div>}
        </div>
      ),
    },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-wrap justify-between items-end gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <Wallet className="w-6 h-6 text-blue-600" /> Wallet
          </h1>
          <p className="mt-1 text-gray-600 text-sm">
            StarUpWorld recharges this wallet; commission on each approved purchase is taken from it.
          </p>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm px-5 py-3 text-right">
          <div className="text-xs text-gray-500">Current balance</div>
          <div className="text-2xl font-bold text-gray-900">{data ? formatINR(data.wallet_balance) : "-"}</div>
        </div>
      </div>

      <FilterTab
        filter={filter}
        setFilter={setFilter}
        TABLE_FILTER={["PARTNER_TXN_TYPE", "PARTNER_PURCHASE_STATUS", "FROM_DATE_GENERIC", "TO_DATE_GENERIC"]}
      />

      <div className="bg-white shadow-sm rounded-xl border border-gray-200 overflow-hidden">
        <DataTable
          columns={Columns}
          data={data?.data ?? []}
          pageSize={filter.pageSize}
          currentPage={filter.pageNo}
          totalRecords={data?.pageInfo?.total_records ?? 0}
          onPageChange={(page: number) => setFilter((prv: ListFilter) => ({ ...prv, pageNo: page }))}
          enableSerial={true}
          isLoading={loading}
          setPageSize={(pageSize: number) => setFilter((prv: ListFilter) => ({ ...prv, pageNo: 1, pageSize }))}
        />
      </div>
    </div>
  );
}
