import type { ReactNode } from "react";

/**
 * Row shapes of the Partners API (ProjectDocument/partners-module.md §5 in the
 * backend). Money is always a 2-decimal string.
 */
export type Money = string;

/**
 * API envelopes and error bodies are untyped JSON; this one alias is the
 * documented escape hatch instead of `any` scattered through the screens.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type ApiJson = any;

export interface PartnerBrief {
  id: number;
  partner_code: string;
  company_name: string;
  city: string | null;
  mode: "manual" | "auto";
  logo_url: string | null;
}

export interface PartnerRow extends PartnerBrief {
  contact_person: string | null;
  mobile: string | null;
  email: string | null;
  address_line1: string | null;
  address_line2: string | null;
  state: string | null;
  pincode: string | null;
  gstin: string | null;
  logo: string | null;
  commission_pct: string;
  link_code?: string | null;
  username: string;
  wallet_balance: Money;
  is_active: number;
  created_at_formatted: string;
  pending_purchases?: number;
}

export interface MemberBrief {
  name: string | null;
  customer_id: string | null;
  mobile: string | null;
}

export interface PurchaseRow {
  id: number;
  purchase_ref: string;
  partner: PartnerBrief;
  amount: Money;
  purchase_date: string;
  status: number;
  status_label: "pending" | "approved" | "rejected";
  source: "app" | "starpoint";
  rejection_reason: string | null;
  remarks: string | null;
  bill_count: number;
  decided_at_formatted: string | null;
  created_at_formatted: string;
  external_ref?: string | null;
  invoice_number?: string | null;
  commission_pct?: string | null;
  commission_amount?: Money | null;
  commission_reversed?: Money | null;
  decided_by?: string | null;
  user?: MemberBrief;
  meta?: { items?: Record<string, string>[] } | null;
  transactions?: TxnRow[];
}

export interface TxnRow {
  id: number;
  partner: PartnerBrief;
  type: string;
  direction: "credit" | "debit";
  amount: Money;
  balance_after: Money;
  purchase: { id: number; purchase_ref: string; amount: Money; status_label: string; source: string } | null;
  user: MemberBrief | null;
  reference: string | null;
  external_ref: string | null;
  remarks: string | null;
  actor_type: string;
  created_at_formatted: string;
  created_by_username?: string | null;
}

export interface ProductRow {
  id: number;
  partner_id: number;
  name: string;
  description: string | null;
  images: string[];
  image_urls: string[];
  mrp: Money;
  sale_price: Money;
  uom: string;
  quantity: string;
  pack_label: string;
  is_active: number;
  created_at_formatted: string;
}

/** The list filter object shared with FilterTab / useQueryParams.defaultFilter. */
export interface ListFilter {
  filter: Record<string, string>;
  pageNo: number;
  pageSize: number;
  sortBy: string;
  sortDir: string;
  search: string;
}

/** Column definition accepted by components/DataTable. */
export interface TableColumn<T> {
  title: string;
  key: string;
  sortable?: boolean;
  render?: (value: unknown, row: T) => ReactNode;
}
