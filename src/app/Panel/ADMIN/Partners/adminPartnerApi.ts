import toast from "react-hot-toast";
import { BASE_URL, SERVICE } from "@/constants/services";
import Lib from "@/utils/Lib";
import type { ApiJson } from "@/components/Partners/types";

/**
 * The two admin Partners calls useActionCall cannot express:
 *  - DELETE, whose refusals are 422 with a `code` (wallet_not_empty,
 *    pending_purchases) that the hook would turn into "Network Error";
 *  - bill images, which are private and must be fetched as a blob with the
 *    admin token (an <img src> cannot carry the Authorization header).
 *
 * 401 handling matches the hooks: drop the admin cookie and go to /login.
 */
const authHeaders = () => ({
  Accept: "application/json",
  Authorization: `Bearer ${Lib.getCookies("session-token") ?? ""}`,
});

const onUnauthorized = async (response: Response) => {
  try {
    const body: ApiJson = await response.json();
    toast.error(
      body?.code === "session_expired"
        ? "You were signed out because this account signed in elsewhere."
        : body?.message ?? "Please sign in again."
    );
  } catch {
    /* no body */
  }
  Lib.removeCookies("session-token");
  window.location.replace("/login");
};

/** DELETE /partners/{id}. Resolves true when deleted; shows the reason otherwise. */
export const deletePartner = async (id: number | string): Promise<boolean> => {
  try {
    const response = await fetch(`${BASE_URL}${SERVICE.PARTNERS}/${id}`, {
      method: "DELETE",
      headers: authHeaders(),
    });
    if (response.status === 401) {
      await onUnauthorized(response);
      return false;
    }
    const body: ApiJson = await response.json().catch(() => ({}));
    if (!response.ok) {
      toast.error(body?.message ?? "Could not delete the partner.");
      return false;
    }
    toast.success(body?.message ?? "Partner deleted");
    return true;
  } catch {
    toast.error("Network error. Please try again.");
    return false;
  }
};

/** Bill image `index` of purchase `id` as a blob (null when missing). */
export const loadAdminBill = async (id: number | string, index: number): Promise<Blob | null> => {
  const response = await fetch(
    `${BASE_URL}${SERVICE.ADMIN_CONTINUITY_PURCHASES}/${id}/bills/${index}`,
    { headers: authHeaders() }
  );
  if (response.status === 401) {
    await onUnauthorized(response);
    return null;
  }
  if (!response.ok) return null;
  return response.blob();
};
