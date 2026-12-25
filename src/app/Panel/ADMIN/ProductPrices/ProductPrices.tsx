// @ts-nocheck
import { useEffect, useState } from "react";
import { IndianRupee, Save, AlertCircle } from "lucide-react";
import { useActionCall, useGetCall } from "@/hooks";
import { SERVICE } from "@/constants/services";
import Loader from "@/components/ui/Loader";

/**
 * Product price master — one sales price + MRP per promoter level.
 *
 * Every dispatch bills at the price set here for that promoter's level, and
 * the value is copied onto the batch at dispatch. Editing a price therefore
 * affects future invoices only; already-issued ones keep what they charged.
 */
const round2 = (n: number) => Math.round(n * 100) / 100;
const inr = (n: number) =>
  n.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/**
 * Reference figures for a level's whole pack, from the per-product prices.
 * Sales total mirrors InvoiceBuilder::money (qty x rate, +9% CGST +9% SGST,
 * rounded to the rupee). Only a check for the admin: the pack price itself
 * is whatever they enter.
 */
function packReference(row: any) {
  const size = Number(row?.pack_size ?? 0);
  const rate = Number(row?.price);
  const mrp = Number(row?.mrp);
  if (!(size > 0)) return null;
  const taxable = round2(size * round2(rate || 0));
  const gstHalf = round2(taxable * 0.09);
  const salesTotal = Math.round(round2(taxable + gstHalf * 2));
  return {
    size,
    taxable: rate > 0 ? taxable : null,
    salesTotal: rate > 0 ? salesTotal : null,
    mrpTotal: mrp > 0 ? round2(size * mrp) : null,
  };
}

export default function ProductPrices() {
  const { data, loading, fetchApi } = useGetCall(SERVICE.PRODUCT_PRICES);
  const { Post: savePrice, loading: saving } = useActionCall(
    SERVICE.PRODUCT_PRICES_UPSERT
  );

  const [rows, setRows] = useState<any[]>([]);
  const [savingLevel, setSavingLevel] = useState<number | null>(null);

  useEffect(() => {
    if (Array.isArray(data?.data)) setRows(data.data);
  }, [data]);

  const setField = (level: number, field: string, value: any) =>
    setRows((prev) =>
      prev.map((r) => (r.level === level ? { ...r, [field]: value } : r))
    );

  const save = async (row: any) => {
    setSavingLevel(row.level);
    try {
      const resp = await savePrice(
        {
          level: row.level,
          product_name: row.product_name,
          price: Number(row.price),
          mrp: Number(row.mrp),
          pack_price:
            row.pack_price === "" || row.pack_price == null
              ? null
              : Number(row.pack_price),
        },
        `${row.level_label} price saved`
      );
      if (resp) fetchApi({});
    } finally {
      setSavingLevel(null);
    }
  };

  if (loading) return <Loader />;

  const unset = rows.filter((r) => !r.configured).length;
  const noPack = rows.filter((r) => !(Number(r.pack_price) > 0)).length;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-2">
          <IndianRupee className="w-7 h-7 text-emerald-600" />
          Product Price
        </h1>
        <p className="mt-2 text-gray-600">
          Sales Price and MRP are per product. The Sales Price is without
          tax: every plan-product dispatch bills sales price × quantity, then
          adds 18% GST (9% CGST + 9% SGST) on top, and the invoice is built
          from it.
        </p>
        <p className="mt-1 text-gray-600">
          <span className="font-medium text-gray-800">Total Pack Price</span>{" "}
          is the full price of the whole pack: the exact amount a promoter
          pays (online or cash). It is not worked out from the sales price, and
          invoices are not affected.
        </p>
      </div>

      {unset > 0 ? (
        <div className="mb-4 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>
            {unset} level{unset > 1 ? "s have" : " has"} no price set. A batch
            at that level can't be dispatched until it does.
          </span>
        </div>
      ) : null}

      {noPack > 0 ? (
        <div className="mb-4 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>
            {noPack} level{noPack > 1 ? "s have" : " has"} no total pack
            price. Promoters at that level can't pay for their pack until it
            is set.
          </span>
        </div>
      ) : null}

      <div className="bg-white shadow-sm rounded-xl border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[960px]">
            <thead className="bg-gray-50">
              <tr className="text-left text-xs font-semibold uppercase tracking-wide text-gray-500">
                <th className="px-4 py-3">Promoter Level</th>
                <th className="px-4 py-3">Product Name</th>
                <th className="px-4 py-3">Sales Price / product, excl. GST (₹)</th>
                <th className="px-4 py-3">MRP / product (₹)</th>
                <th className="px-4 py-3">Total Pack Price — full pack (₹)</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {rows.map((row) => (
                <tr key={row.level} className="align-middle">
                  <td className="px-4 py-3">
                    <div className="text-sm font-medium text-gray-900">
                      {row.level_label}
                    </div>
                    {!row.configured ? (
                      <span className="mt-0.5 inline-flex items-center rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                        Not set
                      </span>
                    ) : null}
                  </td>
                  <td className="px-4 py-3">
                    <input
                      type="text"
                      value={row.product_name ?? ""}
                      onChange={(e) =>
                        setField(row.level, "product_name", e.target.value)
                      }
                      className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
                    />
                  </td>
                  <td className="px-4 py-3">
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={row.price ?? ""}
                      onChange={(e) =>
                        setField(row.level, "price", e.target.value)
                      }
                      className="w-32 rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
                    />
                  </td>
                  <td className="px-4 py-3">
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={row.mrp ?? ""}
                      onChange={(e) =>
                        setField(row.level, "mrp", e.target.value)
                      }
                      className="w-32 rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
                    />
                  </td>
                  <td className="px-4 py-3">
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      placeholder="Not set"
                      value={row.pack_price ?? ""}
                      onChange={(e) =>
                        setField(row.level, "pack_price", e.target.value)
                      }
                      className="w-36 rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
                    />
                    {(() => {
                      const ref = packReference(row);
                      if (!ref) return null;
                      return (
                        <div className="mt-1 text-[11px] leading-snug text-gray-500">
                          Pack = {ref.size} product{ref.size > 1 ? "s" : ""}
                          {ref.salesTotal !== null ? (
                            <>
                              {" "}· sales price ₹{inr(ref.taxable)} + 18% GST = ₹
                              {inr(ref.salesTotal)}
                            </>
                          ) : null}
                          {ref.mrpTotal !== null ? (
                            <> · MRP total ₹{inr(ref.mrpTotal)}</>
                          ) : null}
                        </div>
                      );
                    })()}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => save(row)}
                      disabled={saving}
                      className="inline-flex items-center rounded-lg bg-gradient-to-r from-blue-600 to-indigo-600 px-3 py-2 text-xs font-semibold text-white hover:from-blue-700 hover:to-indigo-700 disabled:opacity-50"
                    >
                      <Save className="mr-1.5 h-3.5 w-3.5" />
                      {savingLevel === row.level ? "Saving…" : "Save"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
