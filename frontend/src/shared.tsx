import axios from "axios";
import { QueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { useState } from "react";
import { Bird, X } from "lucide-react";
import { Link } from "react-router-dom";
export const api = axios.create({
  baseURL: "/api/v1/",
  headers: { "X-FreshKart": "1" },
});
export const client = new QueryClient({
  defaultOptions: { queries: { retry: false, refetchOnWindowFocus: false } },
});
export const get = async (p: string) => (await api.get(p)).data;
export const post = async (p: string, d: any = {}) =>
  (await api.post(p, d)).data;
export const error = (e: any) =>
  e?.response?.data?.error || e?.message || "Try again";
export const money = (v: number) =>
  "₹" + (v / 100).toLocaleString("en-IN", { maximumFractionDigits: 2 });
export const weight = (v: number) => (v >= 1000 ? v / 1000 + " kg" : v + " g");
export const label = (v: string) =>
  v
    .replaceAll("_", " ")
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/^./, (c) => c.toUpperCase());
export function Brand() {
  return (
    <Link className="brand" to="/">
      <Bird size={34} strokeWidth={2.6} />
      Fresh<span>Kart</span>
    </Link>
  );
}
export function Modal({ title, close, children }) {
  return (
    <div
      className="shade"
      onMouseDown={(e) => e.target === e.currentTarget && close()}
    >
      <section role="dialog" aria-label={title} className="modal">
        <div className="row">
          <h2>{title}</h2>
          <button className="quiet" aria-label="Close" onClick={close}>
            <X />
          </button>
        </div>
        {children}
      </section>
    </div>
  );
}
export function Form({
  fields,
  submit,
  button = "Save",
  initial = {},
  options = {},
  children = null,
}: any) {
  const {
    register,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm({ defaultValues: initial as any });
  const [err, set] = useState("");
  return (
    <form
      className="stack"
      onSubmit={handleSubmit(async (values) => {
        try {
          set("");
          await submit(values);
        } catch (e) {
          set(error(e));
        }
      })}
    >
      <div className="fields">
        {fields.split(" ").map((item: string) => {
          const [key, type = "text", title] = item.split(":");
          const props = register(key, { valueAsNumber: type === "number" });
          const optional =
            ["optional", "long", "checkbox", "file"].includes(type) ||
            (key === "password" && initial._id);
          return (
            <label key={key} className={type === "long" ? "wide" : ""}>
              {title?.replaceAll("_", " ") || label(key)}
              {options[key] ? (
                <select required {...props}>
                  {options[key].map((x) => (
                    <option key={x[0]} value={x[0]}>
                      {x[1]}
                    </option>
                  ))}
                </select>
              ) : type === "long" ? (
                <textarea {...props} />
              ) : (
                <input
                  required={!optional}
                  type={type === "optional" ? "text" : type}
                  step="any"
                  {...props}
                />
              )}
            </label>
          );
        })}
      </div>
      {children}
      {err && <div role="alert">{err}</div>}
      <button disabled={isSubmitting}>
        {isSubmitting ? "Working…" : button}
      </button>
    </form>
  );
}
export function Receipt({ o }) {
  return (
    <div className="stack receipt">
      <div className="row">
        <strong>{o.number}</strong>
        <b className="tag">{label(o.status)}</b>
      </div>
      <small>
        {new Date(o.created).toLocaleString("en-IN")} · Estimated {o.eta} min
        from order
      </small>
      {!["cancelled", "rejected", "delivery_failed"].includes(o.status) && (
        <progress
          className="w-full"
          value={
            [
              "placed",
              "confirmed",
              "preparing",
              "ready",
              "out_for_delivery",
              "delivered",
            ].indexOf(o.status) + 1
          }
          max="6"
        />
      )}
      <p>
        {o.name} · {o.mobile}
        <br />
        {[o.house, o.street, o.area, o.pin, o.landmark]
          .filter(Boolean)
          .join(", ")}
        <br />
        {o.instructions}
      </p>
      {o.items.map((l, i) => (
        <div className="row" key={i}>
          {l.name} · {weight(l.weight)} × {l.qty}
          <b>{money(l.total)}</b>
        </div>
      ))}
      <Totals q={o} />
      <div>
        {o.method} · {label(o.payment)} · Due {money(o.total - o.paid)}
      </div>
      {o.riderName && (
        <small>
          Rider · {o.riderName} {o.riderPhone} · {label(o.stage)}
        </small>
      )}
      {o.reason && <p>{o.reason}</p>}
    </div>
  );
}
export function Totals({ q }) {
  return (
    <div className="totals">
      {["subtotal", "discount", "fee", "total"].map((k) => (
        <div className="row" key={k}>
          {k === "fee" ? "Delivery" : label(k)}
          <b>
            {k === "discount" && q[k] > 0 ? "−" : ""}
            {money(q[k])}
          </b>
        </div>
      ))}
    </div>
  );
}
