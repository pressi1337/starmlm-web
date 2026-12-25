import { useEffect, useMemo, useState } from "react";
import * as Yup from "yup";
import { useFormik } from "formik";
import { useActionCall, useGetCall, useQueryParams } from "@/hooks";
import { SERVICE } from "@/constants/services";
import { STATE_OPTIONS } from "@/constants/state";
import Modal from "@/components/ui/Modal";
import Loader from "@/components/ui/Loader";
import InputText from "@/components/ui/InputText";
import SelectInput from "@/components/ui/SelectInput";
import PasswordInput from "@/components/ui/PasswordInput";
import CheckboxInput from "@/components/ui/CheckboxInput";
import Btn from "@/components/ui/Btn";
import FileUpload from "@/components/FileUpload";
import { isValidPct, formatINR } from "@/utils/money";
import type { ApiJson } from "@/components/Partners/types";

const MODE_OPTIONS = [
  { value: "manual", label: "Manual — member uploads the bill, partner approves" },
  { value: "auto", label: "Auto — purchases arrive through the link (e.g. Starpoint)" },
];

const buildSchema = (isEdit: boolean) =>
  Yup.object().shape({
    company_name: Yup.string().trim().required("Company / store name is required*").max(190),
    contact_person: Yup.string().nullable().max(150),
    mobile: Yup.string()
      .required("Mobile is required*")
      .test("mobile", "Enter a valid 10-digit mobile number", (v) => {
        const digits = String(v ?? "").replace(/\D/g, "");
        return digits.length === 10 || (digits.length === 12 && digits.startsWith("91"));
      }),
    email: Yup.string().nullable().email("Enter a valid email"),
    address_line1: Yup.string().trim().required("Address is required*"),
    city: Yup.string().trim().required("City is required*"),
    state: Yup.string().required("State is required*"),
    pincode: Yup.string()
      .required("Pincode is required*")
      .matches(/^\d{6}$/, "Pincode must be 6 digits"),
    gstin: Yup.string()
      .nullable()
      .test("gstin", "Enter a valid GSTIN (e.g. 33ABCDE1234F1Z5)", (v) =>
        !v ? true : /^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(String(v).toUpperCase().trim())
      ),
    commission_pct: Yup.string()
      .required("Commission % is required*")
      .test("pct", "0 to 100, at most 2 decimals", (v) => isValidPct(v)),
    mode: Yup.string().oneOf(["manual", "auto"]).required("Mode is required*"),
    link_code: Yup.string()
      .nullable()
      .test("link", "2-50 of a-z, 0-9, _ or -", (v) => (!v ? true : /^[a-z0-9_-]{2,50}$/.test(String(v).trim().toLowerCase()))),
    username: Yup.string()
      .required("Portal username is required*")
      .matches(/^[A-Za-z0-9._-]{4,100}$/, "4-100 characters: letters, digits, . _ -"),
    password: isEdit
      ? Yup.string().min(8, "At least 8 characters")
      : Yup.string().required("Portal password is required*").min(8, "At least 8 characters"),
  });

const FIELDS = [
  "company_name",
  "contact_person",
  "mobile",
  "email",
  "address_line1",
  "address_line2",
  "city",
  "state",
  "pincode",
  "gstin",
  "logo",
  "commission_pct",
  "mode",
  "link_code",
  "username",
];

const PartnerForm = ({ data = {}, onAction, onCloseModal, loading, RequestError }: ApiJson) => {
  const isEdit = !!data?.id;
  const [uploading, setUploading] = useState(false);

  const { values, handleChange, errors, handleSubmit, setErrors, setFieldValue } = useFormik({
    initialValues: {
      ...Object.fromEntries(FIELDS.map((f) => [f, data?.[f] ?? ""])),
      mode: data?.mode ?? "manual",
      commission_pct: data?.commission_pct ?? "",
      password: "",
      is_active: typeof data?.is_active === "number" ? data.is_active : 1,
    } as ApiJson,
    onSubmit: (formValues: ApiJson) => {
      const payload: ApiJson = {};
      FIELDS.forEach((f) => {
        const v = typeof formValues[f] === "string" ? formValues[f].trim() : formValues[f];
        payload[f] = v === "" ? null : v;
      });
      payload.gstin = payload.gstin ? String(payload.gstin).toUpperCase() : null;
      // link_code belongs to auto partners only; the API refuses it otherwise.
      payload.link_code = payload.mode === "auto" && payload.link_code ? String(payload.link_code).toLowerCase() : null;
      payload.is_active = formValues.is_active ? 1 : 0;
      if (formValues.password) payload.password = formValues.password;
      onAction(payload);
    },
    validateOnChange: false,
    validateOnBlur: true,
    validationSchema: buildSchema(isEdit),
  });

  useMemo(() => {
    if (RequestError && typeof RequestError === "object" && Object.keys(RequestError).length) {
      setErrors(RequestError);
    }
  }, [RequestError]);

  return (
    <form className="space-y-5" onSubmit={handleSubmit}>
      <section>
        <h4 className="text-sm font-semibold text-gray-900 mb-3">Store</h4>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <InputText name="company_name" label="Company / Store Name *" placeholder="e.g. Sri Murugan Stores" onChange={handleChange} error={errors} value={values} />
          <InputText name="gstin" label="GSTIN" placeholder="33ABCDE1234F1Z5" onChange={handleChange} error={errors} value={values} />
        </div>
        <div className="mt-4">
          {data?.logo_url && values.logo === data?.logo ? (
            <div className="flex items-center gap-3 mb-2">
              <img src={data.logo_url} alt="Logo" className="w-14 h-14 rounded-lg object-cover border" />
              <button type="button" className="text-sm text-red-600 hover:underline" onClick={() => setFieldValue("logo", "")}>
                Remove logo
              </button>
            </div>
          ) : (
            <FileUpload
              name="logo"
              onChange={handleChange}
              error={errors}
              value={values}
              setLoading={setUploading}
              accept="image/png,image/jpeg,image/webp"
              maxMb={5}
              title="Logo"
              kindLabel="image"
              helpText="PNG, JPG or WebP, up to 5 MB."
            />
          )}
        </div>
      </section>

      <section>
        <h4 className="text-sm font-semibold text-gray-900 mb-3">Contact & address</h4>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <InputText name="contact_person" label="Contact Person" placeholder="Name" onChange={handleChange} error={errors} value={values} />
          <InputText name="mobile" label="Mobile *" placeholder="10-digit mobile" onChange={handleChange} error={errors} value={values} />
          <InputText name="email" label="Email" placeholder="store@example.com" onChange={handleChange} error={errors} value={values} />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
          <InputText name="address_line1" label="Address Line 1 *" placeholder="Door no, street" onChange={handleChange} error={errors} value={values} />
          <InputText name="address_line2" label="Address Line 2" placeholder="Area, landmark" onChange={handleChange} error={errors} value={values} />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
          <InputText name="city" label="City *" placeholder="City" onChange={handleChange} error={errors} value={values} />
          <SelectInput name="state" label="State *" placeholder="Select state" options={STATE_OPTIONS()} onChange={handleChange} error={errors} value={values} />
          <InputText name="pincode" label="Pincode *" placeholder="6 digits" onChange={handleChange} error={errors} value={values} />
        </div>
      </section>

      <section>
        <h4 className="text-sm font-semibold text-gray-900 mb-3">Commission & mode</h4>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <InputText name="commission_pct" label="Commission % *" placeholder="e.g. 5.00" onChange={handleChange} error={errors} value={values} />
          <SelectInput name="mode" label="Mode *" placeholder="Select mode" options={MODE_OPTIONS} onChange={handleChange} error={errors} value={values} />
          {values.mode === "auto" ? (
            <InputText name="link_code" label="Link Code" placeholder="starpoint" onChange={handleChange} error={errors} value={values} />
          ) : (
            <div />
          )}
        </div>
        <p className="text-xs text-gray-500 mt-1">
          Commission is taken from the partner's prepaid wallet when a purchase is approved
          (bill amount × %). A change applies to purchases decided after it.
        </p>
        {isEdit && (
          <p className="text-xs text-gray-600 mt-1">
            Current wallet balance: <b>{formatINR(data?.wallet_balance)}</b> (changed only by recharges and commissions).
          </p>
        )}
      </section>

      <section>
        <h4 className="text-sm font-semibold text-gray-900 mb-3">Partner portal login</h4>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <InputText name="username" label="Username *" placeholder="4-100 characters" onChange={handleChange} error={errors} value={values} />
          <PasswordInput
            name="password"
            label={isEdit ? "New Password (blank = keep; setting one signs the partner out)" : "Password *"}
            placeholder="At least 8 characters"
            value={values}
            onChange={handleChange}
            error={errors}
          />
        </div>
        <div className="mt-3">
          <CheckboxInput label="Active (inactive partners cannot log in or receive purchases)" name="is_active" value={values} onChange={handleChange} error={errors} />
        </div>
      </section>

      <div className="flex justify-end space-x-3 pt-2">
        <Btn title="Cancel" onClick={onCloseModal} uiType="secondary" />
        <Btn title={isEdit ? "Update" : "Create"} isLoading={loading || uploading} onClick={handleSubmit} />
      </div>
    </form>
  );
};

const PartnerFormModal = ({ recoilApi = () => {} }: { recoilApi?: () => void }) => {
  const { searchParams, updateSearchParam } = useQueryParams();
  const Edit = searchParams.get("Edit") || undefined;

  const { Post, Put, error: RequestError, loading: actionLoading } = useActionCall(SERVICE.PARTNERS);
  const { data, loading, error } = useGetCall(SERVICE.PARTNERS, {
    avoidFetch: !Edit,
    key: Edit,
  });

  const closeModal = () => updateSearchParam({ deleteParams: ["Modal", "Edit"] });

  useEffect(() => {
    if (error) closeModal();
  }, [error]);

  const onAction = async (payload: ApiJson) => {
    const response = Edit
      ? await Put(Edit, payload, "Partner updated")
      : await Post(payload, "Partner created");
    if (response) {
      recoilApi();
      closeModal();
    }
  };

  return (
    <Modal title={`${Edit ? "Edit" : "Add"} Partner`} modalSize="lg" onClose={closeModal}>
      {Edit && loading ? (
        <Loader />
      ) : (
        <PartnerForm
          data={data?.data ?? {}}
          onAction={onAction}
          RequestError={RequestError}
          onCloseModal={closeModal}
          loading={actionLoading}
        />
      )}
    </Modal>
  );
};

export default PartnerFormModal;
