import test from "node:test";
import assert from "node:assert/strict";
import { canProbeOwnerPool, normalizeOwnerContext, normalizePoolJob, createOwnerPoolApi, reconcileStatusConflict, isPoolUnavailable } from "../src/services/ownerPoolApi.mjs";
const job = {id:12,pickup:"IST",dropoff:"Hotel",pickup_time:"2027-01-01T12:00:00Z",supplier_amount:"30.50",currency:"EUR",vehicle_type:"Minivan",passengers:2,luggage_count:2,passenger_phone:"+000",passenger_name:"Secret",price:"100"};
test("ordinary drivers, staff and disabled feature cannot probe",()=>{
  assert.equal(canProbeOwnerPool({role:"driver",supplier_id:null},true),false);
  assert.equal(canProbeOwnerPool({role:"supplier",supplier_id:2},true),false);
  assert.equal(canProbeOwnerPool({role:"driver",supplier_id:2},false),false);
  assert.equal(canProbeOwnerPool({role:"driver",supplier_id:2},true),true);
});
test("only explicit server booleans permit job view",()=>{
  assert.deepEqual(normalizeOwnerContext({linked:true,can_view_pool:true}),{linked:true,canView:true});
  for(const result of [{linked:true,can_view_pool:false},{linked:false,can_view_pool:true},{linked:"true",can_view_pool:"true"},null]) assert.equal(normalizeOwnerContext(result).canView,false);
});
test("allowlist job fields strips passenger identities and gross price",()=>{
  let result=normalizePoolJob(job);
  assert.equal(result.supplierAmount,"30.50"); assert.equal(result.passengers,2);
  assert.equal("passenger_phone" in result,false); assert.equal("passenger_name" in result,false);assert.equal("price" in result,false);
  for(const row of [{...job,id:"12"},{...job,supplier_amount:"NaN"},{...job,pickup_time:"garbage"},{...job,currency:"<script>"}]) assert.equal(normalizePoolJob(row),null);
});
test("accept sends only confirmation and responds with verified assignment",async()=>{
  const calls=[];const api=createOwnerPoolApi({post:async(...args)=>{calls.push(args);return{data:{data:{id:12,assigned_to_self:true}}}}});
  assert.equal(await api.accept(12),12);assert.deepEqual(calls,[["/driver/owner-pool/jobs/12/accept",{confirm:true}]]);
});
test("malformed or unassigned acceptance cannot be treated as success",async()=>{
  for (const result of [{id:99,assigned_to_self:true},{id:12,assigned_to_self:false},{id:12}]) await assert.rejects(createOwnerPoolApi({post:async()=>({data:{data:result}})}).accept(12));
});
test("reject requires reason; payload never contains supplier/driver ID",async()=>{
  const calls=[];const api=createOwnerPoolApi({post:async(...args)=>{calls.push(args);return{data:{data:{id:12,rejected:true}}}}});
  await assert.rejects(api.reject(12,"  "));await api.reject(12," Doluyum ");
  assert.deepEqual(calls,[["/driver/owner-pool/jobs/12/reject",{reason:"Doluyum"}]]);
});
test("ordinary 409 reads current transfer without mutating state",async()=>{
  let getCount=0;
  const result=await reconcileStatusConflict({response:{status:409}},12,async()=>{getCount++;return[{id:77,status:"arrived"},{id:12,status:"accepted"}]});
  assert.equal(getCount,1);assert.equal(result.status,"accepted");
});
test("arrival-warning never triggers a refresh or implicit ack",async()=>{
  const result=await reconcileStatusConflict({response:{status:409,data:{code:"arrival_warning"}}},12,()=>{throw Error("must not call")});
  assert.equal(result,null);
});
test("missing transfer cannot be fabricated",async()=>{
  assert.equal(await reconcileStatusConflict({response:{status:409}},12,async()=>[]),null);
});
test("403 or old backend 404 is unavailable",()=>{
  for(const status of [403,404]) assert.equal(isPoolUnavailable({response:{status}}),true);
  assert.equal(isPoolUnavailable({response:{status:500}}),false);
});
