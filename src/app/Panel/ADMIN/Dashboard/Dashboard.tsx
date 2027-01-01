import React from "react";
import {
  Video,
  Users,
  Trophy,
  Award,
  IndianRupee,
  PackageCheck,
  Truck,
  Banknote,
  MessageSquare,
  Clock,
  UserPlus,
  ArrowRight,
} from "lucide-react";
import { Link } from "react-router-dom";
import StatCard, { StatGrid } from "@/components/admin/StatCard";
import Lib from "@/utils/Lib";
import { useQueryParams, useGetCall } from "@/hooks";
import { MODAL_OPEN, ROLE } from "@/constants/others";
import { SERVICE } from "@/constants/services";
import { useAuth } from "@/context/AuthContext";
import DailyVideoFormModal from "@/components/FormModals/DailyVideoModal/DailyVideoFormModal";
import TrainingVideoFormModal from "@/components/FormModals/TrainingVideoModal/TrainingVideoFormModal";
import PromotionVideoFormModal from "@/components/FormModals/PromotionVideoModal/PromotionVideoFormModal";
import UserFormModal from "@/components/FormModals/UserModal/UserFormModal";

interface StatCard {
  name: string;
  value: string | number;
  icon: React.ElementType;
  color: string;
  change: string;
  changeType: 'positive' | 'negative' | '';
}

interface Activity {
  id: number;
  action: string;
  user: string;
  customer_id?: string | null;
  time: string;
}

export default function Dashboard() {
  const { updateSearchParam, searchParams } = useQueryParams();
  const Modal = searchParams.get("Modal") || undefined;
  const { role, hasPermission } = useAuth();
  const isSuperAdmin = role === ROLE.SUPER_ADMIN;
  const isSubAdmin = role === ROLE.SUB_ADMIN;

  // Fetch admin dashboard data
  const { data: adminDashboardData, loading: adminDashboardLoading } = useGetCall(SERVICE.ADMIN_DASHBOARD);

  const isLoading = adminDashboardLoading;
  // "Today" blocks. The server sends null for an area this admin can't open.
  const ov = adminDashboardData?.data?.overview ?? {};
  const rupees = (n: any) => `₹${Lib.formatAmount(n ?? 0)}`;
  const today = new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric" });

  // Each tile is keyed to either a permission (for sub-admin gating) or
  // "super" (super-admin only). Super-admin always passes via hasPermission.
  type DashStat = StatCard & { gate: "daily_videos" | "promotion_videos" | "super" };

  const allStats: DashStat[] = [
    {
      name: "Daily Videos",
      gate: "daily_videos",
      value: isLoading ? '...' : adminDashboardData?.data?.total_daily_videos || 0,
      icon: Video,
      color: "bg-blue-500",
      change: "",
      changeType: "positive",
    },
    {
      name: "Training Videos",
      gate: "super",
      value: isLoading ? '...' : adminDashboardData?.data?.total_training_videos || 0,
      icon: Trophy,
      color: "bg-green-500",
      change: "",
      changeType: "positive",
    },
    {
      name: "Promotion Videos",
      gate: "promotion_videos",
      value: isLoading ? '...' : adminDashboardData?.data?.total_promotion_videos || 0,
      icon: Award,
      color: "bg-purple-500",
      change: "",
      changeType: "positive",
    },
    {
      name: "YouTube Channels",
      gate: "super",
      value: isLoading ? '...' : adminDashboardData?.data?.total_youtube_channels || 0,
      icon: Users,
      color: "bg-red-500",
      change: "",
      changeType: "positive",
    },
  ];

  // Show a tile if super-admin OR (sub-admin AND has the matching permission).
  // Super-only tiles are hidden from any sub-admin entirely.
  const stats = allStats.filter((s) =>
    s.gate === "super" ? isSuperAdmin : hasPermission(s.gate)
  );

  const recentActivities: Activity[] = adminDashboardData?.data?.recent_users?.map((user: any) => ({
    id: user.id,
    action: "New user registered",
    user: user.username || 'Unknown User',
    customer_id: user.customer_id ?? null,
    time: new Date(user.created_at).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  })) || [];

  return (
    <div className="max-w-7xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
        <p className="mt-1 text-sm text-gray-500">{today}</p>
      </div>

      {/* Today — what needs attention. Each card opens its page. */}
      {(ov.payments || ov.packs || ov.deliveries || ov.withdrawals || ov.suggestions) && (
        <>
          <h2 className="text-sm font-semibold uppercase tracking-wide text-gray-500 mb-3">Today</h2>
          <StatGrid cols={4}>
            {ov.payments && (
              <StatCard
                label="Collected today"
                value={rupees(ov.payments.today_amount)}
                hint={`${ov.payments.today_count ?? 0} payments · this month ${rupees(ov.payments.month_amount)}`}
                icon={IndianRupee}
                tone="green"
                loading={isLoading}
                to="/portal/admin/payments"
              />
            )}
            {ov.packs && (
              <StatCard
                label="Pack requests pending"
                value={ov.packs.pending ?? 0}
                hint={`${ov.packs.cash_requests ?? 0} cash · ${ov.packs.requested_today ?? 0} new today · ${ov.packs.activated_today ?? 0} activated today`}
                icon={PackageCheck}
                tone="amber"
                loading={isLoading}
                to="/portal/admin/pin-requests"
              />
            )}
            {ov.deliveries && (
              <StatCard
                label="Products to dispatch"
                value={ov.deliveries.to_dispatch ?? 0}
                hint={`${ov.deliveries.in_transit ?? 0} in transit${ov.deliveries.not_received ? ` · ${ov.deliveries.not_received} not received` : ""}`}
                icon={Truck}
                tone="blue"
                loading={isLoading}
                to="/portal/admin/box-requests"
              />
            )}
            {ov.withdrawals && (
              <StatCard
                label="Withdrawals pending"
                value={ov.withdrawals.pending_count ?? 0}
                hint={`${rupees(ov.withdrawals.pending_amount)} to pay`}
                icon={Banknote}
                tone="purple"
                loading={isLoading}
                to="/portal/admin/withdraw-request"
              />
            )}
            {ov.suggestions && (
              <StatCard
                label="Unread suggestions"
                value={ov.suggestions.unread ?? 0}
                icon={MessageSquare}
                tone="indigo"
                loading={isLoading}
                to="/portal/admin/suggestions"
              />
            )}
          </StatGrid>
        </>
      )}

      {/* Content totals */}
      {stats.length > 0 && (
        <>
          <h2 className="text-sm font-semibold uppercase tracking-wide text-gray-500 mb-3">Content</h2>
          <StatGrid cols={4}>
            {stats.map((stat, index) => (
              <StatCard
                key={index}
                label={stat.name}
                value={stat.value}
                icon={stat.icon}
                tone={stat.color.replace(/^bg-|-\d+$/g, "")}
                loading={isLoading}
              />
            ))}
          </StatGrid>
        </>
      )}

      {/* Latest payments */}
      {ov.payments?.recent && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 mb-6">
          <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
            <h3 className="text-base font-semibold text-gray-900">Latest payments</h3>
            <Link to="/portal/admin/payments" className="text-sm font-medium text-emerald-700 hover:text-emerald-800 inline-flex items-center gap-1">
              View all <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          {ov.payments.recent.length ? (
            <ul className="divide-y divide-gray-100">
              {ov.payments.recent.map((p: any) => (
                <li key={p.order_id} className="px-5 py-3 flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-gray-900 truncate">
                      {p.name || p.username || "—"}
                      {p.username && p.name ? <span className="text-gray-400 font-normal"> · {p.username}</span> : null}
                    </p>
                    <p className="text-xs text-gray-500 truncate">
                      {p.mode} · {p.order_id}
                    </p>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <p className="text-sm font-semibold text-gray-900 tabular-nums">{rupees(p.amount)}</p>
                    <p className="text-xs text-gray-400 inline-flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      {p.paid_at ? new Date(p.paid_at.replace(" ", "T")).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "—"}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="px-5 py-8 text-center text-sm text-gray-500">No payments yet.</p>
          )}
        </div>
      )}

      <div
        className={`grid grid-cols-1 ${
          isSubAdmin ? "" : "lg:grid-cols-2"
        } gap-6`}
      >
        {/* Recent Activities — recent user signups; super-admin only. */}
        {!isSubAdmin && (
          <div className="bg-white rounded-xl shadow-sm border border-gray-200">
            <div className="px-5 py-4 border-b border-gray-100">
              <h3 className="text-base font-semibold text-gray-900">
                New users
              </h3>
            </div>
            <div className="p-6">
              {recentActivities.length > 0 ? (
                <ul className="space-y-4">
                  {recentActivities.map((activity) => (
                    <li key={activity.id} className="flex items-start">
                      <div className="flex-shrink-0">
                        <div className="h-10 w-10 rounded-full bg-emerald-50 flex items-center justify-center">
                          <UserPlus className="h-5 w-5 text-emerald-600" />
                        </div>
                      </div>
                      <div className="ml-4">
                        <p className="text-sm font-medium text-gray-900">
                          {activity.user}
                        </p>
                        {activity.customer_id && (
                          <p className="text-xs text-emerald-700">
                            Customer ID:{" "}
                            <span className="font-mono font-semibold">
                              {activity.customer_id}
                            </span>
                          </p>
                        )}
                        <p className="text-sm text-gray-500">
                          {activity.action} • {activity.time}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-gray-500 text-center py-4">No recent activities</p>
              )}
            </div>
          </div>
        )}

        {/* Quick Actions — each gated by the matching permission/role */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200">
          <div className="px-5 py-4 border-b border-gray-100">
            <h3 className="text-base font-semibold text-gray-900">Quick actions</h3>
          </div>
          <div className="p-6">
            <div className="grid grid-cols-2 gap-4">
              {hasPermission("daily_videos") && (
                <button
                  onClick={() =>
                    updateSearchParam({
                      options: { Modal: MODAL_OPEN.DAILY_VIDEO_MODAL },
                    })
                  }
                  className="flex flex-col items-center justify-center p-4 border-2 border-dashed border-gray-300 rounded-lg hover:border-blue-500 hover:bg-blue-50 transition-colors"
                >
                  <Video className="w-8 h-8 text-gray-400 mb-2" />
                  <span className="text-sm font-medium text-gray-900">
                    Add Daily Video
                  </span>
                </button>
              )}
              {isSuperAdmin && (
                <button
                  onClick={() =>
                    updateSearchParam({
                      options: { Modal: MODAL_OPEN.TRAINING_VIDEO_MODAL },
                    })
                  }
                  className="flex flex-col items-center justify-center p-4 border-2 border-dashed border-gray-300 rounded-lg hover:border-green-500 hover:bg-green-50 transition-colors"
                >
                  <Trophy className="w-8 h-8 text-gray-400 mb-2" />
                  <span className="text-sm font-medium text-gray-900">
                    Add Training Video
                  </span>
                </button>
              )}
              {hasPermission("promotion_videos") && (
                <button
                  onClick={() =>
                    updateSearchParam({
                      options: { Modal: MODAL_OPEN.PROMOTION_VIDEO_MODAL },
                    })
                  }
                  className="flex flex-col items-center justify-center p-4 border-2 border-dashed border-gray-300 rounded-lg hover:border-purple-500 hover:bg-purple-50 transition-colors"
                >
                  <Award className="w-8 h-8 text-gray-400 mb-2" />
                  <span className="text-sm font-medium text-gray-900">
                    Add Promotion Video
                  </span>
                </button>
              )}
              {isSuperAdmin && (
                <button
                  onClick={() =>
                    updateSearchParam({
                      options: { Modal: MODAL_OPEN.USER_MODAL },
                    })
                  }
                  className="flex flex-col items-center justify-center p-4 border-2 border-dashed border-gray-300 rounded-lg hover:border-red-500 hover:bg-red-50 transition-colors"
                >
                  <Users className="w-8 h-8 text-gray-400 mb-2" />
                  <span className="text-sm font-medium text-gray-900">
                    Manage Users
                  </span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
      {Modal === MODAL_OPEN.DAILY_VIDEO_MODAL && <DailyVideoFormModal />}
      {Modal === MODAL_OPEN.TRAINING_VIDEO_MODAL && <TrainingVideoFormModal />}
      {Modal === MODAL_OPEN.PROMOTION_VIDEO_MODAL && <PromotionVideoFormModal />}
      {Modal === MODAL_OPEN.USER_MODAL && <UserFormModal />}
    </div>
  );
}