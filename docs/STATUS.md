# FreshKart verification report

The README inventories the portals, workflows and deployment steps. API.md lists the implemented endpoints. The project uses modular Flask services and a single React build. Admin charts and downloadable reports derive from database records.

## Collections

products, categories, orders, admin_users, delivery_personnel, delivery_areas, settings, inventory_logs, cod_collections, cod_settlements, notifications, audit_logs, sessions, assignment_logs and images. References use ObjectId strings. Orders and collections have unique request keys. Store settings hold a percentage discount. A dispatch revision serializes concurrent assignment decisions in Atlas transactions.

## Local verification

- Pytest passed 8 tests for order and payment lifecycle, duplicate operations, partial payments, cancellation and stock, invalid prices and weights, PIN checks, CSV preview/import, inventory adjustments, archive, permissions, reassignment, guest tracking and unavailable riders. Mongomock emitted datetime deprecation warnings.
- Vitest and React Testing Library passed 1 product weight and pricing test.
- Playwright on Edge passed the full product creation through settlement flow plus 6 storefront viewport checks at 360, 390, 430, 768, 1366 and 1920 pixels. Layout checks assert horizontal fit. They do not cover every staff page or real phone.
- TypeScript and Vite production build passed with nonfatal Zod annotation warnings. Windows demo health check succeeded on 5055.
- Controls implemented include Argon2 password hashing, role and assignment enforcement, session expiry and revocation, strict same-site cookies, origin checks, server price validation, rate limits and staff action logs.

## Outstanding before public use

Local tests use mongomock. Atlas connectivity, transaction contention, real backups, HTTPS hosting, secure tunnel, external monitoring and independent security review have not been verified. No GitHub remote or public host was configured. No external notifications, automatic UPI verification or payment gateway. Replace demo art and sample details with shop assets and verified business information.

Guest history depends on the browser cookie. Tracking on another device requires order number and phone. The current implementation groups screens in tabs and dialogs. Reports and filters use full role datasets, so add server-side pagination and aggregation for larger volumes. Reservations remain until processed or cancelled. There is no automatic pending-order expiry, failed-delivery retry workflow or settlement discrepancy adjustment UI. Configure each PIN separately. Discounts are store-wide. Tests are representative rather than exhaustive.
