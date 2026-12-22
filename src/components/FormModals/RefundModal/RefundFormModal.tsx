import { useCallback, useEffect, useState } from "react";
import { AlertTriangle } from "lucide-react";
import { useActionCall, useQueryParams } from "@/hooks";
import { SERVICE } from "@/constants/services";
import Modal from "@/components/ui/Modal";
import Btn from "@/components/ui/Btn";
import InputText from "@/components/ui/InputText";
import InputTextArea from "@/components/ui/InputTextArea";
import Lib from "@/utils/Lib";

/**
 * Refund a paid pin request — possible only until the promoter activates
 * the pin.
 *
 * Always the full amount, in the same mode it was paid: an online payment
 * goes back through the gateway (refund it in the Omniware merchant
 * dashboard first, then enter that refund's reference here); cash goes back
 * as cash, a bank transfer as a bank transfer. Recording the refund cancels
 * the pin and returns the promoter to their previous level.
 *
 * A pack paid online in parts can instead have ONE part refunded, while the
 * pin is not issued yet (the pack stays open, balance goes back up) or when
 * the pack is overpaid. The server says per part why it can't
 * (refund_blocker), and those are greyed out here.
 */
const MODE_LABEL: Record<string, string> = {
  CASH: "Cash",
  UPI: "UPI",
  BANK: "Bank transfer",
  CHEQUE: "Cheque",
};

const RefundFormModal = ({ recoilApi = () => {}, request }: any) => {
  const { updateSearchParam } = useQueryParams();
  const { Post, loading, error } = useActionCall(SERVICE.PLAN_PAYMENT_REFUND);
  const [values, setValues] = useState({ reference: "", note: "" });

  const payment = request?.payment || {};
  const parts: any[] = request?.parts ?? [];
  const onlineParts = parts.filter((p) => !p.is_offline);
  const [scope, setScope] = useState<"WHOLE" | "PART">("WHOLE");
  const [partId, setPartId] = useState<string>("");
  const part = scope === "PART" ? onlineParts.find((p) => p.order_id === partId) : null;

  const online = scope === "PART" || !payment?.is_offline;
  const mode = online ? "GATEWAY" : payment?.payment_mode;
  const needsReference = mode !== "CASH";
  const refundAmount = scope === "PART" ? part?.amount ?? 0 : payment?.amount ?? 0;

  const closeModal = useCallback(() => {
    updateSearchParam({ deleteParams: ["Modal", "pinRequestId", "userData"] });
  }, [updateSearchParam]);

  // A 400 (already activated, nothing to refund) is shown by the hook's toast.
  useEffect(() => {
    if (error && typeof error === "string") closeModal();
  }, [error, closeModal]);

  const fieldErrors = error && typeof error === "object" ? (error as any) : {};
  const missingRef = needsReference && !values.reference.trim();
  const missingPart = scope === "PART" && !part;

  const onSubmit = async () => {
    if (missingRef || missingPart) return;
    const response = await Post(
      {
        user_promoter_id: request?.id,
        order_id: scope === "PART" ? part.order_id : undefined,
        reference: values.reference.trim() || undefined,
        note: values.note.trim() || undefined,
      },
      scope === "PART" ? "Refund of this part recorded" : "Refund recorded — the pin has been cancelled"
    );
    if (response) {
      recoilApi();
      closeModal();
    }
  };

  const onChange = (e: any) => setValues((v) => ({ ...v, [e.target.name]: e.target.value }));

  return (
    <Modal title="Refund payment" onClose={closeModal}>
      <div className="space-y-4">
        <div className="bg-gray-50 border border-gray-200 rounded-lg p-4 text-sm">
          <div className="font-medium text-gray-900 mb-1">
            {request?.user?.first_name || request?.user?.username || "Promoter"}
            {request?.user?.mobile ? ` · ${request.user.mobile}` : ""}
          </div>
          <div className="text-gray-700">
            {request?.plan_product || "Plan product"} · Level {request?.level ?? "-"}
          </div>
          {payment?.order_id && (
            <div className="text-[11px] text-gray-500 font-mono mt-1">{payment.order_id}</div>
          )}
        </div>

        {/* Whole pack, or one online part */}
        {onlineParts.length > 0 && (
          <div className="grid grid-cols-2 gap-3">
            {[
              { key: "WHOLE", title: "Whole pack", sub: "Every part · cancels the pack" },
              { key: "PART", title: "One part only", sub: "The pack stays as it is" },
            ].map((o) => (
              <button
                key={o.key}
                type="button"
                onClick={() => setScope(o.key as "WHOLE" | "PART")}
                className={`text-left rounded-lg border-2 p-3 ${
                  scope === o.key ? "border-orange-500 bg-orange-50" : "border-gray-200 bg-white"
                }`}
              >
                <div className="text-sm font-semibold text-gray-900">{o.title}</div>
                <div className="text-[11px] text-gray-500">{o.sub}</div>
              </button>
            ))}
          </div>
        )}

        {scope === "PART" && (
          <div className="space-y-2">
            <div className="text-sm font-medium text-gray-700">Choose the part to refund</div>
            {onlineParts.map((p, i) => {
              const blocked = !!p.refund_blocker;
              return (
                <label
                  key={p.order_id}
                  className={`flex items-start gap-3 rounded-lg border p-3 ${
                    blocked
                      ? "border-gray-200 bg-gray-50 opacity-60 cursor-not-allowed"
                      : partId === p.order_id
                      ? "border-orange-500 bg-orange-50 cursor-pointer"
                      : "border-gray-200 bg-white cursor-pointer"
                  }`}
                >
                  <input
                    type="radio"
                    name="refund_part"
                    className="mt-1"
                    disabled={blocked}
                    checked={partId === p.order_id}
                    onChange={() => setPartId(p.order_id)}
                  />
                  <div className="flex-1 text-sm">
                    <div className="flex justify-between">
                      <span className="font-medium text-gray-900">Part {i + 1}</span>
                      <span className="font-semibold text-gray-900">₹{Lib.formatAmount(p.amount)}</span>
                    </div>
                    <div className="text-[11px] text-gray-500 font-mono">
                      {p.order_id}
                      {p.transaction_id ? ` · Txn ${p.transaction_id}` : ""}
                    </div>
                    {p.paid_at && (
                      <div className="text-[11px] text-gray-500">
                        Paid {new Date(p.paid_at).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}
                      </div>
                    )}
                    {blocked && <div className="text-[11px] text-red-700 mt-0.5">{p.refund_blocker}</div>}
                  </div>
                </label>
              );
            })}
          </div>
        )}

        <div className="rounded-lg border border-orange-200 bg-orange-50 px-4 py-3">
          <div className="text-xs text-orange-800">
            {scope === "PART" ? "Refund amount (this part)" : "Refund amount (everything paid)"}
          </div>
          <div className="text-xl font-bold text-orange-900">
            ₹{Lib.formatAmount(refundAmount)}
          </div>
          <div className="text-sm text-orange-900 mt-1">
            Refund by:{" "}
            <b>{online ? "Payment gateway (back to the card / UPI / bank used)" : MODE_LABEL[mode] || mode}</b>
          </div>
          <div className="text-xs text-orange-800 mt-1">
            {scope === "PART"
              ? "Refund this one payment in the Omniware merchant dashboard (search its order ID), then enter that refund's reference below."
              : online
              ? (request?.parts_count ?? 1) > 1
                ? `Paid online in ${request.parts_count} parts. Refund each of them in the Omniware merchant dashboard, then enter the refund reference(s) below.`
                : "First refund this payment in the Omniware merchant dashboard, then enter that refund's reference below."
              : "Return the full amount in the same mode it was paid. Part refunds are not accepted."}
          </div>
        </div>

        <InputText
          label={
            online
              ? "Omniware refund reference"
              : needsReference
              ? "Refund reference (UTR / transaction / cheque no.)"
              : "Receipt no. (optional)"
          }
          name="reference"
          placeholder={needsReference ? "Required" : "Optional"}
          value={values}
          onChange={onChange}
          error={{ reference: fieldErrors.reference }}
        />

        <InputTextArea
          label="Reason / note"
          name="note"
          placeholder="Why it is being refunded"
          value={values}
          onChange={onChange}
          error={{ note: fieldErrors.note }}
        />

        {scope === "PART" ? (
          <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
            <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
            Only this part is refunded. The pack and its other parts stay as they are; if the pin
            is not issued yet, the promoter's balance goes up by this amount and they can pay it
            again. It cannot be undone.
          </div>
        ) : (
          <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
            <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
            This cancels the pin (it can no longer be activated) and returns the promoter to their
            previous level. It cannot be undone.
          </div>
        )}

        <div className="flex justify-end space-x-3 pt-2">
          <button
            type="button"
            onClick={closeModal}
            className="px-4 py-2 text-sm font-medium text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50"
          >
            Cancel
          </button>
          <Btn
            title="Confirm refund"
            isLoading={loading}
            isDisable={missingRef || missingPart}
            onClick={onSubmit}
          />
        </div>
      </div>
    </Modal>
  );
};

export default RefundFormModal;
