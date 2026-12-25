import { FormEvent, useState } from "react";
import { Navigate } from "react-router-dom";
import { Eye, EyeOff, Lock, Store } from "lucide-react";
import logo from "@/assets/logo.png";
import { SERVICE } from "@/constants/services";
import { PARTNER_HOME, usePartnerAuth } from "./partnerAuth";
import type { ApiJson } from "@/components/Partners/types";

/** Partner portal sign-in (POST partner/auth/login). */
export default function PartnerLogin() {
  const { session, login, request } = usePartnerAuth();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  if (session) return <Navigate to={PARTNER_HOME} replace />;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (loading) return;
    const errs: Record<string, string> = {};
    if (!username.trim()) errs.username = "Username is required";
    if (!password) errs.password = "Password is required";
    setErrors(errs);
    if (Object.keys(errs).length) return;

    setLoading(true);
    const r = await request(SERVICE.PARTNER_LOGIN, {
      method: "POST",
      auth: false,
      json: { username: username.trim(), password },
    });
    setLoading(false);
    if (r.ok && r.body?.data?.access_token) {
      login(r.body.data.access_token);
      return;
    }
    if (r.status === 422) {
      const out: Record<string, string> = {};
      Object.entries(r.body?.errors ?? {}).forEach(([k, v]: ApiJson) => (out[k] = v?.[0]));
      setErrors(out);
    } else if (r.status === 400) {
      setErrors({ form: r.body?.message ?? "Invalid username or password" });
    } else if (r.status && r.status !== 429 && r.status < 500) {
      setErrors({ form: r.body?.message ?? "Could not sign in." });
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <img src={logo} alt="StarUpWorld" className="w-12 h-12 mx-auto mb-4" />
        <h2 className="text-3xl font-bold text-gray-900 flex items-center justify-center gap-2">
          <Store className="w-7 h-7 text-blue-600" /> Partner Portal
        </h2>
        <p className="mt-2 text-sm text-gray-600">
          Sign in with the store login StarUpWorld gave you.
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <form onSubmit={submit} className="bg-white py-8 px-4 shadow-xl rounded-2xl sm:px-10 border border-gray-100 space-y-6">
          {errors.form && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-sm text-red-700" role="alert">
              {errors.form}
            </div>
          )}
          <div>
            <label htmlFor="partner-username" className="block text-sm font-medium text-gray-700">
              Username
            </label>
            <input
              id="partner-username"
              autoComplete="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="mt-1 block w-full px-3 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="Store username"
            />
            {errors.username && <p className="text-sm text-red-700 pt-1">{errors.username}</p>}
          </div>
          <div>
            <label htmlFor="partner-password" className="block text-sm font-medium text-gray-700">
              Password
            </label>
            <div className="mt-1 relative">
              <input
                id="partner-password"
                type={show ? "text" : "password"}
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="block w-full px-3 py-3 pr-10 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Password"
              />
              <button
                type="button"
                className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400"
                onClick={() => setShow(!show)}
                aria-label={show ? "Hide password" : "Show password"}
              >
                {show ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
              </button>
            </div>
            {errors.password && <p className="text-sm text-red-700 pt-1">{errors.password}</p>}
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full flex justify-center items-center py-3 px-4 rounded-xl text-sm font-medium text-white bg-gradient-to-r from-green-600 to-yellow-600 hover:from-blue-700 hover:to-purple-700 disabled:opacity-50"
          >
            <Lock className="w-4 h-4 mr-2" />
            {loading ? "Signing in..." : "Sign In"}
          </button>
        </form>
      </div>
    </div>
  );
}
