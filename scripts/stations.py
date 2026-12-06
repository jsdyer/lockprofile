"""Render the chart's accessible tables and selected reference pages during the build."""
from html import escape as e
import json
import re


def fmt(num):
    return f"{num:g}" if num is not None else "—"


def slug(stop):
    return re.sub(r"[^a-z0-9]+", "-", stop["name"].lower()).strip("-")


def table(headings, rows):
    heads = "".join(f'<th scope="col">{e(h)}</th>' for h in headings)
    body = "".join("<tr>" + "".join(f"<td>{cell}</td>" for cell in row) + "</tr>" for row in rows)
    return f'<div class="tablewrap"><table><thead><tr>{heads}</tr></thead><tbody>{body}</tbody></table></div>'


def enrich(page, data):
    stops = data["stops"]
    stations = ([f'<a href="?station={s["id"]}#explorer">{e(s["number"])} · {e(s["name"])}</a>',
                 fmt(s["km"]), fmt(s["lift"]), fmt(s["length"]), fmt(s["width"])] for s in stops)
    bridges = ([e(b["name"]), fmt(b["km"]), fmt(b["clearance"]),
                "Port Perry branch" if b["branch"] else "Main waterway"] for b in data["bridges"])
    links = ' '.join(f'<a href="stations/{slug(s)}/">{e(s["name"])}</a>' for s in stops if s["id"] in data["featured"])
    return (page.replace("<!-- source-date -->", e(data["source_modified"]))
            .replace("<!-- retrieved-date -->", e(data["retrieved_at"]))
            .replace("<!-- featured-links -->", '<div class="links">' + links + '</div>')
            .replace("<!-- lock-table -->", table(["Lock station", "km from Trenton", "Average lift (m)", "Length (m)", "Width (m)"], stations))
            .replace("<!-- bridge-table -->", table(["Bridge", "km from Trenton", "Clearance (m)", "Section"], bridges)))


def guides(stage, tool, data):
    root_url = "https://coolcode.ca" + tool["url"]
    pages = [root_url]
    notes = {
        "lift": "A lift lock carries the boat in a water-filled chamber. Press Play crossing and watch the floor rise with the water. A second tank moves the other way.",
        "railway": "Here a rail carriage carries a boat between waterways. The slope in the diagram is illustrative. The published transfer height and usable dimensions appear alongside it.",
        "flight": "The source lists the flight as one station row. Play the crossing to see the gates between the chambers. The drawing divides the published total equally for illustration.",
        "lock": "Step through the passage and watch the gates. The chamber floor stays still as the water level changes.",
    }
    for stop in data["stops"]:
        if stop["id"] not in data["featured"]:
            continue
        title = f'{stop["name"]} · Trent–Severn Lock {stop["number"]}'
        desc = (f'Parks Canada lists {stop["name"]} at {fmt(stop["km"])} km from Trenton, '
                f'with a vertical change of {fmt(stop["lift"])} m.')
        path = 'stations/' + slug(stop) + '/'
        url = root_url + path
        pages.append(url)
        out = stage / path
        out.mkdir(parents=True)
        item = {"@context":"https://schema.org","@type":"WebPage","name":title,"description":desc,"url":url,
                "isPartOf":{"@type":"WebSite","name":"Lock Profile","url":root_url},"citation":stop["source"]}
        canonical = e(url, quote=True)
        (out / "index.html").write_text(f'''<!doctype html><html lang="en-CA"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>{e(title)} · CoolCode</title><meta name="description" content="{e(desc, quote=True)}"><link rel="canonical" href="{canonical}"><meta property="og:title" content="{e(title, quote=True)}"><meta property="og:description" content="{e(desc, quote=True)}"><meta property="og:url" content="{canonical}"><link rel="stylesheet" href="../../style.css"><script type="application/ld+json">{json.dumps(item).replace('<', chr(92)+'u003c')}</script><script defer src="/assets/tool-metrics.js" referrerpolicy="no-referrer"></script></head>
<body><header><a href="/">CoolCode.ca</a><a href="../../">Lock Profile</a></header><main class="guide"><h1>{e(stop["name"])}</h1><p>{e(desc)}</p><p>{e(notes[stop["kind"]])}</p><a class="open" href="../../?station={stop["id"]}#explorer">Explore this station</a><h2>Station measurements</h2><p>Lock {e(stop["number"])} has a usable length of {fmt(stop["length"])} m and a minimum width of {fmt(stop["width"])} m in the Parks Canada chart dated {e(data["source_modified"])}.</p><div class="links"><a href="{e(stop["source"],quote=True)}">Parks Canada station record</a><a href="{e(data["source"],quote=True)}">Original navigation chart</a></div></main><footer><a href="../../">All Trent–Severn stations</a><a href="/report/?tool=lockprofile">Report an issue</a></footer></body></html>''')
    directory = stage / "stations"
    directory.mkdir(exist_ok=True)
    listing = "".join(f'<li><a href="{slug(s)}/">{e(s["name"])}</a> · Lock {e(s["number"])}, {fmt(s["lift"])} m</li>' for s in data["stops"] if s["id"] in data["featured"])
    (directory / "index.html").write_text(f'''<!doctype html><html lang="en-CA"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Trent–Severn Waterway station guides · CoolCode</title><meta name="description" content="Explore the recorded vertical change and usable dimensions of selected canal locks and the Big Chute Marine Railway in Ontario."><link rel="canonical" href="{e(root_url)}stations/"><link rel="stylesheet" href="../style.css"><script defer src="/assets/tool-metrics.js" referrerpolicy="no-referrer"></script></head><body><header><a href="/">CoolCode.ca</a><a href="../">Lock Profile</a></header><main class="guide"><h1>Trent–Severn station guides</h1><p>Compare the two hydraulic lift locks, a flight of locks and Big Chute’s railway carriage. Each opens at its position in the waterway diagram.</p><ul>{listing}</ul><a href="../#records">All lock and bridge measurements</a></main></body></html>''')
    pages.append(root_url + "stations/")
    return pages
