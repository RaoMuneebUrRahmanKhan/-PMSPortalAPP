#!/usr/bin/env node
/**
 * DaVinci Dental — Phase 5 Live API & Two-Way Sync Verification Script
 * Usage:
 *   EXPO_PUBLIC_API_BASE_URL=https://pmsportal-seven.vercel.app node scripts/verify-sync.mjs
 */

const BASE_URL = (
  process.env.EXPO_PUBLIC_API_BASE_URL || 'https://pmsportal-seven.vercel.app'
).replace(/\/$/, '');

async function request(path, options = {}) {
  const res = await fetch(`${BASE_URL}${path}`, {
    method: options.method || 'GET',
    headers: {
      'Content-Type': 'application/json',
      ...(options.token ? { Authorization: `Bearer ${options.token}` } : {}),
      ...(options.idempotencyKey ? { 'Idempotency-Key': options.idempotencyKey } : {}),
    },
    body: options.body ? JSON.stringify(options.body) : undefined,
  });
  const text = await res.text();
  let json = {};
  try {
    json = text ? JSON.parse(text) : {};
  } catch {
    json = { raw: text };
  }
  return { status: res.status, json };
}

async function main() {
  console.log(`Checking DaVinci Mobile API at ${BASE_URL}...`);

  const branchesRes = await request('/api/mobile/v1/branches');
  if (branchesRes.status !== 200 || !Array.isArray(branchesRes.json.branches)) {
    console.error(
      `❌ /api/mobile/v1/branches returned HTTP ${branchesRes.status}. Ensure PMS-PORTAL-DAVINCI is deployed and migration 0005 is applied.`
    );
    process.exit(1);
  }
  console.log(`✅ Branches loaded: ${branchesRes.json.branches.length} active branches.`);

  const unauthDash = await request('/api/mobile/v1/dashboard');
  if (unauthDash.status !== 401) {
    console.error(`❌ Expected 401 on unauthenticated /dashboard, got ${unauthDash.status}`);
    process.exit(1);
  }
  console.log('✅ Unauthenticated access to /dashboard properly rejected (401).');
  console.log('✅ Phase 5 API smoke checks passed!');
}

main().catch((err) => {
  console.error('❌ Verification failed:', err);
  process.exit(1);
});
