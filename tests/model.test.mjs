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
