import { ZoneEditor } from "./Zones";
import { useState, useEffect, useCallback } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Brand,
  Form,
  Receipt,
  Modal,
  money,
  weight,
  label,
  post,
  get,
  error,
  client,
} from "./shared";
import { Reports, Stats, Table, day, download } from "./reports";

const rules =
  "fee:number:Delivery_fee_₹ minimum:number:Minimum_order_₹ free:number:Free_above_₹ eta:number:ETA_minutes";
const fields = {
  Products:
    "name sku category price:number:Price_per_kg_₹ stock:number:Stock_grams minimum:number:Min_grams low:number:Low_stock_grams description:long photo:file featured:checkbox active:checkbox",
  Categories: "name position:number photo:file active:checkbox",
  Riders:
    "name login mobile:tel password:password pins:optional:PINs_comma_separated available:checkbox active:checkbox",
  Areas: "name pin " + rules + " active:checkbox",
  Settings:
    "name contact:optional address:long opening:time closing:time deliveryStart:time deliveryEnd:time " +
    rules +
    " discount:number:Discount_percent offer:optional closed:checkbox autoAccept:checkbox autoAssign:checkbox fssai:optional gstin:optional privacy:long terms:long cancellation:long refund:long",
  Inventory: "delta:number:Change_in_grams reason",
};
const kinds = {
  Products: "products",
  Categories: "categories",
  Riders: "delivery_personnel",
  Areas: "delivery_areas",
  Settings: "settings",
  Inventory: "products",
};
function Importer({ refresh }) {
  const [csv, set] = useState(""),
    [records, result] = useState([]),
    [msg, warn] = useState("");
  async function run(text, commit = false) {
    try {
      warn("");
      result(await post("admin/import", { csv: text, commit }));
      set(commit ? "" : text);
      refresh();
    } catch (e) {
      warn(error(e));
    }
  }
  return (
    <section className="panel stack">
      <button
        onClick={() =>
          download("template", [
            {
              sku: "CK001",
              name: "Example",
              category: "Whole",
              price_per_kg: 240,
              stock_kg: 10,
              min_weight_g: 250,
              available: true,
            },
          ])
        }
      >
        Download template
      </button>
      <label>
        Preview CSV · up to 500 rows
        <input
          type="file"
          accept=".csv"
          onChange={async (e) => {
            set("");
            result([]);
            if (e.target.files?.length) run(await e.target.files[0].text());
          }}
        />
      </label>
      {msg && <p role="alert">{msg}</p>}
      <Table records={records} />
      {csv && <button onClick={() => run(csv, true)}>Import valid rows</button>}
      {!!records.length && (
        <button onClick={() => download("results", records)}>
          Export results
        </button>
      )}
    </section>
  );
}

export default function Portal({ role }) {
  return <SessionGate key={role} role={role} />;
}

function SessionGate({ role }) {
  const [state, setState] = useState<"checking" | "login" | "ready">(
    "checking",
  );
  const [notice, setNotice] = useState("");
  const enter = useCallback(
    (data) => {
      client.setQueryData([role], data);
      setState("ready");
    },
    [role],
  );
  const clear = useCallback(() => {
    client.removeQueries({ queryKey: [role] });
    setState("login");
  }, [role]);
  // Check an existing session once. The login screen has no query observer.
  useEffect(() => {
    let active = true;
    get(role + "/data")
      .then((data) => {
        if (active) enter(data);
      })
      .catch((e) => {
        if (!active) return;
        if (e?.response?.status !== 401) setNotice(error(e));
        clear();
      });
    return () => {
      active = false;
    };
  }, [role, enter, clear]);
  if (state === "checking")
    return <main className="login">Checking session…</main>;
  if (state === "ready") return <Dashboard role={role} clear={clear} />;
  return (
    <main className="login panel stack">
      <Brand />
      <h2>{role === "admin" ? "Shop admin" : "Delivery partner"}</h2>
      <form
        className="stack"
        onSubmit={async (e) => {
          e.preventDefault();
          const form = e.currentTarget;
          const submit = form.querySelector("button")!;
          if (submit.disabled) return;
          const fields = new FormData(form);
          submit.disabled = true;
          setNotice("");
          try {
            await post(role + "/login", {
              login: fields.get("login"),
              password: fields.get("password"),
            });
            enter(await get(role + "/data"));
          } catch (err) {
            setNotice(error(err));
          } finally {
            submit.disabled = false;
          }
        }}
      >
        <label>
          Login
          <input name="login" autoComplete="username" required />
        </label>
        <label>
          Password
          <input
            name="password"
            type="password"
            autoComplete="current-password"
            required
          />
        </label>
        {notice && <div role="alert">{notice}</div>}
        <button type="submit">Sign in</button>
      </form>
    </main>
  );
}

function Dashboard({ role, clear }) {
  const admin = role === "admin";
  const [tab, go] = useState("Dashboard"),
    [msg, warn] = useState(""),
    [edit, open] = useState<any>(),
    [term, search] = useState(""),
    [date, filter] = useState(""),
    [status, choose] = useState(""),
    [page, paginate] = useState(0);
  const accessDenied = (e: any) => [401, 403].includes(e?.response?.status);
  const liveTab = [
    "Dashboard",
    "Orders",
    "Assigned",
    "Active",
    "Notifications",
    "Collections",
    "Settlements",
  ].includes(tab);
  const q = useQuery({
    queryKey: [role],
    queryFn: () => get(role + "/data"),
    refetchOnMount: false,
    refetchInterval: ({ state }) =>
      state.data && !accessDenied(state.error) && liveTab && !edit
        ? 5000
        : false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
  const d = q.data;
  const send = (path, data = {}) => post(role + "/" + path, data);
  const refresh = () => client.invalidateQueries({ queryKey: [role] });
  async function act(path, data = {}) {
    try {
      warn("");
      await send(path, data);
      await refresh();
    } catch (e) {
      warn(error(e));
    }
  }
  const [zones, setZones] = useState([]);
  const expired = accessDenied(q.error);
  useEffect(() => {
    if (expired) clear();
  }, [expired, clear]);
  if (!d || expired) return null;
  const menu = [
    "Dashboard",
    ...(admin
      ? [
          "Orders",
          "Products",
          "Categories",
          "Inventory",
          "Stock history",
          "CSV import",
          "Riders",
          "Areas",
        ]
      : ["Assigned", "Active", "History", "Failed"]),
    "Collections",
    "Settlements",
    ...(admin ? ["Reports", "Settings", "Audit log"] : []),
    "Notifications",
    "Password",
  ];
  const orders = d.orders.filter((o) => {
    if (tab === "Assigned") return o.stage === "assigned";
    if (tab === "Active")
      return ["accepted", "picked_up", "out_for_delivery"].includes(o.stage);
    if (tab === "Failed") return o.status === "delivery_failed";
    if (tab === "History")
      return ["delivered", "delivery_failed", "cancelled"].includes(o.status);
    return (
      (!term ||
        [o.name, o.number, o.mobile, o.riderName]
          .join(" ")
          .toLowerCase()
          .includes(term.toLowerCase())) &&
      (!date || day(o) === date) &&
      (!status || o.status === status)
    );
  });
  const title = edit?.kind;

  const data = edit?.record || {};
  async function save(v) {
    if (title === "Inventory")
      await send("adjust", {
        product: data._id,
        delta: v.delta,
        reason: v.reason,
      });
    else if (title === "Assign")
      await send("order", { id: data._id, action: "assign", rider: v.rider });
    else if (title === "Failure")
      await send("order", {
        id: data._id,
        action: "delivery_failed",
        reason: v.reason,
      });
    else if (title === "Collect")
      await send("order", {
        id: data._id,
        action: "collect",
        amount: Math.round(v.amount * 100),
        method: v.method,
        notes: v.notes,
        confirmed: v.confirmed,
        key: edit.key,
      });
    else if (title === "Settlement")
      await send("finance", {
        id: data._id,
        action: "settle",
        amount: Math.round(v.amount * 100),
      });
    else {
      const body = { ...v };
      if (title === "Areas") body.zones = zones;
      if (title === "Products") body.price = Math.round(v.price * 100);
      if (v.photo?.length) {
        const f = new FormData();
        f.append("image", v.photo[0]);
        body.image = (await send("upload", f)).image;
      }
      delete body.photo;
      await send("save/" + kinds[title], body);
    }
    open(null);
    await refresh();
  }
  function modal(kind, record = {}) {
    setZones((record as any).zones || []);
    open({ kind, record, key: crypto.randomUUID() });
  }
  function orderCard(o) {
    const action = (a) => act("order", { action: a, id: o._id });
    const buttons = admin
      ? {
          placed: ["confirmed", "rejected", "cancelled"],
          confirmed: ["preparing", "cancelled"],
          preparing: ["ready"],
        }[o.status] || []
      : {
          assigned: ["accepted"],
          accepted: o.status === "ready" ? ["picked_up"] : [],
          picked_up: ["out_for_delivery"],
          out_for_delivery: ["delivered"],
        }[o.stage] || [];
    return (
      <section className="panel stack" key={o._id}>
        <Receipt o={o} />
        <div className="actions">
          {admin &&
            ["confirmed", "preparing", "ready"].includes(o.status) &&
            o.stage !== "picked_up" && (
              <button onClick={() => modal("Assign", o)}>
                {o.rider ? "Reassign" : "Assign"}
              </button>
            )}
          {!admin && (
            <>
              <a className="tag" href={"tel:" + o.mobile}>
                Call customer
              </a>
              <a
                className="tag"
                target="_blank"
                rel="noreferrer"
                href={
                  "https://www.google.com/maps/dir/?api=1&destination=" +
                  encodeURIComponent(
                    o.point
                      ? o.point.join(",")
                      : [
                          o.house,
                          o.street,
                          o.area,
                          ...(o.pin === "628001"
                            ? ["Thoothukudi", "Tamil Nadu"]
                            : []),
                          o.pin,
                          "India",
                        ].join(", "),
                  )
                }
              >
                Directions
              </a>
              {["out_for_delivery", "delivered"].includes(o.status) &&
                o.total > o.paid && (
                  <button onClick={() => modal("Collect", o)}>
                    Collect payment
                  </button>
                )}
              {["accepted", "picked_up", "out_for_delivery"].includes(
                o.stage,
              ) && (
                <button className="quiet" onClick={() => modal("Failure", o)}>
                  Report failure
                </button>
              )}
            </>
          )}
          {buttons.map((a) => (
            <button
              key={a}
              onClick={() => {
                if (
                  !["rejected", "cancelled"].includes(a) ||
                  confirm(label(a) + "?")
                )
                  action(a);
              }}
            >
              {label(a)}
            </button>
          ))}
        </div>
      </section>
    );
  }
  return (
    <div className="portal">
      <aside>
        <Brand />
        {menu.map((t) => (
          <button
            key={t}
            className={tab === t ? "active" : ""}
            onClick={() => {
              go(t);
              if (t !== tab) void refresh();
              warn("");
              search("");
              filter("");
              choose("");
              paginate(0);
            }}
          >
            {t}
            {t === "Notifications" &&
              " (" + d.notifications.filter((n) => !n.read).length + ")"}
          </button>
        ))}
        <button
          onClick={async () => {
            await send("logout");
            clear();
          }}
        >
          Sign out
        </button>
      </aside>
      <main className="workspace">
        <div className="row">
          <h2>{tab}</h2>
          <span>{d.name}</span>
          {!admin && (
            <button onClick={() => act("availability")}>
              {d.available ? "Go offline" : "Go online"}
            </button>
          )}
        </div>
        {q.error && (
          <div className="row" role="status">
            Updates paused. Showing the last available data.
            <button onClick={() => void refresh()}>Retry</button>
          </div>
        )}
        {msg && <p role="alert">{msg}</p>}
        {tab === "Dashboard" && (
          <>
            <Stats data={d} admin={admin} />
            <h3>Latest orders</h3>
            {orders.slice(0, 4).map(orderCard)}
          </>
        )}
        {["Orders", "Assigned", "Active", "History", "Failed"].includes(
          tab,
        ) && (
          <>
            {tab === "Orders" && (
              <div className="actions">
                <input
                  placeholder="Order, customer or rider"
                  onChange={(e) => {
                    search(e.target.value);
                    paginate(0);
                  }}
                />
                <input
                  type="date"
                  onChange={(e) => {
                    filter(e.target.value);
                    paginate(0);
                  }}
                />
                <select
                  onChange={(e) => {
                    choose(e.target.value);
                    paginate(0);
                  }}
                >
                  <option value="">All statuses</option>
                  {[
                    "placed",
                    "confirmed",
                    "preparing",
                    "ready",
                    "out_for_delivery",
                    "delivered",
                    "cancelled",
                    "rejected",
                    "delivery_failed",
                  ].map((x) => (
                    <option key={x} value={x}>
                      {label(x)}
                    </option>
                  ))}
                </select>
              </div>
            )}
            {orders.slice(page * 10, page * 10 + 10).map(orderCard)}
            {!orders.length && <p>No matching orders.</p>}
            <div className="actions">
              <button disabled={!page} onClick={() => paginate(page - 1)}>
                Previous
              </button>
              {orders.length} orders
              <button
                disabled={(page + 1) * 10 >= orders.length}
                onClick={() => paginate(page + 1)}
              >
                Next
              </button>
            </div>
          </>
        )}
        {kinds[tab] && tab !== "Settings" && (
          <>
            {tab === "Areas" && (
              <p>
                Draw one or more delivery zones for each PIN. Only locations
                inside active zones can order. Edit an area to change its
                boundaries or pause delivery.
              </p>
            )}
            {tab !== "Inventory" && (
              <button onClick={() => modal(tab)}>
                Add {tab.slice(0, -1).replace("Categorie", "Category")}
              </button>
            )}
            {d[kinds[tab]].map((x) => (
              <div className="panel stack" key={x._id}>
                <div className="row">
                  <b>
                    {x.name} {!x.active && " · Inactive"}
                  </b>
                  {x.pin && (
                    <span>
                      {x.pin} · {x.zones?.length || 0} mapped zones · ₹{x.fee}
                    </span>
                  )}
                  {x.sku && (
                    <span>
                      {x.sku} · {money(x.price)}/kg · {weight(x.stock)}{" "}
                      {x.stock <= x.low && " · Low stock"}
                    </span>
                  )}
                  <button onClick={() => modal(tab, x)}>
                    {tab === "Inventory" ? "Adjust" : "Edit"}
                  </button>
                </div>
                {tab === "Riders" && (
                  <details>
                    <summary>
                      {x.available ? "Available" : "Offline"} · {x.mobile}
                    </summary>
                    {d.orders
                      .filter((o) => o.rider === x._id)
                      .map((o) => (
                        <p key={o._id}>
                          {o.number} · {label(o.status)} · {money(o.paid)}
                        </p>
                      ))}
                    {d.settlements
                      .filter((c) => c.rider === x._id)
                      .map((c) => (
                        <p key={c._id}>
                          {c.number} · Settled {money(c.amount)}
                        </p>
                      ))}
                  </details>
                )}
              </div>
            ))}
          </>
        )}
        {tab === "Settings" && (
          <button onClick={() => modal("Settings", d.settings)}>
            Edit store and business information
          </button>
        )}
        {tab === "CSV import" && <Importer refresh={refresh} />}
        {tab === "Stock history" && (
          <Table
            records={d.inventory_logs.map((x) => ({
              date: day(x),
              product: x.name,
              grams: x.delta,
              balance: x.balance,
              reason: x.reason,
              order: x.order,
            }))}
          />
        )}
        {tab === "Audit log" && <Table records={d.audit_logs} />}
        {tab === "Reports" && <Reports d={d} />}
        {["Collections", "Settlements"].includes(tab) && (
          <>
            {!d[tab.toLowerCase()].length && <p>No records yet.</p>}
            {d[tab.toLowerCase()].map((c) => (
              <section className="panel stack" key={c._id}>
                <div className="row">
                  <b>
                    {c.number} · {c.method}
                  </b>
                  <strong>{money(c.amount)}</strong>
                </div>
                <small>
                  {admin &&
                    d.delivery_personnel.find((r) => r._id === c.rider)
                      ?.name}{" "}
                  · {new Date(c.created).toLocaleString()} · {c.notes}
                </small>
                {tab === "Collections" && (
                  <>
                    <p>
                      Expected {money(c.expected)} ·{" "}
                      {c.settled
                        ? "Settled"
                        : c.verified
                          ? "Verified"
                          : "Pending verification"}
                    </p>
                    {admin &&
                      !c.settled &&
                      (c.verified ? (
                        <button onClick={() => modal("Settlement", c)}>
                          Settle
                        </button>
                      ) : (
                        <button
                          onClick={() =>
                            act("finance", { id: c._id, action: "verify" })
                          }
                        >
                          Verify collection
                        </button>
                      ))}
                  </>
                )}
              </section>
            ))}
          </>
        )}
        {tab === "Password" && (
          <Form
            fields="current:password:Current_password password:password:New_password"
            button="Change and sign out"
            submit={async (v) => {
              await send("password", v);
              clear();
            }}
          />
        )}
        {tab === "Notifications" && (
          <>
            <button onClick={() => act("read")}>Mark all read</button>
            {d.notifications.map((n) => (
              <section className="panel" key={n._id}>
                {!n.read && "● "}
                {n.message} · {new Date(n.created).toLocaleString()}
              </section>
            ))}
          </>
        )}
      </main>
      {edit && (
        <Modal title={title} close={() => open(null)}>
          <Form
            fields={
              title === "Riders" && data._id
                ? fields.Riders.replace(
                    "password:password",
                    "password:password:Reset_password",
                  )
                : fields[title] ||
                  {
                    Assign: "rider",
                    Failure: "reason",
                    Collect:
                      "amount:number:Amount_₹ method notes:optional confirmed:checkbox:Payment_received",
                    Settlement: "amount:number:Verified_amount_₹",
                  }[title]
            }
            initial={
              kinds[title] && title !== "Inventory"
                ? {
                    active: true,
                    minimum: 250,
                    low: 1000,
                    position: 0,
                    category: d.categories?.[0]?._id,
                    ...data,
                    price: data.price / 100,
                  }
                : title === "Collect"
                  ? {
                      method: data.method,
                      amount: (data.total - data.paid) / 100,
                    }
                  : {}
            }
            options={{
              category: d.categories?.map((x) => [x._id, x.name]),
              rider: d.delivery_personnel
                ?.filter((r) => r.active && r.available && r._id !== data.rider)
                .map((r) => [r._id, r.name]),
              method: [
                ["Cash", "Cash"],
                ["UPI", "UPI"],
              ],
            }}
            submit={save}
          >
            {title === "Areas" && (
              <ZoneEditor zones={zones} setZones={setZones} />
            )}
            {title === "Settlement" && (
              <p>Confirm {money(data.amount)} received by the shop.</p>
            )}
            {title === "Products" && data._id && (
              <small>Use Inventory to change stock.</small>
            )}
          </Form>
        </Modal>
      )}
    </div>
  );
}
