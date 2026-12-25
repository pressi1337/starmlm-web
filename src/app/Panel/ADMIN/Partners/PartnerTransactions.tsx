import { useEffect, useState } from "react";
import { Download, ListOrdered } from "lucide-react";
import { useGetCall, useQueryParams } from "@/hooks";
import { SERVICE } from "@/constants/services";
import DataTable from "@/components/DataTable";
import FilterTab from "@/components/FilterTab";
import { listQuery, PurchaseStatusBadge, SignedAmount, TxnTypeBadge } from "@/components/Partners/PartnerUi";
import { formatINR } from "@/utils/money";
import { usePartnerOptions } from "./usePartnerOptions";
import type { ListFilter, TableColumn, TxnRow } from "@/components/Partners/types";

/**
 * Every partner wallet movement (immutable ledger): recharges, commission
 * debits on approved purchases and reversals on Starpoint returns.
 */
export default function PartnerTransactions() {
  const { defaultFilter, searchParams } = useQueryParams();
  const presetPartner = searchParams.get("partner_id") || "";
  const [filter, setFilter] = useState({
    ...defaultFilter,
    filter: presetPartner ? { partner_id: presetPartner } : {},
  });
  const partnerOptions = usePartnerOptions();

  const { loading, setQuery, data } = useGetCall(SERVICE.PARTNER_TRANSACTIONS, { avoidFetch: true });
  const { loading: exporting, fetchApi: exportExcel } = useGetCall(SERVICE.EXPORT_PARTNER_TRANSACTIONS, {
    avoidFetch: true,
  });

  useEffect(() => {
    setQuery(listQuery(filter));
  }, [filter]);

  const totals = data?.totals ?? {};

  const Columns: TableColumn<TxnRow>[] = [
    {
      title: "Date",
      key: "created_at",
      render: (_: unknown, row: TxnRow) => <div className="text-sm whitespace-nowrap">{row.created_at_formatted}</div>,
    },
    {
      title: "Partner",
      key: "partner",
      render: (_: unknown, row: TxnRow) => (
        <div className="text-sm">
          <div className="font-medium text-gray-900">{row.partner?.company_name}</div>
          <div className="text-xs text-gray-500">{row.partner?.partner_code}</div>
        </div>
      ),
    },
    { title: "Type", key: "type", render: (_: unknown, row: TxnRow) => <TxnTypeBadge type={row.type} /> },
    {
      title: "Amount",
      key: "amount",
      render: (_: unknown, row: TxnRow) => <SignedAmount amount={row.amount} direction={row.direction} />,
    },
    {
      title: "Balance After",
      key: "balance_after",
      render: (_: unknown, row: TxnRow) => <span className="text-sm whitespace-nowrap">{formatINR(row.balance_after)}</span>,
    },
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
            <div className="text-xs text-gray-500">
              {row.user.customer_id} · {row.user.mobile}
            </div>
          </div>
        ) : (
          "-"
        ),
    },
    {
      title: "Reference / Remarks",
      key: "reference",
      render: (_: unknown, row: TxnRow) => (
        <div className="text-xs text-gray-700 max-w-[220px]">
          {row.reference && <div className="font-mono">{row.reference}</div>}
          {row.external_ref && <div className="font-mono">Return: {row.external_ref}</div>}
          {row.remarks && <div className="text-gray-500">{row.remarks}</div>}
        </div>
      ),
    },
    {
      title: "By",
      key: "actor_type",
      render: (_: unknown, row: TxnRow) => (
        <div className="text-xs text-gray-600 capitalize">
          {row.actor_type}
          {row.created_by_username ? ` (${row.created_by_username})` : ""}
        </div>
      ),
    },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div className="mb-6 flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-2">
            <ListOrdered className="w-7 h-7 text-blue-600" />
            Partner Wallet Transactions
          </h1>
          <p className="mt-2 text-gray-600">Recharges, commission debits and reversals for every partner.</p>
        </div>
        <button
          onClick={() =>
            exportExcel({
              query: listQuery(filter),
              exports: true,
              downloadFilename: "partner-transactions.xlsx",
            })
          }
          disabled={exporting}
          className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-lg shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50"
        >
          <Download className="w-4 h-4 mr-2" />
          {exporting ? "Exporting..." : "Export Excel"}
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        {[
          { label: "Recharged", value: totals.recharged, cls: "text-blue-700" },
          { label: "Commission debited", value: totals.commission, cls: "text-orange-700" },
          { label: "Commission reversed", value: totals.reversed, cls: "text-emerald-700" },
        ].map((t) => (
          <div key={t.label} className="bg-white rounded-xl border border-gray-200 shadow-sm p-4">
            <div className="text-xs text-gray-500">{t.label} (current filter)</div>
            <div className={`text-xl font-bold ${t.cls}`}>{formatINR(t.value ?? "0.00")}</div>
          </div>
        ))}
      </div>

      <FilterTab
        filter={filter}
        setFilter={setFilter}
        dynamicOptions={{ PARTNER_ID: partnerOptions }}
        TABLE_FILTER={[
          "SEARCH",
          "PARTNER_ID",
          "PARTNER_TXN_TYPE",
          "PARTNER_PURCHASE_STATUS",
          "FROM_DATE_GENERIC",
          "TO_DATE_GENERIC",
        ]}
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
