# FreshKart API v1

Use /api/v1 as prefix. All POST requests require the configured Origin and X-FreshKart header with value 1. Send JSON unless indicated. Success returns 200 with JSON except image bytes. Failures return an error string in JSON, including 400 validation, 401 session, 403 permission, 404 missing record, 409 duplicate, 429 rate limit and 500 internal error. Store cookies in the browser. Product prices, quotes, collection amounts and settlement amounts use integer paise. Delivery area rules use whole rupees, weights use integer grams and timestamps use UTC.

## Guest

| Method and resource | Input | Result |
|---|---|---|
| GET /health | None | Database ping, ok and demo flags |
| GET /store | None | Store details, hours, open flag, active categories and products with delivered pack counts |
| GET /images/{id} | Image ID | JPEG |
| GET /area/{pin} | Six digits | Area, minimum, fee, free threshold and ETA |
| POST /quote | pin, point [latitude, longitude], items array of product ID under product, weight and qty | Priced lines, subtotal, fee, discount, minimum, total and ETA |
| POST /orders | Quote input plus name, mobile, house, street, area, optional landmark and instructions, method Cash or UPI, total and unique key | Order and guest cookie |
| GET /history | Guest cookie | Orders on this browser |
| POST /track | number and mobile | Matching order |
| POST /cancel | id and guest cookie | Cancelled order if placed |

## Staff

Replace {role} with admin or rider. Except login, each route requires that role’s session cookie.

| Method and resource | Input | Result |
|---|---|---|
| POST /{role}/login | login and password | Name and 12-hour session |
| POST /{role}/logout | Empty object | Session ended |
| POST /{role}/password | current and password | All sessions for account revoked |
| GET /{role}/data | None | Scoped dashboard records including orders, notifications and receipts. Admin also receives catalogue, areas, staff, settings, stock and audit records |
| POST /{role}/read | Empty object | Notifications marked read |
| POST /admin/upload | Multipart image field, request under 5 MB | Image path |
| POST /admin/save/{kind} | Fields below, include _id for updates | Saved id |
| POST /admin/adjust | product, signed delta, reason | Stock updated |
| POST /admin/import | csv text, commit boolean default false | Row results. Up to 500 rows with sku,name,category,price_per_kg,stock_kg,min_weight_g,available |
| POST /admin/order | id, action confirmed/preparing/ready/rejected/cancelled/assign, rider ID for assign | Updated order |
| POST /admin/finance | Collection id, action verify or settle, exact amount for settle | Verification or settlement recorded |
| POST /rider/availability | Empty object | Toggle availability |
| POST /rider/order | Assigned id, action accepted/picked_up/out_for_delivery/delivered/delivery_failed/collect | Updated order. Failure needs reason. Collection needs amount, method, confirmed true, unique key and optional notes |

Save accepts full records. Archive catalogue items by setting active false.

- categories — name, position, image, active.
- products — sku, name, category ID, price, stock, minimum, low, description, image, featured, active. Change existing stock via adjust.
- delivery_personnel — name, login, mobile, password on creation or reset, pins separated by commas, available, active.
- delivery_areas — name, pin, fee, minimum, free, eta, active.
- settings — _id store, name, address, contact, opening, closing, deliveryStart, deliveryEnd, closed, autoAccept, autoAssign, fee, minimum, free, eta, discount, offer, fssai, gstin, privacy, terms, cancellation, refund.

Filtering, order pagination, reports and CSV downloads currently run in the UI over role-scoped responses.

## Mapped delivery zones

GET /boundaries returns active public service polygons. POST /coverage takes point as [latitude, longitude] and returns available and, on a match, pin and name. Both /quote and /orders require point and matching pin. GET /area/{pin} only returns the fee rule. POST /admin/save/delivery_areas accepts zones as a list of polygons, each with 3 to 120 coordinate pairs. Active areas require one or more valid zones.
