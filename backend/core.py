import os, secrets, hashlib, threading, re, functools, datetime as dt
from pathlib import Path
from flask import Flask, request, g, jsonify, abort
from flask_limiter import Limiter
from flask_limiter.util import get_remote_address
from werkzeug.exceptions import HTTPException
from argon2 import PasswordHasher
from pymongo import MongoClient
from pymongo.errors import DuplicateKeyError
from bson import BSON, ObjectId
from dotenv import load_dotenv

load_dotenv()
app = Flask(__name__)
app.config["MAX_CONTENT_LENGTH"] = 5_000_000
demo = os.getenv("FRESHKART_MODE") in ("demo", "test")
testing = os.getenv("FRESHKART_MODE") == "test"
origin = os.getenv("PUBLIC_ORIGIN", "")
if demo:
    import mongomock

    client = mongomock.MongoClient()
else:
    if not origin.startswith("https://") or not os.getenv("MONGODB_URI"):
        raise RuntimeError("Set PUBLIC_ORIGIN and MONGODB_URI for production")
    client = MongoClient(os.environ["MONGODB_URI"], serverSelectionTimeoutMS=7000)
db = client[os.getenv("DATABASE", "freshkart")]
lock = threading.RLock()
file = Path(__file__).with_name("demo.bson")
ph = PasswordHasher()
limiter = Limiter(
    get_remote_address,
    app=app,
    storage_uri=os.getenv("RATELIMIT_STORAGE_URI", "memory://"),
    default_limits=["300 per minute"],
    enabled=not testing,
)


def restore(data):
    for k in db.list_collection_names():
        db[k].delete_many({})
    for k, docs in BSON(data).decode().items():
        if docs:
            db[k].insert_many(docs)


def snapshot():
    return BSON.encode({k: list(db[k].find()) for k in db.list_collection_names()})


if demo and not testing and file.exists():
    restore(file.read_bytes())
for k, field in dict(
    products="sku",
    categories="name",
    orders="number",
    admin_users="login",
    delivery_personnel="login",
    delivery_areas="pin",
    sessions="token",
).items():
    db[k].create_index(field, unique=True)
for k, fields in dict(
    orders=["rider", "status", "created"],
    inventory_logs=["product", "created"],
    notifications=["recipient", "created"],
    cod_collections=["rider", "settled"],
).items():
    db[k].create_index([(x, 1) for x in fields])
db.sessions.create_index("expires", expireAfterSeconds=0)
db.orders.create_index("key", unique=True)
db.cod_collections.create_index("key", unique=True)
db.settings.update_one(
    {"_id": "store"},
    {
        "$setOnInsert": dict(
            name="FreshKart",
            closed=False,
            autoAccept=False,
            autoAssign=True,
            discount=0,
            opening="00:00",
            closing="23:59",
            deliveryStart="00:00",
            deliveryEnd="23:59",
            fee=40,
            minimum=200,
            free=500,
            eta=45,
        )
    },
    upsert=True,
)


def now():
    return dt.datetime.now(dt.timezone.utc).replace(tzinfo=None)


def stamp():
    return now().isoformat(timespec="milliseconds") + "Z"


def uid():
    return str(ObjectId())


def digest(s):
    return hashlib.sha256(s.encode()).hexdigest()


def check(cond, msg="Invalid input", code=400):
    if not cond:
        abort(code, description=msg)


def string(s, n=160):
    check(
        isinstance(s, str) and 0 < len(s.strip()) <= n, "Please check required fields"
    )
    return s.strip()


def integer(v, minimum=0, maximum=10000000):
    check(type(v) == int and minimum <= v <= maximum, "Number outside permitted range")
    return v


def kw():
    return {} if demo else {"session": g.tx}


def one(k, **filters):
    return db[k].find_one(filters, **kw())


def get(k, id):
    obj = one(k, _id=string(id))
    check(obj, "Record unavailable", 404)
    return obj


def rows(k, **filters):
    return list(db[k].find(filters, **kw()).sort("_id", -1))


def add(k, **fields):
    obj = {"_id": uid(), "created": stamp(), **fields}
    db[k].insert_one(obj, **kw())
    return obj


def change(k, id, **fields):
    db[k].update_one({"_id": id}, {"$set": dict(fields, updated=stamp())}, **kw())


def notify(recipient, message):
    add("notifications", recipient=recipient, message=message, read=False)


def account(role):
    return "admin_users" if role == "admin" else "delivery_personnel"


def route(path, role="", method="GET", limit=None):
    def wrap(fn):
        @functools.wraps(fn)
        def view(**params):
            write = method != "GET"

            def execute(tx):
                g.tx = tx
                g.data = request.get_json(silent=True) if request.is_json else {}
                check(isinstance(g.data, dict))
                g.token = digest(request.cookies.get("fk_" + (role or "guest"), ""))
                if role:
                    s = one(
                        "sessions", token=g.token, role=role, expires={"$gt": now()}
                    )
                    check(s, "Sign in required", 401)
                    g.user = get(account(role), s["user"])
                    check(g.user["active"], "Account disabled", 403)
                result = fn(**params)
                if write and role:
                    add("audit_logs", actor=g.user["_id"], action=request.path)
                return jsonify(result) if isinstance(result, (dict, list)) else result

            if not demo:
                with client.start_session() as session:
                    if write:
                        return session.with_transaction(execute)
                    return execute(session)
            with lock:
                backup = snapshot() if write else None
                try:
                    result = execute(None)
                    if write and not testing:
                        tmp = file.with_suffix(".bson.tmp")
                        tmp.write_bytes(snapshot())
                        tmp.replace(file)
                    return result
                except Exception:
                    if backup:
                        restore(backup)
                    raise

        app.add_url_rule(
            "/api/v1" + path,
            fn.__name__ + path + method,
            limiter.limit(limit)(view) if limit else view,
            methods=[method],
        )
        return fn

    return wrap


@app.before_request
def protect():
    if request.method not in ("GET", "HEAD", "OPTIONS"):
        hosts = (
            [origin]
            if not demo
            else [
                "http://127.0.0.1:5178",
                "http://localhost:5173",
                "http://127.0.0.1:5173",
                "http://127.0.0.1:5055",
                "http://localhost:5055",
            ]
        )
        check(
            request.headers.get("X-FreshKart") == "1"
            and request.headers.get("Origin") in hosts,
            "Invalid origin",
            403,
        )


@app.after_request
def headers(r):
    r.headers.update(
        {
            "Cache-Control": "no-store",
            "X-Content-Type-Options": "nosniff",
            "X-Frame-Options": "DENY",
            "Referrer-Policy": "same-origin",
        }
    )
    return r


@app.errorhandler(Exception)
def error(e):
    if isinstance(e, HTTPException):
        return jsonify(error=e.description), e.code
    if isinstance(e, DuplicateKeyError):
        return jsonify(error="Duplicate record or request"), 409
    app.logger.exception("Request failed")
    return jsonify(error="Request could not be completed"), 500


@route("/health")
def health():
    client.admin.command("ping")
    return dict(ok=True, demo=demo)


def cookie(reply, role, token, seconds):
    r = jsonify(reply)
    r.set_cookie(
        "fk_" + role,
        token,
        max_age=seconds,
        httponly=True,
        secure=not demo,
        samesite="Strict",
    )
    return r


@route("/<role>/login", method="POST", limit="8 per minute")
def login(role):
    check(role in ("admin", "rider"))
    u = one(account(role), login=string(g.data.get("login")))
    password = string(g.data.get("password"))
    try:
        valid = u and u["active"] and ph.verify(u["hash"], password)
    except Exception:
        valid = False
    check(valid, "Invalid login", 401)
    token = secrets.token_urlsafe(32)
    add(
        "sessions",
        user=u["_id"],
        role=role,
        token=digest(token),
        expires=now() + dt.timedelta(hours=12),
    )
    return cookie(dict(name=u["name"]), role, token, 43200)


def auth(role):
    @route("/" + role + "/logout", role, "POST")
    def logout():
        db.sessions.delete_one({"token": g.token}, **kw())
        return cookie(dict(ok=True), role, "", 0)

    @route("/" + role + "/password", role, "POST")
    def password():
        try:
            valid = ph.verify(g.user["hash"], string(g.data.get("current")))
        except Exception:
            valid = False
        check(valid, "Current password incorrect")
        pw = string(g.data.get("password"))
        check(len(pw) >= 12, "Use 12 or more characters")
        change(account(role), g.user["_id"], hash=ph.hash(pw))
        db.sessions.delete_many({"user": g.user["_id"]}, **kw())
        return dict(ok=True)

    @route("/" + role + "/read", role, "POST")
    def read():
        db.notifications.update_many(
            {"recipient": role if role == "admin" else g.user["_id"]},
            {"$set": {"read": True}},
            **kw(),
        )
        return dict(ok=True)


for role in ("admin", "rider"):
    auth(role)
