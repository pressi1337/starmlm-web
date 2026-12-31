import { useEffect, useState } from "react";
import {
  CheckCircle,
  Clock,
  CircleX,
  Download,
  RotateCcw,
  User,
  Smartphone,
  IndianRupee,
  Banknote,
  CreditCard,
  RefreshCw,
} from "lucide-react";
import { useActionCall, useGetCall, useQueryParams } from "@/hooks";
import { SERVICE } from "@/constants/services";
import DataTable from "@/components/DataTable";
import FilterTab from "@/components/FilterTab";
import CopyClipBoard from "@/components/CopyClip";
import UIHelpers from "@/utils/UIhelper";
import Lib from "@/utils/Lib";
import toast from "react-hot-toast";

/**
 * Payments — every product pack payment across all promoters: online
 * payments (full or in parts, including failed and abandoned attempts),
 * cash/offline collections, and refunds. Read-only; payments are recorded
 * and refunded from Product Pack Requests.
 */

const STATUS_BADGE: Record<string, { text: string; color: string; Icon: any }> = {
  success: { text: "Paid", color: "bg-green-100 text-green-800", Icon: CheckCircle },
  pending: { text: "Processing", color: "bg-amber-100 text-amber-800", Icon: Clock },
  not_completed: { text: "Not completed", color: "bg-gray-100 text-gray-700", Icon: CircleX },
  failed: { text: "Failed", color: "bg-red-100 text-red-800", Icon: CircleX },
  cancelled: { text: "Cancelled", color: "bg-gray-100 text-gray-700", Icon: CircleX },
  refunded: { text: "Refunded", color: "bg-orange-100 text-orange-800", Icon: RotateCcw },
};

const MODE_LABEL: Record<string, string> = {
  CASH: "Cash",
  UPI: "UPI",
  BANK: "Bank transfer",
  CHEQUE: "Cheque",
};

export default function Payments() {
  const { defaultFilter } = useQueryParams();
  const [filter, setFilter] = useState(defaultFilter);

  const { loading, setQuery, data } = useGetCall(SERVICE.ADMIN_PAYMENTS, { avoidFetch: true });
  const { loading: exportLoading, fetchApi: exportPayments } = useGetCall(SERVICE.EXPORT_ADMIN_PAYMENTS, {
    avoidFetch: true,
  });

  useEffect(() => {
    setQuery(filter);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filter]);

  // Gateway refunds: ask Omniware whether the money has reached the customer.
  const { Post: CheckRefund } = useActionCall(SERVICE.PLAN_PAYMENT_REFUND_STATUS);
  const [checking, setChecking] = useState("");
  const checkRefund = async (orderId: string) => {
    setChecking(orderId);
    const response = await CheckRefund({ order_id: orderId }, "");
    setChecking("");
    if (response) {
      toast.success(response.message || "Refund status updated");
      setQuery(filter);
    }
  };

  // Pending online payments: ask Omniware for the real result (a payer may
  // have paid and closed the app before the result reached us). A success
  // is recorded and issues the pin, like a normal payment.
  const { Post: RecheckPayment } = useActionCall(SERVICE.PLAN_PAYMENT_RECHECK);
  const [rechecking, setRechecking] = useState("");
  const recheckPayment = async (orderId: string) => {
    setRechecking(orderId);
    const response = await RecheckPayment({ order_id: orderId }, "");
    setRechecking("");
    if (response) {
      toast.success(response.message || "Payment status updated");
      setQuery(filter);
    }
  };

  const Columns: any = [
    {
      title: "User",
      key: "user",
      render: (_: any, row: any) => (
        <div className="flex items-center">
          <div className="w-9 h-9 bg-gradient-to-r from-indigo-500 to-blue-600 rounded-full flex items-center justify-center">
            <User className="w-4 h-4 text-white" />
          </div>
          <div className="ml-3">
            <div className="text-sm font-medium text-gray-900">{row?.user?.username ?? "-"}</div>
            {row?.user?.name && <div className="text-xs text-gray-500">{row.user.name}</div>}
            {row?.user?.customer_id && (
              <div className="text-xs text-emerald-700 font-mono">{row.user.customer_id}</div>
            )}
            <div className="text-xs text-gray-500 flex items-center">
              <Smartphone className="w-3 h-3 mr-1" />
              {row?.user?.mobile ? <CopyClipBoard text={row.user.mobile} /> : "-"}
            </div>
          </div>
        </div>
      ),
    },
    {
      title: "Date",
      key: "created_at",
      sortable: true,
      render: (_: any, row: any) => (
        <div className="text-sm text-gray-900 whitespace-nowrap">
          {UIHelpers.DateFormat(row?.created_at)}
        </div>
      ),
    },
    {
      title: "Product Pack",
      key: "level",
      sortable: true,
      render: (_: any, row: any) => (
        <div className="whitespace-nowrap">
          <div className="text-sm font-medium text-gray-900">{row?.product_name || "-"}</div>
          <div className="text-xs text-gray-500">{row?.level_label}</div>
        </div>
      ),
    },
    {
      title: "Amount",
      key: "amount",
      sortable: true,
      render: (_: any, row: any) => (
        <div className="text-sm font-semibold text-gray-900 whitespace-nowrap">
          ₹{Lib.formatAmount(row?.amount ?? 0)}
        </div>
      ),
    },
    {
      title: "Status",
      key: "status",
      sortable: true,
      render: (_: any, row: any) => {
        const b = STATUS_BADGE[row?.display_status] || STATUS_BADGE.pending;
        return (
          <div>
            <span
              className={`inline-flex items-center px-2.5 py-0.5 text-xs font-semibold rounded-full whitespace-nowrap ${b.color}`}
            >
              <b.Icon className="w-3 h-3 mr-1" /> {b.text}
            </span>
            {["failed", "cancelled"].includes(row?.display_status) && (row?.error_desc || row?.response_message) && (
              <div className="text-[11px] text-red-700 mt-1 max-w-[200px] whitespace-normal">
                {row.error_desc || row.response_message}
              </div>
            )}
            {Number(row?.status) === 0 && (
              <button
                type="button"
                onClick={() => recheckPayment(row.order_id)}
                disabled={rechecking === row.order_id}
                className="mt-1 flex items-center text-[11px] text-indigo-700 hover:underline disabled:opacity-50"
              >
                <RefreshCw className={`w-3 h-3 mr-0.5 ${rechecking === row.order_id ? "animate-spin" : ""}`} />
                Check status
              </button>
            )}
          </div>
        );
      },
    },
    {
      title: "Method",
      key: "method",
      render: (_: any, row: any) => (
        <div className="whitespace-nowrap">
          {row?.is_offline ? (
            <span className="inline-flex items-center text-sm text-amber-800">
              <Banknote className="w-4 h-4 mr-1" />
              {MODE_LABEL[row?.payment_mode] || row?.payment_mode || "Offline"}
            </span>
          ) : (
            <span className="inline-flex items-center text-sm text-indigo-800">
              <CreditCard className="w-4 h-4 mr-1" />
              Online{row?.payment_mode ? ` · ${String(row.payment_mode).toUpperCase()}` : ""}
            </span>
          )}
        </div>
      ),
    },
    {
      title: "Order / Reference",
      key: "order_id",
      render: (_: any, row: any) => (
        <div className="whitespace-nowrap">
          <div className="text-xs font-mono text-gray-900">
            <CopyClipBoard text={row?.order_id} />
          </div>
          {row?.transaction_id && (
            <div className="text-[11px] font-mono text-gray-500">Txn: {row.transaction_id}</div>
          )}
          {row?.offline_note && (
            <div className="text-[11px] text-gray-500 max-w-[200px] whitespace-normal">{row.offline_note}</div>
          )}
        </div>
      ),
    },
    {
      title: "Paid / Refunded",
      key: "paid_at",
      sortable: true,
      render: (_: any, row: any) => (
        <div className="text-xs whitespace-nowrap">
          {row?.paid_at ? (
            <div className="text-gray-900">Paid {UIHelpers.DateFormat(row.paid_at)}</div>
          ) : (
            <div className="text-gray-400">-</div>
          )}
          {row?.refunded_at && (
            <div className="text-orange-700 mt-0.5">
              Refunded {UIHelpers.DateFormat(row.refunded_at)}
              <div className="text-[11px]">
                {row.refund_mode === "GATEWAY" ? "via gateway" : MODE_LABEL[row.refund_mode] || row.refund_mode}
                {row.refund_reference ? ` · ${row.refund_reference}` : ""}
              </div>
              {row.gateway_refund_id && (
                <div className="text-[11px] mt-0.5">
                  <span
                    className={
                      /refunded/i.test(row.refund_status || "") ? "text-green-700 font-medium" : "text-amber-700"
                    }
                  >
                    {row.refund_status && row.refund_status !== "initiated"
                      ? row.refund_status
                      : "Refund initiated with Omniware"}
                  </span>
                  <span className="text-gray-400"> · #{row.gateway_refund_id}</span>
                  {!/refunded/i.test(row.refund_status || "") && (
                    <button
                      type="button"
                      onClick={() => checkRefund(row.order_id)}
                      disabled={checking === row.order_id}
                      className="ml-2 inline-flex items-center text-indigo-700 hover:underline disabled:opacity-50"
                    >
                      <RefreshCw className={`w-3 h-3 mr-0.5 ${checking === row.order_id ? "animate-spin" : ""}`} />
                      Check status
                    </button>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      ),
    },
  ];

  const stats = data?.stats ?? {};
  const Tile = ({ label, value, color, Icon }: any) => (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
      <div className="flex items-center">
        <div className={`w-11 h-11 ${color} rounded-lg flex items-center justify-center`}>
          <Icon className="w-5 h-5 text-white" />
        </div>
        <div className="ml-4">
          <p className="text-sm font-medium text-gray-500">{label}</p>
          <p className="text-xl font-semibold text-gray-900">{loading ? "..." : value}</p>
        </div>
      </div>
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div className="mb-8 flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Payments</h1>
          <p className="mt-2 text-gray-600">
            Every product pack payment — online (full or in parts), cash, failed attempts and refunds
          </p>
        </div>
        <button
          onClick={() =>
            exportPayments({ query: filter, exports: true, downloadFilename: "payments.xlsx" })
          }
          disabled={exportLoading}
          className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-lg shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50"
        >
          <Download className="w-4 h-4 mr-2" />
          {exportLoading ? "Exporting..." : "Export Excel"}
        </button>
      </div>

      {/* Totals follow the active filters */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <Tile
          label="Collected"
          value={`₹${Lib.formatAmount(stats.collected ?? 0)} (${stats.success ?? 0})`}
          color="bg-green-500"
          Icon={IndianRupee}
        />
        <Tile
          label="Refunded"
          value={`₹${Lib.formatAmount(stats.refunded ?? 0)} (${stats.refund_count ?? 0})`}
          color="bg-orange-500"
          Icon={RotateCcw}
        />
        <Tile label="Processing" value={stats.pending ?? 0} color="bg-amber-500" Icon={Clock} />
        <Tile label="Failed / Cancelled" value={stats.failed ?? 0} color="bg-red-500" Icon={CircleX} />
      </div>

      <FilterTab
        filter={filter}
        setFilter={setFilter}
        TABLE_FILTER={["SEARCH", "PAYMENT_STATUS", "PAYMENT_METHOD", "PROMOTER_LEVEL_PIN", "FROM_DATE_PAYMENT", "TO_DATE_PAYMENT"]}
      />
      <div className="bg-white shadow-sm rounded-xl border border-gray-200 overflow-hidden">
        <DataTable
          columns={Columns}
          data={data?.data ?? []}
          pageSize={filter.pageSize}
          currentPage={filter.pageNo}
          totalRecords={data?.pageInfo?.total_records ?? 0}
          onPageChange={(page: any) => setFilter((prv) => ({ ...prv, pageNo: page }))}
          sortBy={filter.sortBy}
          sortDir={filter.sortDir}
          setSort={(sortData: any) =>
            setFilter((prv) => ({ ...prv, sortBy: sortData.key ?? "", sortDir: sortData.sort ?? "" }))
          }
          enableSerial={true}
          isLoading={loading}
          setPageSize={(pageSize: number) => setFilter((prv) => ({ ...prv, pageNo: 1, pageSize }))}
        />
      </div>
    </div>
  );
}
