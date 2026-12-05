"""Extract metric fields from the Parks Canada navigation chart; no dependencies."""
import argparse
import datetime
from html.parser import HTMLParser
import json
from pathlib import Path
import re
from urllib.parse import urljoin, urlsplit
from urllib.request import Request, urlopen

ROOT = Path(__file__).resolve().parents[1]
MAX_CHART_BYTES = 2_000_000


class Chart(HTMLParser):
    def __init__(self):
        super().__init__()
        self.rows = []
        self.in_table = self.cell = self.in_time = False
        self.modified = ""

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == "time":
            self.in_time = True
        if tag == "table":
            self.in_table = True
        elif self.in_table and tag == "tr":
            self.row = []
        elif self.in_table and tag in ("td", "th"):
            self.cell = True
            self.parts, self.link = [], ""
        elif self.cell and tag == "a":
            self.link = attrs.get("href", "")

    def handle_data(self, data):
        if self.cell:
            self.parts.append(data)
        if self.in_time:
            self.modified += data

    def handle_endtag(self, tag):
        if tag in ("td", "th") and self.cell:
            self.row.append((" ".join(" ".join(self.parts).split()), self.link))
            self.cell = False
        if tag == "tr" and self.in_table:
            self.rows.append(self.row)
        if tag == "table":
            self.in_table = False
        if tag == "time":
            self.in_time = False


def metric(cell):
    cell = cell.strip()
    if not cell:
        return None
    match = re.fullmatch(r'(\d+(?:\.\d+)?)\s*\([^)]*\)\s*\**', cell)
    if not match:
        raise ValueError(f"Unrecognized metric cell {cell!r}")
    return float(match[1])


def extract(body, config, retrieved):
    doc = Chart()
    doc.feed(body)
    header = [c[0] for c in doc.rows[0]]
    if len(header) != 9 or "from Trenton" not in header[1] or "Average Lift" not in header[5]:
        raise ValueError("Parks Canada changed the chart columns")
    stops, bridges = [], []
    branch = False
    for cells in doc.rows[1:]:
        title, link = cells[0]
        if title == "Sturgeon Point to Port Perry Section":
            branch = True
        elif title == "Port Perry":
            branch = False
        match = re.match(r"Lock #(\d+(?:/\d+)?),\s*(.+)", title)
        if not match and "bridge" not in title.lower():
            continue
        values = [metric(c[0]) for c in cells[1:7]]
        distance, _, length, width, lift, clearance = values
        if distance is None:
            raise ValueError(f"Missing location for {title}")
        if match:
            ident = match[1].replace("/", "-")
            source = urljoin(config["source"], link)
            if not link or urlsplit(source).hostname != "parks.canada.ca":
                raise ValueError(f"Missing station source for {title}")
            kind = "railway" if "Marine Railway" in title else "lift" if "Lift Lock" in title else "flight" if "/" in match[1] else "lock"
            if min(length or 0, width or 0, lift or 0) <= 0:
                raise ValueError(f"Incomplete lock measurements for {title}")
            stops.append(dict(id=ident, number=match[1], name=config["names"].get(ident, match[2]), km=distance,
                              length=length, width=width, lift=lift, kind=kind, branch=branch, source=source))
        else:
            bridges.append(dict(name=title, km=distance, clearance=clearance, branch=branch))
    ids = {s["id"] for s in stops}
    if len(ids) != len(stops) or not set(config["featured_stops"] + [config["default_stop"]]) <= ids or not bridges:
        raise ValueError("Duplicate or missing stations, featured stops or bridge records")
    return dict(source=config["source"], source_modified=datetime.date.fromisoformat(doc.modified.strip()).isoformat(),
                retrieved_at=retrieved, default_stop=config["default_stop"], featured=config["featured_stops"],
                stops=stops, bridges=bridges)


def validate_against_previous(result, previous):
    if result["retrieved_at"] < previous["retrieved_at"]:
        raise ValueError("Refusing an older retrieval date than the saved edition")
    if result["source_modified"] < previous["source_modified"]:
        raise ValueError("The source page date moved backwards. Review the chart before replacing the saved edition.")
    missing = {s["id"] for s in previous["stops"]} - {s["id"] for s in result["stops"]}
    if missing:
        raise ValueError("Chart lost saved station IDs: " + ", ".join(sorted(missing)))
    if len(result["bridges"]) < len(previous["bridges"]):
        raise ValueError("Chart lost bridge rows. Review the chart before replacing the saved edition.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--file", type=Path, help="Review a previously downloaded page")
    parser.add_argument("--date", default=datetime.datetime.now(datetime.timezone.utc).date().isoformat(),
                        type=lambda s: datetime.date.fromisoformat(s).isoformat())
    args = parser.parse_args()
    config = json.loads((ROOT / "config.json").read_text())
    if args.file:
        body = args.file.read_bytes()
    else:
        with urlopen(Request(config["source"], headers={"User-Agent": "CoolCode Lock Profile"}), timeout=30) as response:
            body = response.read(MAX_CHART_BYTES + 1)
        if len(body) > MAX_CHART_BYTES:
            raise ValueError("Parks Canada chart exceeds the 2 MB download limit")
    result = extract(body.decode("utf-8-sig"), config, args.date)
    path = ROOT / "web/data/route.json"
    if path.exists():
        validate_against_previous(result, json.loads(path.read_text(encoding="utf-8")))
    tmp = path.with_suffix(".tmp")
    tmp.write_text(json.dumps(result, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    tmp.replace(path)
    print(f'{len(result["stops"])} station rows and {len(result["bridges"])} bridge rows')
