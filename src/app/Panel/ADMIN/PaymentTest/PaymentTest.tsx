import { useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { CheckCircle2, XCircle, AlertTriangle, CreditCard, RefreshCw, ShieldCheck, ExternalLink } from "lucide-react";
import { useGetCall, useActionCall } from "@/hooks";

/**
 * Super-admin page to try the Omniware (Federal Bank) payment gateway end to
 * end: create a hosted payment page, pay on it, and see the verified result
 * when the gateway sends the browser back here (?order_id=...&result=...).
 *
 * Nothing is stored — the backend is stateless for this page. The API key and
 * SALT never reach the browser; only masked versions are shown.
 */

const RESULT_STYLE: Record<string, { label: string; cls: string; Icon: any }> = {
  success: { label: "Payment successful", cls: "bg-green-50 border-green-200 text-green-800", Icon: CheckCircle2 },
  failed: { label: "Payment failed", cls: "bg-red-50 border-red-200 text-red-800", Icon: XCircle },
  unverified: { label: "Response could NOT be verified (hash mismatch) — do not trust it", cls: "bg-amber-50 border-amber-200 text-amber-800", Icon: AlertTriangle },
  unknown: { label: "Unknown result", cls: "bg-gray-50 border-gray-200 text-gray-800", Icon: AlertTriangle },
};

const FIELD_LABELS: Record<string, string> = {
  order_id: "Order ID",
  response_code: "Response code",
  response_message: "Message",
  error_desc: "Error",
  transaction_id: "Transaction ID",
  amount: "Amount",
  payment_mode: "Payment mode",
  payment_channel: "Channel",
  payment_datetime: "Paid at",
  mode: "Gateway mode",
  verified: "Hash verified",
};

const initialForm = {
  amount: "2", // lowest amount the live merchant account accepts
  name: "",
  email: "",
  phone: "",
  city: "Ambur",
  zip_code: "635802",
  description: "Payment gateway test",
};

export default function PaymentTest() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { data: cfgData, loading: cfgLoading } = useGetCall("PAYMENT_TEST_CONFIG");
  const { Post, loading: initiating, error: formErrors } = useActionCall("PAYMENT_TEST_INITIATE");
  const { data: statusData, loading: statusLoading, fetchApi: fetchStatus } = useGetCall("PAYMENT_TEST_STATUS", { avoidFetch: true });

  const [form, setForm] = useState(initialForm);
  const cfg = cfgData?.data;

  // Result handed back by the gateway return (already hash-checked server-side).
  const returned = useMemo(() => {
    const orderId = searchParams.get("order_id");
    if (!orderId) return null;
    const out: Record<string, string> = {};
    searchParams.forEach((v, k) => (out[k] = v));
    return out;
  }, [searchParams]);

  const fieldErr = (k: string) => (formErrors && typeof formErrors === "object" ? formErrors[k] : null);
  const set = (k: string) => (e: any) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const onPay = async (e: any) => {
    e.preventDefault();
    const res = await Post({ ...form, return_origin: window.location.origin }, "");
    const url = res?.data?.payment_url;
    if (url) {
      // Same tab: the gateway sends the browser back to this page afterwards.
      window.location.href = url;
    }
  };

  const checkStatus = (orderId: string) => fetchStatus({ key: orderId });

  const resultStyle = returned ? RESULT_STYLE[returned.result] ?? RESULT_STYLE.unknown : null;

  return (
    <div className="p-4 sm:p-6 space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
          <CreditCard className="w-6 h-6 text-indigo-600" /> Payment Test
        </h1>
        <p className="text-sm text-gray-600 mt-1">
          Try the Omniware payment gateway end to end. Nothing is saved; this page is only for testing.
        </p>
      </div>

      {/* Gateway setup */}
      <div className="bg-white rounded-xl border border-gray-200 p-5">
        <h2 className="font-semibold text-gray-900 mb-3">Gateway setup</h2>
        {cfgLoading ? (
          <p className="text-sm text-gray-500">Loading…</p>
        ) : cfg ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2 text-sm">
            <Row label="Provider" value={cfg.provider} />
            <Row
              label="Mode"
              value={
                <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${cfg.mode === "LIVE" ? "bg-red-100 text-red-700" : "bg-blue-100 text-blue-700"}`}>
                  {cfg.mode === "LIVE" ? "LIVE — real money" : "TEST — no money moves"}
                </span>
              }
            />
            <Row label="Configured" value={cfg.configured ? "Yes" : "No — set OMNIWARE_API_KEY / OMNIWARE_SALT in the API .env"} />
            <Row label="API" value={cfg.api_url} />
            <Row label="API key" value={<code>{cfg.api_key_masked ?? "—"}</code>} />
            <Row label="SALT" value={<code>{cfg.salt_masked ?? "—"}</code>} />
            <Row label="Return URL" value={<code className="break-all">{cfg.return_url}</code>} />
            <Row
              label="Dashboard"
              value={
                <a href={cfg.dashboard_url} target="_blank" rel="noopener noreferrer" className="text-indigo-600 inline-flex items-center gap-1">
                  {cfg.dashboard_url} <ExternalLink className="w-3 h-3" />
                </a>
              }
            />
          </div>
        ) : (
          <p className="text-sm text-red-600">Could not load the gateway setup.</p>
        )}
      </div>

      {/* Result after returning from the gateway */}
      {returned && resultStyle && (
        <div className={`rounded-xl border p-5 ${resultStyle.cls}`}>
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 font-semibold">
              <resultStyle.Icon className="w-5 h-5" /> {resultStyle.label}
            </div>
            <button onClick={() => setSearchParams({})} className="text-xs underline">
              Clear
            </button>
          </div>
          <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1 text-sm">
            {Object.entries(FIELD_LABELS).map(([k, label]) =>
              returned[k] ? <Row key={k} label={label} value={k === "verified" ? (returned[k] === "1" ? "Yes" : "No") : returned[k]} /> : null
            )}
          </div>
          <button
            onClick={() => checkStatus(returned.order_id)}
            disabled={statusLoading && !!statusData}
            className="mt-4 inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white border text-sm font-medium hover:bg-gray-50"
          >
            <RefreshCw className="w-4 h-4" /> Re-check with gateway
          </button>
          {statusData?.data && (
            <pre className="mt-3 text-xs bg-white/70 rounded-lg p-3 overflow-auto">
              {JSON.stringify(statusData.data, null, 2)}
            </pre>
          )}
          <p className="mt-2 text-xs opacity-80">
            Re-check uses Omniware's status API, which only answers from the API server's whitelisted IP.
          </p>
        </div>
      )}

      {/* Start a payment */}
      <form onSubmit={onPay} className="bg-white rounded-xl border border-gray-200 p-5 space-y-4">
        <h2 className="font-semibold text-gray-900">Start a test payment</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input label="Amount (₹)" type="number" min="1" step="0.01" value={form.amount} onChange={set("amount")} error={fieldErr("amount")} />
          <Input label="Payer name" value={form.name} onChange={set("name")} error={fieldErr("name")} />
          <Input label="Email" type="email" value={form.email} onChange={set("email")} error={fieldErr("email")} />
          <Input label="Phone (10 digits)" value={form.phone} onChange={set("phone")} error={fieldErr("phone")} maxLength={10} />
          <Input label="City" value={form.city} onChange={set("city")} error={fieldErr("city")} />
          <Input label="PIN code" value={form.zip_code} onChange={set("zip_code")} error={fieldErr("zip_code")} maxLength={6} />
          <div className="sm:col-span-2">
            <Input label="Description" value={form.description} onChange={set("description")} error={fieldErr("description")} />
          </div>
        </div>

        {cfg?.mode === "LIVE" && (
          <div className="flex items-start gap-2 text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg p-3">
            <AlertTriangle className="w-4 h-4 mt-0.5 flex-shrink-0" />
            The gateway is in LIVE mode: paying will take real money from the card/UPI used.
          </div>
        )}

        <button
          type="submit"
          disabled={initiating || !cfg?.configured}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-indigo-600 text-white font-semibold hover:bg-indigo-700 disabled:opacity-50"
        >
          <ShieldCheck className="w-4 h-4" />
          {initiating ? "Creating payment page…" : `Pay ₹${form.amount || 0} on gateway`}
        </button>
      </form>
    </div>
  );
}

function Row({ label, value }: { label: string; value: any }) {
  return (
    <div className="flex gap-2">
      <span className="text-gray-500 min-w-[110px]">{label}</span>
      <span className="font-medium break-all">{value}</span>
    </div>
  );
}

function Input({ label, error, ...props }: any) {
  return (
    <label className="block text-sm">
      <span className="text-gray-700 font-medium">{label}</span>
      <input
        {...props}
        className={`mt-1 w-full rounded-lg border px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500 ${error ? "border-red-400" : "border-gray-300"}`}
      />
      {error && <span className="text-xs text-red-600">{error}</span>}
    </label>
  );
}
