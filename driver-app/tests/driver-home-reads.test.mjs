import test from "node:test";
import assert from "node:assert/strict";
import { createDriverHomeReads } from "../src/services/driverHomeReads.mjs";
const deferred = () => {
  let resolve, reject;
  const promise = new Promise((yes, no) => { resolve = yes; reject = no; });
  return { promise, resolve, reject };
};
function fixture(getTransfers, getDashboard = async () => ({}), sleep = async () => {}) {
  const state = { transfers: [], dashboard: null, errors: [], loading: false, renders: [] };
  const reads = createDriverHomeReads({
    getTransfers, getDashboard, sleep,
    onTransfers: items => { state.transfers = items; state.renders.push(items); },
    onDashboard: data => { state.dashboard = data; },
    onError: error => { if (error) state.errors.push(error); },
    onLoading: value => { state.loading = value; },
  });
  return { reads, state };
}
test("older polling response cannot overwrite newly accepted assignment", async () => {
  const old = deferred(), fresh = deferred();
  const responses = [old.promise, fresh.promise];
  const { reads, state } = fixture(() => responses.shift());
  const poll = reads.load(false);
  const accepted = reads.refreshAccepted(12);
  fresh.resolve([{id:12, status:"assigned"}]);
  assert.equal(await accepted, true);
  old.resolve([]);
  assert.equal(await poll, null);
  assert.deepEqual(state.transfers, [{id:12, status:"assigned"}]);
  assert.equal(state.renders.length, 1);
  assert.equal(state.loading, false);
});
test("assigned transfers render even while dashboard is pending and after it fails", async () => {
  const dashboard = deferred();
  const { reads, state } = fixture(async () => [{id:12}], () => dashboard.promise);
  assert.deepEqual(await reads.load(true), [{id:12}]);
  assert.deepEqual(state.transfers, [{id:12}]);
  assert.equal(state.loading, false);
  dashboard.reject(new Error("metrics unavailable"));
  await new Promise(resolve => setImmediate(resolve));
  assert.deepEqual(state.errors, []);
  assert.deepEqual(state.transfers, [{id:12}]);
});
test("missing assignment triggers bounded read-only retries", async () => {
  let gets = 0;
  const delays = [];
  const { reads, state } = fixture(async () => ++gets === 3 ? [{id:12}] : [], undefined, async ms => delays.push(ms));
  assert.equal(await reads.refreshAccepted(12), true);
  assert.equal(gets, 3);
  assert.deepEqual(delays, [500,1200]);
  assert.deepEqual(state.transfers, [{id:12}]);
});
test("never fabricates missing assignment after all three reads", async () => {
  let gets = 0;
  const { reads, state } = fixture(async () => { gets++; return [{id:99}]; });
  assert.equal(await reads.refreshAccepted(12), false);
  assert.equal(gets, 3);
  assert.deepEqual(state.transfers, [{id:99}]);
});
test("cancel ignores prior account's reads and stops confirmation retry", async () => {
  const pending = deferred();
  let gets = 0;
  const { reads, state } = fixture(() => { gets++; return pending.promise; });
  const accepted = reads.refreshAccepted(12);
  reads.cancel();
  pending.resolve([{id:12}]);
  assert.equal(await accepted, null);
  assert.equal(gets, 1);
  assert.deepEqual(state.renders, []);
});
test("stale error and stale metrics cannot replace newer successful read", async () => {
  const oldTransfer = deferred(), oldMetrics = deferred();
  const trs = [oldTransfer.promise, Promise.resolve([{id:12}])];
  const metrics = [oldMetrics.promise, Promise.resolve({assigned:1})];
  const { reads, state } = fixture(() => trs.shift(), () => metrics.shift());
  const poll = reads.load();
  await reads.load(true);
  oldTransfer.reject(Error("old read failed"));
  oldMetrics.resolve({assigned:0});
  await poll;
  await new Promise(resolve => setImmediate(resolve));
  assert.deepEqual(state.dashboard, {assigned:1});
  assert.deepEqual(state.errors, []);
  assert.deepEqual(state.transfers, [{id:12}]);
});
test("local transfer update invalidates earlier pending read", async () => {
  const pending = deferred();
  const { reads, state } = fixture(() => pending.promise);
  const poll = reads.load(true);
  reads.invalidateTransfers();
  pending.resolve([{id:12,status:"assigned"}]);
  assert.equal(await poll, null);
  assert.deepEqual(state.renders, []);
  assert.equal(state.loading, false);
});
