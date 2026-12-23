import {
  initializeTestEnvironment,
  assertFails,
} from "@firebase/rules-unit-testing";
import {
  getDocFromServer,
  doc,
  setDoc,
  Timestamp,
  writeBatch,
  type Firestore,
} from "firebase/firestore";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { capture, seal, openBackup } from "../src/lib/recovery.ts";
const env = await initializeTestEnvironment({
  projectId: "demo-kate",
  firestore: {
    host: "127.0.0.1",
    port: 8282,
    rules: readFileSync("firestore.rules", "utf8"),
  },
});
try {
  const admin = env
    .authenticatedContext("m", {
      email: "mynewline2025s@gmail.com",
      email_verified: true,
    })
    .firestore();
  const regular = env
    .authenticatedContext("client", {
      email: "customer@example.org",
      email_verified: true,
    })
    .firestore();
  const unverified = env
    .authenticatedContext("no", {
      email: "simplykatesllc@gmail.com",
      email_verified: false,
    })
    .firestore();
  for (const ctx of [
    regular,
    unverified,
    env.unauthenticatedContext().firestore(),
  ]) {
    await assertFails(getDocFromServer(doc(ctx, "activity/evt")));
    await assertFails(getDocFromServer(doc(ctx, "staffNotes/orders__test")));
  }
  const pass = "test fixture only not a real key";
  await env.withSecurityRulesDisabled(async (c) =>
    setDoc(doc(c.firestore(), "activity/nested"), {
      at: new Timestamp(100, 123456),
      parts: [{ name: "ingredient", cost: null }],
    }),
  );
  const snap = await capture(
    admin as unknown as Firestore,
    "demo-kate",
    "test",
    () => {},
  );
  assert(snap.records.some(([p]) => p === "activity/nested"));
  assert(!snap.records.some(([p]) => p.startsWith("traffic/")));
  const file = await seal(snap, pass);
  await assert.rejects(
    openBackup(file, "an unrelated test phrase", "demo-kate", "test"),
  );
  await assert.rejects(openBackup(file, pass, "wrong", "test"));
  await assert.rejects(
    openBackup(file.slice(0, -2), pass, "demo-kate", "test"),
  );
  const data = await openBackup(file, pass, "demo-kate", "test");
  assert.deepEqual(data, snap);
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (c) => {
    const db = c.firestore();
    const tx = writeBatch(db);
    for (const [path, v] of data.records) tx.set(doc(db, path), v);
    await tx.commit();
  });
  const result = await capture(
    admin as unknown as Firestore,
    "demo-kate",
    "test",
    () => {},
  );
  assert.deepEqual(result.records, snap.records);
  console.log(
    "Account boundaries and encrypted backup restore passed in the emulator",
  );
} finally {
  await env.cleanup();
}
