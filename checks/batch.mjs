import {
  initializeTestEnvironment,
  assertFails,
} from "@firebase/rules-unit-testing";
import {
  doc,
  setDoc,
  updateDoc,
  getDoc,
  serverTimestamp,
  setLogLevel,
  writeBatch,
} from "firebase/firestore";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
setLogLevel("silent");
const env = await initializeTestEnvironment({
  projectId: "demo-kate",
  firestore: {
    host: "127.0.0.1",
    port: 8282,
    rules: readFileSync("firestore.rules", "utf8"),
  },
});
const as = (uid, email = uid + "@example.org", verified = true) =>
  env
    .authenticatedContext(uid, { email, email_verified: verified })
    .firestore();
const a = as("a", "mynewline2025s@gmail.com"),
  b = as("b", "simplykatesllc@gmail.com"),
  u = as("owner"),
  other = as("other"),
  guest = env.unauthenticatedContext().firestore(),
  unverified = as("unverified", "mynewline2025s@gmail.com", false);
const t = serverTimestamp(),
  dates = { createdAt: t, updatedAt: t },
  email = "owner@example.org",
  customerName = "Test",
  userId = "owner",
  base = { ...dates, customerName, email, userId, phone: "5555555555" };
const item = (i, price = 5000, quantity = 1) => ({
  menuItemId: "food" + i,
  quantity,
  name: "Meal",
  unitPriceCents: price,
  priceLabel: null,
});
const order = {
  ...base,
  notes: "notes",
  preferredDate: "2099-01-05",
  pickupWindow: "test",
  orderNumber: "TEST01",
  orderType: "menu_pickup",
  fulfillmentMethod: "pickup",
  deliveryFeeCents: 0,
  deliveryAddressLabel: null,
  deliveryAddress: null,
  deliveryDistanceMiles: null,
  deliveryOutsideRadius: false,
  deliveryRadiusVerifiedFromProfile: false,
  items: [item(0)],
  subtotalCents: 5000,
  hasUnpricedItems: false,
  status: "pending",
  paymentStatus: "unpaid",
  eventId: "",
  promoId: null,
  promoCode: null,
  discountCents: null,
};
const validPhillyAddr = {
  street: "1500 Market St",
  unit: "Apt 4B",
  city: "Philadelphia",
  state: "PA",
  zip: "19102",
  instructions: "Leave with front desk",
};
const validExtendedAddr = {
  street: "100 Boardwalk",
  unit: null,
  city: "Atlantic City",
  state: "NJ",
  zip: "08401",
  instructions: null,
};
const event = {
  status: "published",
  preorderEnabled: true,
  isDevelopmentSample: false,
  title: "Pop",
  date: "2099-01-01",
};
const promo = {
  code: "SAVE",
  active: true,
  discountType: "percent",
  discountValue: 10,
  expiresAt: "2099-01-01",
  minSubtotalCents: 500,
};
const set = (db, path, v) => setDoc(doc(db, path), v);
const change = (db, path, v) =>
  updateDoc(doc(db, path), { ...v, updatedAt: t });
const read = (db, path) => getDoc(doc(db, path));
try {
  await env.withSecurityRulesDisabled(async (c) => {
    const db = c.firestore();
    for (let i = 0; i < 8; i++)
      await set(db, "menuItems/food" + i, {
        status: "published",
        availability: "available",
        name: "Meal",
        priceCents: 5000,
        isDevelopmentSample: false,
      });
    await set(db, "menuItems/foodCheap", {
      status: "published",
      availability: "available",
      name: "Side",
      priceCents: 1000,
      isDevelopmentSample: false,
    });
    await set(db, "siteConfig/business", { orderingEnabled: true });
    await set(db, "events/gym", event);
    await set(db, "promoCodes/sale", promo);
    await set(db, "promoCodes/expired", { ...promo, expiresAt: "2020-01-01" });
  });
  const card = {
    ...dates,
    senderName: "Sender",
    senderEmail: email,
    recipientName: "Receiver",
    recipientEmail: email,
    requestedByUid: userId,
    amountCents: 2000,
    balanceCents: 2000,
    status: "requested",
    paymentStatus: "unpaid",
  };
  await set(u, "giftCards/card", card);
  await assertFails(
    change(a, "giftCards/card", { status: "active", code: "ABC" }),
  );
  await assertFails(
    change(a, "giftCards/card", { paymentStatus: "paid_cash" }),
  );
  await change(b, "giftCards/card", {
    status: "active",
    code: "ABC",
    paymentStatus: "paid_venmo",
  });
  await assertFails(read(other, "giftCards/card"));
  await set(guest, "orders/guest", { ...order, userId: null });
  await set(u, "orders/test", order);
  await assertFails(
    set(u, "orders/underMin", {
      ...order,
      items: [
        {
          menuItemId: "foodCheap",
          quantity: 4,
          name: "Side",
          unitPriceCents: 1000,
          priceLabel: null,
        },
      ],
      subtotalCents: 4000,
    }),
  );
  // Monday delivery pricing tiers (<=15 mi vs 15-25 mi, <=$100 vs >$100, and hard >25 mi block)
  await set(u, "orders/delivLocalBase", {
    ...order,
    fulfillmentMethod: "delivery",
    deliveryFeeCents: 1000,
    deliveryAddressLabel: "home",
    deliveryAddress: validPhillyAddr,
    deliveryDistanceMiles: 9.2,
    deliveryOutsideRadius: false,
    deliveryRadiusVerifiedFromProfile: true,
    items: [item(0)],
    subtotalCents: 6000,
  });
  await set(u, "orders/delivLocalFree", {
    ...order,
    fulfillmentMethod: "delivery",
    deliveryFeeCents: 0,
    deliveryAddressLabel: "home",
    deliveryAddress: validPhillyAddr,
    deliveryDistanceMiles: 9.2,
    deliveryOutsideRadius: false,
    deliveryRadiusVerifiedFromProfile: true,
    items: [item(0), item(1), item(2)],
    subtotalCents: 15000,
  });
  await set(u, "orders/delivExtBase", {
    ...order,
    fulfillmentMethod: "delivery",
    deliveryFeeCents: 2000,
    deliveryAddressLabel: "custom",
    deliveryAddress: validExtendedAddr,
    deliveryDistanceMiles: 20.6,
    deliveryOutsideRadius: true,
    deliveryRadiusVerifiedFromProfile: false,
    items: [item(0)],
    subtotalCents: 7000,
  });
  await set(u, "orders/delivExtOver100", {
    ...order,
    fulfillmentMethod: "delivery",
    deliveryFeeCents: 1000,
    deliveryAddressLabel: "work",
    deliveryAddress: validExtendedAddr,
    deliveryDistanceMiles: 20.6,
    deliveryOutsideRadius: true,
    deliveryRadiusVerifiedFromProfile: true,
    items: [item(0), item(1), item(2)],
    subtotalCents: 16000,
  });
  await assertFails(
    set(u, "orders/delivOverMax25", {
      ...order,
      fulfillmentMethod: "delivery",
      deliveryFeeCents: 2000,
      deliveryAddressLabel: "custom",
      deliveryAddress: validExtendedAddr,
      deliveryDistanceMiles: 28.4,
      deliveryOutsideRadius: true,
      deliveryRadiusVerifiedFromProfile: false,
      items: [item(0)],
      subtotalCents: 7000,
    }),
  );
  await assertFails(
    set(u, "orders/delivDistanceMismatch", {
      ...order,
      fulfillmentMethod: "delivery",
      deliveryFeeCents: 1000,
      deliveryAddressLabel: "custom",
      deliveryAddress: validExtendedAddr,
      deliveryDistanceMiles: 20.6,
      deliveryOutsideRadius: false,
      deliveryRadiusVerifiedFromProfile: false,
      items: [item(0)],
      subtotalCents: 6000,
    }),
  );
  await assertFails(
    set(u, "orders/delivTamperedFee", {
      ...order,
      fulfillmentMethod: "delivery",
      deliveryFeeCents: 0,
      deliveryAddressLabel: "home",
      deliveryAddress: validPhillyAddr,
      deliveryDistanceMiles: 9.2,
      deliveryOutsideRadius: false,
      items: [item(0)],
      subtotalCents: 5000,
    }),
  );
  await assertFails(
    set(u, "orders/delivExtTampered", {
      ...order,
      fulfillmentMethod: "delivery",
      deliveryFeeCents: 0,
      deliveryAddressLabel: "custom",
      deliveryAddress: validExtendedAddr,
      deliveryDistanceMiles: 20.6,
      deliveryOutsideRadius: true,
      items: [item(0), item(1), item(2)],
      subtotalCents: 15000,
    }),
  );
  await assertFails(
    set(u, "orders/delivNoAddr", {
      ...order,
      fulfillmentMethod: "delivery",
      deliveryFeeCents: 1000,
      deliveryAddressLabel: "custom",
      deliveryAddress: null,
      deliveryDistanceMiles: 9.2,
      deliveryOutsideRadius: false,
      items: [item(0)],
      subtotalCents: 6000,
    }),
  );
  await assertFails(
    set(u, "orders/delivBadZip", {
      ...order,
      fulfillmentMethod: "delivery",
      deliveryFeeCents: 1000,
      deliveryAddressLabel: "custom",
      deliveryAddress: { ...validPhillyAddr, zip: "123" },
      deliveryOutsideRadius: false,
      items: [item(0)],
      subtotalCents: 6000,
    }),
  );
  console.log("small and delivery pricing tiers passed");
  const big = {
    ...order,
    orderType: "popup_preorder",
    eventId: "gym",
    eventTitle: "Pop",
    items: Array.from({ length: 4 }, (_, i) => item(i)),
    subtotalCents: 18000,
    discountCents: 2000,
    promoId: "sale",
    promoCode: "SAVE",
  };
  await set(u, "orders/big", big);
  console.log("Guest, owner and four-item event/promo checkout passed");
  for (const edit of [
    { subtotalCents: 1 },
    { discountCents: 50 },
    { promoId: "expired" },
    { items: [item(0), { ...item(1), quantity: 0 }, item(2)] },
    { status: "confirmed" },
    { paymentStatus: "paid_square" },
    { adminNotes: "secret" },
    { eventTitle: "wrong" },
    { items: [...big.items, item(7)] },
  ])
    await assertFails(set(u, "orders/bad", { ...big, ...edit }));
  await assertFails(change(u, "orders/test", { paymentStatus: "paid_square" }));
  await assertFails(change(a, "orders/test", { status: "preparing" }));
  await assertFails(change(b, "orders/test", { paymentStatus: "paid_cash" }));
  await assertFails(
    change(b, "orders/test", {
      paymentStatus: "paid_square",
      status: "confirmed",
    }),
  );
  function verify(db, by, id, method, amount, reference, status) {
    const w = writeBatch(db),
      key = method + "_" + reference;
    w.update(doc(db, "orders", id), {
      paymentStatus: method,
      status,
      updatedAt: t,
    });
    w.set(doc(db, "paymentLinks", id), { receipt: key });
    w.set(doc(db, "receipts", key), {
      order: id,
      method,
      amount,
      reference,
      by,
      at: t,
    });
    return w.commit();
  }
  await assertFails(
    verify(b, "b", "test", "paid_square", 1, "ABCD", "confirmed"),
  );
  await verify(b, "b", "test", "paid_square", 5000, "ABCD", "confirmed");
  await assertFails(
    verify(a, "a", "big", "paid_square", 18000, "ABCD", "pending"),
  );
  await verify(a, "a", "big", "paid_venmo", 18000, "REF2", "pending");
  console.log("Pricing, discount and payment controls passed");
  for (const col of [
    "orders",
    "giftCards",
    "cateringInquiries",
    "mealPrepSubscriptions",
  ]) {
    const id = col + "__test",
      path = "staffNotes/" + id;
    await set(a, path, {
      targetCollection: col,
      targetId: "test",
      note: "internal",
      updatedBy: "a",
      ...dates,
    });
    await change(b, path, { note: "edited", updatedBy: "b" });
    for (const db of [guest, u, other, unverified]) {
      await assertFails(read(db, path));
      await assertFails(change(db, path, { note: "private" }));
    }
  }
  await assertFails(change(a, "orders/test", { adminNotes: "secret" }));
  await assertFails(read(other, "orders/test"));
  assert.equal((await read(u, "orders/test")).data().adminNotes, undefined);
  console.log("Four private note scopes passed");
  const ledger = "rewardAwards/order_test",
    award = {
      userId,
      points: 10,
      orderId: "test",
      orderNumber: "TEST01",
      awardedBy: "a",
      createdAt: t,
    };
  await assertFails(set(a, ledger, award));
  const grant = () => {
    const w = writeBatch(a);
    w.set(doc(a, ledger), award);
    w.update(doc(a, "orders/test"), { pointsAwarded: 10, updatedAt: t });
    w.set(doc(a, "rewardsAccounts/owner"), {
      userId,
      customerName,
      email,
      pointsBalance: 10,
      lifetimePoints: 10,
      updatedAt: t,
    });
    return w.commit();
  };
  const attempts = await Promise.allSettled([grant(), grant()]);
  assert.equal(
    attempts.filter((x) => x.status === "fulfilled").length,
    1,
    attempts[0].reason?.message,
  );
  await assertFails(read(u, ledger));
  await assertFails(change(u, "rewardsAccounts/owner", { pointsBalance: 11 }));
  assert.equal(
    (await read(u, "rewardsAccounts/owner")).data().pointsBalance,
    10,
  );
  console.log("Concurrent rewards and ledger privacy passed");
  const op = "operations/live",
    cfg = {
      opens: null,
      closes: null,
      last: "",
      stock: { food0: 1, food1: 2, food2: 5, food3: 9 },
      slots: { test: 1 },
    };
  await set(a, op, cfg);
  const guestBatch = writeBatch(guest);
  guestBatch.set(doc(guest, "orders/visitor"), { ...order, userId: null });
  guestBatch.update(doc(guest, op), {
    last: "visitor",
    stock: { ...cfg.stock, food0: 0 },
    slots: { test: 0 },
  });
  await guestBatch.commit();
  await set(a, op, cfg);
  const reserve = (id, d, changes) => {
    let w = writeBatch(u);
    w.set(doc(u, "orders", id), d);
    w.update(doc(u, op), { last: id, ...changes });
    return w.commit();
  };
  await assertFails(set(u, "orders/skip", order));
  await assertFails(reserve("bypass", order, {}));
  await reserve("complex", big, {
    stock: { food0: 0, food1: 1, food2: 4, food3: 8 },
  });
  await assertFails(
    reserve("out", order, {
      stock: { food0: -1, food1: 1, food2: 4, food3: 8 },
      slots: { test: 0 },
    }),
  );
  await set(a, op, cfg);
  const attempt = (id) =>
    reserve(id, order, {
      stock: { ...cfg.stock, food0: 0 },
      slots: { test: 0 },
    });
  assert.equal(
    (await Promise.allSettled([attempt("one"), attempt("two")])).filter(
      (x) => x.status === "fulfilled",
    ).length,
    1,
  );
  await set(a, op, { ...cfg, closes: new Date(0) });
  await assertFails(attempt("late"));
  const metric = {
    kind: "view",
    visit: "00000000-0000-0000-0000-000000000000",
    at: t,
    seconds: 0,
    returning: false,
    device: "Phone",
    source: "tiktok",
    medium: "social",
    campaign: "menu",
    platform: "Android",
    mode: "Web",
    browser: "Chrome",
    country: "US",
    city: "",
    region: "",
    product: "",
    page: "home",
  };
  await set(guest, "traffic/event", metric);
  await assertFails(set(guest, "traffic/event2", { ...metric, email }));
  await assertFails(read(u, "traffic/event"));
  await read(b, "traffic/event");
  await set(a, "activity/evt", {
    by: "a",
    actor: "mynewline2025s@gmail.com",
    at: t,
    action: "edit",
  });
  await assertFails(read(u, "activity/evt"));
  const claim={by:"a",actor:"mynewline2025s@gmail.com",at:t,channel:"marketing",action:"push Sending",target:"marketing/test"};
  await set(a,"activity/push_test_lock",claim);
  await read(b,"activity/push_test_lock");
  await assertFails(set(a,"activity/push_test_lock",claim));
  await assertFails(read(guest,"activity/push_test_lock"));
  await assertFails(read(unverified,"activity/push_test_lock"));
  await assertFails(set(u,"activity/push_forged",{...claim,by:"owner",actor:email}));
  const pushSignalEvent={...metric,medium:"webpush",source:"push",kind:"engagement",product:"opened",mode:"push"};
  await set(guest,"traffic/push_test_opened",pushSignalEvent);
  await assertFails(set(guest,"traffic/push_test_opened",pushSignalEvent));
  console.log("Visitor privacy and activity access passed");
  await assertFails(
    set(b, "receipts/paid_square_ABCD", {
      at: t,
      by: "b",
      order: "test",
      method: "paid_square",
    }),
  );
  await assertFails(read(u, "receipts/paid_square_ABCD"));
  console.log("Inventory, slot race, cutoff and receipt checks passed");
  const profileBase = {
    uid: "owner",
    displayName: "Owner Name",
    email,
    phone: "",
    preferredContact: "email",
    dietaryNotes: "",
    notifications: {
      weeklyMenu: true,
      popupEvents: true,
      mealPrepUpdates: false,
      promotions: false,
    },
    memberSince: t,
    updatedAt: t,
  };
  await set(u, "users/owner", profileBase);
  await change(u, "users/owner", { username: "kate_fan.1" });
  await change(u, "users/owner", { photoUrl: "https://example.com/avatar.webp" });
  await change(u, "users/owner", { photoUrl: "data:image/webp;base64,UklGRh4AAABXRUJQVlA4TBEAAAAvAAAAAAfQ//73v/+BiOh/AAA=" });
  await change(u, "users/owner", { photoUrl: "" });
  await assertFails(change(u, "users/owner", { photoUrl: "javascript:alert(1)" }));
  await assertFails(change(u, "users/owner", { photoUrl: "data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=" }));
  await assertFails(change(other, "users/owner", { photoUrl: "https://example.com/hack.jpg" }));
  await assertFails(change(u, "users/owner", { username: "ab" }));
  await assertFails(change(u, "users/owner", { username: "Bad Handle!" }));
  await assertFails(change(other, "users/owner", { username: "stolen" }));
  await change(u, "users/owner", {
    homeAddress: validPhillyAddr,
    workAddress: validExtendedAddr,
  });
  await change(u, "users/owner", { workAddress: null });
  await assertFails(
    change(u, "users/owner", {
      homeAddress: { ...validPhillyAddr, zip: "BAD" },
    }),
  );
  await assertFails(
    change(other, "users/owner", { homeAddress: validPhillyAddr }),
  );
  await read(a, "users/owner");
  await assertFails(read(other, "users/owner"));
  console.log("User profile username, photoUrl, home/work address validation and privacy passed");
} finally {
  await env.cleanup();
}
