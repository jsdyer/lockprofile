import {selectStop, gap, types} from "./model.mjs";

const el = id => document.getElementById(id);
const format = new Intl.NumberFormat("en-CA", {maximumFractionDigits: 1});
const metres = n => format.format(n) + " m";

function mount(data) {
  const stops = data.stops;
  const byId = new Map(stops.map(stop => [stop.id, stop]));
  const routeLength = Math.max(...stops.map(s => s.km));
  const largestLift = Math.max(...stops.map(s => s.lift));
  let stop;
  function diagram() {
    const amount = Number(el("rise").value);
    const bottom = 210;
    const rise = 156 * stop.lift / largestLift;
    const top = bottom - rise;
    const level = bottom - rise * amount / 100;
    const railway = stop.kind === "railway";
    const boatX = railway ? 204 + 260 * amount / 100 : 330;
    el("vessel").setAttribute("transform", "translate(" + boatX + " " + level + ")");
    el("rail").setAttribute("d", railway ? "M195 215L473 " + (top+5) : "");
    el("platform").style.display = ["railway","lift"].includes(stop.kind) ? "" : "none";
    el("middle").setAttribute("d", railway ? "" : "M204 " + level + "H455V243H204Z");
    el("lower").setAttribute("d", "M0 210H185V245H0Z");
    el("upper").setAttribute("d", "M475 " + top + "H680V245H475Z");
    el("leftBank").setAttribute("d","M185 204h19v41h-19Z");
    el("rightBank").setAttribute("d","M455 " + (top-5) + "h20V245h-20Z");
    el("measure").setAttribute("d","M490 " + top + "h12m-6 0V210m-6 0h12");
    el("metres").setAttribute("y", String((210+top)/2+15));
    el("metres").textContent = metres(stop.lift);
    el("motion-value").textContent = metres(gap(stop.lift, amount));
    el("rise").setAttribute("aria-valuetext", metres(gap(stop.lift, amount)) + " above the diagram’s lower level");
  }
  function choose(id, updateHistory) {
    stop = selectStop(stops, id, data.default_stop);
    const index = stops.indexOf(stop);
    el("prev").disabled = index === 0;
    el("next").disabled = index === stops.length-1;
    el("station").value = stop.id;
    el("location").textContent = "Lock " + stop.number + " · " + format.format(stop.km) + " km from Trenton";
    el("selected").textContent = stop.name;
    el("kind").textContent = types[stop.kind];
    el("lift-label").textContent = stop.kind === "railway" ? "Vertical transfer" : "Average lift";
    el("height").replaceChildren(document.createTextNode(format.format(stop.lift) + " "), Object.assign(document.createElement("small"),{textContent:"m"}));
    el("length").textContent = metres(stop.length);
    el("width").textContent = metres(stop.width);
    el("station-link").href = stop.source;
    el("length-label").textContent = stop.kind === "railway" ? "Usable rail-car length" : "Usable length";
    el("branch").textContent = stop.branch ? "Lindsay is on the Port Perry side branch. Its marker uses the charted distance from Trenton." : "Lindsay (Lock 33) is on the Port Perry side branch.";
    el("draw-title").textContent = stop.name + " · " + metres(stop.lift);
    el("draw-desc").textContent = stop.kind === "railway" ? "Diagram of a boat carried overland on a railway carriage between water levels." : "A boat moves vertically between two levels. Their separation represents the published average lift.";
    for (const b of el("strip").children) b.setAttribute("aria-current", String(b.dataset.id === stop.id));
    if (updateHistory) {
      const url = new URL(location.href);
      url.searchParams.set("station", stop.id);
      history.replaceState(null, "", url);
    }
    diagram();
  }
  for (const item of stops) {
    const title = "Lock " + item.number + " · " + item.name;
    el("station").add(new Option(title, item.id));
    const bar = document.createElement("button");
    bar.type = "button"; bar.dataset.id = item.id; bar.title = title + ", " + metres(item.lift);
    bar.setAttribute("aria-label", bar.title);
    bar.style.left = (item.km / routeLength * 100) + "%";
    bar.style.height = Math.max(8, 78 * item.lift / largestLift) + "px";
    bar.addEventListener("click", () => choose(item.id, true));
    el("strip").append(bar);
  }
  for (const id of data.featured) {
    const item = byId.get(id);
    const a = document.createElement("a");
    a.href = "?station=" + item.id + "#explorer"; a.textContent = item.name;
    a.addEventListener("click", ev => {if (!ev.ctrlKey && !ev.metaKey && !ev.shiftKey && !ev.altKey) {ev.preventDefault();choose(id, true);el("explorer").scrollIntoView();}});
    el("shortcuts").append(a);
  }
  el("prev").addEventListener("click", () => choose(stops[stops.indexOf(stop)-1].id, true));
  el("next").addEventListener("click", () => choose(stops[stops.indexOf(stop)+1].id, true));
  el("station").addEventListener("change", () => choose(el("station").value, true));
  el("rise").addEventListener("input", diagram);
  const canvas = el("diagram");
  function move(event) {
    const box=canvas.getBoundingClientRect();
    el("rise").value = String(Math.round(Math.max(0, Math.min(1, (event.clientX-box.left)/box.width))*100));
    diagram();
  }
  canvas.addEventListener("pointerdown", e => {canvas.setPointerCapture(e.pointerId); move(e);});
  canvas.addEventListener("pointermove", e => {if (canvas.hasPointerCapture(e.pointerId)) move(e);});
  choose(new URLSearchParams(location.search).get("station"), false);
}
try {
  const response = await fetch(new URL("./data/route.json",import.meta.url));
  if (!response.ok) throw Error("Chart unavailable");
  mount(await response.json());
} catch {
  const error = document.createElement("p"); error.setAttribute("role","alert");
  error.textContent = "The interactive chart could not load. The station and bridge tables below contain the measurements.";
  el("explorer").prepend(error);
}
