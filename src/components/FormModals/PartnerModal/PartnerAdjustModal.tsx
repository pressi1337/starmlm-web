import { useMemo } from "react";
import * as Yup from "yup";
import { useFormik } from "formik";
import { useActionCall } from "@/hooks";
import { SERVICE } from "@/constants/services";
import Modal from "@/components/ui/Modal";
import InputText from "@/components/ui/InputText";
import InputTextArea from "@/components/ui/InputTextArea";
import Btn from "@/components/ui/Btn";
import { partnerSwal } from "@/components/Partners/PartnerUi";
import { formatINR, fromPaise, isValidAmount, toPaise } from "@/utils/money";
import type { ApiJson } from "@/components/Partners/types";

type Kind = "adjustment_credit" | "adjustment_debit" | "withdrawal";

const KINDS: { value: Kind; label: string; hint: string; credit: boolean }[] = [
  { value: "adjustment_credit", label: "Add (correction)", hint: "Put money back, e.g. a commission debited by mistake.", credit: true },
  { value: "adjustment_debit", label: "Deduct (correction)", hint: "Take money out to correct an error.", credit: false },
  { value: "withdrawal", label: "Withdrawal", hint: "Balance paid back to the partner (e.g. on exit). Needs the payment reference.", credit: false },
];

const SCHEMA = Yup.object().shape({
  kind: Yup.string().oneOf(KINDS.map((k) => k.value)).required("Choose an action*"),
  amount: Yup.string()
    .required("Amount is required*")
    .test("amount", "Enter an amount above 0 with at most 2 decimals (no commas)", (v) => isValidAmount(v)),
  reference: Yup.string()
    .nullable()
    .max(100, "At most 100 characters")
    .test("reference", "Enter the payment reference (UTR / cheque no.)*", function (v) {
      return this.parent.kind !== "withdrawal" || Boolean(v && v.trim());
    }),
  remarks: Yup.string().trim().required("Enter the reason*").min(3, "At least 3 characters").max(500, "At most 500 characters"),
});

/**
 * Admin correction or withdrawal on a partner wallet. Balance after is shown
 * in integer paise; a deduction larger than the balance is blocked here and
 * refused by the server (which locks the wallet) as well.
 */
const PartnerAdjustModal = ({ partner, onClose, onDone }: { partner: ApiJson; onClose: () => void; onDone: () => void }) => {
  const { Post, loading, error: RequestError } = useActionCall(SERVICE.PARTNER_WALLET_ADJUSTMENT);

  const { values, handleChange, setFieldValue, errors, handleSubmit, setErrors } = useFormik({
    initialValues: { kind: "adjustment_credit" as Kind, amount: "", reference: "", remarks: "" },
    onSubmit: async (v) => {
      const resp = await Post(
        { partner_id: partner.id, kind: v.kind, amount: v.amount.trim(), reference: v.reference.trim() || null, remarks: v.remarks.trim() },
        ""
      );
      if (resp?.success) {
        onDone();
        onClose();
        partnerSwal.fire(resp.message ?? "Done", `${formatINR(resp.data?.amount)} · New balance ${formatINR(resp.data?.wallet_balance)}.`, "success");
      }
    },
    validateOnChange: true,
    validateOnBlur: true,
    validationSchema: SCHEMA,
  });

  useMemo(() => {
    if (RequestError && typeof RequestError === "object" && Object.keys(RequestError).length) {
      setErrors(RequestError);
    }
  }, [RequestError]);

  const kind = KINDS.find((k) => k.value === values.kind) ?? KINDS[0];
  const after = useMemo(() => {
    const bal = toPaise(partner?.wallet_balance);
    if (bal === null || !isValidAmount(values.amount)) return null;
    const amt = toPaise(values.amount.trim()) ?? 0;
    return kind.credit ? bal + amt : bal - amt;
  }, [values.amount, partner?.wallet_balance, kind.credit]);
  const overdrawn = after !== null && after < 0;

  return (
    <Modal title={`Wallet adjustment — ${partner?.company_name ?? ""}`} onClose={onClose}>
      <form className="space-y-4" onSubmit={handleSubmit}>
        <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Action">
          {KINDS.map((k) => (
            <button
              key={k.value}
              type="button"
              role="radio"
              aria-checked={values.kind === k.value}
              onClick={() => setFieldValue("kind", k.value)}
              className={`rounded-lg border px-2 py-2 text-sm font-medium ${
                values.kind === k.value ? "border-amber-500 bg-amber-50 text-amber-900" : "border-gray-200 text-gray-600 hover:bg-gray-50"
              }`}
            >
              {k.label}
            </button>
          ))}
        </div>
        <p className="text-xs text-gray-500">{kind.hint}</p>

        <div className="rounded-lg bg-gray-50 border border-gray-200 p-3 text-sm grid grid-cols-2 gap-2">
          <span className="text-gray-500">Partner</span>
          <span className="text-right font-medium">{partner?.partner_code} · {partner?.company_name}</span>
          <span className="text-gray-500">Current balance</span>
          <span className="text-right font-semibold">{formatINR(partner?.wallet_balance)}</span>
          <span className="text-gray-500">Balance after</span>
          <span className={`text-right font-semibold ${overdrawn ? "text-red-600" : kind.credit ? "text-green-700" : "text-amber-700"}`}>
            {after === null ? "-" : overdrawn ? "Not enough balance" : formatINR(fromPaise(after))}
          </span>
        </div>

        <InputText name="amount" label="Amount (₹) *" placeholder="e.g. 250.00" onChange={handleChange} error={errors} value={values} />
        <InputText
          name="reference"
          label={values.kind === "withdrawal" ? "Payment reference (UTR / cheque no.) *" : "Reference"}
          placeholder={values.kind === "withdrawal" ? "Required" : "Optional"}
          onChange={handleChange}
          error={errors}
          value={values}
        />
        <InputTextArea name="remarks" label="Reason *" placeholder="Why is this change being made?" onChange={handleChange} error={errors} value={values} />

        <div className="flex justify-end space-x-3 pt-2">
          <Btn title="Cancel" onClick={onClose} uiType="secondary" />
          <Btn title={values.kind === "withdrawal" ? "Record withdrawal" : "Save adjustment"} isLoading={loading} isDisable={overdrawn} onClick={handleSubmit} />
        </div>
      </form>
    </Modal>
  );
};

export default PartnerAdjustModal;
