// @ts-nocheck
import { useEffect } from "react";
import { CheckCircle, Clock, CircleX, RotateCcw } from "lucide-react";
import { useGetCall, useQueryParams } from "@/hooks";
import { SERVICE } from "@/constants/services";
import Modal from "@/components/ui/Modal";
import Lib from "@/utils/Lib";

/**
 * Every payment behind one product pack request: online attempts (paid,
 * failed, cancelled, not completed), online parts, cash/offline collections
 * and refunds, oldest first, with the pack's due / paid / balance on top.
 * Read-only — opened from the eye icon in the Payment column.
 */
const STATUS_BADGE = {
  success: { text: "Paid", color: "bg-green-100 text-green-800", Icon: CheckCircle },
  pending: { text: "Processing", color: "bg-amber-100 text-amber-800", Icon: Clock },
  not_completed: { text: "Not completed", color: "bg-gray-100 text-gray-700", Icon: CircleX },
  failed: { text: "Failed", color: "bg-red-100 text-red-800", Icon: CircleX },
  cancelled: { text: "Cancelled", color: "bg-gray-100 text-gray-700", Icon: CircleX },
  refunded: { text: "Refunded", color: "bg-orange-100 text-orange-800", Icon: RotateCcw },
};

const MODE_LABEL = { CASH: "Cash", UPI: "UPI", BANK: "Bank transfer", CHEQUE: "Cheque" };

const fmtDate = (v) =>
  v
    ? new Date(String(v).replace(" ", "T")).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })
    : "-";

const PaymentDetailsModal = ({ request }: any) => {
  const { updateSearchParam } = useQueryParams();
  const { data, loading, setQuery } = useGetCall(SERVICE.ADMIN_PAYMENTS, { avoidFetch: true });

  useEffect(() => {
    if (!request?.id) return;
    setQuery({
      filter: { user_promoter_id: request.id },
      pageSize: 100,
      pageNo: 1,
      sortBy: "created_at",
      sortDir: "ASC",
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [request?.id]);

  const close = () => updateSearchParam({ deleteParams: ["Modal", "pinRequestId", "userData"] });

  const rows = data?.data ?? [];
  const stats = data?.stats ?? {};
  const due = request?.plan_amount ?? null;
  const paid = Number(stats.collected ?? 0);
  const balance = due != null ? Math.max(0, Number(due) - paid) : null;
  const name =
    [request?.user?.first_name, request?.user?.last_name].filter(Boolean).join(" ") ||
    request?.user?.username ||
    "Promoter";

  return (
    <Modal title="Payment details" onClose={close} modalSize="lg">
      <div className="space-y-4">
        <div className="bg-gray-50 border border-gray-200 rounded-lg p-4 text-sm flex flex-wrap gap-x-8 gap-y-2">
          <div>
            <div className="font-semibold text-gray-900">{name}</div>
            <div className="text-xs text-gray-500">
              {[request?.user?.username, request?.user?.mobile].filter(Boolean).join(" · ")}
            </div>
          </div>
          <div>
            <div className="text-xs text-gray-500">Pack amount</div>
            <div className="font-semibold">{due != null ? Lib.formatAmount(due) : "Not set"}</div>
          </div>
          <div>
            <div className="text-xs text-gray-500">Paid</div>
            <div className="font-semibold text-green-700">{Lib.formatAmount(paid)}</div>
          </div>
          {Number(stats.refunded ?? 0) > 0 && (
            <div>
              <div className="text-xs text-gray-500">Refunded</div>
              <div className="font-semibold text-orange-700">{Lib.formatAmount(stats.refunded)}</div>
            </div>
          )}
          {balance != null && (
            <div>
              <div className="text-xs text-gray-500">Balance</div>
              <div className={`font-semibold ${balance > 0 ? "text-red-700" : "text-gray-900"}`}>
                {Lib.formatAmount(balance)}
              </div>
            </div>
          )}
        </div>

        {loading && !rows.length ? (
          <p className="py-8 text-center text-sm text-gray-500">Loading…</p>
        ) : rows.length === 0 ? (
          <p className="py-8 text-center text-sm text-gray-500">
            No payments yet for this request.
            {request?.payment_choice === "CASH" ? " The promoter asked to pay in cash." : ""}
          </p>
        ) : (
          <div className="overflow-x-auto border border-gray-200 rounded-lg">
            <table className="min-w-full text-sm">
              <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                <tr>
                  <th className="px-3 py-2 text-left">#</th>
                  <th className="px-3 py-2 text-left">Date</th>
                  <th className="px-3 py-2 text-right">Amount</th>
                  <th className="px-3 py-2 text-left">Status</th>
                  <th className="px-3 py-2 text-left">Mode</th>
                  <th className="px-3 py-2 text-left">Order / Txn ID</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {rows.map((p, i) => {
                  const b = STATUS_BADGE[p.display_status] || STATUS_BADGE.pending;
                  const Icon = b.Icon;
                  const mode = p.is_offline
                    ? `${MODE_LABEL[p.payment_mode] || p.payment_mode || "Offline"} (offline)`
                    : [p.payment_mode, p.payment_channel].filter(Boolean).join(" · ") || "Online";
                  const reason =
                    ["failed", "cancelled"].includes(p.display_status) && (p.error_desc || p.response_message);
                  return (
                    <tr key={p.order_id} className="align-top">
                      <td className="px-3 py-2 text-gray-500">{i + 1}</td>
                      <td className="px-3 py-2 whitespace-nowrap">
                        {fmtDate(p.paid_at || p.created_at)}
                      </td>
                      <td className="px-3 py-2 text-right font-medium whitespace-nowrap">
                        {Lib.formatAmount(p.amount)}
                      </td>
                      <td className="px-3 py-2">
                        <span className={`inline-flex items-center px-2.5 py-0.5 text-xs font-semibold rounded-full ${b.color}`}>
                          <Icon className="w-3 h-3 mr-1" /> {b.text}
                        </span>
                        {reason && <div className="text-[11px] text-red-600 mt-1 max-w-[220px]">{reason}</div>}
                        {p.display_status === "refunded" && (
                          <div className="text-[11px] text-orange-700 mt-1">
                            {fmtDate(p.refunded_at)}
                            {p.refund_reference ? ` · ${p.refund_reference}` : ""}
                            {p.refund_status ? ` · ${p.refund_status}` : ""}
                          </div>
                        )}
                        {p.offline_note && (
                          <div className="text-[11px] text-gray-500 mt-1 max-w-[220px]">{p.offline_note}</div>
                        )}
                      </td>
                      <td className="px-3 py-2 text-gray-700">{mode}</td>
                      <td className="px-3 py-2 font-mono text-[11px] text-gray-600">
                        <div>{p.order_id}</div>
                        {p.transaction_id && <div className="text-gray-400">{p.transaction_id}</div>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </Modal>
  );
};

export default PaymentDetailsModal;
