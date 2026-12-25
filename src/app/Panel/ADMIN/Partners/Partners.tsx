import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Plus, Edit, Trash2, Store, Wallet, ListOrdered, Power, ArrowLeftRight } from "lucide-react";
import { useActionCall, useGetCall, useQueryParams } from "@/hooks";
import { MODAL_OPEN } from "@/constants/others";
import { SERVICE } from "@/constants/services";
import DataTable from "@/components/DataTable";
import FilterTab from "@/components/FilterTab";
import PartnerFormModal from "@/components/FormModals/PartnerModal/PartnerFormModal";
import PartnerRechargeModal from "@/components/FormModals/PartnerModal/PartnerRechargeModal";
import PartnerAdjustModal from "@/components/FormModals/PartnerModal/PartnerAdjustModal";
import { listQuery, partnerSwal } from "@/components/Partners/PartnerUi";
import { formatINR } from "@/utils/money";
import { deletePartner } from "./adminPartnerApi";
import type { ApiJson, ListFilter, PartnerRow, TableColumn } from "@/components/Partners/types";

/**
 * Partners: external stores (and Starpoint itself) that pre-pay a wallet from
 * which SUW takes a commission on member purchases. Super-admin, or a
 * sub-admin with the `partners` permission.
 */
export default function Partners() {
  const { defaultFilter, updateSearchParam, searchParams } = useQueryParams();
  const Modal = searchParams.get("Modal") || undefined;
  const [filter, setFilter] = useState({ ...defaultFilter });
  const [rechargeFor, setRechargeFor] = useState<ApiJson>(null);
  const [adjustFor, setAdjustFor] = useState<ApiJson>(null);

  const { loading, setQuery, data } = useGetCall(SERVICE.PARTNERS, { avoidFetch: true });
  const { Patch: ToggleStatus, loading: toggling } = useActionCall(SERVICE.PARTNER_STATUS_UPDATE);

  const refresh = () => setQuery(listQuery(filter));

  useEffect(() => {
    refresh();
  }, [filter]);

  const handleToggle = async (row: ApiJson) => {
    const next = Number(row.is_active) === 1 ? 0 : 1;
    if (!next) {
      const r = await partnerSwal.fire({
        title: `Deactivate ${row.company_name}?`,
        text: "The partner is signed out of the portal, cannot log in, and members can no longer raise purchases for it.",
        icon: "warning",
        showCancelButton: true,
        confirmButtonText: "Deactivate",
        reverseButtons: true,
      });
      if (!r.isConfirmed) return;
    }
    const resp = await ToggleStatus({ id: row.id, is_active: next }, next ? "Partner activated" : "Partner deactivated");
    if (resp) refresh();
  };

  const handleDelete = async (row: ApiJson) => {
    const r = await partnerSwal.fire({
      title: `Delete ${row.company_name}?`,
      text: "Only a partner with a zero wallet and no pending purchases can be deleted. Its link code is released.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Delete",
      reverseButtons: true,
    });
    if (r.isConfirmed && (await deletePartner(row.id))) refresh();
  };

  const Columns: TableColumn<PartnerRow>[] = [
    {
      title: "Partner",
      key: "company_name",
      render: (_: unknown, row: PartnerRow) => (
        <div className="flex items-center gap-3">
          {row.logo_url ? (
            <img src={row.logo_url} alt="" className="w-9 h-9 rounded-lg object-cover border" />
          ) : (
            <span className="w-9 h-9 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
              <Store className="w-4 h-4" />
            </span>
          )}
          <div>
            <div className="text-sm font-medium text-gray-900">{row.company_name}</div>
            <div className="text-xs text-gray-500">
              {row.partner_code} · {row.username}
            </div>
          </div>
        </div>
      ),
    },
    {
      title: "Contact",
      key: "mobile",
      render: (_: unknown, row: PartnerRow) => (
        <div className="text-sm">
          <div className="text-gray-900">{row.contact_person || "-"}</div>
          <div className="text-xs text-gray-500">{row.mobile || "-"}</div>
        </div>
      ),
    },
    {
      title: "City",
      key: "city",
      render: (_: unknown, row: PartnerRow) => (
        <div className="text-sm text-gray-700">
          {[row.city, row.state].filter(Boolean).join(", ") || "-"}
        </div>
      ),
    },
    {
      title: "Mode",
      key: "mode",
      render: (_: unknown, row: PartnerRow) => (
        <div className="text-sm">
          <span
            className={`inline-flex px-2 py-0.5 rounded-full text-xs font-semibold ${
              row.mode === "auto" ? "bg-purple-100 text-purple-800" : "bg-sky-100 text-sky-800"
            }`}
          >
            {row.mode === "auto" ? "Auto" : "Manual"}
          </span>
          {row.link_code && <div className="text-xs text-gray-500 mt-1">link: {row.link_code}</div>}
        </div>
      ),
    },
    {
      title: "Commission",
      key: "commission_pct",
      render: (_: unknown, row: PartnerRow) => <span className="text-sm font-medium">{row.commission_pct}%</span>,
    },
    {
      title: "Wallet",
      key: "wallet_balance",
      render: (_: unknown, row: PartnerRow) => (
        <span className="text-sm font-semibold text-gray-900 whitespace-nowrap">{formatINR(row.wallet_balance)}</span>
      ),
    },
    {
      title: "Status",
      key: "is_active",
      render: (_: unknown, row: PartnerRow) => (
        <button
          type="button"
          onClick={() => handleToggle(row)}
          disabled={toggling}
          title="Click to activate / deactivate"
          className={`inline-flex items-center px-2 py-1 text-xs font-semibold rounded-full ${
            Number(row.is_active) === 1 ? "bg-green-100 text-green-800" : "bg-gray-200 text-gray-700"
          }`}
        >
          <Power className="w-3 h-3 mr-1" />
          {Number(row.is_active) === 1 ? "Active" : "Inactive"}
        </button>
      ),
    },
    {
      title: "Action",
      key: "action",
      render: (_: unknown, row: PartnerRow) => (
        <div className="flex items-center space-x-2">
          <button
            onClick={() => setRechargeFor(row)}
            className="text-green-600 hover:text-green-800 p-1"
            title="Recharge wallet"
          >
            <Wallet className="w-4 h-4" />
          </button>
          <button
            onClick={() => setAdjustFor(row)}
            className="text-amber-600 hover:text-amber-800 p-1"
            title="Wallet adjustment / withdrawal"
          >
            <ArrowLeftRight className="w-4 h-4" />
          </button>
          <Link
            to={`/portal/admin/partner-transactions?partner_id=${row.id}`}
            className="text-sky-600 hover:text-sky-800 p-1"
            title="Wallet transactions"
          >
            <ListOrdered className="w-4 h-4" />
          </Link>
          <button
            onClick={() => updateSearchParam({ options: { Modal: MODAL_OPEN.PARTNER_MODAL, Edit: String(row.id) } })}
            className="text-indigo-600 hover:text-indigo-900 p-1"
            title="Edit"
          >
            <Edit className="w-4 h-4" />
          </button>
          <button onClick={() => handleDelete(row)} className="text-red-600 hover:text-red-900 p-1" title="Delete">
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div className="mb-8 flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-2">
            <Store className="w-7 h-7 text-blue-600" />
            Partners
          </h1>
          <p className="mt-2 text-gray-600">
            Partner stores, their commission and prepaid wallet. Members' purchases at a partner
            are charged a commission from this wallet when approved.
          </p>
        </div>
        <button
          onClick={() => updateSearchParam({ options: { Modal: MODAL_OPEN.PARTNER_MODAL } })}
          className="inline-flex items-center px-4 py-2 border border-transparent rounded-lg shadow-sm text-sm font-medium text-white bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700"
        >
          <Plus className="w-4 h-4 mr-2" />
          Add Partner
        </button>
      </div>

      <FilterTab
        filter={filter}
        setFilter={setFilter}
        TABLE_FILTER={["SEARCH", "PARTNER_MODE", "ACTIVE_STATUS", "FROM_DATE_GENERIC", "TO_DATE_GENERIC"]}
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

      {Modal === MODAL_OPEN.PARTNER_MODAL && <PartnerFormModal recoilApi={refresh} />}
      {rechargeFor && (
        <PartnerRechargeModal partner={rechargeFor} onClose={() => setRechargeFor(null)} onDone={refresh} />
      )}
      {adjustFor && (
        <PartnerAdjustModal partner={adjustFor} onClose={() => setAdjustFor(null)} onDone={refresh} />
      )}
    </div>
  );
}
