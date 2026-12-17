import assert from 'node:assert/strict';
import test from 'node:test';

function formatPkr(amount) {
  return `Rs ${Math.round(amount).toLocaleString('en-PK')}`;
}

function formatAppointmentType(type) {
  return type
    .toLowerCase()
    .split('_')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

test('formatPkr formats PKR currency cleanly', () => {
  assert.equal(formatPkr(3000), 'Rs 3,000');
  assert.equal(formatPkr(0), 'Rs 0');
});

test('formatAppointmentType converts enum codes to readable labels', () => {
  assert.equal(formatAppointmentType('INITIAL_CONSULTATION'), 'Initial Consultation');
  assert.equal(formatAppointmentType('ROOT_CANAL'), 'Root Canal');
});
