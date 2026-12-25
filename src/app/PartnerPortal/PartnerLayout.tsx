import { NavLink, Outlet } from "react-router-dom";
import { KeyRound, LogOut, Package, ShoppingCart, Store, Wallet } from "lucide-react";
import logo from "@/assets/logo.png";
import { formatINR } from "@/utils/money";
import { usePartnerAuth } from "./partnerAuth";

const NAV = [
  { to: "/partner/purchases", label: "Purchases", icon: ShoppingCart },
  { to: "/partner/products", label: "Products", icon: Package },
  { to: "/partner/wallet", label: "Wallet", icon: Wallet },
  { to: "/partner/change-password", label: "Change Password", icon: KeyRound },
];

/** Shell for the signed-in partner portal: header with store + wallet, nav, page. */
export default function PartnerLayout() {
  const { profile, session, logout } = usePartnerAuth();

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            {profile?.logo_url ? (
              <img src={profile.logo_url} alt="" className="w-10 h-10 rounded-lg object-cover border" />
            ) : (
              <img src={logo} alt="StarUpWorld" className="w-10 h-10" />
            )}
            <div>
              <div className="font-semibold text-gray-900 flex items-center gap-1">
                <Store className="w-4 h-4 text-blue-600" />
                {profile?.company_name ?? session?.claims?.username}
              </div>
              <div className="text-xs text-gray-500">
                StarUpWorld Partner · {profile?.partner_code ?? ""}
                {profile?.commission_pct ? ` · commission ${profile.commission_pct}%` : ""}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <div className="text-right">
              <div className="text-xs text-gray-500">Wallet balance</div>
              <div className="font-bold text-gray-900">{profile ? formatINR(profile.wallet_balance) : "-"}</div>
            </div>
            <button
              onClick={logout}
              className="inline-flex items-center px-3 py-2 border border-gray-300 rounded-lg text-sm text-gray-700 hover:bg-gray-50"
            >
              <LogOut className="w-4 h-4 mr-1" /> Logout
            </button>
          </div>
        </div>
        <nav className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex gap-1 overflow-x-auto">
          {NAV.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `inline-flex items-center px-4 py-2 text-sm font-medium border-b-2 whitespace-nowrap ${
                  isActive
                    ? "border-blue-600 text-blue-700"
                    : "border-transparent text-gray-600 hover:text-gray-900"
                }`
              }
            >
              <Icon className="w-4 h-4 mr-2" />
              {label}
            </NavLink>
          ))}
        </nav>
      </header>
      <main className="py-6">
        <Outlet />
      </main>
    </div>
  );
}
