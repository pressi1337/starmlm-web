import React, { useState, useEffect } from "react";
import {
  Clock,
  CheckCircle,
  XCircle,
  User,
  Smartphone,
  CircleX,
  Download,
  Banknote,
  RotateCcw,
  Lock,
  Eye,
} from "lucide-react";
import { useActionCall, useGetCall, useQueryParams } from "@/hooks";
import { OPTIONS } from "@/constants/others";
import { SERVICE } from "@/constants/services";
import DataTable from "@/components/DataTable";
import Swal from "sweetalert2";
import FilterTab from "@/components/FilterTab";
import CopyClipBoard from "@/components/CopyClip";
import AdminPinFormModal from "@/components/FormModals/AdminGeneratePinModal/AdminPinFormModal";
import OfflinePaymentFormModal from "@/components/FormModals/OfflinePaymentModal/OfflinePaymentFormModal";
import RefundFormModal from "@/components/FormModals/RefundModal/RefundFormModal";
import PaymentDetailsModal from "@/components/FormModals/PaymentDetailsModal/PaymentDetailsModal";
import UIHelpers from "@/utils/UIhelper";
import Lib from "@/utils/Lib";

export default function PROMOTIONVIDEOS() {
  const getStatusBadge = (status) => {
    const badges = {
      0: {
        color: "bg-yellow-100 text-yellow-800",
        icon: Clock,
        text: "Pending Review",
      },
      1: {
        color: "bg-green-100 text-green-800",
        icon: CheckCircle,
        text: "Pin Generated",
      },
      2: {
        color: "bg-blue-100 text-blue-800",
        icon: CheckCircle,
        text: "Pin Activated",
      },
      3: { color: "bg-red-100 text-red-800", icon: CircleX, text: "Rejected" },
      4: { color: "bg-gray-200 text-gray-700", icon: CircleX, text: "Closed" },
    };
    const badge = badges[status] || badges[0];
    const Icon = badge.icon;

    return (
      <span
        className={`inline-flex items-center px-3 py-1 text-sm font-medium rounded-full whitespace-nowrap ${badge.color}`}
      >
        <Icon className="w-4 h-4 mr-1" />
        {badge.text}
      </span>
    );
  };
  const Columns: any = [
    {
      title: "User",
      key: "id",
      sortable: true,
      render: (index: any, row: any) => {
        return (
          <div className="flex items-center">
            <div className="w-10 h-10 bg-gradient-to-r from-green-600 to-yellow-600 rounded-full flex items-center justify-center">
              <User className="w-5 h-5 text-white" />
            </div>
            <div className="ml-4">
              <div className="text-sm font-medium text-gray-900">
                {row?.user?.username}
              </div>
              {row?.user?.customer_id && (
                <div className="text-xs text-emerald-700">
                  Customer ID:{" "}
                  <span className="font-mono font-semibold">
                    {row.user.customer_id}
                  </span>
                </div>
              )}
              <div className="text-sm text-gray-500 flex items-center">
                <Smartphone className="w-3 h-3 mr-1" />
                 {row?.user?.mobile ? <CopyClipBoard text={row?.user?.mobile} /> : "-"}
              </div>
            </div>
          </div>
        );
      },
    },
    {
      title: "Level Upgrade",
      key: "level_upgrade",
      render: (index: any, row: any) => (
        <div>
          <div
            className={`text-sm font-medium text-gray-900 whitespace-nowrap ${
              OPTIONS.PROMOTER_LEVEL[row.level].color
            }`}
            title={row.level}
          >
            {OPTIONS.PROMOTER_LEVEL[row.level].label}
          </div>
        </div>
      ),
    },
    {
      title: "Request Date",
      key: "created_at",
      sortable: true,

      render: (index: any, row: any) => (
        <div>
          <div className="text-sm font-medium text-gray-900 whitespace-nowrap">
            {UIHelpers.DateFormat(row?.created_at)}
          </div>
        </div>
      ),
    },
    {
      title: "Activated Date",
      key: "activated_at",
      sortable: true,
      render: (index: any, row: any) => (
        <div>
          <div className="text-sm font-medium text-gray-900 whitespace-nowrap">
            {UIHelpers.DateFormat(row?.activated_at)}
          </div>
        </div>
      ),
    },
    {
      title: "Pin Generated Date",
      key: "pin_generated_at",
      sortable: true,
      render: (index: any, row: any) => (
        <div>
          <div className="text-sm font-medium text-gray-900 whitespace-nowrap">
            {UIHelpers.DateFormat(row?.pin_generated_at)}
          </div>
        </div>
      ),
    },
    {
      title: "PIN",
      key: "pin",
      render: (index: any, row: any) => (
        <div>
          <div className="text-sm font-medium text-gray-900">
            {row?.pin ? <CopyClipBoard text={row?.pin} /> : "-"}
          </div>
        </div>
      ),
    },
    {
      // The plan payment behind this request. A pin cannot be generated until
      // this says Paid — online payments issue the pin themselves, and a cash
      // collection is recorded here first.
      title: "Payment",
      key: "payment",
      render: (index: any, row: any) => (
        <div className="whitespace-nowrap flex items-start gap-2">
        <div>
          {row?.is_refunded ? (
            <>
              <span className="inline-flex items-center px-2.5 py-0.5 text-xs font-semibold rounded-full bg-orange-100 text-orange-800">
                <RotateCcw className="w-3 h-3 mr-1" /> Refunded
              </span>
              <div className="text-xs text-gray-700 mt-1">
                {Lib.formatAmount(row?.payment?.amount ?? 0)}
                <span className="ml-1 text-[11px] text-orange-700">
                  ({row?.payment?.refund_mode === "GATEWAY" ? "gateway" : row?.payment?.refund_mode})
                </span>
              </div>
              {row?.payment?.refund_reference && (
                <div className="text-[11px] text-gray-400 font-mono">{row.payment.refund_reference}</div>
              )}
            </>
          ) : row?.is_paid ? (
            <>
              <span className="inline-flex items-center px-2.5 py-0.5 text-xs font-semibold rounded-full bg-green-100 text-green-800">
                <CheckCircle className="w-3 h-3 mr-1" /> Paid
              </span>
              <div className="text-xs text-gray-700 mt-1">
                {Lib.formatAmount(row?.payment?.amount ?? 0)}
                {row?.payment?.is_offline ? (
                  <span className="ml-1 text-[11px] text-amber-700">
                    ({row?.payment?.payment_mode || "offline"})
                  </span>
                ) : null}
              </div>
              {row?.payment?.order_id && (
                <div className="text-[11px] text-gray-400 font-mono">{row.payment.order_id}</div>
              )}
            </>
          ) : Number(row?.status) === 3 && !row?.is_part_paid ? (
            // Rejected with no money in: nothing is owed, so no red "Unpaid".
            <span className="inline-flex items-center px-2.5 py-0.5 text-xs font-semibold rounded-full bg-gray-100 text-gray-600">
              No payment
            </span>
          ) : row?.is_part_paid ? (
            // Paid online in parts — pin comes with the last part.
            <>
              <span className="inline-flex items-center px-2.5 py-0.5 text-xs font-semibold rounded-full bg-blue-100 text-blue-800">
                <Clock className="w-3 h-3 mr-1" /> Part paid
              </span>
              <div className="text-xs text-gray-700 mt-1">
                {Lib.formatAmount(row?.paid_amount ?? 0)} of {Lib.formatAmount(row?.plan_amount ?? 0)}
                <span className="ml-1 text-[11px] text-gray-500">
                  ({row?.parts_count} part{row?.parts_count === 1 ? "" : "s"}, online)
                </span>
              </div>
              <div className="text-[11px] text-blue-700">
                Balance {Lib.formatAmount(row?.balance ?? 0)}
              </div>
            </>
          ) : (
            <>
              <span className="inline-flex items-center px-2.5 py-0.5 text-xs font-semibold rounded-full bg-red-100 text-red-800">
                <CircleX className="w-3 h-3 mr-1" /> Unpaid
              </span>
              {row?.payment_choice === "CASH" && (
                <div className="mt-1">
                  <span className="inline-flex items-center px-2 py-0.5 text-[11px] font-semibold rounded-full bg-amber-100 text-amber-800">
                    <Banknote className="w-3 h-3 mr-1" /> Cash request
                  </span>
                  {row?.payment_choice_at && (
                    <div className="text-[11px] text-amber-700 mt-0.5">
                      {new Date(row.payment_choice_at).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}
                    </div>
                  )}
                </div>
              )}
              {row?.plan_amount ? (
                <div className="text-xs text-gray-500 mt-1">
                  Due {Lib.formatAmount(row.plan_amount)}
                </div>
              ) : (
                <div className="text-[11px] text-amber-700 mt-1">No price set</div>
              )}
            </>
          )}
        </div>
          <button
            type="button"
            onClick={() => handlePaymentDetails(row)}
            title="View payment details"
            className="mt-0.5 p-1 rounded-md text-gray-400 hover:text-blue-600 hover:bg-blue-50"
          >
            <Eye className="w-4 h-4" />
          </button>
        </div>
      ),
    },
    {
      title: "Status",
      key: "status",
      render: (index: any, row: any) => (
        <div>
          <div className="text-sm font-medium text-gray-900">
            {getStatusBadge(row?.status)}
          </div>
        </div>
      ),
    },
    {
      title: "Pick Date",
      key: "pick_date",
      render: (index: any, row: any) => (
        <div>
          <div className="text-sm font-medium text-gray-900 whitespace-nowrap">
            {row?.direct_pick_date ?? "-"}
          </div>
        </div>
      ),
    },
    {
      title: "Delivery Address",
      key: "delivery_address",
      render: (index: any, row: any) => (
        <div>
          <div className="text-sm font-medium text-gray-900 whitespace-normal">
            {row?.gift_delivery_address ?? "-"}
          </div>
        </div>
      ),
    },
    {
      title: "Action",
      key: "action",
      render: (index: any, row: any) => (
        <div className="flex items-center justify-start space-x-2">
          {row?.user?.promoter_status === 2 && row?.status === 0 && (
            row?.is_paid ? (
              <button
                className="whitespace-nowrap inline-flex items-center px-3 py-1 border border-transparent text-xs font-medium rounded-full text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                onClick={() => handleGeneratePin(row)}
              >
                Generate Pin
              </button>
            ) : (
              <>
                <span
                  title="The plan has not been paid for yet"
                  className="whitespace-nowrap inline-flex items-center px-3 py-1 text-xs font-medium rounded-full text-gray-500 bg-gray-100 cursor-not-allowed"
                >
                  <Lock className="w-3 h-3 mr-1" />
                  Generate Pin
                </span>
                {/* Part-paid online: the balance is paid online too, never cash. */}
                {!row?.is_part_paid && (
                <button
                  className="whitespace-nowrap inline-flex items-center px-3 py-1 border border-transparent text-xs font-medium rounded-full text-white bg-emerald-600 hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-emerald-500"
                  onClick={() => handleRecordPayment(row)}
                >
                  <Banknote className="w-3 h-3 mr-1" />
                  Record Payment
                </button>
                )}
              </>
            )
          )}
          {row?.can_refund && (
            <button
              title="Refund before the pin is activated"
              className="whitespace-nowrap inline-flex items-center px-3 py-1 border border-orange-300 text-xs font-medium rounded-full text-orange-700 bg-white hover:bg-orange-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-orange-400"
              onClick={() => handleRefund(row)}
            >
              <RotateCcw className="w-3 h-3 mr-1" />
              Refund
            </button>
          )}
          {/* A paid request is refunded, never rejected (the server refuses). */}
          {![3, 4].includes(row?.user?.promoter_status) &&
            row?.status === 0 && !row?.is_paid && !row?.is_part_paid && (
              <button
                className="inline-flex items-center px-3 py-1 border border-transparent text-xs font-medium rounded-full text-white bg-red-600 hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500"
                onClick={() => handleReject(row.id)}
              >
                <XCircle className="w-3 h-3 mr-1" />
                Reject
              </button>
            )}
        </div>
      ),
    },
  ];

  const { defaultFilter, updateSearchParam, searchParams } = useQueryParams();
  const Modal = searchParams.get("Modal") || undefined;
  const [filter, setFilter] = useState(defaultFilter);

  const { loading, setQuery, data } = useGetCall(SERVICE.ADMIN_PIN_REQUESTS, {
    avoidFetch: true,
  });

  // Filter-aware Excel export — passes the current filter as query.
  const { loading: exportLoading, fetchApi: exportPinRequests } = useGetCall(
    SERVICE.EXPORT_PIN_REQUESTS,
    { avoidFetch: true }
  );
  const { loading: deleteLoading, Delete: DeleteTrainingVideo } = useActionCall(
    SERVICE.ADMIN_PIN_REQUESTS
  );

  // Stats ride along with the list response (data.stats) and reflect the
  // active filter (search + date range), so the cards update on every
  // filter change.

  const { loading: generatePinLoading, Post: GeneratePin } = useActionCall(
    SERVICE.GENERATE_PIN
  );

  const { loading: rejectLoading, Post: Reject } = useActionCall(
    SERVICE.REJECT_REQUEST
  );

  const PinRequestApi = () => {
    setQuery(filter);
  };

  useEffect(() => {
    PinRequestApi();
  }, [filter]);

  const ConfirmDeleteModal = async (value: string) => {
    const swalWithTailwind = Swal.mixin({
      customClass: {
        confirmButton:
          "bg-red-600 hover:bg-red-700 text-white font-medium px-4 py-2 rounded-md shadow-sm transition-all duration-200 ml-3",
        cancelButton:
          "bg-gray-100 hover:bg-gray-200 text-gray-800 font-medium px-4 py-2 rounded-md shadow-sm transition-all duration-200",
        popup:
          "rounded-xl shadow-2xl border border-gray-200 bg-white p-6 dark:bg-gray-800 dark:border-gray-700",
        title: "text-lg font-semibold text-gray-800 dark:text-gray-100",
        htmlContainer: "text-gray-600 dark:text-gray-300",
      },
      buttonsStyling: false,
    });

    swalWithTailwind
      .fire({
        title: "Are you sure?",
        text: "You won't be able to revert this!",
        icon: "warning",
        showCancelButton: true,
        confirmButtonText: "Yes, delete it!",
        cancelButtonText: "No, cancel!",
        reverseButtons: true,
        padding: "2em",
        backdrop: true,
      })
      .then(async (result) => {
        if (result.isConfirmed) {
          const resp = await DeleteTrainingVideo(value);
          if (resp) {
            PinRequestApi();
            Swal.fire({
              icon: "success",
              title: "Deleted!",
              text: "Your record has been deleted successfully.",
              confirmButtonText: "OK",
              customClass: {
                confirmButton:
                  "bg-blue-600 hover:bg-blue-700 text-white font-medium px-4 py-2 rounded-md transition-all duration-200",
              },
            });
          }
        }
      });
  };

  const handleGeneratePin = (rowData: any) => {
    // Show modal for pin generation confirmation with complete user data
    updateSearchParam({
      options: {
        Modal: "GeneratePin",
        pinRequestId: rowData.id.toString(),
        userData: JSON.stringify(rowData),
      },
    });
  };

  // Cash / transfer collections. Marking it paid unblocks Generate Pin but
  // deliberately does not issue the pin on its own.
  const handleRecordPayment = (rowData: any) => {
    updateSearchParam({
      options: {
        Modal: "RecordPayment",
        pinRequestId: rowData.id.toString(),
        userData: JSON.stringify(rowData),
      },
    });
  };

  // Every payment behind this request (eye icon in the Payment column).
  const handlePaymentDetails = (rowData: any) => {
    updateSearchParam({
      options: {
        Modal: "PaymentDetails",
        pinRequestId: rowData.id.toString(),
        userData: JSON.stringify(rowData),
      },
    });
  };

  // Refund before activation — full amount, same mode it was paid; voids the pin.
  const handleRefund = (rowData: any) => {
    updateSearchParam({
      options: {
        Modal: "Refund",
        pinRequestId: rowData.id.toString(),
        userData: JSON.stringify(rowData),
      },
    });
  };

  const handleReject = async (userPromoterId: number) => {
    try {
      const response = await Reject({ id: userPromoterId });
      if (response) {
        PinRequestApi();
        Swal.fire({
          icon: "success",
          title: "Success!",
          text: "Request rejected successfully.",
          confirmButtonText: "OK",
          customClass: {
            confirmButton:
              "bg-blue-600 hover:bg-blue-700 text-white font-medium px-4 py-2 rounded-md transition-all duration-200",
          },
        });
      }
    } catch (error) {
      Swal.fire({
        icon: "error",
        title: "Error!",
        text: "Failed to reject request. Please try again.",
        confirmButtonText: "OK",
        customClass: {
          confirmButton:
            "bg-red-600 hover:bg-red-700 text-white font-medium px-4 py-2 rounded-md transition-all duration-200",
        },
      });
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div className="mb-8">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Product Pack Requests</h1>
            <p className="mt-2 text-gray-600">
              Promoters' product pack requests — terms, payments, refunds and activation pins
            </p>
          </div>
          <button
            onClick={() =>
              exportPinRequests({
                query: filter,
                exports: true,
                downloadFilename: "product_pack_requests.xlsx",
              })
            }
            disabled={exportLoading}
            className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-lg shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50 transition-all duration-200"
          >
            <Download className="w-4 h-4 mr-2" />
            {exportLoading ? "Exporting..." : "Export Excel"}
          </button>
        </div>
      </div>

      {/* Stat cards — track date range, search and level; ignore the status filter so each tile stays meaningful */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <div className="flex items-center">
            <div className="w-12 h-12 bg-yellow-500 rounded-lg flex items-center justify-center">
              <Clock className="w-6 h-6 text-white" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-500">Pending</p>
              <p className="text-2xl font-semibold text-gray-900">
                {loading ? "..." : data?.stats?.pending_promoters ?? 0}
              </p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <div className="flex items-center">
            <div className="w-12 h-12 bg-green-500 rounded-lg flex items-center justify-center">
              <CheckCircle className="w-6 h-6 text-white" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-500">Approved</p>
              <p className="text-2xl font-semibold text-gray-900">
                {loading ? "..." : data?.stats?.approved_promoters ?? 0}
              </p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <div className="flex items-center">
            <div className="w-12 h-12 bg-blue-500 rounded-lg flex items-center justify-center">
              <CheckCircle className="w-6 h-6 text-white" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-500">Activated</p>
              <p className="text-2xl font-semibold text-gray-900">
                {loading ? "..." : data?.stats?.activated_promoters ?? 0}
              </p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <div className="flex items-center">
            <div className="w-12 h-12 bg-red-500 rounded-lg flex items-center justify-center">
              <XCircle className="w-6 h-6 text-white" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-500">Rejected</p>
              <p className="text-2xl font-semibold text-gray-900">
                {loading ? "..." : data?.stats?.rejected_promoters ?? 0}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Filters and Search. A sub-admin granted Pin Requests now has full
          access at every promoter level, so they get the level filter too. */}
      <FilterTab
        filter={filter}
        setFilter={setFilter}
        TABLE_FILTER={[
          "SEARCH",
          "PROMOTER_LEVEL_PIN",
          "PIN_STATUS",
          "FROM_DATE_PIN",
          "TO_DATE_PIN",
        ]}
      />
      <div className="bg-white shadow-sm rounded-xl border border-gray-200 overflow-hidden">
        <DataTable
          columns={Columns}
          data={data?.data ?? []}
          pageSize={filter.pageSize}
          currentPage={filter.pageNo}
          totalRecords={data?.pageInfo?.total_records ?? 0}
          onPageChange={(page: any) =>
            setFilter((prv) => ({ ...prv, pageNo: page }))
          }
          sortBy={filter.sortBy}
          sortDir={filter.sortDir}
          setSort={(sortData: any) => {
            setFilter((prv) => ({
              ...prv,
              sortBy: sortData.key ?? "",
              sortDir: sortData.sort ?? "",
            }));
          }}
          enableSerial={true}
          isLoading={loading}
          setPageSize={(pageSize: number) => {
            setFilter((prv) => ({ ...prv, pageNo: 1, pageSize: pageSize }));
          }}
        />
      </div>
      {/* Modal Rendering */}
      {Modal === "PaymentDetails" && (
        <PaymentDetailsModal request={JSON.parse(searchParams.get("userData") || "{}")} />
      )}
      {Modal === "Refund" && (
        <RefundFormModal
          request={JSON.parse(searchParams.get("userData") || "{}")}
          recoilApi={PinRequestApi}
        />
      )}
      {Modal === "RecordPayment" && (
        <OfflinePaymentFormModal
          request={JSON.parse(searchParams.get("userData") || "{}")}
          recoilApi={PinRequestApi}
        />
      )}
      {Modal === "GeneratePin" && (
        <AdminPinFormModal
          pinRequestId={parseInt(searchParams.get("pinRequestId") || "0")}
          allPinRequestsData={data}
          recoilApi={PinRequestApi}
        />
      )}
    </div>
  );
}
