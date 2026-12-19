# FreshKart

Single-shop poultry store with guest shopping, a shop console and a phone-friendly rider portal. The Flask service serves the Vite build and the API on one origin.

## Try it on this PC

Double-click **Start FreshKart.cmd**, leave its window open and visit http://127.0.0.1:5055. Stop the server with Ctrl+C. Use fictitious contact details only. This mode saves a MongoDB substitute to backend/demo.bson. Use one local process. The file contains personal data if entered. Do not publish this mode.

| Portal | Login | Demo password |
| --- | --- | --- |
| /admin | admin | FreshDemo!2026 |
| /delivery | rider | RiderDemo!2026 |

The sample PIN is **628001**. Put at least ₹100 of chicken in the cart. Delivery is ₹35 below ₹500 after discounts. Use a ten-digit sample mobile beginning with 6–9. Payment is recorded manually. No funds move.

1. At / select a pack, confirm a delivery point inside the green zone in the cart and submit guest checkout. Keep the order number. My orders uses an HTTP-only cookie on this browser for 90 days.
2. Open /admin in another tab. Confirm the order. The active rider with the fewest open orders is assigned. If necessary use Assign to select an available rider.
3. In /delivery accept it. In /admin mark Preparing then Ready.
4. In /delivery mark Picked up and Out for delivery. Record the amount actually received and confirm it. Mark Delivered separately.
5. In /admin open Collections. Check actual receipts before verifying a collection. Settle each cash receipt or shop UPI credit by entering the exact amount. Review Reports and Settlements.

The UI groups workflows into dialogs and tabs. Admin starts with Dashboard, Orders, Products, Categories, Inventory, Stock history, CSV import, Riders, Areas, Collections, Settlements, Reports, Settings, Audit log, Notifications and Password. Rider screens include Dashboard, Assigned, Active, History, Failed, Collections, Settlements, Notifications and Password. Use the active checkbox to archive a product or category. Match category names exactly in CSV files.

## Rebuild from source on Windows

Use Node 24 and Python 3.14 as tested here. Run from the project root in PowerShell.

~~~powershell
python -m venv backend/.venv
backend/.venv/Scripts/python -m pip install -r backend/requirements.txt
Set-Location frontend
npm.cmd ci
npm.cmd run build
npm.cmd test
npm.cmd run e2e
Set-Location ../backend
.venv/Scripts/python -m pytest -q
~~~

Playwright uses local Microsoft Edge and a transient test service on 5178. For Vite development, run the demo launcher and npm.cmd run dev under frontend on port 5173. Never run demo or test mode against live customer traffic.

## Deployment runbook

1. Build frontend/dist with npm ci and npm run build. Deploy the frontend build alongside backend. Install backend/requirements.txt in a Linux virtual environment. Keep .env outside public directories and Git. Use a private repository. No remote is required for local use.
2. Leave FRESHKART_MODE unset. Supply MONGODB_URI for an Atlas deployment supporting transactions, DATABASE for a dedicated database and PUBLIC_ORIGIN for the exact https origin without trailing slash. Restrict Atlas network access to the service and give its account only necessary database permissions. Enable backups and verify recovery with staging data.
3. From backend run python run.py create-admin and enter a unique password interactively. Production has no automatic seed. Start with gunicorn --workers 1 --threads 4 --bind 127.0.0.1:5055 run:app behind an HTTPS reverse proxy. Forward the original Origin header. Serve the UI and API from the same hostname. External origins receive no CORS grants. Configure edge rate limits, trusted client IP handling and shared limiter storage before multi-worker use. Do not expose Flask debug tools.
4. Monitor GET /api/v1/health and server errors. Keep sensitive request bodies out of logs. Set hours, policies, verified business details, PIN rules, categories, stock and rider accounts in admin. Hours use IST and same-day intervals. Each PIN has one rule. Set area-specific fees explicitly.
5. Before public use verify real Atlas transactions under competing orders, backups, login controls, delivery exceptions and payment reconciliation. Run security and privacy review, check performance on representative data and rehearse rollback. These checks are outstanding.
6. For a temporary HTTPS demonstration, use a separate staging database, strong staging accounts and a named Cloudflare Tunnel protected by Access. Route its staging hostname to http://127.0.0.1:5055 and use that HTTPS hostname for PUBLIC_ORIGIN. Run cloudflared tunnel run with your configured tunnel name. Stop the tunnel and revoke access after the demo. Never expose the local seeded demo. No tunnel or live deployment has been created.

See [API](docs/API.md) and [verification notes](docs/STATUS.md).


## Delivery area controls

In /admin open Areas. Edit the demo PIN 628001 and remove the example rectangle before adding your real service streets. Use Draw another zone, tap the corners in order, Finish zone, and Save. Multiple separated polygons can share the same PIN, fees and times. Use Add Area for another PIN. Turn Active off and Save to pause an entire PIN. Existing areas without boundaries need a drawing before they can serve orders. Do not treat the demo shape as a postal boundary.

The customer can grant location permission or tap a point on the map. Previously granted permission enables a fresh check on page load. For low accuracy or blocked permission use the map. Customers should verify the drop-off point in the cart. Geographic checks use the selected point, not the typed address. The shop checks the point again at checkout and saves it with the order for staff directions. Map tiles come from OpenStreetMap via Leaflet and Google Maps handles external navigation. Review map hosting, privacy disclosures, order retention and customer consent before production.
