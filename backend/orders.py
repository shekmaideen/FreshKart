from catalog import *
from collections import Counter
import json


def quote():
    d = g.data
    a = area(d.get("pin"), d.get("point"), strict=True)
    s = settings()
    check(isopen(s), "Store is closed")
    lines = d.get("items")
    check(isinstance(lines, list) and 0 < len(lines) <= 100, "Check your cart")
    items = []
    stock = Counter()
    for line in lines:
        check(isinstance(line, dict))
        p = get("products", line.get("product"))
        check(
            p["active"] and get("categories", p["category"])["active"],
            "Product unavailable",
        )
        weight = integer(line.get("weight"), p["minimum"], 1000000)
        qty = integer(line.get("qty"), 1, 100)
        check(weight % 250 == 0, "Use 250 g steps")
        stock[p["_id"]] += weight * qty
        check(stock[p["_id"]] <= p["stock"], "Insufficient stock for " + p["name"])
        items.append(
            dict(
                product=p["_id"],
                name=p["name"],
                price=p["price"],
                weight=weight,
                qty=qty,
                total=(p["price"] * weight * qty + 500) // 1000,
            )
        )
    subtotal = sum(i["total"] for i in items)
    discount = (subtotal * s["discount"] + 50) // 100
    fee = 0 if subtotal - discount >= a["free"] * 100 else a["fee"] * 100
    return dict(
        items=items,
        subtotal=subtotal,
        discount=discount,
        fee=fee,
        total=subtotal - discount + fee,
        minimum=a["minimum"] * 100,
        eta=a["eta"],
        pin=a["pin"],
        point=d["point"],
    )


@route("/quote", method="POST")
def calculate():
    return quote()


def inventory(o, direction):
    for i in o["items"]:
        p = get("products", i["product"])
        delta = direction * i["weight"] * i["qty"]
        p["stock"] += delta
        check(p["stock"] >= 0, "Insufficient stock")
        change("products", p["_id"], stock=p["stock"])
        stocklog(p, delta, "Reserved" if direction < 0 else "Released", o["number"])


def event(o, **fields):
    o.update(fields)
    o["history"].append(
        dict(
            at=stamp(),
            status=o["status"],
            stage=o["stage"],
            rider=o["rider"],
            actor=getattr(g, "user", {}).get("_id", "guest"),
        )
    )
    change("orders", o["_id"], history=o["history"], **fields)


def assign(o, id=None):
    check(
        o["status"] in ["confirmed", "preparing", "ready"]
        and o["stage"] != "picked_up",
        "Assignment unavailable",
    )
    eligible = [
        u
        for u in rows("delivery_personnel", active=True, available=True)
        if not u.get("pins") or o["pin"] in re.split(r"[, ]+", u["pins"])
    ]
    # Serialize dispatch decisions across workers using a shared revision.
    db.settings.update_one({"_id": "store"}, {"$inc": {"dispatchRevision": 1}}, **kw())
    if id:
        eligible = [u for u in eligible if u["_id"] == id]
        check(eligible, "Rider unavailable or outside delivery area")
    if not eligible:
        notify("admin", "Unassigned • " + o["number"])
        return
    loads = Counter(
        x["rider"]
        for x in rows(
            "orders",
            status={"$in": ["confirmed", "preparing", "ready", "out_for_delivery"]},
        )
    )
    r = min(eligible, key=lambda u: (loads[u["_id"]], u.get("last", "")))
    rid = r["_id"]
    check(o["rider"] != rid, "Already assigned")
    if o["rider"]:
        notify(o["rider"], "Reassigned • " + o["number"])
    add("assignment_logs", order=o["_id"], previous=o["rider"], rider=rid)
    change("delivery_personnel", rid, last=stamp())
    event(o, rider=rid, stage="assigned", riderName=r["name"], riderPhone=r["mobile"])
    notify(rid, "New delivery • " + o["number"])


def confirm(o):
    check(o["status"] == "placed", "Already processed")
    event(o, status="confirmed")
    if settings()["autoAssign"]:
        assign(o)


def public(o):
    return {
        k: v
        for k, v in o.items()
        if k not in ("key", "guest", "history", "rider", "point")
    }


def guest():
    token = request.cookies.get("fk_guest")
    return digest(token) if token else ""


@route("/orders", method="POST", limit="12 per minute")
def place():
    d = g.data
    q = quote()
    check(q["subtotal"] >= q["minimum"], "Minimum order not met")
    check(q["total"] == d.get("total"), "Price changed, review the cart again")
    check(d.get("method") in ["Cash", "UPI"])
    info = {k: string(d.get(k)) for k in ["name", "mobile", "house", "street", "area"]}
    check(re.fullmatch("[6-9][0-9]{9}", info["mobile"]), "Invalid Indian mobile number")
    for k in ["landmark", "instructions"]:
        info[k] = str(d.get(k, ""))[:350]
    token = request.cookies.get("fk_guest") or secrets.token_urlsafe(32)
    o = add(
        "orders",
        **q,
        **info,
        guest=digest(token),
        key=string(d.get("key")),
        number="FK-" + secrets.token_hex(6).upper(),
        method=d["method"],
        status="placed",
        stage="unassigned",
        rider="",
        paid=0,
        payment="unpaid",
        history=[],
        inventory="reserved"
    )
    inventory(o, -1)
    notify("admin", "New order • " + o["number"])
    if settings()["autoAccept"]:
        confirm(o)
    return cookie(public(o), "guest", token, 86400 * 90)


@route("/history")
def history():
    return [public(o) for o in rows("orders", guest=guest())] if guest() else []


@route("/track", method="POST", limit="12 per minute")
def track():
    o = one(
        "orders",
        number=string(g.data.get("number")).upper(),
        mobile=string(g.data.get("mobile")),
    )
    check(o, "Order details did not match", 404)
    return public(o)


def cancel(o, status):
    check(
        o["inventory"] == "reserved" and o["status"] in ["placed", "confirmed"],
        "Contact the shop about this order",
    )
    inventory(o, 1)
    if o["rider"]:
        notify(o["rider"], "Cancelled • " + o["number"])
    event(o, status=status, inventory="released", stage="cancelled")
    notify("admin", status + " • " + o["number"])


@route("/cancel", method="POST")
def request_cancel():
    o = get("orders", g.data.get("id"))
    check(o["guest"] == guest() and o["status"] == "placed", "Contact the shop", 403)
    cancel(o, "cancelled")
    return public(o)


@route("/admin/order", "admin", "POST")
def manage():
    o = get("orders", g.data.get("id"))
    a = g.data.get("action")
    if a == "confirmed":
        confirm(o)
    elif a == "assign":
        assign(o, string(g.data.get("rider")))
    elif a in ["cancelled", "rejected"]:
        check(a != "rejected" or o["status"] == "placed")
        cancel(o, a)
    else:
        check(
            (o["status"], a) in [("confirmed", "preparing"), ("preparing", "ready")],
            "Invalid order transition",
        )
        event(o, status=a, inventory="consumed")
        if o["rider"]:
            notify(o["rider"], o["number"] + " • " + a)
    return public(o)
