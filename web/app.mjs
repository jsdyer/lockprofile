import {selectStop, types, journey, instructions} from "./model.mjs?v=2";
import {draw} from "./scene.mjs";

const el = id => document.getElementById(id);
const format = new Intl.NumberFormat("en-CA", {maximumFractionDigits: 1});
const metres = n => format.format(n) + " m";

function mount(data) {
  const stops = data.stops;
  const byId = new Map(stops.map(stop => [stop.id, stop]));
  const routeLength = Math.max(...stops.map(s => s.km));
  const largestLift = Math.max(...stops.map(s => s.lift));
  let stop, animation=null, down=new URLSearchParams(location.search).get("direction")==="down";
  const explanations={
    lock:"The gates hold back the higher water. Water enters or leaves the chamber through passages. The boat floats on the changing surface.",
    lift:"Think of a bathtub on a lift. The pale floor rises or falls with the water. A second tank moves the other way.",
    flight:"Two chambers share a middle gate. Parks Canada gives their combined lift. The drawing divides it equally for illustration.",
    railway:"A rail carriage and slings carry boats over dry land at Big Chute. The track extends into the water at both ends."
  };
  function pause(){
    if(animation!==null)cancelAnimationFrame(animation);
    animation=null;
    el("play").textContent=Number(el("rise").value)===100?"↻ Play again":"▶ Play crossing";
  }
  function diagram() {
    const progress=Number(el("rise").value);
    const frame=journey(stop.kind,progress,down);
    draw(el("structure"),el("rail"),el("vessel"),stop.kind,frame,132*stop.lift/largestLift,down);
    const [phase,description]=instructions(stop.kind,down)[frame.step];
    const count=frame.travel.length;
    if(el("phase").textContent!==phase || el("explanation").textContent!==description){
      el("phase").textContent=phase;
      el("explanation").textContent=description;
      el("draw-desc").textContent=phase+". "+description;
    }
    el("counter").textContent=frame.done?"Finished":(frame.step+1)+" of "+(count-1);
    el("back").disabled=progress===0;
    el("advance").disabled=frame.done;
    const readout=stop.kind==="railway" ? metres(stop.lift)+" between shores" :
      metres(stop.lift*frame.height)+" above lower water";
    el("motion-value").textContent=readout;
    el("rise").setAttribute("aria-valuetext",Math.round(progress)+"% · "+phase+" · "+readout);
    el("direction").textContent=down?"← Downhill":"Uphill →";
    el("reverse").textContent=down?"Go uphill":"Go downhill";
    if(animation===null)el("play").textContent=frame.done?"↻ Play again":"▶ Play crossing";
  }
  function restart(){
    pause();
    el("rise").value=0;
    diagram();
  }
  function step(delta){
    pause();
    const progress=Number(el("rise").value);
    const marks=journey(stop.kind,progress,down).travel;
    // Pause midway through each action so both the motion and the gates are visible.
    const stops=marks.map((p,i)=>i===0||i===marks.length-1?p:(p+marks[i+1])/2);
    el("rise").value=delta>0 ? stops.find(p=>p>progress)??100 : stops.findLast(p=>p<progress)??0;
    diagram();
  }
  el("back").onclick=()=>step(-1);
  el("advance").onclick=()=>step(1);
  el("reset").onclick=restart;
  el("reverse").onclick=()=>{
    down=!down;
    const url=new URL(location.href);
    if(down)url.searchParams.set("direction","down");else url.searchParams.delete("direction");
    history.replaceState(null,"",url);
    restart();
  };
  el("play").onclick=()=>{
    if(animation!==null){pause();return;}
    if(Number(el("rise").value)===100)restart();
    const duration=stop.kind==="flight"?22000:15000;
    const start=performance.now()-Number(el("rise").value)*duration/100;
    const tick=now=>{
      el("rise").value=Math.min(100,Math.max(0,(now-start)*100/duration));
      diagram();
      if(Number(el("rise").value)>=100)pause();
      else animation=requestAnimationFrame(tick);
    };
    el("play").textContent="Ⅱ Pause";
    animation=requestAnimationFrame(tick);
  };
  document.addEventListener("visibilitychange",()=>{if(document.hidden)pause();});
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
    for (const b of el("strip").children) b.setAttribute("aria-current", String(b.dataset.id === stop.id));
    if (updateHistory) {
      const url = new URL(location.href);
      url.searchParams.set("station", stop.id);
      history.replaceState(null, "", url);
    }
    el("mechanism").textContent=explanations[stop.kind];
    for(const a of document.querySelectorAll(".presets a")){
      const target=new URL(a.href);
      a.setAttribute("aria-current",String(byId.get(target.searchParams.get("station"))?.kind===stop.kind));
    }
    restart();
  }
  for (const item of stops) {
    const title = "Lock " + item.number + " · " + item.name;
    el("station").add(new Option(title, item.id));
    const bar = document.createElement("button");
    bar.type = "button"; bar.dataset.id = item.id; bar.title = title + ", " + metres(item.lift);
    bar.setAttribute("aria-label", bar.title);
    bar.style.left = (item.km / routeLength * 100) + "%";
    bar.style.height = Math.max(8, 78 * item.lift / largestLift) + "px";
    bar.addEventListener("click", () => {choose(item.id,true);el("play").focus();el("explorer").scrollIntoView();});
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
  for(const a of document.querySelectorAll(".presets a")){
    a.addEventListener("click",e=>{
      if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
      e.preventDefault();
      choose(new URL(a.href).searchParams.get("station"),true);
      el("explorer").scrollIntoView();
    });
  }
  el("rise").addEventListener("input",()=>{pause();diagram();});
  const canvas = el("diagram");
  function move(event) {
    const box=canvas.getBoundingClientRect();
    pause();
    const fraction=Math.max(0,Math.min(1,(event.clientX-box.left)/box.width));
    el("rise").value=100*(down?1-fraction:fraction);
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
