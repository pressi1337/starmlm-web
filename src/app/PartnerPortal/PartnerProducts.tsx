import { useState } from "react";
import toast from "react-hot-toast";
import { Edit, Package, Plus, Power, Trash2 } from "lucide-react";
import { useQueryParams } from "@/hooks";
import { SERVICE } from "@/constants/services";
import DataTable from "@/components/DataTable";
import FilterTab from "@/components/FilterTab";
import { partnerSwal } from "@/components/Partners/PartnerUi";
import { formatINR } from "@/utils/money";
import { usePartnerAuth, usePartnerList } from "./partnerAuth";
import PartnerProductForm from "./PartnerProductForm";
import type { ApiJson, ListFilter, ProductRow, TableColumn } from "@/components/Partners/types";

/** The store's catalogue, shown read-only to SUW members (no buying in SUW). */
export default function PartnerProducts() {
  const { defaultFilter } = useQueryParams();
  const { request } = usePartnerAuth();
  const [filter, setFilter] = useState({ ...defaultFilter });
  const { data, loading, reload } = usePartnerList(SERVICE.PARTNER_PRODUCTS, filter);
  // undefined = closed, null = new, object = edit
  const [editing, setEditing] = useState<ApiJson>(undefined);
  const [toggling, setToggling] = useState<number | null>(null);

  const openEdit = async (row: ApiJson) => {
    const r = await request(`${SERVICE.PARTNER_PRODUCTS}/${row.id}`);
    if (r.ok) setEditing(r.body?.data);
    else if (r.status !== 401) toast.error(r.body?.message ?? "Product not found");
  };

  const toggle = async (row: ApiJson) => {
    setToggling(row.id);
    const next = Number(row.is_active) === 1 ? 0 : 1;
    const r = await request(SERVICE.PARTNER_PRODUCT_STATUS_UPDATE, { method: "PATCH", json: { id: row.id, is_active: next } });
    setToggling(null);
    if (r.ok) {
      toast.success(next ? "Product is visible to members" : "Product hidden from members");
      reload();
    } else if (r.status !== 401) toast.error(r.body?.message ?? "Could not update status");
  };

  const remove = async (row: ApiJson) => {
    const c = await partnerSwal.fire({
      title: `Delete ${row.name}?`,
      text: "Members will no longer see it.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Delete",
      reverseButtons: true,
    });
    if (!c.isConfirmed) return;
    const r = await request(`${SERVICE.PARTNER_PRODUCTS}/${row.id}`, { method: "DELETE" });
    if (r.ok) {
      toast.success("Product deleted");
      reload();
    } else if (r.status !== 401) toast.error(r.body?.message ?? "Could not delete the product");
  };

  const Columns: TableColumn<ProductRow>[] = [
    {
      title: "Product",
      key: "name",
      render: (_: unknown, row: ProductRow) => (
        <div className="flex items-center gap-3">
          {row.image_urls?.[0] ? (
            <img src={row.image_urls[0]} alt="" className="w-12 h-12 rounded-lg object-cover border" />
          ) : (
            <span className="w-12 h-12 rounded-lg bg-gray-100" />
          )}
          <div>
            <div className="text-sm font-medium text-gray-900">{row.name}</div>
            <div className="text-xs text-gray-500">
              {row.pack_label} · {row.images?.length ?? 0} image(s)
            </div>
          </div>
        </div>
      ),
    },
    { title: "MRP", key: "mrp", render: (_: unknown, row: ProductRow) => <span className="text-sm text-gray-500 line-through whitespace-nowrap">{formatINR(row.mrp)}</span> },
    { title: "Sale Price", key: "sale_price", render: (_: unknown, row: ProductRow) => <span className="text-sm font-semibold whitespace-nowrap">{formatINR(row.sale_price)}</span> },
    { title: "Added", key: "created_at", render: (_: unknown, row: ProductRow) => <span className="text-sm">{row.created_at_formatted}</span> },
    {
      title: "Status",
      key: "is_active",
      render: (_: unknown, row: ProductRow) => (
        <button
          type="button"
          onClick={() => toggle(row)}
          disabled={toggling === row.id}
          className={`inline-flex items-center px-2 py-1 text-xs font-semibold rounded-full ${
            Number(row.is_active) === 1 ? "bg-green-100 text-green-800" : "bg-gray-200 text-gray-700"
          }`}
          title="Click to show / hide"
        >
          <Power className="w-3 h-3 mr-1" />
          {Number(row.is_active) === 1 ? "Active" : "Inactive"}
        </button>
      ),
    },
    {
      title: "Action",
      key: "action",
      render: (_: unknown, row: ProductRow) => (
        <div className="flex items-center space-x-2">
          <button onClick={() => openEdit(row)} className="text-indigo-600 hover:text-indigo-900 p-1" title="Edit">
            <Edit className="w-4 h-4" />
          </button>
          <button onClick={() => remove(row)} className="text-red-600 hover:text-red-900 p-1" title="Delete">
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div className="mb-6 flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <Package className="w-6 h-6 text-blue-600" /> Products
          </h1>
          <p className="mt-1 text-gray-600 text-sm">Active products are shown to StarUpWorld members in their app.</p>
        </div>
        <button
          onClick={() => setEditing(null)}
          className="inline-flex items-center px-4 py-2 rounded-lg shadow-sm text-sm font-medium text-white bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700"
        >
          <Plus className="w-4 h-4 mr-2" /> Add Product
        </button>
      </div>

      <FilterTab filter={filter} setFilter={setFilter} TABLE_FILTER={["SEARCH", "ACTIVE_STATUS"]} />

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

      {editing !== undefined && (
        <PartnerProductForm product={editing ?? undefined} onClose={() => setEditing(undefined)} onSaved={reload} />
      )}
    </div>
  );
}
