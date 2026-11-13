# Register a service

Date: 2026-11-14
Scope: fifth slice of follow-up project 2 in `2026-11-13-product-audit-and-ia-design.md` (§4.7 Service catalog entry point, §4.8 Provider studio). Branch `feat/register-a-service` from `main`.

## 1. Goal

A person with `providers:write` can register a provider and attach a paid service from one place (the Service catalog), see exactly where funds will go before saving, and the old Provider studio page with its hardcoded demo data is gone.

## 2. What exists

- `RegisterCatalogPanel` (inside `ServicesPage`, live mode and `providers:write` only) already calls `createProvider` and `createService`. Problems: the pay-to field is pre-filled with a placeholder address, "Mark verified" is a self-asserted checkbox that defaults on, and there is no review step.
- The API takes only `externalKey, name, payTo, network, category?` for a service and `name, verified?` for a provider. There is no price or asset field, so none is shown or invented.
- `/provider` renders `ProviderPage`, which still shows `DEMO_INCOMING` and is reached from nowhere in the nav (it is in the unlisted protected routes).
- `TransactionsPage` has a free-text search but its route reads only `?tx=`.

## 3. Form changes

- The pay-to field starts empty. It must be an EVM address (`0x` plus 40 hex characters). This is a format check only; the backend remains authoritative.
- A new provider is registered with `verified` off by default. The control stays but is relabelled "Self-declared verified (set by you, not checked by Aegora)" so it never reads as an Aegora verification.
- `externalKey` must be 2 to 64 characters of letters, digits, `_`, `-` (no dots: the backend rejects them), starting with a letter or digit. Category, when given, is at most 64 characters. Network must look like a CAIP-2 id (`namespace:reference`). Service name 2 to 80 characters.
- All checks live in a pure `validateServiceDraft(draft)` returning per-field errors. The submit button stays enabled; errors appear on "Review".

## 4. Review step

"Review" validates, then shows a summary instead of saving:

- provider name, service name, external key, category
- network, named when known (`eip155:84532` becomes "Base Sepolia (eip155:84532)", otherwise the raw id)
- the full pay-to address in a monospace block
- the provider verification state ("Self-declared verified" or "Not verified (payments will be blocked)")
- two lines: "Payments for this service are sent to `<address>`." and "Registered network: `<network>`. Each payment's network comes from the request and must be allowed by the agent's Spending rules."
- the sentence: "Aegora saves this service as Active, so it shows as Allowed in the catalog and agents can request payments to it right away. Each payment is still checked against the agent's Spending rules, and is blocked unless the provider is marked verified. You can pause it from the catalog."

The backend creates a service Active, so registering is not inert and the copy must not claim otherwise. A provider review says: "Agents pay a provider through its services. Spending rules still decide every payment." and shows "Self-declared verified: Yes (payments to this provider pass the verified-provider check)" or "No (payments are blocked until it is verified)".

"Confirm and register" calls `createService`. "Back" returns to the form with values kept. A failed save stays on the review step with the error text and the values; it does not clear anything. A double-submit guard stops a second save while one is in flight. A new provider gets a short review (name, verified declaration) with the same Confirm and Back.

## 5. Retire the studio

- `/provider` becomes a server redirect to `/services`. `ProviderPage.tsx` and `DEMO_INCOMING` are deleted. `/provider` stays in the protected unlisted routes so a signed-out visit still goes to login first.
- The service drawer gets a link "See payments to this provider" to `/transactions?q=<provider name>`. The Payments route reads `q` and passes it to the existing search as its initial value. Incoming payments therefore come from real ledger data.

## 6. States

Demo mode: no register control and the page says changes are not saved (unchanged). Role without `providers:write`: no register control (UX only). A failed provider load shows the existing retryable warning and does not claim "no providers". Loading, validation failure, save failure and success feedback are each shown.

## 7. Units

| Unit | Responsibility |
|---|---|
| `providers/validateServiceDraft.ts` (+ test) | Pure: address, key, network, name checks |
| `providers/networkName.ts` (+ test) | Pure: known CAIP-2 ids to names |
| `providers/RegisterCatalogPanel.tsx` | Form plus review step (state machine form, review) |
| `providers/ServiceDrawer.tsx` | Payments link |
| `app/(dashboard)/provider/page.tsx` | Redirect |
| `app/(dashboard)/transactions/page.tsx`, `TransactionsPage.tsx` | `?q=` initial search |

## 8. Testing

- Unit: `validateServiceDraft` (valid; short, long and non-hex addresses; missing 0x; bad key characters; bad network; short name), `networkName` (known, unknown, malformed).
- Existing suite, typecheck, lint and build stay green; `nav.test.ts` still treats `/provider` as protected.
- Browser, live backend: empty pay-to blocks review; a valid service reaches the review step showing the address sentence; Back keeps values; Confirm registers and the service appears; `/provider` redirects to `/services`; the drawer link opens Payments with the search filled.

## 9. Out of scope

`coveredByPolicy` is hardcoded `true` for live catalog rows, so the catalog "Allowed" label does not reflect real policy coverage (pre-existing, noted in section 2; not changed here). Price and asset fields (the API has none), a provider role and nav item, editing or deleting services or providers, checksummed address (EIP-55) validation, the console visual redesign.
