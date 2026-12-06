export const types = {lock: "Canal lock", lift: "Hydraulic lift lock", flight: "Flight locks", railway: "Marine railway"};

export function selectStop(stops, id, fallback) {
  return stops.find(stop => stop.id === id) ?? stops.find(stop => stop.id === fallback) ?? stops[0];
}

export function gap(lift, percent) {
  return lift * Math.min(100, Math.max(0, percent)) / 100;
}

// Time here is a fraction of the illustrated journey. Only the total lift
// comes from the survey. Intermediate timings and flight steps are schematic.
const clamp = n => Math.min(1, Math.max(0,n));
const ramp = (p,a,b) => clamp((p-a)/(b-a));
const channel = (p,start,end) => 1-ramp(p,start,end);

export function stages(kind) {
  if(kind==="railway") return [0,16,34,62,84,100];
  if(kind==="flight") return [0,13,19,36,41,59,64,81,87,100];
  return [0,17,24,76,83,100];
}

export function journey(kind, progress, down=false) {
  const p=down ? 100-progress : progress;
  const points=stages(kind);
  const travel=down ? points.map(n=>100-n).reverse() : points;
  const step=travel.findLastIndex(n=>n<=progress);
  const common={step,travel,done:progress===100};
  if(kind==="railway"){
    const x=75+85*ramp(p,0,16)+360*ramp(p,16,84)+85*ramp(p,84,100);
    return {...common,x,carX:Math.min(520,Math.max(160,x))};
  }
  if(kind==="flight"){
    const first=ramp(p,19,36)/2, second=.5+ramp(p,64,81)/2;
    return {...common,x:75+175*ramp(p,0,13)+180*ramp(p,41,59)+175*ramp(p,87,100),
      height:p<50 ? first : second,levels:[first,second],
      gates:[channel(p,13,19),ramp(p,36,41)*channel(p,59,64),ramp(p,81,87)]};
  }
  const height=ramp(p,24,76);
  return {...common,x:75+265*ramp(p,0,17)+265*ramp(p,83,100),
    height,levels:[height],gates:[channel(p,17,24),ramp(p,76,83)]};
}

export function instructions(kind,down) {
  const from=down?"upper":"lower", to=down?"lower":"upper";
  const verb=down?"falls":"rises";
  const water=down?"Water drains towards the lower reach":"Water enters from the upper reach";
  if(kind==="railway")return [
    ["Float aboard","The boat moves above the submerged carriage at the "+from+" shore."],
    ["Take the weight","The carriage picks up the hull in slings as it climbs out of the water."],
    ["Cross dry land","The boat rides on rails. The track crosses a ridge between the two waterways."],
    ["Return to water","The carriage runs down into the "+to+" waterway until the boat floats again."],
    ["Float away","The boat clears the carriage under its own power."],
    ["Across Big Chute","The boat is on the "+to+" side. The published height compares the waterways. The ridge and track shape are illustrative."]];
  const steps=[
    ["Enter at the "+from+" level","Water on both sides of the open entrance is level. The boat floats inside."],
    ["Close the entrance","The orange barrier closes behind the boat. Both ends must be shut before the level changes."],
    kind==="lift" ? ["Move the whole tank","Watch the pale floor and piston. A tank full of water "+verb+" with the boat. The other tank, alongside and out of view, moves the opposite way."] :
      ["Change the water level",water+". The floor stays fixed. The boat "+verb+" with the surface."],
    ["Open the exit","The water now matches the "+to+" side. The exit can open without a rush of water."],
    ["Leave the lock","The boat floats out into the "+to+" waterway."],
    ["Passage complete","The two outside water levels stayed put. Try the return trip or compare a different kind of lock."]];
  if(kind==="flight")steps.splice(2,1,
    ["First chamber",water+". The boat "+verb+" until the two chambers match."],
    ["Open the middle gates","Both chambers are at the same level. The outer gates stay closed."],
    ["Cross to the next chamber","The boat floats through the open middle gates."],
    ["Close the middle gates","The chambers can now change level independently."],
    ["Second chamber",water+". The boat "+verb+" the rest of the way."]);
  return steps;
}
