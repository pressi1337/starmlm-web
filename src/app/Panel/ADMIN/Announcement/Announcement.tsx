// @ts-nocheck
import { useEffect, useState } from "react";
import { Megaphone, Wrench, Info, AlertTriangle, X } from "lucide-react";
import { useActionCall, useGetCall } from "@/hooks";
import { SERVICE } from "@/constants/services";
import Loader from "@/components/ui/Loader";

/**
 * Maintenance / announcement banner shown under the header of the user app.
 * One message at a time. Optional "show from / until" window.
 */
const TYPES = [
  { value: "maintenance", label: "Maintenance", hint: "Red. Users can't close it." },
  { value: "warning", label: "Warning", hint: "Amber. Users can close it." },
  { value: "info", label: "Information", hint: "Blue. Users can close it." },
];

export const BANNER_STYLE = {
  maintenance: { box: "bg-red-600 text-white", icon: Wrench },
  warning: { box: "bg-amber-400 text-amber-950", icon: AlertTriangle },
  info: { box: "bg-blue-600 text-white", icon: Info },
};

// "2027-01-01 22:00:00" <-> "2027-01-01T22:00" for <input type="datetime-local">
const toInput = (v) => (v ? String(v).replace(" ", "T").slice(0, 16) : "");
const fmt = (v) =>
  v
    ? new Date(String(v).replace(" ", "T")).toLocaleString("en-IN", {
        dateStyle: "medium",
        timeStyle: "short",
      })
    : "";

export default function Announcement() {
  const { data, loading, fetchApi } = useGetCall(SERVICE.ANNOUNCEMENT);
  const { Post: save, loading: saving } = useActionCall(SERVICE.ANNOUNCEMENT);

  const [form, setForm] = useState({
    enabled: false,
    type: "maintenance",
    message: "",
    starts_at: "",
    ends_at: "",
  });

  const saved = data?.data;
  useEffect(() => {
    if (!saved) return;
    setForm({
      enabled: Boolean(saved.enabled),
      type: saved.type || "maintenance",
      message: saved.message || "",
      starts_at: toInput(saved.starts_at),
      ends_at: toInput(saved.ends_at),
    });
  }, [saved]);

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const submit = async (enabled) => {
    const resp = await save(
      {
        enabled,
        type: form.type,
        message: form.message,
        starts_at: form.starts_at || null,
        ends_at: form.ends_at || null,
      },
      enabled ? "Announcement saved" : "Announcement turned off"
    );
    if (resp) fetchApi({});
  };

  if (loading && !saved) return <Loader />;

  const style = BANNER_STYLE[form.type] ?? BANNER_STYLE.info;
  const Icon = style.icon;
  const status = !saved?.enabled
    ? { text: "Off — not shown to users", cls: "bg-gray-100 text-gray-700" }
    : saved?.is_live
    ? { text: "Live — users see it now", cls: "bg-green-100 text-green-800" }
    : { text: "On, but outside its time window", cls: "bg-amber-100 text-amber-800" };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-2">
          <Megaphone className="w-7 h-7 text-rose-600" />
          Announcement
        </h1>
        <p className="mt-2 text-gray-600">
          Show a message under the header of the user app, for example before
          maintenance. Users see it within a few minutes, or straight away when
          they open the app.
        </p>
      </div>

      <div className="bg-white shadow-sm rounded-xl border border-gray-200 p-5 space-y-5">
        <div className="flex items-center justify-between gap-3">
          <span className={`inline-flex items-center px-2.5 py-0.5 text-xs font-semibold rounded-full ${status.cls}`}>
            {status.text}
          </span>
          {saved?.updated_at && (
            <span className="text-xs text-gray-400">Last saved {fmt(saved.updated_at)}</span>
          )}
        </div>

        <div>
          <label className="block text-sm font-semibold text-gray-800 mb-2">Type</label>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {TYPES.map((t) => (
              <button
                key={t.value}
                type="button"
                onClick={() => set("type", t.value)}
                className={`text-left rounded-lg border px-3 py-2 transition-colors ${
                  form.type === t.value
                    ? "border-rose-500 bg-rose-50 ring-1 ring-rose-500"
                    : "border-gray-200 hover:bg-gray-50"
                }`}
              >
                <div className="text-sm font-semibold text-gray-900">{t.label}</div>
                <div className="text-xs text-gray-500">{t.hint}</div>
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-sm font-semibold text-gray-800 mb-1">Message</label>
          <textarea
            rows={3}
            maxLength={500}
            value={form.message}
            onChange={(e) => set("message", e.target.value)}
            placeholder="e.g. The app will be under maintenance tonight from 10 PM to 11 PM. Payments will not work during this time."
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-rose-500 focus:ring-1 focus:ring-rose-500 outline-none"
          />
          <div className="text-right text-xs text-gray-400">{form.message.length}/500</div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-semibold text-gray-800 mb-1">
              Show from <span className="font-normal text-gray-400">(optional)</span>
            </label>
            <input
              type="datetime-local"
              value={form.starts_at}
              onChange={(e) => set("starts_at", e.target.value)}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-gray-800 mb-1">
              Show until <span className="font-normal text-gray-400">(optional)</span>
            </label>
            <input
              type="datetime-local"
              value={form.ends_at}
              onChange={(e) => set("ends_at", e.target.value)}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
            />
          </div>
          <p className="sm:col-span-2 -mt-2 text-xs text-gray-500">
            Leave both empty to show it until you turn it off. With "Show until",
            it disappears by itself at that time.
          </p>
        </div>

        <div>
          <div className="text-sm font-semibold text-gray-800 mb-2">Preview</div>
          <div className="mx-auto max-w-sm rounded-xl border border-gray-200 overflow-hidden shadow-sm">
            <div className="h-10 bg-white border-b border-gray-100 flex items-center px-3 text-xs text-gray-400">
              App header
            </div>
            <div className={`flex items-start gap-2 px-3 py-2 text-[13px] leading-snug ${style.box}`}>
              <Icon className="w-4 h-4 mt-0.5 shrink-0" />
              <span className="flex-1 whitespace-pre-line break-words">
                {form.message || "Your message appears here."}
              </span>
              {form.type !== "maintenance" && <X className="w-4 h-4 mt-0.5 shrink-0 opacity-80" />}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap justify-end gap-2 pt-2 border-t border-gray-100">
          {saved?.enabled && (
            <button
              type="button"
              disabled={saving}
              onClick={() => submit(false)}
              className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50"
            >
              Turn off
            </button>
          )}
          <button
            type="button"
            disabled={saving || !form.message.trim()}
            onClick={() => submit(true)}
            className="rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
          >
            {saved?.enabled ? "Save changes" : "Save & show to users"}
          </button>
        </div>
      </div>
    </div>
  );
}
