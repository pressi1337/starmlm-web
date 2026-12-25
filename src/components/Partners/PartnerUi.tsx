import { useEffect, useState } from "react";
import { ImageOff, X, ChevronLeft, ChevronRight } from "lucide-react";
import Swal from "sweetalert2";
import { formatINR } from "@/utils/money";
import type { ApiJson } from "@/components/Partners/types";

/**
 * Pieces shared by the admin Partners screens and the partner portal.
 * Nothing here knows which token is in use: callers pass a loader.
 */

/** Drop empty filter values so search_param only carries real filters. */
export const cleanFilter = (filter: Record<string, ApiJson> = {}) => {
  const out: Record<string, ApiJson> = {};
  Object.entries(filter ?? {}).forEach(([k, v]) => {
    if (v !== "" && v !== null && v !== undefined) out[k] = v;
  });
  return out;
};

/** List query with empty filters removed (same shape useGetCall expects). */
export const listQuery = (filter: ApiJson) => ({
  ...filter,
  filter: cleanFilter(filter?.filter),
});

const PURCHASE_STATUS_CLS: Record<string, string> = {
  pending: "bg-amber-100 text-amber-800",
  approved: "bg-green-100 text-green-800",
  rejected: "bg-red-100 text-red-800",
};

export const PurchaseStatusBadge = ({ status }: { status?: string }) => (
  <span
    className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold capitalize ${
      PURCHASE_STATUS_CLS[status ?? ""] ?? "bg-gray-100 text-gray-700"
    }`}
  >
    {status ?? "-"}
  </span>
);

export const TXN_TYPE_LABEL: Record<string, string> = {
  recharge: "Recharge",
  commission_debit: "Commission debit",
  commission_reversal: "Commission reversal",
  adjustment: "Adjustment",
  withdrawal: "Withdrawal",
};

export const TxnTypeBadge = ({ type }: { type?: string }) => {
  const cls =
    type === "recharge"
      ? "bg-blue-100 text-blue-800"
      : type === "commission_debit"
      ? "bg-orange-100 text-orange-800"
      : type === "commission_reversal"
      ? "bg-emerald-100 text-emerald-800"
      : type === "withdrawal"
      ? "bg-rose-100 text-rose-800"
      : type === "adjustment"
      ? "bg-amber-100 text-amber-800"
      : "bg-gray-100 text-gray-700";
  return (
    <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-semibold ${cls}`}>
      {TXN_TYPE_LABEL[type ?? ""] ?? type ?? "-"}
    </span>
  );
};

/** Signed amount: credits green with +, debits red with −. */
export const SignedAmount = ({ amount, direction }: { amount: string; direction: string }) => (
  <span
    className={`font-semibold whitespace-nowrap ${
      direction === "credit" ? "text-green-700" : "text-red-700"
    }`}
  >
    {direction === "credit" ? "+ " : "− "}
    {formatINR(amount)}
  </span>
);

export const SourceBadge = ({ source }: { source?: string }) => (
  <span
    className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium ${
      source === "starpoint" ? "bg-purple-100 text-purple-800" : "bg-sky-100 text-sky-800"
    }`}
  >
    {source === "starpoint" ? "Starpoint" : "App"}
  </span>
);

/**
 * Bill photos are private: each one is fetched with the caller's token and
 * shown from an object URL. `load(index)` returns the image blob or null.
 */
export const BillGallery = ({
  count,
  load,
}: {
  count: number;
  load: (index: number) => Promise<Blob | null>;
}) => {
  const [urls, setUrls] = useState<(string | null)[]>([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState<number | null>(null);

  useEffect(() => {
    let alive = true;
    const made: string[] = [];
    (async () => {
      if (!count) return;
      setLoading(true);
      const out: (string | null)[] = [];
      for (let i = 0; i < count; i++) {
        try {
          const blob = await load(i);
          const u = blob ? URL.createObjectURL(blob) : null;
          if (u) made.push(u);
          out.push(u);
        } catch {
          out.push(null);
        }
      }
      if (alive) {
        setUrls(out);
        setLoading(false);
      }
    })();
    return () => {
      alive = false;
      made.forEach((u) => URL.revokeObjectURL(u));
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [count]);

  if (!count) {
    return <p className="text-sm text-gray-500">No bill images (recorded automatically).</p>;
  }
  if (loading) {
    return <p className="text-sm text-gray-500">Loading {count} bill image(s)...</p>;
  }

  return (
    <>
      <div className="flex flex-wrap gap-3">
        {urls.map((u, i) =>
          u ? (
            <button
              key={i}
              type="button"
              onClick={() => setOpen(i)}
              className="w-28 h-28 rounded-lg overflow-hidden border border-gray-200 hover:ring-2 hover:ring-blue-500"
              title={`Bill ${i + 1}`}
            >
              <img src={u} alt={`Bill ${i + 1}`} className="w-full h-full object-cover" />
            </button>
          ) : (
            <div
              key={i}
              className="w-28 h-28 rounded-lg border border-dashed border-gray-300 flex flex-col items-center justify-center text-xs text-gray-500"
            >
              <ImageOff className="w-5 h-5 mb-1" />
              Not available
            </div>
          )
        )}
      </div>
      {open !== null && urls[open] && (
        <div className="fixed inset-0 z-[60] bg-black/80 flex items-center justify-center p-4">
          <button
            type="button"
            className="absolute top-4 right-4 text-white"
            onClick={() => setOpen(null)}
            aria-label="Close"
          >
            <X className="w-8 h-8" />
          </button>
          {open > 0 && (
            <button
              type="button"
              className="absolute left-4 text-white"
              onClick={() => setOpen(open - 1)}
              aria-label="Previous"
            >
              <ChevronLeft className="w-10 h-10" />
            </button>
          )}
          <img
            src={urls[open] as string}
            alt={`Bill ${open + 1}`}
            className="max-h-[90vh] max-w-[90vw] object-contain"
          />
          {open < urls.length - 1 && (
            <button
              type="button"
              className="absolute right-4 text-white"
              onClick={() => setOpen(open + 1)}
              aria-label="Next"
            >
              <ChevronRight className="w-10 h-10" />
            </button>
          )}
        </div>
      )}
    </>
  );
};

/** Label / value row for detail panels. */
export const DetailRow = ({ label, value }: { label: string; value: ApiJson }) => (
  <div className="flex justify-between gap-4 py-1.5 border-b border-gray-100 last:border-0">
    <span className="text-sm text-gray-500 shrink-0">{label}</span>
    <span className="text-sm text-gray-900 text-right break-all">{value ?? "-"}</span>
  </div>
);

/** House-styled SweetAlert (same classes as the other admin confirms). */
export const partnerSwal = Swal.mixin({
  customClass: {
    confirmButton:
      "bg-blue-600 hover:bg-blue-700 text-white font-medium px-4 py-2 rounded-md shadow-sm ml-3",
    cancelButton:
      "bg-gray-100 hover:bg-gray-200 text-gray-800 font-medium px-4 py-2 rounded-md shadow-sm",
    popup: "rounded-xl shadow-2xl border border-gray-200 bg-white p-6",
    title: "text-lg font-semibold text-gray-800",
    htmlContainer: "text-gray-600",
  },
  buttonsStyling: false,
});
