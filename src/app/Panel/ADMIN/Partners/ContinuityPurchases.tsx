import { useEffect, useState } from "react";
import { Download, Eye, ShoppingCart } from "lucide-react";
import { useGetCall, useQueryParams } from "@/hooks";
import { MODAL_OPEN } from "@/constants/others";
import { SERVICE } from "@/constants/services";
import DataTable from "@/components/DataTable";
import FilterTab from "@/components/FilterTab";
import Modal from "@/components/ui/Modal";
import { listQuery, PurchaseStatusBadge, SourceBadge } from "@/components/Partners/PartnerUi";
import PurchaseDetail from "@/components/Partners/PurchaseDetail";
import { formatINR } from "@/utils/money";
import { usePartnerOptions } from "./usePartnerOptions";
import { loadAdminBill } from "./adminPartnerApi";
import type { ListFilter, PurchaseRow, TableColumn } from "@/components/Partners/types";

/** Detail dialog: purchase + Starpoint meta + its wallet entries + bills. */
const PurchaseDetailModal = () => {
  const { searchParams, updateSearchParam } = useQueryParams();
  const View = searchParams.get("View") || undefined;
  const { data, loading } = useGetCall(SERVICE.ADMIN_CONTINUITY_PURCHASES, { key: View, avoidFetch: !View });
  const close = () => updateSearchParam({ deleteParams: ["Modal", "View"] });
  const purchase = data?.data;

  return (
    <Modal title={`Continuity purchase ${purchase?.purchase_ref ?? ""}`} modalSize="lg" onClose={close}>
      {loading || !purchase ? (
        <p className="text-sm text-gray-500 py-8 text-center">Loading...</p>
      ) : (
        <PurchaseDetail purchase={purchase} loadBill={(i) => loadAdminBill(purchase.id, i)} />
      )}
    </Modal>
  );
};

/**
 * Continuity purchases across all partners: bill uploads from the member app
 * (approved/rejected by the partner) and Starpoint orders recorded via the link.
 * Read only for the admin.
 */
export default function ContinuityPurchases() {
  const { defaultFilter, searchParams, updateSearchParam } = useQueryParams();
  const ModalKey = searchParams.get("Modal") || undefined;
  const [filter, setFilter] = useState({ ...defaultFilter });
  const partnerOptions = usePartnerOptions();

  const { loading, setQuery, data } = useGetCall(SERVICE.ADMIN_CONTINUITY_PURCHASES, { avoidFetch: true });
  const { loading: exporting, fetchApi: exportExcel } = useGetCall(SERVICE.EXPORT_ADMIN_CONTINUITY_PURCHASES, {
    avoidFetch: true,
  });

  useEffect(() => {
    setQuery(listQuery(filter));
  }, [filter]);

  const Columns: TableColumn<PurchaseRow>[] = [
    {
      title: "Ref / Date",
      key: "purchase_ref",
      render: (_: unknown, row: PurchaseRow) => (
        <div className="text-sm">
          <div className="font-mono text-xs font-semibold">{row.purchase_ref}</div>
          <div className="text-xs text-gray-500">{row.purchase_date}</div>
        </div>
      ),
    },
    {
      title: "Partner",
      key: "partner",
      render: (_: unknown, row: PurchaseRow) => (
        <div className="text-sm">
          <div className="font-medium">{row.partner?.company_name}</div>
          <div className="text-xs text-gray-500">{row.partner?.partner_code}</div>
        </div>
      ),
    },
    {
      title: "Member",
      key: "user",
      render: (_: unknown, row: PurchaseRow) => (
        <div className="text-sm">
          <div>{row.user?.name ?? "-"}</div>
          <div className="text-xs text-gray-500">
            {row.user?.customer_id} · {row.user?.mobile}
          </div>
        </div>
      ),
    },
    {
      title: "Bill Amount",
      key: "amount",
      render: (_: unknown, row: PurchaseRow) => <span className="text-sm font-semibold whitespace-nowrap">{formatINR(row.amount)}</span>,
    },
    {
      title: "Commission",
      key: "commission_amount",
      render: (_: unknown, row: PurchaseRow) =>
        row.commission_amount ? (
          <div className="text-sm whitespace-nowrap">
            {formatINR(row.commission_amount)}
            <div className="text-xs text-gray-500">
              @ {row.commission_pct}%
              {row.commission_reversed && row.commission_reversed !== "0.00"
                ? ` · rev ${formatINR(row.commission_reversed)}`
                : ""}
            </div>
          </div>
        ) : (
          <span className="text-xs text-gray-400">-</span>
        ),
    },
    { title: "Status", key: "status", render: (_: unknown, row: PurchaseRow) => <PurchaseStatusBadge status={row.status_label} /> },
    {
      title: "Source",
      key: "source",
      render: (_: unknown, row: PurchaseRow) => (
        <div>
          <SourceBadge source={row.source} />
          {row.external_ref && <div className="text-xs text-gray-500 font-mono mt-1">{row.external_ref}</div>}
        </div>
      ),
    },
    { title: "Bills", key: "bill_count", render: (_: unknown, row: PurchaseRow) => <span className="text-sm">{row.bill_count}</span> },
    {
      title: "Action",
      key: "action",
      render: (_: unknown, row: PurchaseRow) => (
        <button
          onClick={() =>
            updateSearchParam({ options: { Modal: MODAL_OPEN.CONTINUITY_PURCHASE_MODAL, View: String(row.id) } })
          }
          className="text-indigo-600 hover:text-indigo-900 p-1"
          title="View"
        >
          <Eye className="w-4 h-4" />
        </button>
      ),
    },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div className="mb-6 flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-2">
            <ShoppingCart className="w-7 h-7 text-blue-600" />
            Continuity Purchases
          </h1>
          <p className="mt-2 text-gray-600">
            Members' purchases at partner stores. Bill uploads are approved or rejected by the
            partner; Starpoint orders are recorded automatically.
          </p>
        </div>
        <button
          onClick={() =>
            exportExcel({ query: listQuery(filter), exports: true, downloadFilename: "continuity-purchases.xlsx" })
          }
          disabled={exporting}
          className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-lg shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50"
        >
          <Download className="w-4 h-4 mr-2" />
          {exporting ? "Exporting..." : "Export Excel"}
        </button>
      </div>

      <FilterTab
        filter={filter}
        setFilter={setFilter}
        dynamicOptions={{ PARTNER_ID: partnerOptions }}
        TABLE_FILTER={[
          "SEARCH",
          "PARTNER_ID",
          "PARTNER_PURCHASE_STATUS",
          "PARTNER_PURCHASE_SOURCE",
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

      {ModalKey === MODAL_OPEN.CONTINUITY_PURCHASE_MODAL && <PurchaseDetailModal />}
    </div>
  );
}
