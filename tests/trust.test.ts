import { test } from 'node:test';
import assert from 'node:assert/strict';
import { teamShown, backersShown, initials, backersLead } from '../src/lib/trust.ts';

// Breaks caught: a person without consent on a page; a doctor's name typed twice; a hidden backer shown.
const doctors = [{ slug: 'sample-name', name: 'Dr. Sample Name', consent: false }, { slug: 'other-doc', name: 'Dr. Other Doc', consent: true }];
const team = [
  { slug: 'founder', name: 'Sample Founder', title: 'Co-founder', consent: false, order: 2 },
  { slug: 'cmo', doctor: 'sample-name', name: '', title: 'Chief Sample Officer', consent: false, order: 1 },
  { slug: 'lead', doctor: 'other-doc', name: '', title: 'Sample Lead', consent: false, order: 3 },
];

test('teamShown: only people with consent (a doctor entry uses the doctor’s name and consent)', () => {
  assert.deepEqual(teamShown(team, doctors, false), [{ slug: 'lead', name: 'Dr. Other Doc', title: 'Sample Lead', consent: true }]);
});

test('teamShown preview: everyone, in order, consent kept so the page can mark them', () => {
  assert.deepEqual(teamShown(team, doctors, true).map((t) => [t.name, t.consent]), [['Dr. Sample Name', false], ['Sample Founder', false], ['Dr. Other Doc', true]]);
});

test('teamShown: a doctor slug that does not exist throws', () => {
  assert.throws(() => teamShown([{ slug: 'x', doctor: 'nobody', name: '', title: 'T', consent: false, order: 1 }], doctors, false), /nobody/);
});

test('backersShown: organisations always, people only with consent, in order', () => {
  const b = [
    { slug: 'p1', kind: 'person' as const, consent: false, order: 2 },
    { slug: 'o1', kind: 'organisation' as const, consent: false, order: 1 },
    { slug: 'p2', kind: 'person' as const, consent: true, order: 3 },
  ];
  assert.deepEqual(backersShown(b).map((x) => x.slug), ['o1', 'p2']);
});

test('initials: drops "Dr.", two letters', () => {
  assert.equal(initials('Dr. Sample Name'), 'SN');
  assert.equal(initials('Sample N R'), 'SN');
});

// Phase 4 review 4.1.5: "People and partners…" only when a person backer is on the page.
test('backersLead: partners-only words when no person is shown; the demo line when one is', () => {
  const words = { people: 'People line', partners: 'Partners line' };
  assert.equal(backersLead([{ kind: 'organisation' }], words), 'Partners line');
  assert.equal(backersLead([], words), 'Partners line');
  assert.equal(backersLead([{ kind: 'organisation' }, { kind: 'person' }], words), 'People line');
});
