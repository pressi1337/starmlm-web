import { useQueryParams } from "@/hooks";
import { RefreshCw } from "lucide-react";
import SelectInput from "./ui/SelectInput";
import { OPTIONS } from "@/constants/others";
import InputText from "./ui/InputText";

const SearchInput = ({ value, onChange }) => {
  return (
    <div className="md:col-span-1">
      <label className="block text-sm font-medium text-gray-700 mb-2">
        Search
      </label>
      <input
        type="text"
        placeholder="Search"
        value={value}
        onChange={onChange}
        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
      />
    </div>
  );
};

const FILTER_FIELD = {
  SEARCH: {
    type: "search",
    name: "search",
  },
  PROMOTER_LEVEL: {
    type: "select_input",
    name: "current_promoter_level",
    // User Management filter — includes Trainee (whereNull sentinel).
    options: OPTIONS.USER_PROMOTER_LEVEL_FILTER,
    label: "Select Promoter Level",
  },
  PROMOTER_LEVEL_PIN: {
    type: "select_input",
    name: "level",
    // PinRequests filter — no Trainee (pin rows always have a concrete level).
    options: OPTIONS.PROMOTER_LEVEL,
    label: "Select Promoter Level",
  },
  PIN_STATUS: {
    type: "select_input",
    name: "status",
    options: OPTIONS.PIN_STATUS,
    label: "Select Status",
  },
  FROM_DATE: {
    type: "date",
    name: "fromdate",
    label: "Joined From",
  },
  TO_DATE: {
    type: "date",
    name: "todate",
    label: "Joined To",
  },

  PAYMENT_STATUS: {
    type: "select_input",
    name: "status",
    options: [
      { value: "1", label: "Paid" },
      { value: "0", label: "Processing / not completed" },
      { value: "2", label: "Failed" },
      { value: "3", label: "Cancelled" },
      { value: "4", label: "Refunded" },
    ],
    label: "Select Status",
  },
  PAYMENT_METHOD: {
    type: "select_input",
    name: "method",
    options: [
      { value: "online", label: "Online" },
      { value: "offline", label: "Cash / offline" },
    ],
    label: "Select Method",
  },
  FROM_DATE_PAYMENT: {
    type: "date",
    name: "fromdate",
    label: "Date From",
  },
  TO_DATE_PAYMENT: {
    type: "date",
    name: "todate",
    label: "Date To",
  },
  FROM_DATE_PIN: {
    type: "date",
    name: "fromdate",
    label: "Request From",
  },
  TO_DATE_PIN: {
    type: "date",
    name: "todate",
    label: "Request To",
  },

  WITHDRAW_STATUS: {
    type: "select_input",
    name: "status",
    options: OPTIONS.WITHDRAW_STATUS,
    label: "Select Status",
  },
  FROM_DATE_WITHDRAW: {
    type: "date",
    name: "fromdate",
    label: "Request From",
  },
  TO_DATE_WITHDRAW: {
    type: "date",
    name: "todate",
    label: "Request To",
  },

  ACTIVE_STATUS: {
    type: "select_input",
    name: "is_active",
    options: OPTIONS.ACTIVE_STATUS,
    label: "Select Status",
  },

  // Partners module. PARTNER_ID takes its options from the page
  // (dynamicOptions.PARTNER_ID) because the partner list is fetched.
  PARTNER_ID: {
    type: "select_input",
    name: "partner_id",
    options: [],
    label: "Select Partner",
  },
  PARTNER_MODE: {
    type: "select_input",
    name: "mode",
    options: [
      { value: "manual", label: "Manual (bill upload)" },
      { value: "auto", label: "Auto (linked, e.g. Starpoint)" },
    ],
    label: "Select Mode",
  },
  PARTNER_TXN_TYPE: {
    type: "select_input",
    name: "type",
    options: [
      { value: "recharge", label: "Recharge" },
      { value: "commission_debit", label: "Commission debit" },
      { value: "commission_reversal", label: "Commission reversal" },
      { value: "adjustment", label: "Adjustment" },
      { value: "withdrawal", label: "Withdrawal" },
    ],
    label: "Select Type",
  },
  PARTNER_PURCHASE_STATUS: {
    type: "select_input",
    name: "status",
    options: [
      { value: "pending", label: "Pending" },
      { value: "approved", label: "Approved" },
      { value: "rejected", label: "Rejected" },
    ],
    label: "Select Status",
  },
  PARTNER_PURCHASE_SOURCE: {
    type: "select_input",
    name: "source",
    options: [
      { value: "app", label: "App (bill upload)" },
      { value: "starpoint", label: "Starpoint (linked)" },
    ],
    label: "Select Source",
  },
  FROM_DATE_GENERIC: {
    type: "date",
    name: "fromdate",
    label: "From",
  },
  TO_DATE_GENERIC: {
    type: "date",
    name: "todate",
    label: "To",
  },

  // Plan Product (box requests) — one independent range per lifecycle date,
  // so an admin can ask e.g. "sent last week but still not delivered".
  BOX_REQUESTED_FROM: {
    type: "date",
    name: "requested_from",
    label: "Requested From",
  },
  BOX_REQUESTED_TO: {
    type: "date",
    name: "requested_to",
    label: "Requested To",
  },
  BOX_SENT_FROM: {
    type: "date",
    name: "sent_from",
    label: "Sent From",
  },
  BOX_SENT_TO: {
    type: "date",
    name: "sent_to",
    label: "Sent To",
  },
  BOX_DELIVERED_FROM: {
    type: "date",
    name: "delivered_from",
    label: "Delivered From",
  },
  BOX_DELIVERED_TO: {
    type: "date",
    name: "delivered_to",
    label: "Delivered To",
  },
  BOX_NOT_RECEIVED_FROM: {
    type: "date",
    name: "not_received_from",
    label: "Not Received From",
  },
  BOX_NOT_RECEIVED_TO: {
    type: "date",
    name: "not_received_to",
    label: "Not Received To",
  },
};
const FilterTab = ({
  filter,
  setFilter,
  TABLE_FILTER,
  // Optional per-field options for selects whose choices are fetched
  // (e.g. { PARTNER_ID: [{ value, label }] }).
  dynamicOptions = {},
}) => {
  const { defaultFilter } = useQueryParams();
  return (
    <div className="bg-white shadow-sm rounded-xl border border-gray-200 mb-6">
      <div className="flex items-start justify-between ">
        <div className="p-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {TABLE_FILTER.map((fields) => {
              switch (FILTER_FIELD[fields].type) {
                case "search":
                  return (
                    <SearchInput
                      key={fields}
                      value={filter[FILTER_FIELD[fields].name]}
                      onChange={(e: any) =>
                        setFilter((prv) => ({
                          ...prv,
                          search: e.target.value,
                          pageNo: 1,
                        }))
                      }
                    />
                  );
                case "select_input":
                  return (
                    <SelectInput
                      key={fields}
                      name={FILTER_FIELD[fields]?.name}
                      label={FILTER_FIELD[fields]?.label}
                      placeholder={FILTER_FIELD[fields]?.label}
                      value={filter?.filter}
                      options={
                        dynamicOptions[fields] ?? FILTER_FIELD[fields].options
                      }
                      onChange={(e: any) =>
                        setFilter((prv) => ({
                          ...prv,
                          filter: {
                            ...prv.filter,
                            [FILTER_FIELD[fields].name]: e.target.value,
                          },
                          pageNo: 1,
                        }))
                      }
                    />
                  );
                case "date":
                  return (
                    <InputText
                      key={fields}
                      type={"date"}
                      label={FILTER_FIELD[fields]?.label}
                      value={filter?.filter}
                      name={FILTER_FIELD[fields]?.name}
                      onChange={(e: any) =>
                        setFilter((prv) => ({
                          ...prv,
                          filter: {
                            ...prv.filter,
                            [FILTER_FIELD[fields].name]: e.target.value,
                          },
                          pageNo: 1,
                        }))
                      }
                    />
                  );
                default:
                  return null;
              }
            })}
          </div>
        </div>
        <div className="p-6">
          <div
            onClick={() => setFilter((prv) => ({ ...defaultFilter }))}
            className="cursor-pointer p-2 bg-gray-100 rounded-lg hover:bg-gray-200 transition"
          >
            <RefreshCw />
          </div>
        </div>
      </div>
    </div>
  );
};

export default FilterTab;
