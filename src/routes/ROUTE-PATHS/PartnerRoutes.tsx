import { lazy } from "react";
import { Navigate, Outlet } from "react-router-dom";
import Loadable from "@/components/ui/Loadable";
import { PartnerAuthProvider, PartnerGuard } from "@/app/PartnerPortal/partnerAuth";

const PartnerLogin = Loadable(lazy(() => import("@/app/PartnerPortal/PartnerLogin")));
const PartnerLayout = Loadable(lazy(() => import("@/app/PartnerPortal/PartnerLayout")));
const PartnerPurchases = Loadable(lazy(() => import("@/app/PartnerPortal/PartnerPurchases")));
const PartnerProducts = Loadable(lazy(() => import("@/app/PartnerPortal/PartnerProducts")));
const PartnerWallet = Loadable(lazy(() => import("@/app/PartnerPortal/PartnerWallet")));
const PartnerChangePassword = Loadable(lazy(() => import("@/app/PartnerPortal/PartnerChangePassword")));

/**
 * Partner portal (/partner/*). Mounted for everyone, whatever the admin
 * AuthContext role is: it has its own token (partner-session-token cookie),
 * provider and guard, and never touches the admin session.
 */
const PartnerRoutes = {
  path: "partner",
  element: (
    <PartnerAuthProvider>
      <Outlet />
    </PartnerAuthProvider>
  ),
  children: [
    { path: "login", element: <PartnerLogin /> },
    {
      path: "",
      element: (
        <PartnerGuard>
          <PartnerLayout />
        </PartnerGuard>
      ),
      children: [
        { index: true, element: <Navigate to="/partner/purchases" replace /> },
        { path: "purchases", element: <PartnerPurchases /> },
        { path: "products", element: <PartnerProducts /> },
        { path: "wallet", element: <PartnerWallet /> },
        { path: "change-password", element: <PartnerChangePassword /> },
        { path: "*", element: <Navigate to="/partner/purchases" replace /> },
      ],
    },
  ],
};

export default PartnerRoutes;
