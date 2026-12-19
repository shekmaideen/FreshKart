from orders import *
from flask import send_from_directory


def panel(role):
    @route("/" + role + "/data", role)
    def dashboard():
        admin = role == "admin"
        me = g.user["_id"]
        f = {} if admin else dict(rider=me)
        result = dict(
            name=g.user["name"],
            available=g.user.get("available"),
            notifications=rows("notifications", recipient="admin" if admin else me)[
                :100
            ],
            orders=[dict(public(o), point=o.get("point")) for o in rows("orders", **f)],
            collections=rows("cod_collections", **f),
            settlements=rows("cod_settlements", **f),
        )
        if admin:
            result.update(
                settings=settings(),
                products=rows("products"),
                categories=rows("categories"),
                delivery_areas=rows("delivery_areas"),
                delivery_personnel=[
                    {k: v for k, v in r.items() if k != "hash"}
                    for r in rows("delivery_personnel")
                ],
                inventory_logs=rows("inventory_logs"),
                audit_logs=rows("audit_logs"),
            )
        return result


panel("admin")
panel("rider")


@route("/rider/availability", "rider", "POST")
def available():
    change("delivery_personnel", g.user["_id"], available=not g.user["available"])
    return dict(ok=True)


@route("/rider/order", "rider", "POST")
def delivery():
    d = g.data
    o = get("orders", d.get("id"))
    rid = g.user["_id"]
    check(o["rider"] == rid, "Not your assignment", 403)
    a = d.get("action")
    stage = o["stage"]
    if a == "collect":
        check(
            o["status"] in ["out_for_delivery", "delivered"]
            and d.get("confirmed") is True,
            "Confirm collection",
        )
        amount = integer(d.get("amount"), 1, o["total"] - o["paid"])
        check(d.get("method") in ["Cash", "UPI"])
        add(
            "cod_collections",
            rider=rid,
            order=o["_id"],
            number=o["number"],
            expected=o["total"] - o["paid"],
            amount=amount,
            method=d["method"],
            key=string(d.get("key")),
            notes=str(d.get("notes", ""))[:300],
            verified=False,
            settled=False,
        )
        paid = o["paid"] + amount
        event(o, paid=paid, payment="paid" if paid == o["total"] else "partially_paid")
        notify("admin", "Pending settlement • " + o["number"])
    elif a == "delivery_failed":
        check(stage in ("accepted", "picked_up", "out_for_delivery"))
        event(o, status=a, stage=a, reason=string(d.get("reason")))
        notify("admin", "Delivery failed • " + o["number"])
    else:
        check(
            (stage, a)
            in [
                ("assigned", "accepted"),
                ("accepted", "picked_up"),
                ("picked_up", "out_for_delivery"),
                ("out_for_delivery", "delivered"),
            ],
            "Invalid delivery transition",
        )
        if a == "picked_up":
            check(o["status"] == "ready", "Wait for the shop to mark this order ready")
        event(
            o,
            stage=a,
            status=a if a in ["out_for_delivery", "delivered"] else o["status"],
        )
    return public(o)


@route("/admin/finance", "admin", "POST")
def finance():
    c = get("cod_collections", g.data.get("id"))
    check(not c["settled"], "Already settled")
    if g.data.get("action") == "verify":
        check(not c["verified"])
        change("cod_collections", c["_id"], verified=True, verifiedBy=g.user["_id"])
    else:
        check(
            g.data.get("action") == "settle"
            and c["verified"]
            and g.data.get("amount") == c["amount"],
            "Verify the exact amount first",
        )
        add(
            "cod_settlements",
            rider=c["rider"],
            collection=c["_id"],
            number=c["number"],
            amount=c["amount"],
            method=c["method"],
            admin=g.user["_id"],
        )
        change("cod_collections", c["_id"], settled=True)
    return dict(ok=True)


def seed():
    if db.admin_users.find_one():
        return
    db.admin_users.insert_one(
        dict(
            _id=uid(),
            login="admin",
            name="Shop manager",
            hash=ph.hash("FreshDemo!2026"),
            active=True,
        )
    )
    db.delivery_personnel.insert_one(
        dict(
            _id=uid(),
            login="rider",
            name="Demo rider",
            mobile="0000000000",
            hash=ph.hash("RiderDemo!2026"),
            active=True,
            available=True,
            pins="",
        )
    )
    db.delivery_areas.insert_one(
        dict(
            _id=uid(),
            pin="628001",
            name="Thoothukudi",
            zones=[
                [[8.793, 78.133], [8.793, 78.158], [8.815, 78.158], [8.815, 78.133]]
            ],
            minimum=100,
            free=500,
            fee=35,
            eta=45,
            active=True,
        )
    )
    for n, (cat, title, price, description) in enumerate(
        [
            (
                "Curry cuts",
                "Chicken Curry Cut",
                260,
                "Bone-in pieces for curries and slow-cooked stews.",
            ),
            (
                "Boneless",
                "Chicken Breast",
                420,
                "Skinless fillets for grilling, stir-fries and salads.",
            ),
            (
                "Legs",
                "Chicken Drumsticks",
                340,
                "Bone-in drumsticks for roasting or a spicy tandoori marinade.",
            ),
            (
                "Wings",
                "Chicken Wings",
                280,
                "Jointed wings for crisp snacks and sticky glazes.",
            ),
            (
                "Mince",
                "Chicken Keema",
                390,
                "Finely minced chicken for kebabs and keema masala.",
            ),
            (
                "Whole",
                "Whole Chicken",
                240,
                "A whole dressed bird for the oven or pot.",
            ),
        ]
    ):
        id = uid()
        db.categories.insert_one(dict(_id=id, name=cat, position=n, active=True))
        db.products.insert_one(
            dict(
                _id=uid(),
                category=id,
                name=title,
                sku="FK0" + str(n),
                description=description,
                price=price * 100,
                stock=12000,
                minimum=1000 if n == 5 else 250,
                low=1000,
                featured=n < 3,
                active=True,
                art=n,
                created=stamp(),
            )
        )


if demo:
    seed()
dist = Path(__file__).resolve().parents[1] / "frontend" / "dist"


@app.get("/")
@app.get("/<path:path>")
def site(path=""):
    if path.startswith("api/"):
        abort(404)
    return send_from_directory(
        dist, path if path.startswith("assets/") else "index.html"
    )


if __name__ == "__main__":
    import sys, getpass

    if "create-admin" in sys.argv:
        pw = getpass.getpass("Admin password (12+ characters): ")
        if len(pw) < 12 or demo:
            raise SystemExit("Requires production mode and a longer password")
        db.admin_users.insert_one(
            dict(
                _id=uid(), login="admin", name="Manager", hash=ph.hash(pw), active=True
            )
        )
    else:
        from waitress import serve

        serve(app, host="127.0.0.1", port=int(os.getenv("PORT", "5000")))
