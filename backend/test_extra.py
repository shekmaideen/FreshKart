from test_flow import c, reset, login, post, cart
from run import app, db


def test_catalog():
    login()
    id = post("admin/save/categories", name="New", position=1)["id"]
    p = post(
        "admin/save/products",
        category=id,
        name="Test",
        sku="new",
        price=12000,
        stock=1000,
        minimum=250,
    )["id"]
    post("admin/adjust", product=p, delta=-250, reason="Correction")
    post("admin/adjust", 400, product=p, delta=-1000, reason="Correction")
    assert (
        next(x for x in c.get("/api/v1/store").json["products"] if x["_id"] == p)[
            "stock"
        ]
        == 750
    )
    post("admin/save/categories", _id=id, name="New", active=False)
    assert not any(x["_id"] == p for x in c.get("/api/v1/store").json["products"])


def test_reassignment():
    login()
    o = post("orders", **cart())
    post("admin/order", id=o["_id"], action="confirmed")
    r = post(
        "admin/save/delivery_personnel",
        name="New",
        login="next",
        password="TestOnly2026!",
        available=True,
        mobile="0000000000",
    )["id"]
    post("admin/order", id=o["_id"], action="assign", rider=r)
    post("rider/order", 403, id=o["_id"], action="accepted")
    assert not c.get("/api/v1/rider/data").json["orders"]


def test_tracking():
    o = post("orders", **cart())
    post("track", 404, number=o["number"], mobile="9000000001")
    assert post("track", number=o["number"], mobile="9000000000")["total"] == 16500
    assert app.test_client().get("/api/v1/history").json == []


def test_unassigned():
    login()
    post("rider/availability")
    o = post("orders", **cart())
    assert post("admin/order", id=o["_id"], action="confirmed")["stage"] == "unassigned"
    post("admin/order", 400, id=o["_id"], action="ready")
    post("admin/order", id=o["_id"], action="cancelled")
    assert db.products.find_one({"sku": "FK00"})["stock"] == 12000


def test_zones():
    login()
    p = [8.805, 78.145]
    assert post("coverage", point=p)["available"]
    assert not post("coverage", point=[8.85, 78.145])["available"]
    post("orders", 400, **dict(cart(), point=None))
    post("orders", 400, **dict(cart(), point=[8.85, 78.145]))
    a = db.delivery_areas.find_one()
    post("admin/save/delivery_areas", 400, **dict(a, zones=[[[0, 0], [0, 1], [0, 2]]]))
    post("admin/save/delivery_areas", **dict(a, active=False))
    assert not post("coverage", point=p)["available"]
    post("orders", 400, **cart())
    second = [[8.84, 78.14], [8.86, 78.14], [8.86, 78.16], [8.84, 78.16]]
    post("admin/save/delivery_areas", **dict(a, zones=a["zones"] + [second]))
    assert post("coverage", point=[8.85, 78.145])["available"]
    assert not post("coverage", point=[8.83, 78.145])["available"]
