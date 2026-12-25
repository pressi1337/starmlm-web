import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { Check, Eye, ShoppingCart, X } from "lucide-react";
import { useQueryParams } from "@/hooks";
import { SERVICE } from "@/constants/services";
import DataTable from "@/components/DataTable";
import FilterTab from "@/components/FilterTab";
import Modal from "@/components/ui/Modal";
import { partnerSwal, PurchaseStatusBadge, SourceBadge } from "@/components/Partners/PartnerUi";
import PurchaseDetail from "@/components/Partners/PurchaseDetail";
import { estimateCommission, formatINR, toPaise } from "@/utils/money";
import { usePartnerAuth, usePartnerList } from "./partnerAuth";
import type { ApiJson, ListFilter, PurchaseRow, TableColumn } from "@/components/Partners/types";

/**
 * Members' purchases at this store. Bill uploads arrive pending; approving one
 * debits the commission from the wallet (all-or-nothing on the server),
 * rejecting needs a reason. Linked (Starpoint) orders arrive already approved.
 */
export default function PartnerPurchases() {
  const { defaultFilter } = useQueryParams();
  const { request, profile, refreshProfile } = usePartnerAuth();
  const [filter, setFilter] = useState({ ...defaultFilter, filter: { status: "pending" } });
  const { data, loading, reload } = usePartnerList(SERVICE.PARTNER_PURCHASES, filter);
  const [viewId, setViewId] = useState<number | null>(null);
  const [detail, setDetail] = useState<ApiJson>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!viewId) return setDetail(null);
    (async () => {
      const r = await request(`${SERVICE.PARTNER_PURCHASES}/${viewId}`);
      if (r.ok) setDetail(r.body?.data);
      else if (r.status !== 401) {
        toast.error(r.body?.message ?? "Purchase not found");
        setViewId(null);
      }
    })();
  }, [viewId]);

  const afterDecision = async () => {
    reload();
    refreshProfile();
    if (viewId) {
      const r = await request(`${SERVICE.PARTNER_PURCHASES}/${viewId}`);
      if (r.ok) setDetail(r.body?.data);
    }
  };

  const approve = async (row: ApiJson) => {
    if (busy) return;
    const pct = profile?.commission_pct ?? "0.00";
    const est = estimateCommission(row.amount, pct);
    const balance = profile?.wallet_balance;
    const short = est !== null && balance !== undefined && (toPaise(est) ?? 0) > (toPaise(balance) ?? 0);
    const confirm = await partnerSwal.fire({
      title: `Approve ${row.purchase_ref}?`,
      html: `Bill amount <b>${formatINR(row.amount)}</b>.<br/>Commission at your rate ${pct}%: about <b>${formatINR(
        est
      )}</b>, debited from your wallet (balance ${formatINR(balance)}).${
        short ? '<br/><span style="color:#b91c1c">Your wallet looks too low for this commission.</span>' : ""
      }<br/><br/>This cannot be undone.`,
      icon: "question",
      showCancelButton: true,
      confirmButtonText: "Approve",
      reverseButtons: true,
    });
    if (!confirm.isConfirmed) return;

    setBusy(true);
    const r = await request(SERVICE.PARTNER_PURCHASE_APPROVE, { method: "PATCH", json: { id: row.id } });
    setBusy(false);

    if (r.ok) {
      partnerSwal.fire(
        "Purchase approved",
        `Commission ${formatINR(r.body?.data?.commission_amount)} debited. Wallet balance is now ${formatINR(
          r.body?.data?.wallet_balance_after
        )}.`,
        "success"
      );
    } else if (r.body?.code === "insufficient_balance") {
      partnerSwal.fire({
        icon: "error",
        title: "Insufficient wallet balance",
        html: `${r.body?.message ?? ""}.<br/><br/>Nothing was charged and the purchase is still <b>pending</b>. Ask StarUpWorld to recharge your wallet, then approve again.`,
      });
    } else if (r.body?.code === "already_decided") {
      partnerSwal.fire("Already decided", r.body?.message ?? "This purchase was already approved or rejected.", "info");
    } else if (r.status && r.status !== 401) {
      toast.error(r.body?.message ?? "Could not approve the purchase.");
    }
    afterDecision();
  };

  const reject = async (row: ApiJson) => {
    if (busy) return;
    const res = await partnerSwal.fire({
      title: `Reject ${row.purchase_ref}?`,
      input: "textarea",
      inputLabel: "Reason (shown to the member)",
      inputPlaceholder: "e.g. Bill is not from our store",
      inputAttributes: { maxlength: "500" },
      showCancelButton: true,
      confirmButtonText: "Reject",
      reverseButtons: true,
      inputValidator: (v: string) => {
        const t = (v ?? "").trim();
        if (t.length < 3) return "Please give a reason (at least 3 characters).";
        if (t.length > 500) return "At most 500 characters.";
        return null;
      },
    });
    if (!res.isConfirmed) return;

    setBusy(true);
    const r = await request(SERVICE.PARTNER_PURCHASE_REJECT, {
      method: "PATCH",
      json: { id: row.id, reason: String(res.value).trim() },
    });
    setBusy(false);
    if (r.ok) toast.success("Purchase rejected");
    else if (r.body?.code === "already_decided")
      partnerSwal.fire("Already decided", r.body?.message ?? "This purchase was already decided.", "info");
    else if (r.status === 422) toast.error(r.body?.errors?.reason?.[0] ?? r.body?.message ?? "Reason is required");
    else if (r.status && r.status !== 401) toast.error(r.body?.message ?? "Could not reject the purchase.");
    afterDecision();
  };

  const decisionButtons = (row: ApiJson) =>
    row.status_label === "pending" ? (
      <>
        <button
          onClick={() => approve(row)}
          disabled={busy}
          className="inline-flex items-center px-2 py-1 rounded-md text-xs font-semibold bg-green-600 text-white hover:bg-green-700 disabled:opacity-50"
        >
          <Check className="w-3 h-3 mr-1" /> Approve
        </button>
        <button
          onClick={() => reject(row)}
          disabled={busy}
          className="inline-flex items-center px-2 py-1 rounded-md text-xs font-semibold bg-red-600 text-white hover:bg-red-700 disabled:opacity-50"
        >
          <X className="w-3 h-3 mr-1" /> Reject
        </button>
      </>
    ) : null;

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
          <span className="text-sm whitespace-nowrap">
            {formatINR(row.commission_amount)} <span className="text-xs text-gray-500">@ {row.commission_pct}%</span>
          </span>
        ) : (
          "-"
        ),
    },
    {
      title: "Status",
      key: "status",
      render: (_: unknown, row: PurchaseRow) => (
        <div>
          <PurchaseStatusBadge status={row.status_label} />
          {row.rejection_reason && <div className="text-xs text-red-700 mt-1 max-w-[180px]">{row.rejection_reason}</div>}
        </div>
      ),
    },
    { title: "Source", key: "source", render: (_: unknown, row: PurchaseRow) => <SourceBadge source={row.source} /> },
    { title: "Bills", key: "bill_count", render: (_: unknown, row: PurchaseRow) => <span className="text-sm">{row.bill_count}</span> },
    {
      title: "Action",
      key: "action",
      render: (_: unknown, row: PurchaseRow) => (
        <div className="flex items-center gap-2">
          <button onClick={() => setViewId(row.id)} className="text-indigo-600 hover:text-indigo-900 p-1" title="View bills">
            <Eye className="w-4 h-4" />
          </button>
          {decisionButtons(row)}
        </div>
      ),
    },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
          <ShoppingCart className="w-6 h-6 text-blue-600" /> Continuity Purchases
        </h1>
        <p className="mt-1 text-gray-600 text-sm">
          Check each member's bill, then approve or reject it. Approving debits the commission
          from your wallet.
        </p>
      </div>

      <FilterTab
        filter={filter}
        setFilter={setFilter}
        TABLE_FILTER={["SEARCH", "PARTNER_PURCHASE_STATUS", "PARTNER_PURCHASE_SOURCE", "FROM_DATE_GENERIC", "TO_DATE_GENERIC"]}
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

      {viewId && (
        <Modal title={`Purchase ${detail?.purchase_ref ?? ""}`} modalSize="lg" onClose={() => setViewId(null)}>
          {!detail ? (
            <p className="text-sm text-gray-500 py-8 text-center">Loading...</p>
          ) : (
            <PurchaseDetail
              purchase={detail}
              loadBill={async (i) => {
                const r = await request(`${SERVICE.PARTNER_PURCHASES}/${detail.id}/bills/${i}`, { blob: true });
                return r.blob ?? null;
              }}
              actions={
                detail.status_label === "pending" ? (
                  <div className="flex justify-end gap-2 pt-2 border-t">{decisionButtons(detail)}</div>
                ) : null
              }
            />
          )}
        </Modal>
      )}
    </div>
  );
}
