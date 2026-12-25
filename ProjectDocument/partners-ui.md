# Partners UI (admin console + partner portal)

Branch: `ecomconnected`. Backend contract: `starmlm-laravel/ProjectDocument/partners-module.md`
and sections P1-P25 of `starmlm-laravel/API_DOCUMENTATION.txt`.

This repo has two Partners surfaces:

1. **Admin screens** inside the existing console (`/portal/admin/*`).
2. **Partner portal**, a separate login for partner stores (`/partner/*`).

## Money in the UI

`src/utils/money.ts` is used by every Partners screen.

- The API sends amounts as 2-decimal strings. The UI never does float arithmetic on them.
- `formatINR("1234567.5")` gives `₹12,34,567.50`. It groups the digits of the string, en-IN style.
- `isValidAmount` matches the API rule: greater than 0, at most 8 integer digits and 2 decimals. It rejects `0`, `1.005`, `1e3`, `1,000` and `+10`. `isValidPct` checks 0-100 with 2 decimals.
- Comparisons and sums use integer paise (`toPaise`, `fromPaise`, `amountLte`). Two examples:
  - the recharge dialog's "balance after";
  - the product form's check that sale price ≤ MRP.
- `estimateCommission(amount, pct)` uses round-half-up in integer paise, like the server. The approve dialog shows this estimate. The server's figure is the one that counts.

## 1. Admin screens

**Who sees them:** the super-admin, and sub-admins with the new `partners` permission. The permission is in the JWT claim `permissions.partners` and is set by `can_partners` on the sub-admin.

**How they are guarded:**

- each route sits in `<PermissionGuard need="partners">`;
- the sidebar items are gated with `can("partners")`;
- the backend answers 403 `forbidden` anyway.

| Route | Screen | APIs |
|---|---|---|
| `/portal/admin/partners` | Partners list:<br>- search;<br>- filters: mode, active status, created from/to;<br>- status toggle (confirms before deactivating);<br>- edit, recharge, delete;<br>- link to the partner's wallet ledger. | `GET partners`, `PATCH partners/status-update`, `DELETE partners/{id}` |
| (modal) Add / Edit Partner | Fields:<br>- company/store, GSTIN;<br>- logo, through the existing chunked `POST upload` (`FileUpload`);<br>- contact, mobile, email;<br>- address, city, state, pincode;<br>- commission %;<br>- mode manual/auto; link code (auto only);<br>- portal username and password (optional on edit, and setting one signs the partner out);<br>- active. | `POST partners`, `GET/PUT partners/{id}` |
| (modal) Recharge | Fields: amount (>0, ≤2 decimals), reference (UTR), remarks.<br>Shows the balance before and after, and a success popup with the new balance. | `POST partners/recharge` |
| (modal) Wallet adjustment (⇄ icon) | Choice: Add (correction) / Deduct (correction) / Withdrawal (paid back to partner).<br>Fields: amount (>0, ≤2 decimals), reference (required for withdrawal), reason (required).<br>Balance after shown in paise; a deduction above the balance is blocked here and by the server. | `POST partners/wallet-adjustment` |
| `/portal/admin/partner-transactions` | Wallet ledger:<br>- filters: search, partner, type (recharge / commission_debit / commission_reversal), purchase status, from/to;<br>- totals cards;<br>- Excel export of the current filter.<br>`?partner_id=` presets the partner filter. | `GET partner-wallet-transactions`, `GET partner-wallet-transactions/export/excel` |
| `/portal/admin/continuity-purchases` | All partners' purchases:<br>- filters: search, partner, status, source, purchase date from/to;<br>- Excel export;<br>- detail modal: purchase, Starpoint items, wallet entries, and bill images. | `GET admin-continuity-purchases[/{id}]`, `.../export/excel`, `GET admin-continuity-purchases/{id}/bills/{i}` |
| `/portal/admin/sub-admins` | The permission grid has a new **Partners (incl. wallet recharge)** checkbox (`can_partners`). The list shows a Partners chip. | `POST/PUT sub-admins` |

**Notes:**

- Lists use the house hooks (`useGetCall` / `useActionCall`) through `SERVICE` keys. Empty filter values are removed from `search_param` (`listQuery`).
- `DELETE partners/{id}` refuses with a 422 `code` (`wallet_not_empty` or `pending_purchases`), and the hook would show that as "Network Error". So delete goes through `adminPartnerApi.deletePartner`, which shows the server's reason. A 401 there is handled the way the hooks handle it.
- Bill images are private, so they are fetched as blobs with the admin token (`loadAdminBill`) and shown from object URLs.
- `FilterTab` gained the Partners filter fields and an optional `dynamicOptions` prop, which supplies the fetched partner dropdown.
- Fix in `FileUpload`: the remove-file button now has `type="button"`. Without it, the button submitted the surrounding form.

## 2. Partner portal (`/partner/*`)

### Where it lives, and why

The portal is a section of this app, not a new app:

- **Device fit:** the admin console is the desktop web app. Partners also work on a desktop: they check bills, approve them and manage a catalogue.
- **Reuse:** the portal reuses DataTable, FilterTab, Modal and the same build and deploy.
- **Separation from members:** the member PWA (and its Android wrapper) is member-only, so partners should not be in it.

The portal is isolated from the admin session:

- **Token:** its own token, `partnerjwt`, in its own cookie, `partner-session-token`. The admin cookie `session-token` is never read or cleared by portal code.
- **HTTP layer:** its own provider and API layer (`src/app/PartnerPortal/partnerAuth.tsx`). Portal screens never use `useGetCall` / `useActionCall`, which carry the admin cookie and redirect to the admin `/login`.
- **Routing:** `PartnerRoutes` is mounted for every visitor in `AllRoutes`, whatever the admin role. An admin and a partner can be signed in side by side in one browser.

### Auth rules

- **Login:** `POST partner/auth/login`. The token is accepted only if its claims have `type: "partner"` and an unexpired `exp`. The cookie expiry follows `exp`.
- **Guard:** `PartnerGuard` sends the visitor to `/partner/login` when there is no valid token.
- **Single session:** any 401 clears the partner cookie and redirects to `/partner/login` with the reason:
  - `session_expired`: "signed out because this partner account signed in on another device or browser";
  - `token_expired`, and others: the server's message.
- **Logout:** `POST partner/logout` (keepalive), then local sign-out.

### Screens

| Route | Screen | APIs |
|---|---|---|
| `/partner/login` | Username / password. | `POST partner/auth/login` |
| (header) | Store name, code, commission %, wallet balance, logout. | `GET partner/me` |
| `/partner/purchases` | Continuity purchases:<br>- defaults to Pending;<br>- filters: search, status, source, from/to;<br>- bill viewer.<br>**Approve** confirms first, showing the estimated commission and the wallet balance (with a warning if it looks too low), then reports the commission debited and the new balance.<br>**Insufficient balance** (422 `insufficient_balance`) shows an error dialog with the server message. The dialog says nothing was charged, the purchase is still pending, and StarUpWorld should recharge the wallet.<br>**Reject** asks for a reason (3-500 characters).<br>409 `already_decided` is shown and the list refreshes. | `GET partner/continuity-purchases[/{id}]`, `GET .../{id}/bills/{i}`, `PATCH .../approve`, `PATCH .../reject` |
| `/partner/products` | Product list:<br>- search and active filter;<br>- active toggle, edit, delete.<br>The add/edit form has:<br>- name, description;<br>- MRP, sale price (≤ MRP);<br>- UOM and quantity (≤3 decimals);<br>- active;<br>- multiple images: 1-8, jpg/png/webp, ≤5 MB each, with previews and removal.<br>Edit sends `keep_images[]` plus new `images[]`. | `GET/POST partner/products`, `GET/POST/DELETE partner/products/{id}`, `PATCH partner/products/status-update` |
| `/partner/wallet` | Balance, and the ledger with filters: type, purchase status, from/to. Member mobiles are masked by the API. | `GET partner/wallet-transactions` |
| `/partner/change-password` | Fields: current, new (min 8, different), confirm. | `PATCH partner/changepassword` |

## Files

- `src/utils/money.ts`
- `src/components/Partners/`: `PartnerUi.tsx` (badges, BillGallery, swal), `PurchaseDetail.tsx`, `types.ts`
- `src/components/FormModals/PartnerModal/`: `PartnerFormModal.tsx`, `PartnerRechargeModal.tsx`, `PartnerAdjustModal.tsx`
- `src/app/Panel/ADMIN/Partners/`: `Partners.tsx`, `PartnerTransactions.tsx`, `ContinuityPurchases.tsx`, `adminPartnerApi.ts`, `usePartnerOptions.ts`
- `src/app/PartnerPortal/`: `partnerAuth.tsx`, `PartnerLogin.tsx`, `PartnerLayout.tsx`, `PartnerPurchases.tsx`, `PartnerProducts.tsx`, `PartnerProductForm.tsx`, `PartnerWallet.tsx`, `PartnerChangePassword.tsx`
- `src/routes/ROUTE-PATHS/PartnerRoutes.tsx`

**Edited:**

- `AllRoutes.tsx`, `AdminRoutes.tsx`
- `SideBar.tsx`
- `AuthContext.tsx` (`partners` permission)
- `SubAdminForm.tsx`, `SubAdminManagement.tsx`
- `FilterTab.tsx`, `FileUpload.tsx`
- `services.ts`, `others.ts` (`MODAL_OPEN` keys)

## How to run locally

1. Start the backend:

   ```
   cd ../starmlm-laravel && php artisan serve
   ```

   To use a throwaway database, set `DB_DATABASE` in the process environment and add `--no-reload`. Without it, the server re-reads `.env`.

2. Start this app against the local API. Process environment variables override `.env`:

   ```
   VITE_BASE_URL=http://127.0.0.1:8000/api/v1/ VITE_STORAGE=http://127.0.0.1:8000 npm run dev
   ```

3. Open the pages:
   - Admin: `http://localhost:8080/login`, then the **Partners** menu.
   - Partner portal: `http://localhost:8080/partner/login`.

4. Checks:

   ```
   npm run lint     # the repo-wide baseline already has many errors; the Partners files are clean of errors
   npm run build
   ```
