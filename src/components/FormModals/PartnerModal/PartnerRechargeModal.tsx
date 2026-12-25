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

const SCHEMA = Yup.object().shape({
  amount: Yup.string()
    .required("Amount is required*")
    .test("amount", "Enter an amount above 0 with at most 2 decimals (no commas)", (v) => isValidAmount(v)),
  reference: Yup.string().nullable().max(100, "At most 100 characters"),
  remarks: Yup.string().nullable().max(500, "At most 500 characters"),
});

/**
 * Credit a partner's prepaid wallet. Moves real money, so the dialog shows the
 * balance before and after (integer paise, no floats) and the button is
 * locked while the request is in flight.
 */
const PartnerRechargeModal = ({
  partner,
  onClose,
  onDone,
}: {
  partner: ApiJson;
  onClose: () => void;
  onDone: () => void;
}) => {
  const { Post, loading, error: RequestError } = useActionCall(SERVICE.PARTNER_RECHARGE);

  const { values, handleChange, errors, handleSubmit, setErrors } = useFormik({
    initialValues: { amount: "", reference: "", remarks: "" },
    onSubmit: async (v) => {
      const resp = await Post(
        {
          partner_id: partner.id,
          amount: v.amount.trim(),
          reference: v.reference.trim() || null,
          remarks: v.remarks.trim() || null,
        },
        ""
      );
      if (resp?.success) {
        onDone();
        onClose();
        partnerSwal.fire(
          "Wallet recharged",
          `${formatINR(resp.data?.amount)} credited to ${partner.company_name}. New balance ${formatINR(resp.data?.wallet_balance)}.`,
          "success"
        );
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

  const after = useMemo(() => {
    const bal = toPaise(partner?.wallet_balance);
    if (bal === null || !isValidAmount(values.amount)) return null;
    return fromPaise(bal + (toPaise(values.amount.trim()) ?? 0));
  }, [values.amount, partner?.wallet_balance]);

  return (
    <Modal title={`Recharge wallet — ${partner?.company_name ?? ""}`} onClose={onClose}>
      <form className="space-y-4" onSubmit={handleSubmit}>
        <div className="rounded-lg bg-gray-50 border border-gray-200 p-3 text-sm grid grid-cols-2 gap-2">
          <span className="text-gray-500">Partner</span>
          <span className="text-right font-medium">
            {partner?.partner_code} · {partner?.company_name}
          </span>
          <span className="text-gray-500">Current balance</span>
          <span className="text-right font-semibold">{formatINR(partner?.wallet_balance)}</span>
          <span className="text-gray-500">Balance after</span>
          <span className="text-right font-semibold text-green-700">{after ? formatINR(after) : "-"}</span>
        </div>

        <InputText name="amount" label="Amount (₹) *" placeholder="e.g. 5000.00" onChange={handleChange} error={errors} value={values} />
        <InputText name="reference" label="Reference (UTR / cheque no.)" placeholder="Optional" onChange={handleChange} error={errors} value={values} />
        <InputTextArea name="remarks" label="Remarks" placeholder="Optional" onChange={handleChange} error={errors} value={values} />

        <div className="flex justify-end space-x-3 pt-2">
          <Btn title="Cancel" onClick={onClose} uiType="secondary" />
          <Btn title="Recharge" isLoading={loading} onClick={handleSubmit} />
        </div>
      </form>
    </Modal>
  );
};

export default PartnerRechargeModal;
