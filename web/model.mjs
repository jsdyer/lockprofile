export const types = {lock: "Canal lock", lift: "Hydraulic lift lock", flight: "Flight locks", railway: "Marine railway"};

export function selectStop(stops, id, fallback) {
  return stops.find(stop => stop.id === id) ?? stops.find(stop => stop.id === fallback) ?? stops[0];
}

export function gap(lift, percent) {
  return lift * Math.min(100, Math.max(0, percent)) / 100;
}
