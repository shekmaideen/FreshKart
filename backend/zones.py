from core import check, route, g, rows
from shapely.geometry import Point, Polygon


def point(value):
    check(
        isinstance(value, list)
        and len(value) == 2
        and all(type(n) in (int, float) for n in value)
        and -90 <= value[0] <= 90
        and -180 <= value[1] <= 180,
        "Choose the delivery point on the map.",
    )
    return value


def validate_zones(zones, active, current):
    check(
        isinstance(zones, list) and len(zones) <= 30 and (zones or not active),
        "Draw at least one service zone before activating this area.",
    )
    for ring in zones:
        check(
            isinstance(ring, list) and 3 <= len(ring) <= 120,
            "Use 3 to 120 points per zone.",
        )
        poly = Polygon([point(v) for v in ring])
        check(
            poly.is_valid and poly.area > 0,
            "Redraw the boundary without crossing lines.",
        )
        if active:
            for other in rows("delivery_areas", active=True):
                if current != other["_id"]:
                    for existing in other.get("zones", []):
                        check(
                            poly.intersection(Polygon(existing)).area == 0,
                            "Boundary overlaps "
                            + other["name"]
                            + ". Adjust it before saving.",
                        )
    return zones


def includes(area, location):
    p = Point(point(location))
    return any(Polygon(ring).covers(p) for ring in area.get("zones", []))


@route("/coverage", method="POST", limit="60 per minute")
def coverage():
    location = point(g.data.get("point"))
    matches = [a for a in rows("delivery_areas", active=True) if includes(a, location)]
    if not matches:
        return dict(available=False)
    a = matches[0]
    return dict(available=True, pin=a["pin"], name=a["name"])


@route("/boundaries")
def boundaries():
    return [
        dict(name=a["name"], pin=a["pin"], zones=a.get("zones", []))
        for a in rows("delivery_areas", active=True)
    ]
