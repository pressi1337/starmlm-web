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
  const online = !payment?.is_offline;
  const mode = online ? "GATEWAY" : payment?.payment_mode;
  const needsReference = mode !== "CASH";

  const closeModal = useCallback(() => {
    updateSearchParam({ deleteParams: ["Modal", "pinRequestId", "userData"] });
  }, [updateSearchParam]);

  // A 400 (already activated, nothing to refund) is shown by the hook's toast.
  useEffect(() => {
    if (error && typeof error === "string") closeModal();
  }, [error, closeModal]);

  const fieldErrors = error && typeof error === "object" ? (error as any) : {};
  const missingRef = needsReference && !values.reference.trim();

  const onSubmit = async () => {
    if (missingRef) return;
    const response = await Post(
      {
        user_promoter_id: request?.id,
        reference: values.reference.trim() || undefined,
        note: values.note.trim() || undefined,
      },
      "Refund recorded — the pin has been cancelled"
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

        <div className="rounded-lg border border-orange-200 bg-orange-50 px-4 py-3">
          <div className="text-xs text-orange-800">Refund amount (everything paid)</div>
          <div className="text-xl font-bold text-orange-900">
            ₹{Lib.formatAmount(payment?.amount ?? 0)}
          </div>
          <div className="text-sm text-orange-900 mt-1">
            Refund by:{" "}
            <b>{online ? "Payment gateway (back to the card / UPI / bank used)" : MODE_LABEL[mode] || mode}</b>
          </div>
          <div className="text-xs text-orange-800 mt-1">
            {online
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

        <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
          <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
          This cancels the pin (it can no longer be activated) and returns the promoter to their
          previous level. It cannot be undone.
        </div>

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
            isDisable={missingRef}
            onClick={onSubmit}
          />
        </div>
      </div>
    </Modal>
  );
};

export default RefundFormModal;
