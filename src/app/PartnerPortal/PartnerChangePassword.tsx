import { FormEvent, useState } from "react";
import { KeyRound } from "lucide-react";
import { SERVICE } from "@/constants/services";
import { partnerSwal } from "@/components/Partners/PartnerUi";
import { usePartnerAuth } from "./partnerAuth";
import type { ApiJson } from "@/components/Partners/types";

/** PATCH partner/changepassword — current + new (min 8, different). */
export default function PartnerChangePassword() {
  const { request } = usePartnerAuth();
  const [v, setV] = useState({ current_password: "", new_password: "", confirm: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (saving) return;
    const errs: Record<string, string> = {};
    if (!v.current_password) errs.current_password = "Enter your current password";
    if (v.new_password.length < 8) errs.new_password = "At least 8 characters";
    else if (v.new_password === v.current_password) errs.new_password = "Must be different from the current password";
    if (v.confirm !== v.new_password) errs.confirm = "Passwords do not match";
    setErrors(errs);
    if (Object.keys(errs).length) return;

    setSaving(true);
    const r = await request(SERVICE.PARTNER_CHANGE_PASSWORD, {
      method: "PATCH",
      json: { current_password: v.current_password, new_password: v.new_password },
    });
    setSaving(false);
    if (r.ok) {
      setV({ current_password: "", new_password: "", confirm: "" });
      partnerSwal.fire("Password changed", "Use the new password next time you sign in.", "success");
    } else if (r.status === 400) {
      setErrors({ current_password: r.body?.message ?? "Current password is incorrect" });
    } else if (r.status === 422) {
      const out: Record<string, string> = {};
      Object.entries(r.body?.errors ?? {}).forEach(([k, m]: ApiJson) => (out[k] = m?.[0]));
      setErrors(out);
    }
  };

  const field = (name: keyof typeof v, label: string, auto: string) => (
    <div>
      <label htmlFor={`cp-${name}`} className="block text-sm font-medium text-gray-700 mb-2">
        {label}
      </label>
      <input
        id={`cp-${name}`}
        type="password"
        autoComplete={auto}
        value={v[name]}
        onChange={(e) => setV((p) => ({ ...p, [name]: e.target.value }))}
        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
      />
      {errors[name] && <p className="text-sm text-red-700 pt-1">{errors[name]}</p>}
    </div>
  );

  return (
    <div className="max-w-md mx-auto px-4">
      <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2 mb-6">
        <KeyRound className="w-6 h-6 text-blue-600" /> Change Password
      </h1>
      <form onSubmit={submit} className="bg-white rounded-xl border border-gray-200 shadow-sm p-6 space-y-4">
        {field("current_password", "Current password", "current-password")}
        {field("new_password", "New password (at least 8 characters)", "new-password")}
        {field("confirm", "Confirm new password", "new-password")}
        <button
          type="submit"
          disabled={saving}
          className="w-full py-2.5 rounded-lg text-sm font-medium text-white bg-gradient-to-r from-blue-600 to-indigo-600 disabled:opacity-50"
        >
          {saving ? "Saving..." : "Change Password"}
        </button>
      </form>
    </div>
  );
}
