import test from "node:test";
import assert from "node:assert/strict";
import {gap,selectStop} from "../web/model.mjs";
const sample=[{id:"21"}, {id:"44"}, {id:"new"}];
test("links select any known station and recover from an unfamiliar ID",()=>{
  assert.equal(selectStop(sample,"new","21").id,"new");
  assert.equal(selectStop(sample,"bogus","21").id,"21");
});
test("boat movement scales to the measured lift and clamps at either level",()=>{
  assert.equal(gap(19.8,50),9.9); assert.equal(gap(17.7,120),17.7); assert.equal(gap(17.7,-1),0);
});

import {journey, stages, instructions} from "../web/model.mjs";
test("all stages work in both directions and end on the opposite side",()=>{
  for(const kind of ["lock","lift","flight","railway"])for(const down of [true,false]){
    const a=journey(kind,0,down), b=journey(kind,100,down);
    assert.equal(a.x,down?605:75);
    assert.equal(b.x,down?75:605);
    assert.equal(instructions(kind,down).length,stages(kind).length);
    assert.equal(b.step,stages(kind).length-1);
    assert.equal(b.done,true);
    if(kind!=="railway"){
      assert.equal(a.height,down?1:0);
      assert.equal(b.height,down?0:1);
    }
  }
});
test("an open gate always has equal water levels on its two sides",()=>{
  for(const kind of ["lock","lift","flight"])for(const down of [true,false]){
    for(let p=0;p<=1000;p++){
      const f=journey(kind,p/10,down);
      const levels=[0,...f.levels,1];
      f.gates.forEach((open,i)=>{
        if(open>0)assert.equal(levels[i],levels[i+1]);
        if(Math.abs(f.x-(i===0?160:i===f.gates.length-1?520:340))<42)assert.equal(open,1);
      });
    }
  }
});
test("flight transfer holds both chambers level and railway stops at each shore",()=>{
  assert.deepEqual(journey("flight",50).levels,[.5,.5]);
  assert.deepEqual(journey("flight",50).gates,[0,1,0]);
  assert.equal(journey("railway",0).carX,160);
  assert.equal(journey("railway",100).carX,520);
});
