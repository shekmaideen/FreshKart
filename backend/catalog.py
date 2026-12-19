from core import *
from zones import validate_zones, includes
import csv, io, base64
from decimal import Decimal
from PIL import Image
from flask import Response
from pydantic import BaseModel, Field, ValidationError


class Product(BaseModel):
    sku: str = Field(pattern=r"^[A-Za-z0-9_-]{1,50}$")
    name: str = Field(min_length=1, max_length=120)
    description: str = ""
    category: str
    price: int = Field(gt=0, le=10000000)
    stock: int = Field(ge=0, le=100000000)
    minimum: int = Field(ge=250, multiple_of=250)
    low: int = 1000
    featured: bool = False
    active: bool = True
    image: str = ""


def settings():
    return get("settings", "store")


def isopen(s):
    t = (now() + dt.timedelta(hours=5, minutes=30)).strftime("%H:%M")
    return not s["closed"] and all(
        s[a] <= t <= s[b]
        for a, b in [("opening", "closing"), ("deliveryStart", "deliveryEnd")]
    )


def area(pin, location=None, strict=False):
    check(re.fullmatch("[1-9][0-9]{5}", string(pin)), "Enter a six-digit PIN")
    a = one("delivery_areas", pin=pin, active=True)
    check(a, "Delivery unavailable for this PIN")
    if strict:
        check(
            includes(a, location),
            "Delivery unavailable at this point. Select another location.",
        )
    return {
        k: a.get(k, settings().get(k))
        for k in ("pin", "name", "fee", "minimum", "free", "eta")
    }


def stocklog(p, delta, reason, order=""):
    add(
        "inventory_logs",
        product=p["_id"],
        name=p["name"],
        delta=delta,
        balance=p["stock"],
        reason=reason,
        order=order,
        actor=getattr(g, "user", {}).get("_id", "checkout"),
    )
    if p["stock"] <= p["low"]:
        notify("admin", "Low stock • " + p["name"])


def image(value):
    check(
        isinstance(value, str)
        and (not value or re.fullmatch("/api/v1/images/[a-f0-9]{24}", value)),
        "Upload an image first",
    )
    return value


@route("/admin/upload", "admin", "POST")
def upload():
    try:
        im = Image.open(request.files["image"])
        check(im.width * im.height <= 16000000)
        im.thumbnail((1200, 1200))
        buf = io.BytesIO()
        im.convert("RGB").save(buf, format="JPEG", quality=87)
    except Exception:
        abort(400, "Choose a valid image up to 16 megapixels")
    id = add("images", data=buf.getvalue())["_id"]
    return dict(image="/api/v1/images/" + id)


@route("/images/<id>")
def media(id):
    return Response(get("images", id)["data"], mimetype="image/jpeg")


@route("/store")
def store():
    s = settings()
    cats = sorted(rows("categories", active=True), key=lambda c: c["position"])
    products = [
        p
        for p in rows("products", active=True)
        if p["category"] in [c["_id"] for c in cats]
    ]
    counts = db.orders.aggregate(
        [
            {"$match": {"status": "delivered"}},
            {"$unwind": "$items"},
            {"$group": {"_id": "$items.product", "packs": {"$sum": "$items.qty"}}},
        ],
        **kw()
    )
    sales = {row["_id"]: row["packs"] for row in counts}
    for p in products:
        p["sales"] = sales.get(p["_id"], 0)
    return dict(
        settings=s, open=isopen(s), products=products, categories=cats, demo=demo
    )


@route("/area/<pin>")
def availability(pin):
    return area(pin)


def validate(d):
    try:
        p = Product.model_validate(d, strict=True).model_dump()
    except ValidationError:
        abort(400, "Check SKU, price, stock and minimum weight")
    image(p["image"])
    get("categories", p["category"])
    return p


@route("/admin/save/<kind>", "admin", "POST")
def save(kind):
    check(
        kind
        in [
            "categories",
            "products",
            "delivery_areas",
            "delivery_personnel",
            "settings",
        ]
    )
    d = g.data
    id = d.get("_id")
    old = get(kind, id) if id else {}
    data = dict(name=string(d.get("name")), active=d.get("active", True))
    check(type(data["active"]) == bool)
    if kind == "products":
        data = validate(d)
        if old:
            check(
                data["stock"] == old["stock"],
                "Stock changed. Use inventory adjustments to edit stock.",
            )
    elif kind == "categories":
        data.update(
            position=integer(d.get("position", 0)), image=image(d.get("image", ""))
        )
    elif kind == "delivery_personnel":
        data.update(
            login=string(d.get("login")),
            mobile=string(d.get("mobile")),
            available=bool(d.get("available")),
            pins=str(d.get("pins", "")),
        )
        if not old or d.get("password"):
            pw = string(d.get("password"))
            check(len(pw) >= 12, "Use at least 12 characters")
            data["hash"] = ph.hash(pw)
        if old and (not data["active"] or "hash" in data):
            db.sessions.delete_many({"user": id}, **kw())
    else:
        for k in ["fee", "minimum", "free", "eta"]:
            data[k] = integer(d.get(k))
        if kind == "delivery_areas":
            check(re.fullmatch("[1-9][0-9]{5}", string(d.get("pin"))), "Invalid PIN")
            data["pin"] = d["pin"]
            data["zones"] = validate_zones(d.get("zones", []), data["active"], id)
        else:
            check(id == "store")
            for k in "opening closing deliveryStart deliveryEnd".split():
                data[k] = string(d.get(k))
                check(re.fullmatch(r"([01]\d|2[0-3]):[0-5]\d", data[k]))
            for k in "closed autoAccept autoAssign".split():
                data[k] = bool(d.get(k))
            for (
                k
            ) in "address contact fssai gstin privacy terms cancellation refund offer".split():
                data[k] = str(d.get(k, ""))[:8000]
            data["discount"] = integer(d.get("discount"), 0, 100)
    if old:
        change(kind, id, **data)
    else:
        id = add(kind, **data)["_id"]
        if kind == "products":
            stocklog(get(kind, id), data["stock"], "Opening balance")
    return dict(id=id)


@route("/admin/adjust", "admin", "POST")
def adjust():
    p = get("products", g.data.get("product"))
    delta = integer(g.data.get("delta"), -10000000)
    p["stock"] += delta
    check(delta and p["stock"] >= 0, "Invalid stock adjustment")
    change("products", p["_id"], stock=p["stock"])
    stocklog(p, delta, string(g.data.get("reason")))
    return dict(ok=True)


@route("/admin/import", "admin", "POST")
def importer():
    seen = set()
    result = []
    for i, r in enumerate(
        csv.DictReader(io.StringIO(string(g.data.get("csv"), 500000).lstrip("\ufeff"))),
        2,
    ):
        check(i <= 502, "Maximum 500 rows")
        message = "Valid"
        try:
            sku = string(r["sku"])
            check(sku not in seen and not one("products", sku=sku), "Duplicate SKU")
            c = one("categories", name=r["category"].strip())
            check(c, "Unknown category")
            check(r["available"].lower() in ("true", "false"), "Invalid availability")

            def units(v, m):
                x = Decimal(v) * m
                check(
                    x.is_finite()
                    and 0 <= x <= 100000000
                    and x == x.to_integral_value(),
                    "Invalid price or stock",
                )
                return int(x)

            p = validate(
                dict(
                    name=string(r["name"]),
                    sku=sku,
                    category=c["_id"],
                    price=units(r["price_per_kg"], 100),
                    stock=units(r["stock_kg"], 1000),
                    minimum=int(r["min_weight_g"]),
                    active=r["available"].lower() == "true",
                )
            )
            seen.add(sku)
            if g.data.get("commit") is True:
                stocklog(add("products", **p), p["stock"], "CSV import")
                message = "Imported"
        except HTTPException as e:
            message = e.description
        except (ValueError, TypeError, ArithmeticError, KeyError, AttributeError):
            message = "Missing column or invalid number"
        result.append(dict(row=i, sku=r.get("sku"), name=r.get("name"), result=message))
    check(result, "No records found")
    return result
