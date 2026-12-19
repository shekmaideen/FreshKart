import { useCoverage, LocationPicker } from "./Zones";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import {
  MapPin,
  ShoppingBag,
  Search,
  Package,
  Plus,
  Trash2,
  Clock,
  Truck,
  Wallet,
  UserRound,
} from "lucide-react";
import { Link } from "react-router-dom";
import { z } from "zod";
import {
  Brand,
  Form,
  Modal,
  Receipt,
  Totals,
  error,
  get,
  post,
  money,
  weight,
  label,
} from "./shared";
import { Ride } from "./Ride";
import {
  ChevronDown,
  Sparkles,
  LayoutGrid,
  Drumstick,
  Beef,
  ChefHat,
  CookingPot,
  Bird,
  Feather,
} from "lucide-react";
import { Cut } from "./art";

const city = "Thoothukudi, Tamil Nadu, India";
const mapsLink =
  "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(city);
type Line = { product: string; weight: number; qty: number };
const useCart = create(
  persist(() => ({ items: [] as Line[] }), { name: "freshkart.v1" }),
);
function Weights({ p, value, change }) {
  return (
    <select
      aria-label={"Weight for " + p.name}
      value={value}
      onChange={(e) => change(+e.target.value)}
    >
      {Array.from(
        {
          length: Math.max(
            1,
            Math.min(100, 1 + Math.floor((p.stock - p.minimum) / 250)),
          ),
        },
        (_, i) => p.minimum + 250 * i,
      ).map((w) => (
        <option key={w} value={w}>
          {weight(w)}
        </option>
      ))}
    </select>
  );
}
export function Product({ p, add, details }) {
  const [w, set] = useState(p.minimum);
  return (
    <article className="product">
      <button
        aria-label={"View " + p.name}
        className="pic"
        onClick={() => details(p)}
      >
        <Cut p={p} />
        {p.featured && (
          <span className="pick">
            <Sparkles size={14} />
            Featured
          </span>
        )}
      </button>
      <div className="stack pad">
        <h3>{p.name}</h3>
        <small>
          {money(p.price)} / kg ·{" "}
          {p.stock >= p.minimum ? "In stock" : "Sold out"}
        </small>
        <div className="row">
          <Weights p={p} value={w} change={set} />
          <strong>{money(Math.round((p.price * w) / 1000))}</strong>
        </div>
        <button disabled={w > p.stock} onClick={() => add(p, w)}>
          <Plus size={18} /> Add to cart
        </button>
      </div>
    </article>
  );
}
function iconFor(name: string) {
  const Icon =
    {
      "All cuts": LayoutGrid,
      "Curry cuts": CookingPot,
      Boneless: Beef,
      Legs: Drumstick,
      Wings: Feather,
      Mince: ChefHat,
      Whole: Bird,
    }[name] || Drumstick;
  return <Icon size={18} />;
}
export default function Shop() {
  const { items } = useCart();
  const location = useCoverage();
  const { pin, point } = location;
  const [mode, show] = useState(""),
    [search, find] = useState(""),
    [cat, filter] = useState(""),
    [sort, order] = useState("Featured");
  const [selected, select] = useState<any>(),
    [receipt, view] = useState<any>(),
    [err, warn] = useState("");
  const [key, newKey] = useState(() => crypto.randomUUID());
  const store = useQuery({
    queryKey: ["store"],
    refetchInterval: mode ? false : 20000,
    queryFn: () => get("store"),
  });
  const area = useQuery({
    queryKey: ["area", pin],
    queryFn: () => get("area/" + pin),
    enabled: !!pin,
  });
  const quote = useQuery({
    queryKey: ["quote", items, pin, point],
    queryFn: () => post("quote", { items, pin, point }),
    enabled: !!pin && !!items.length && ["Cart", "Checkout"].includes(mode),
  });
  const history = useQuery({
    queryKey: ["history"],
    refetchInterval: 20000,
    queryFn: () => get("history"),
    enabled: mode === "My orders",
  });
  if (!store.data)
    return (
      <main>{store.error ? error(store.error) : "Opening FreshKart…"}</main>
    );
  const { products, categories, settings: s, open, demo } = store.data;
  const list = products
    .filter(
      (p) =>
        (!cat || p.category === cat) &&
        p.name.toLowerCase().includes(search.toLowerCase()),
    )
    .sort((a, b) =>
      sort === "Featured"
        ? Number(b.featured) - Number(a.featured) ||
          a.name.localeCompare(b.name)
        : sort === "Best sellers"
          ? (b.sales || 0) - (a.sales || 0)
          : (a.price - b.price) * (sort === "Price ↑" ? 1 : -1),
    );
  const q = quote.data;
  function update(next: Line[]) {
    useCart.setState({ items: next });
    newKey(crypto.randomUUID());
    warn("");
  }
  function add(p, w) {
    const same = items.find((l) => l.product === p._id && l.weight === w);
    if (
      items
        .filter((l) => l.product === p._id)
        .reduce((v, l) => v + l.qty * l.weight, w) > p.stock
    ) {
      warn("Not enough stock for another pack");
      show("Cart");
      return;
    }
    update(
      same
        ? items.map((l) => (l === same ? { ...l, qty: l.qty + 1 } : l))
        : [...items, { product: p._id, weight: w, qty: 1 }],
    );
    show("Cart");
  }
  function close() {
    show("");
    warn("");
  }
  const pinForm = <LocationPicker location={location} />;
  return (
    <>
      <header>
        <div className="wrap bar">
          <Brand />
          <button
            className="quiet location"
            onClick={() => show("Delivery area")}
          >
            <MapPin size={18} />
            {pin || "Thoothukudi"} <ChevronDown size={15} />
          </button>
          <button className="quiet" onClick={() => show("Track order")}>
            <Package size={19} /> Track order
          </button>
          <button
            aria-label="My orders"
            className="quiet"
            onClick={() => show("My orders")}
          >
            <UserRound size={21} />
          </button>
          <button onClick={() => show("Cart")}>
            <ShoppingBag size={18} /> Cart ·{" "}
            {items.reduce((v, l) => v + l.qty, 0)}
          </button>
        </div>
      </header>
      <main className="wrap">
        <section className="location-strip row">
          <div role="status">
            <b>
              {area.isError
                ? "Delivery area changed. Check your location again."
                : location.msg || "Do we deliver to your address?"}
            </b>
            <br />
            <small>
              {pin
                ? "Confirm the drop-off point in your cart."
                : "FreshKart uses your location to check service. You can also choose a point on the map."}
            </small>
          </div>
          <div className="actions">
            <button className="quiet" onClick={() => show("Delivery area")}>
              Choose on map
            </button>
            {!pin && (
              <button disabled={location.busy} onClick={location.locate}>
                Use my location
              </button>
            )}
          </div>
        </section>
        <section className="hero">
          <Ride />
          <div className="copy">
            <div className="eyebrow">
              <span className={open ? "live" : "offline"} />
              {open ? "Local chicken delivery" : "STORE CLOSED"}
            </div>
            <h1>
              Fresh cuts.
              <br />
              <em>At your door.</em>
            </h1>
            <p>
              {s.discount
                ? s.discount + "% off · " + s.offer
                : "Choose your cut and weight. Pay on delivery."}
            </p>
            <a className="cta" href="#shop">
              Shop chicken <ShoppingBag size={18} />
            </a>
          </div>
        </section>
        <div className="perks">
          <span>
            <Truck />{" "}
            {area.data
              ? "Free delivery from ₹" + area.data.free
              : "Local delivery"}
          </span>
          <span>
            <Clock />{" "}
            {area.data
              ? area.data.eta + " min estimate"
              : s.deliveryStart + " – " + s.deliveryEnd}
          </span>
          <span>
            <Wallet /> Cash or UPI
          </span>
        </div>
        <section id="shop">
          <div className="row heading">
            <h2>Explore our cuts</h2>
            <div className="tools">
              <label className="search">
                <Search size={18} />
                <input
                  placeholder="Search chicken"
                  value={search}
                  onChange={(e) => find(e.target.value)}
                />
              </label>
              <select
                aria-label="Sort"
                value={sort}
                onChange={(e) => order(e.target.value)}
              >
                {["Featured", "Best sellers", "Price ↑", "Price ↓"].map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="tabs">
            {[{ _id: "", name: "All cuts" }, ...categories].map((c) => (
              <button
                className={cat === c._id ? "active" : ""}
                key={c._id}
                onClick={() => filter(c._id)}
              >
                {c.image ? (
                  <img width="26" src={c.image} alt="" />
                ) : (
                  iconFor(c.name)
                )}
                {c.name}
              </button>
            ))}
          </div>
          <div className="gridshop">
            {list.map((p) => (
              <Product
                p={p}
                key={p._id}
                add={add}
                details={(p) => {
                  select(p);
                  show("Product details");
                }}
              />
            ))}
          </div>
          {!list.length && <p>No matching products.</p>}
        </section>
        <footer>
          <div>
            <Brand />
            <p>
              {s.address} {s.contact}
              <a
                className="block underline"
                href={mapsLink}
                target="_blank"
                rel="noreferrer"
              >
                Tuticorin, Tamil Nadu · Google Maps
              </a>
            </p>
            {s.fssai && <p>FSSAI {s.fssai}</p>}
            {s.gstin && <p>GSTIN {s.gstin}</p>}
            {demo && <p>Demo store · Example service zone 628001</p>}
          </div>
          <div>
            <h3>Common questions</h3>
            <details>
              <summary>How do I pay?</summary>Cash or UPI when your order
              arrives.
            </details>
            <details>
              <summary>Can I cancel?</summary>Cancel a newly placed order in My
              orders. After confirmation, contact the shop.
            </details>
            {["privacy", "terms", "cancellation", "refund"].map(
              (k) =>
                s[k] && (
                  <details key={k}>
                    <summary>{label(k)}</summary>
                    {s[k]}
                  </details>
                ),
            )}
          </div>
          <div className="stack">
            <Link to="/admin">Shop admin</Link>
            <Link to="/delivery">Delivery partner</Link>
          </div>
        </footer>
      </main>
      {mode && (
        <Modal title={mode} close={close}>
          <div className="stack">
            {mode === "Delivery area" && (
              <>
                <a href={mapsLink} target="_blank" rel="noreferrer">
                  Open in Google Maps
                </a>
                {pinForm}
                {area.data && (
                  <p>
                    {area.data.name} · ₹{area.data.fee} delivery · ₹
                    {area.data.minimum} minimum · {area.data.eta} minutes
                  </p>
                )}
                {demo && <small>Example zone only · 628001</small>}
              </>
            )}
            {mode === "Product details" && (
              <>
                <Product p={selected} add={add} details={() => {}} />
                <p>{selected.description}</p>
              </>
            )}
            {mode === "Cart" &&
              (!items.length ? (
                <p>Your cart is empty.</p>
              ) : (
                <>
                  {items.map((l, i) => {
                    const p = products.find((p) => p._id === l.product);
                    const edit = (v) =>
                      update(
                        items.map((x, j) => (j === i ? { ...l, ...v } : x)),
                      );
                    return (
                      <section className="line" key={i}>
                        <div className="row">
                          <b>{p?.name || "Unavailable"}</b>
                          <button
                            aria-label="Remove"
                            className="quiet"
                            onClick={() =>
                              update(items.filter((_, j) => i !== j))
                            }
                          >
                            <Trash2 size={18} />
                          </button>
                        </div>
                        {p && (
                          <div className="row">
                            <Weights
                              p={p}
                              value={l.weight}
                              change={(weight) => edit({ weight })}
                            />
                            <button
                              disabled={l.qty <= 1}
                              onClick={() => edit({ qty: l.qty - 1 })}
                            >
                              −
                            </button>
                            {l.qty}
                            <button
                              disabled={
                                l.qty >= 100 || l.weight * (l.qty + 1) > p.stock
                              }
                              onClick={() => edit({ qty: l.qty + 1 })}
                            >
                              +
                            </button>
                            <b>
                              {money(
                                Math.round((p.price * l.weight * l.qty) / 1000),
                              )}
                            </b>
                          </div>
                        )}
                      </section>
                    );
                  })}
                  {pinForm}
                  {demo && !pin && <small>Demo zone · 628001</small>}
                  {q && (
                    <>
                      <Totals q={q} />
                      <p>
                        {q.subtotal < q.minimum
                          ? "Minimum order " + money(q.minimum)
                          : q.fee
                            ? "Free delivery from ₹" + area.data?.free
                            : "Free delivery applied"}
                      </p>
                      <button
                        disabled={
                          q.subtotal < q.minimum || !open || quote.isError
                        }
                        onClick={() => show("Checkout")}
                      >
                        Checkout
                      </button>
                    </>
                  )}
                  <button className="quiet" onClick={close}>
                    Continue shopping
                  </button>
                </>
              ))}
            {["Checkout", "Cart"].includes(mode) && quote.error && (
              <p role="alert">{error(quote.error)}</p>
            )}
            {mode === "Checkout" && q && (
              <>
                <button className="quiet" onClick={() => show("Cart")}>
                  Edit cart · PIN {pin}
                </button>
                {q.items.map((l, i) => (
                  <p key={i}>
                    {l.name} · {weight(l.weight)} × {l.qty} · {money(l.total)}
                  </p>
                ))}
                <Totals q={q} />
                <Form
                  fields="name:text:Full_name mobile:tel house:text:House_or_building street area landmark:optional instructions:long method:text:Payment_on_delivery"
                  options={{
                    method: [
                      ["Cash", "Cash"],
                      ["UPI", "UPI"],
                    ],
                  }}
                  button={demo ? "Place demo order" : "Place order"}
                  submit={async (d) => {
                    if (
                      !z
                        .string()
                        .regex(/^[6-9]\d{9}$/)
                        .safeParse(d.mobile).success
                    )
                      throw Error("Enter a valid 10-digit mobile");
                    view(
                      await post("orders", {
                        ...d,
                        point,
                        items,
                        pin,
                        key,
                        total: q.total,
                      }),
                    );
                    update([]);
                    show("Order placed");
                  }}
                />
              </>
            )}
            {mode === "Track order" && (
              <Form
                fields="number:text:Order_number mobile:tel"
                button="Find order"
                submit={async (d) => {
                  view(await post("track", d));
                  show("Order details");
                }}
              />
            )}
            {["Order placed", "Order details"].includes(mode) && (
              <>
                <Receipt o={receipt} />
                <button onClick={() => show("My orders")}>
                  My orders on this browser
                </button>
              </>
            )}
            {mode === "My orders" && (
              <>
                {history.data?.length === 0 && (
                  <p>No orders on this browser.</p>
                )}
                {history.data?.map((o) => (
                  <section className="panel" key={o._id}>
                    <Receipt o={o} />
                    {o.status === "placed" && (
                      <button
                        onClick={async () => {
                          try {
                            await post("cancel", { id: o._id });
                            history.refetch();
                          } catch (e) {
                            warn(error(e));
                          }
                        }}
                      >
                        Cancel order
                      </button>
                    )}
                  </section>
                ))}
              </>
            )}
            {err && <p role="alert">{err}</p>}
          </div>
        </Modal>
      )}
    </>
  );
}
