import os

os.environ["FRESHKART_MODE"] = "test"
from run import app, db, snapshot, restore
import pytest

base = snapshot()


@pytest.fixture(autouse=True)
def reset():
    restore(base)


def post(path, status=200, **data):
    r = c.post(
        "/api/v1/" + path,
        json=data,
        headers={"Origin": "http://localhost:5173", "X-FreshKart": "1"},
    )
    assert r.status_code == status, (path, r.data)
    return r.json


c = app.test_client()


def login():
    post("admin/login", login="admin", password="FreshDemo!2026")
    post("rider/login", login="rider", password="RiderDemo!2026")


def cart():
    p = db.products.find_one({"sku": "FK00"})
    return dict(
        items=[dict(product=p["_id"], weight=500, qty=1)],
        name="Demo",
        house="1",
        street="Road",
        area="Test",
        pin="628001",
        point=[8.805, 78.145],
        mobile="9000000000",
        method="Cash",
        key="test",
        total=16500,
    )


def test_delivery():
    login()
    o = post("orders", **cart())
    post("orders", 409, **cart())
    id = o["_id"]
    for action in ["confirmed", "preparing", "ready"]:
        post("admin/order", id=id, action=action)
    for action in ["accepted", "picked_up", "out_for_delivery"]:
        post("rider/order", id=id, action=action)
    args = dict(
        id=id, action="collect", amount=5000, confirmed=True, method="Cash", key="a"
    )
    post("rider/order", **args)
    post("rider/order", 409, **args)
    post("rider/order", 400, **dict(args, amount=20000))
    assert post("rider/order", id=id, action="delivered")["payment"] == "partially_paid"
    cid = db.cod_collections.find_one()["_id"]
    post("admin/finance", id=cid, action="verify")
    post("admin/finance", id=cid, action="settle", amount=5000)
    post("admin/finance", 400, id=cid, action="settle", amount=5000)


def test_cancel():
    o = post("orders", **cart())
    assert db.products.find_one({"sku": "FK00"})["stock"] == 11500
    post("cancel", id=o["_id"])
    post("cancel", 403, id=o["_id"])
    assert db.products.find_one({"sku": "FK00"})["stock"] == 12000


def test_inputs():
    post("orders", 400, **dict(cart(), total=1))
    post("orders", 400, **dict(cart(), pin="600001"))
    d = cart()
    d["items"][0]["weight"] = 333
    post("orders", 400, **d)
    d["items"][0]["weight"] = 13000
    post("orders", 400, **d)
    post("track", 404, number="unknown", mobile="9000000000")
    assert app.test_client().get("/api/v1/admin/data").status_code == 401


def test_import():
    login()
    data = "sku,name,category,price_per_kg,stock_kg,min_weight_g,available\nA,Test,Whole,100,1,250,true\nA,Test,Whole,100,1,250,true"
    assert post("admin/import", csv=data)[1]["result"] == "Duplicate SKU"
    assert post("admin/import", csv=data, commit=True)[0]["result"] == "Imported"
