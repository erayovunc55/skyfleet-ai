import assert from "node:assert/strict";
import test from "node:test";
import { submitAccountDeletion } from "./accountDeletionService.js";

const REFERENCE = "9859056b-2617-4a70-869d-b60b96881929";

test("driver submission only sends own reauthentication and explicit confirmation", async () => {
  const calls = [];
  const client = { post: async (...args) => {
    calls.push(args);
    return { data: { status: "pending", reference: REFERENCE } };
  } };
  assert.equal(await submitAccountDeletion(client, {
    password: "TestOnly!", confirmed: true, user_id: 12345, supplier_id: 777, email: "ignored@example.test",
  }), REFERENCE);
  assert.deepEqual(calls, [["/driver/account-deletion", { password: "TestOnly!", confirm: true }]]);
});

test("applicant request uses credential verification endpoint", async () => {
  await submitAccountDeletion({ post: async (path, payload) => {
    assert.equal(path, "/public/driver-application-account-deletion");
    assert.deepEqual(payload, {
      password: "TestOnly!", confirm: true, application_id: "251", email: "test@example.test",
    });
    return { data: { status: "pending", reference: REFERENCE } };
  } }, { applicant: true, applicationId: "251", email: "test@example.test", password: "TestOnly!", confirmed: true });
});

test("no request before confirmation and password; never show success without durable server reference", async () => {
  const noCall = { post: () => assert.fail("unexpected POST") };
  await assert.rejects(submitAccountDeletion(noCall, { password: "TestOnly!", confirmed: false }));
  await assert.rejects(submitAccountDeletion(noCall, { password: "", confirmed: true }));
  for (const result of [undefined, { status: "pending", reference: "" }, { status: "pending", reference: "fake" }, { status: "completed", reference: REFERENCE }]) {
    await assert.rejects(submitAccountDeletion({ post: async () => ({ data: result }) }, { password: "TestOnly!", confirmed: true }));
  }
});
