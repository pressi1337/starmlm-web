import { useFormik } from "formik";
import * as Yup from "yup";
import { AlertCircle, Banknote } from "lucide-react";
import Btn from "@/components/ui/Btn";
import InputText from "@/components/ui/InputText";
import InputTextArea from "@/components/ui/InputTextArea";
import SelectInput from "@/components/ui/SelectInput";
import Lib from "@/utils/Lib";

/**
 * Record a plan payment collected outside the gateway.
 *
 * Always the FULL plan price, paid in ONE mode: all in cash, or all by bank
 * transfer / UPI / cheque. No part payments and no splitting across modes,
 * so the amount is shown, not typed (the server charges the plan price and
 * refuses anything else). Recording this does not issue the pin — the admin
 * presses Generate Pin afterwards, which this unblocks.
 */

const MODES = [
  { value: "CASH", label: "Cash" },
  { value: "UPI", label: "UPI" },
  { value: "BANK", label: "Bank transfer" },
  { value: "CHEQUE", label: "Cheque" },
];

const OfflinePaymentForm = ({
  request = {} as any,
  onAction = (values: any) => {},
  onCloseModal = () => {},
  loading = false,
  errors = {} as Record<string, string>,
}: any) => {
  const formik = useFormik({
    initialValues: {
      payment_mode: "CASH",
      reference: "",
      note: "",
    },
    validationSchema: Yup.object({
      payment_mode: Yup.string().required("Choose how it was paid"),
      reference: Yup.string().max(64, "Reference is too long"),
      note: Yup.string().max(255, "Note is too long"),
    }),
    // The plan price goes with it so the server can confirm it is the full amount.
    onSubmit: (values) => onAction({ ...values, amount: request?.plan_amount }),
  });

  const { values, handleChange, handleSubmit, touched, errors: formErrors } = formik;
  const shown = (name: string) =>
    (touched as any)[name] ? (formErrors as any)[name] : errors[name];

  return (
    <form className="space-y-4" onSubmit={handleSubmit}>
      <div className="bg-gray-50 border border-gray-200 rounded-lg p-4 text-sm">
        <div className="font-medium text-gray-900 mb-1">
          {request?.user?.first_name || request?.user?.username || "Promoter"}
          {request?.user?.mobile ? ` · ${request.user.mobile}` : ""}
        </div>
        <div className="text-gray-700">
          {request?.plan_product || "Plan product"} · Level {request?.level ?? "-"}
        </div>
        {request?.plan_amount ? (
          <div className="text-gray-700 mt-1">
            Plan price: <span className="font-semibold">₹{Lib.formatAmount(request.plan_amount)}</span>
          </div>
        ) : (
          <div className="flex items-start gap-1.5 mt-2 text-amber-700">
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
            No price is set for this level in Product Prices.
          </div>
        )}
      </div>

      {request?.plan_amount ? (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3">
          <div className="text-xs text-emerald-800">Amount collected (full payment)</div>
          <div className="text-xl font-bold text-emerald-900">₹{Lib.formatAmount(request.plan_amount)}</div>
          <div className="text-xs text-emerald-800 mt-1">
            The whole amount must be paid in the one mode chosen below. Part payments and
            mixing cash with bank are not accepted.
          </div>
        </div>
      ) : null}

      {request?.payment_choice === "CASH" ? (
        // The promoter chose cash in the app — it can only be recorded as cash.
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          Paid by: <b>Cash</b>
          <div className="text-xs text-amber-800 mt-0.5">The promoter chose to pay in cash at the office.</div>
        </div>
      ) : (
      <SelectInput
        label="Paid by"
        name="payment_mode"
        options={MODES}
        placeholder="Choose..."
        value={values}
        onChange={handleChange}
        error={{ payment_mode: shown("payment_mode") }}
      />
      )}

      <InputText
        label="Reference (receipt no., UTR, cheque no.)"
        name="reference"
        placeholder="Optional"
        value={values}
        onChange={handleChange}
        error={{ reference: shown("reference") }}
      />

      <InputTextArea
        label="Note"
        name="note"
        placeholder="Where and when it was collected"
        value={values}
        onChange={handleChange}
        error={{ note: shown("note") }}
      />

      <div className="flex items-start gap-2 rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-sm text-blue-800">
        <Banknote className="w-4 h-4 mt-0.5 shrink-0" />
        This marks the request paid. Press <b className="mx-1">Generate Pin</b> afterwards to issue
        the pin.
      </div>

      <div className="flex justify-end space-x-3 pt-2">
        <button
          type="button"
          onClick={onCloseModal}
          className="px-4 py-2 text-sm font-medium text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50"
        >
          Cancel
        </button>
        <Btn title="Record payment" isLoading={loading} onClick={handleSubmit} />
      </div>
    </form>
  );
};

export default OfflinePaymentForm;
