#!/usr/bin/env node
// Generates a fresh P-256 VAPID keypair for Cloudflare Pages / Worker Web Push.
// Run locally: node scripts/generate-vapid-keys.mjs
import { generateVapidKeyPair } from "../cloudflare/ask-kate/webPush.mjs";

const { publicKey, privateKey } = await generateVapidKeyPair();

console.log("\nSimply Kate's Kitchen — Fresh Web Push VAPID Keys\n");
console.log("Add these in Cloudflare Pages -> Settings -> Variables and Secrets:\n");
console.log(`VAPID_PUBLIC_KEY  (Text/Plaintext): ${publicKey}`);
console.log(`VAPID_PRIVATE_KEY (Encrypted Secret): ${privateKey}`);
console.log("VAPID_SUBJECT     (Optional Text): mailto:simplykatesllc@gmail.com\n");
console.log("Keep VAPID_PRIVATE_KEY secret and never commit it to git.\n");
