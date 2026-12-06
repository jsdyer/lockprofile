// Side view. Quantitative scale is shared only by the two outside levels.
const NS="http://www.w3.org/2000/svg";
const depths={bottom:236, floor:280};
const copper="#ffac59", pale="#d6e2d1";

export function draw(root, rail, vessel, kind, frame, rise, down) {
  const {bottom,floor}=depths, top=bottom-rise;
  const fragment=document.createDocumentFragment();
  function add(tag, attrs) {
    const node=document.createElementNS(NS,tag);
    for(const [key,v] of Object.entries(attrs))node.setAttribute(key,v);
    fragment.append(node);
    return node;
  }
  const rect=(x,y,width,height,fill)=>add("rect",{x,y,width,height,fill});
  const path=(d,stroke,width,fill="none")=>add("path",{d,stroke,"stroke-width":width,fill});
  function water(x,end,y,base) {
    rect(x,y,end-x,base-y,"url(#lake)");
    path("M"+x+" "+y+"H"+end,"#85efed",3);
  }
  function gate(x,lip,base,open) {
    const h=(base-lip)*(1-open);
    if(h>.01){
      rect(x-5,base-h,10,h,copper);
      rect(x-7,base-h,14,4,"#ffe0ad");
    }
  }
  let y;
  rail.setAttribute("d","");
  if(kind==="railway"){
    const summit=160+360*46/68, crest=top+8, car=frame.carX;
    const track=x=>x<160 ? bottom+56 : x>520 ? top+56 :
      x<summit ? bottom+56+(crest-bottom-56)*(x-160)/(summit-160) :
      crest+(top+56-crest)*(x-summit)/(520-summit);
    // Let the wheels follow the slopes while the support keeps the deck level.
    const deck=Math.min(track(car-32),track(car+32),car-32<=summit&&car+32>=summit?crest:304)-18;
    y=Math.min(deck-5,car<340?bottom:top);
    path(`M202 304V${track(202)+9}L${summit} ${crest+9}L478 ${track(478)+9}V304Z`,"#96a07d",2,"url(#land)");
    water(0,202,bottom,304);water(478,680,top,304);
    rail.setAttribute("d",`M118 ${bottom+56}H160L${summit} ${crest}L520 ${top+56}H562`);
    rect(car-42,deck,84,5,pale);
    for(const dx of [-32,32]){
      const wheel=track(car+dx)-8;
      path(`M${car+dx} ${deck}V${wheel}`,pale,5);
      add("circle",{cx:car+dx,cy:wheel,r:6,fill:"#173239",stroke:pale,"stroke-width":3});
      path(`M${car+dx} ${deck}v-28`,pale,4);
    }
    path(`M${car-32} ${deck-27}q32 50 64 0`,copper,4);
  } else {
    y=bottom-rise*frame.height;
    water(0,160,bottom,304);water(520,680,top,304);
    if(kind==="lift"){
      // Each pound has its own retaining end. The moving tank has a floor
      // with a fixed water depth, and carries its own end gates with it.
      const base=y+30;
      for(const [x,level,open] of [[157,bottom,frame.gates[0]],[523,top,frame.gates[1]]]){
        rect(x-4,level+30,8,304-level-30,pale);
        gate(x,level-18,level+30,open);
      }
      rect(318,base,44,304-base,"#829798");
      rect(326,base,8,304-base,"#d9e3db");
      rect(302,287,76,17,"#61767a");
      water(160,520,y,base);
      rect(160,base,360,8,pale);
      gate(166,y-16,base,frame.gates[0]);gate(514,y-16,base,frame.gates[1]);
    } else {
      const flight=kind==="flight", mid=bottom-rise/2;
      water(160,flight?340:520,bottom-rise*frame.levels[0],floor);
      if(flight)water(340,520,bottom-rise*frame.levels[1],floor);
      rect(155,floor,370,304-floor,"url(#land)");
      rect(155,floor,370,6,pale);
      gate(160,(flight?mid:top)-14,floor,frame.gates[0]);
      if(flight)gate(340,top-14,floor,frame.gates[1]);
      gate(520,top-14,floor,frame.gates.at(-1));
      const changing=frame.levels.findIndex((h,i)=>flight ? h>i*.5 && h<(i+1)*.5 : h>0&&h<1);
      if(changing>=0){
        const x=flight?193+180*changing:215, sign=down?1:-1;
        const start=bottom-rise*frame.levels[changing]-27;
        path(`M${x} ${start-sign*15}v${sign*30}m-8 ${-sign*9}l8 ${sign*9} 8 ${-sign*9}`,"#85efed",4);
      }
    }
  }
  root.replaceChildren(fragment);
  vessel.setAttribute("transform","translate("+frame.x+" "+y+")"+(down?" scale(-1 1)":""));
}
