import { useState } from "react";
import {
  BarChart,
  Bar,
  Tooltip,
  XAxis,
  YAxis,
  ResponsiveContainer,
} from "recharts";
import { label, money, weight } from "./shared";
export const day = (o) =>
  new Date(o.created).toLocaleDateString("sv-SE", { timeZone: "Asia/Kolkata" });
const sum = (rows, k = "amount") => rows.reduce((v, x) => v + x[k], 0);
export function Stats({ data: d, admin }) {
  const today = day({ created: new Date() });
  const orders = d.orders,
    done = orders.filter((o) => o.status === "delivered"),
    current = orders.filter((o) => day(o) === today),
    cash = d.collections.filter((c) => !c.settled && c.method === "Cash");
  const stats = admin
    ? {
        "All orders": orders.length,
        "Orders today": current.length,
        "Delivered sales": money(sum(done, "total")),
        "Today’s sales": money(
          sum(
            done.filter((o) => day(o) === today),
            "total",
          ),
        ),
        "Active riders": d.delivery_personnel.filter((r) => r.active).length,
        "Low stock": d.products.filter((p) => p.stock <= p.low).length,
        "Pending settlements": d.collections.filter((c) => !c.settled).length,
        "Cash due": money(sum(cash)),
      }
    : {
        "New assignments": orders.filter((o) => o.stage === "assigned").length,
        "Delivered today": done.filter((o) => day(o) === today).length,
        "Collected today": money(
          sum(d.collections.filter((c) => day(c) === today)),
        ),
        "Cash due": money(sum(cash)),
      };
  const chart = [
    "placed",
    "confirmed",
    "preparing",
    "ready",
    "out_for_delivery",
    "delivered",
    "cancelled",
    "rejected",
    "delivery_failed",
  ].map((status) => ({
    name: label(status),
    orders: orders.filter((o) => o.status === status).length,
  }));
  return (
    <>
      <div className="stats">
        {Object.entries(stats).map(([k, v]) => (
          <section className="stat" key={k}>
            <small>{k}</small>
            <strong>{v}</strong>
          </section>
        ))}
      </div>
      {admin && (
        <section className="panel">
          <h3>Order status</h3>
          <ResponsiveContainer width="100%" height={320}>
            <BarChart data={chart} layout="vertical">
              <XAxis type="number" allowDecimals={false} />
              <YAxis type="category" dataKey="name" width={125} fontSize={14} />
              <Bar
                isAnimationActive={false}
                dataKey="orders"
                fill="#21734d"
                radius={6}
              />
              <Tooltip />
            </BarChart>
          </ResponsiveContainer>
        </section>
      )}
    </>
  );
}
export function download(name, records) {
  const csv = [Object.keys(records[0]), ...records.map(Object.values)]
    .map((a) =>
      a
        .map(
          (v) =>
            '"' +
            String(v ?? "")
              .replace(/^[=+\-@\t\r]/, "'$&")
              .replaceAll('"', '""') +
            '"',
        )
        .join(","),
    )
    .join("\r\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
  a.download = name + ".csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
export function Table({ records }) {
  return !records.length ? (
    <p>No records yet.</p>
  ) : (
    <div className="tablebox">
      <table>
        <thead>
          <tr>
            {Object.keys(records[0]).map((k) => (
              <th key={k}>{label(k)}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {records.map((o, i) => (
            <tr key={i}>
              {Object.values(o).map((v, j) => (
                <td key={j}>{String(v ?? "")}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
export function Reports({ d }) {
  const [type, set] = useState("Sales"),
    [start, from] = useState(""),
    [end, to] = useState("");
  const within = (o) => (!start || day(o) >= start) && (!end || day(o) <= end);
  const orders = d.orders.filter(within),
    done = orders.filter((o) => o.status === "delivered");
  let records: any[] = (type === "Sales" ? done : orders).map((o) => ({
    date: day(o),
    order: o.number,
    status: o.status,
    total: o.total / 100,
    collected: o.paid / 100,
  }));
  if (type === "Products")
    records = d.products.map((p) => {
      const lines = done
        .flatMap((o) => o.items)
        .filter((l) => l.product === p._id);
      return {
        product: p.name,
        grams: lines.reduce((v, l) => v + l.weight * l.qty, 0),
        gross: sum(lines, "total") / 100,
      };
    });
  if (type === "Inventory")
    records = d.inventory_logs.filter(within).map((x) => ({
      date: day(x),
      product: x.name,
      change: x.delta,
      balance: x.balance,
      reason: x.reason,
    }));
  if (type === "Riders")
    records = d.delivery_personnel.map((r) => ({
      rider: r.name,
      delivered: done.filter((o) => o.rider === r._id).length,
      failed: orders.filter(
        (o) => o.rider === r._id && o.status === "delivery_failed",
      ).length,
      cashOutstanding:
        sum(
          d.collections.filter(
            (c) =>
              c.rider === r._id &&
              c.method === "Cash" &&
              !c.settled &&
              within(c),
          ),
        ) / 100,
    }));
  if (["Collections", "Settlements"].includes(type))
    records = d[type.toLowerCase()].filter(within).map((c) => ({
      date: day(c),
      order: c.number,
      rider: d.delivery_personnel.find((r) => r._id === c.rider)?.name,
      method: c.method,
      amount: c.amount / 100,
    }));
  return (
    <>
      <div className="actions">
        <select value={type} onChange={(e) => set(e.target.value)}>
          {[
            "Sales",
            "Orders",
            "Products",
            "Inventory",
            "Riders",
            "Collections",
            "Settlements",
          ].map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
        <label>
          From
          <input type="date" onChange={(e) => from(e.target.value)} />
        </label>
        <label>
          To
          <input type="date" onChange={(e) => to(e.target.value)} />
        </label>
        <button
          disabled={!records.length}
          onClick={() => download(type, records)}
        >
          Export CSV
        </button>
      </div>
      <Table records={records} />
    </>
  );
}
