import { ReactNode } from "react";
import { formatINR } from "@/utils/money";
import {
  BillGallery,
  DetailRow,
  PurchaseStatusBadge,
  SignedAmount,
  SourceBadge,
  TxnTypeBadge,
} from "./PartnerUi";
import type { ApiJson } from "@/components/Partners/types";

/**
 * One continuity purchase, as the admin or the partner sees it. `loadBill`
 * fetches a private bill image with the viewer's own token.
 */
const PurchaseDetail = ({
  purchase,
  loadBill,
  actions,
}: {
  purchase: ApiJson;
  loadBill: (index: number) => Promise<Blob | null>;
  actions?: ReactNode;
}) => {
  if (!purchase) return null;
  const items: ApiJson[] = purchase?.meta?.items ?? [];
  const txns: ApiJson[] = purchase?.transactions ?? [];

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <DetailRow label="Reference" value={<span className="font-mono">{purchase.purchase_ref}</span>} />
          <DetailRow label="Status" value={<PurchaseStatusBadge status={purchase.status_label} />} />
          <DetailRow label="Source" value={<SourceBadge source={purchase.source} />} />
          <DetailRow label="Partner" value={`${purchase.partner?.company_name ?? "-"} (${purchase.partner?.partner_code ?? ""})`} />
          <DetailRow
            label="Member"
            value={
              purchase.user
                ? `${purchase.user.name ?? ""} · ${purchase.user.customer_id ?? ""} · ${purchase.user.mobile ?? ""}`
                : "-"
            }
          />
          <DetailRow label="Purchase date" value={purchase.purchase_date} />
          <DetailRow label="Submitted" value={purchase.created_at_formatted} />
          {purchase.remarks && <DetailRow label="Member remarks" value={purchase.remarks} />}
        </div>
        <div>
          <DetailRow label="Bill amount" value={<b>{formatINR(purchase.amount)}</b>} />
          <DetailRow
            label="Commission"
            value={
              purchase.commission_amount
                ? `${formatINR(purchase.commission_amount)} @ ${purchase.commission_pct}%`
                : purchase.status_label === "rejected"
                ? "Not charged (rejected)"
                : "Charged when approved"
            }
          />
          {purchase.commission_reversed && purchase.commission_reversed !== "0.00" && (
            <DetailRow label="Commission reversed" value={formatINR(purchase.commission_reversed)} />
          )}
          {purchase.external_ref && <DetailRow label="Order no." value={purchase.external_ref} />}
          {purchase.invoice_number && <DetailRow label="Invoice no." value={purchase.invoice_number} />}
          <DetailRow
            label="Decided"
            value={purchase.decided_at_formatted ? `${purchase.decided_at_formatted} (${purchase.decided_by ?? ""})` : "-"}
          />
          {purchase.rejection_reason && (
            <DetailRow label="Rejection reason" value={<span className="text-red-700">{purchase.rejection_reason}</span>} />
          )}
        </div>
      </div>

      {items.length > 0 && (
        <div>
          <h4 className="text-sm font-semibold text-gray-900 mb-2">Items</h4>
          <div className="overflow-x-auto border rounded-lg">
            <table className="min-w-full text-sm">
              <thead className="bg-gray-50 text-gray-600">
                <tr>
                  <th className="text-left px-3 py-2">Item</th>
                  <th className="text-right px-3 py-2">Qty</th>
                  <th className="text-right px-3 py-2">Amount</th>
                </tr>
              </thead>
              <tbody>
                {items.map((it, i) => (
                  <tr key={i} className="border-t">
                    <td className="px-3 py-2">{it.name ?? it.product_name ?? it.sku ?? "-"}</td>
                    <td className="px-3 py-2 text-right">{it.quantity ?? it.qty ?? "-"}</td>
                    <td className="px-3 py-2 text-right">{formatINR(it.amount ?? it.line_total ?? it.total ?? "")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div>
        <h4 className="text-sm font-semibold text-gray-900 mb-2">Bill images</h4>
        <BillGallery count={Number(purchase.bill_count ?? 0)} load={loadBill} />
      </div>

      {txns.length > 0 && (
        <div>
          <h4 className="text-sm font-semibold text-gray-900 mb-2">Wallet entries</h4>
          <div className="space-y-1">
            {txns.map((t) => (
              <div key={t.id} className="flex items-center justify-between text-sm border-b border-gray-100 py-1.5">
                <span className="flex items-center gap-2">
                  <TxnTypeBadge type={t.type} />
                  <span className="text-xs text-gray-500">{t.created_at_formatted}</span>
                </span>
                <span className="flex items-center gap-3">
                  <SignedAmount amount={t.amount} direction={t.direction} />
                  <span className="text-xs text-gray-500">bal {formatINR(t.balance_after)}</span>
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {actions}
    </div>
  );
};

export default PurchaseDetail;
