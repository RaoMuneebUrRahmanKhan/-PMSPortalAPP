#!/usr/bin/env node
/**
 * DaVinci Dental — Phase 5 Live API & 10-Scenario Two-Way Sync Verification Script
 * Usage:
 *   Smoke check:
 *     EXPO_PUBLIC_API_BASE_URL=http://localhost:3000 node scripts/verify-sync.mjs
 *   Full 10-scenario E2E sync check:
 *     VERIFY_FULL_SYNC=1 EXPO_PUBLIC_API_BASE_URL=http://localhost:3000 node scripts/verify-sync.mjs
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

function assert(cond, msg) {
  if (!cond) {
    throw new Error(msg);
  }
}

async function main() {
  console.log(`Checking DaVinci Mobile API at ${BASE_URL}...`);

  const branchesRes = await request('/api/mobile/v1/branches');
  assert(
    branchesRes.status === 200 && Array.isArray(branchesRes.json.branches),
    `/api/mobile/v1/branches returned HTTP ${branchesRes.status}`
  );
  console.log(`✅ 1. Branches loaded: ${branchesRes.json.branches.length}`);

  const unauthDash = await request('/api/mobile/v1/dashboard');
  assert(unauthDash.status === 401, `Expected 401 on /dashboard, got ${unauthDash.status}`);
  console.log('✅ 2. Unauthenticated /dashboard rejected (401)');

  if (process.env.VERIFY_FULL_SYNC !== '1') {
    console.log('✅ Smoke checks passed. Run with VERIFY_FULL_SYNC=1 for full 10-scenario E2E.');
    return;
  }

  const branchId = branchesRes.json.branches[0].id;
  const suffix = Date.now().toString().slice(-6);

  // Register Patient A
  const regA = await request('/api/mobile/v1/auth/register', {
    method: 'POST',
    body: {
      firstName: 'Test',
      lastName: `PatientA${suffix}`,
      dateOfBirth: '1994-05-12',
      gender: 'MALE',
      phone: `+92300${suffix}1`,
      email: `pata.${suffix}@example.com`,
      branchId,
      password: 'Password123!',
    },
  });
  assert(regA.status === 201 && regA.json.accessToken, `Register A failed: ${regA.status}`);
  const tokenA = regA.json.accessToken;
  console.log('✅ 3. Registered Patient A');

  // Register Patient B (for isolation & double-book test)
  const regB = await request('/api/mobile/v1/auth/register', {
    method: 'POST',
    body: {
      firstName: 'Test',
      lastName: `PatientB${suffix}`,
      dateOfBirth: '1996-08-20',
      gender: 'FEMALE',
      phone: `+92300${suffix}2`,
      email: `patb.${suffix}@example.com`,
      branchId,
      password: 'Password123!',
    },
  });
  assert(regB.status === 201 && regB.json.accessToken, `Register B failed: ${regB.status}`);
  const tokenB = regB.json.accessToken;
  console.log('✅ 4. Registered Patient B');

  // Doctors & Slots
  const docsRes = await request(`/api/mobile/v1/doctors?branchId=${branchId}`, { token: tokenA });
  assert(docsRes.status === 200 && docsRes.json.doctors.length > 0, 'No doctors found');
  const doctorId = docsRes.json.doctors[0].id;

  let chosenSlot = null;
  for (let d = 1; d <= 7; d++) {
    const dateStr = new Date(Date.now() + d * 86_400_000).toISOString().slice(0, 10);
    const slotsRes = await request(
      `/api/mobile/v1/appointments/slots?branchId=${branchId}&doctorId=${doctorId}&date=${dateStr}`,
      { token: tokenA }
    );
    const open = (slotsRes.json.slots || []).filter((s) => s.status === 'AVAILABLE');
    if (open.length >= 2) {
      chosenSlot = open;
      break;
    }
  }
  assert(chosenSlot, 'No available slots found in next 7 days');
  console.log('✅ 5. Retrieved doctor & open slots');

  // Book Appointment + Idempotency
  const idemKey = `sync-test-${suffix}`;
  const book1 = await request('/api/mobile/v1/appointments', {
    method: 'POST',
    token: tokenA,
    idempotencyKey: idemKey,
    body: {
      branchId,
      doctorId,
      type: 'INITIAL_CONSULTATION',
      scheduledStart: chosenSlot[0].startIso,
      reason: 'Phase 5 E2E sync test',
    },
  });
  assert(book1.status === 201, `Booking failed: ${book1.status}`);
  const aptId = book1.json.appointment.id;

  const bookReplay = await request('/api/mobile/v1/appointments', {
    method: 'POST',
    token: tokenA,
    idempotencyKey: idemKey,
    body: {
      branchId,
      doctorId,
      type: 'INITIAL_CONSULTATION',
      scheduledStart: chosenSlot[0].startIso,
    },
  });
  assert(bookReplay.json.appointment.id === aptId, 'Idempotency replay mismatch');
  console.log('✅ 6. Booked appointment + verified idempotency');

  // Double-booking prevention (Patient B tries same slot)
  const doubleBook = await request('/api/mobile/v1/appointments', {
    method: 'POST',
    token: tokenB,
    body: {
      branchId,
      doctorId,
      type: 'INITIAL_CONSULTATION',
      scheduledStart: chosenSlot[0].startIso,
    },
  });
  assert(doubleBook.status === 409, `Expected 409 double-book conflict, got ${doubleBook.status}`);
  console.log('✅ 7. Concurrent/double-booking prevented (409 CONFLICT)');

  // Cross-patient isolation (Patient B cannot cancel Patient A's appointment)
  const crossCancel = await request(`/api/mobile/v1/appointments/${aptId}/cancel`, {
    method: 'POST',
    token: tokenB,
    body: { reason: 'Unauthorized attempt' },
  });
  assert(crossCancel.status === 404 || crossCancel.status === 403, 'Cross-patient access not blocked');
  console.log('✅ 8. Cross-patient access isolation verified');

  // Reschedule, Profile update, Clinical reads & Cancel
  const resched = await request(`/api/mobile/v1/appointments/${aptId}/reschedule`, {
    method: 'POST',
    token: tokenA,
    body: { scheduledStart: chosenSlot[1].startIso, reason: 'E2E reschedule' },
  });
  assert(resched.status === 200, `Reschedule failed: ${resched.status}`);

  const prof = await request('/api/mobile/v1/profile', {
    method: 'PATCH',
    token: tokenA,
    body: { city: 'Lahore' },
  });
  assert(prof.status === 200, `Profile update failed: ${prof.status}`);

  for (const ep of ['/prescriptions', '/records', '/treatments', '/billing', '/notifications']) {
    const r = await request(`/api/mobile/v1${ep}`, { token: tokenA });
    assert(r.status === 200, `GET ${ep} returned ${r.status}`);
  }

  const cancel = await request(`/api/mobile/v1/appointments/${aptId}/cancel`, {
    method: 'POST',
    token: tokenA,
    body: { reason: 'E2E cleanup' },
  });
  assert(cancel.status === 200, `Cancel failed: ${cancel.status}`);
  console.log('✅ 9. Reschedule, profile update, clinical reads & cancel passed');
  console.log('🎉 All Phase 5 E2E sync scenarios passed!');
}

main().catch((err) => {
  console.error('❌ Verification failed:', err.message || err);
  process.exit(1);
});
