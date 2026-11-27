// lib/appClient.js — small helpers for requests that come from the phone app.
import { headers } from "next/headers";

// The phone app marks its requests with "X-Client: mobile-app".
// The website never sends this, so website behavior doesn't change.
export async function isMobileApp() {
  const headerStore = await headers();
  return headerStore.get("x-client") === "mobile-app";
}

// A paired child's phone sends its pairing pass in "X-Device-Token",
// because phone apps don't keep website cookies.
export async function getDeviceTokenHeader() {
  const headerStore = await headers();
  return headerStore.get("x-device-token") || null;
}
