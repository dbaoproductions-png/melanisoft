'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

// Test the application implementation, rather than a duplicate of its logic.
const html = fs.readFileSync(path.resolve(__dirname, '../Melanisoft_finition_rose.html'), 'utf8');
const start = html.indexOf('function melEasterSundayUtc(');
const end = html.indexOf('function checkRecurrence(', start);
assert.ok(start >= 0 && end > start, 'recurrence helpers are present');
const calendar = new Function(
  "const melReadableLongDate=v=>v.slice(6,8)+'/'+v.slice(4,6)+'/'+v.slice(0,4);\n" +
  html.slice(start, end) +
  '\nreturn {melCalendarLandmark,melDailyGapContext,melDailyGapMessage};'
)();
const asItem = date => ({date, dt: new Date(+date.slice(0,4), +date.slice(4,6)-1, +date.slice(6,8))});
const context = (start,end,absent=[],closedWeekdays=[0]) =>
  calendar.melDailyGapContext(asItem(start),asItem(end),new Set(closedWeekdays),absent);
const flags = c => c.holidays.length + c.unexplained.length > 0;

test('movable historical holiday dates',()=>{
  assert.equal(calendar.melCalendarLandmark('19460422'),'lundi de Pâques');
  assert.equal(calendar.melCalendarLandmark('19460610'),'lundi de Pentecôte');
  assert.equal(calendar.melCalendarLandmark('19470407'),'lundi de Pâques');
  assert.equal(calendar.melCalendarLandmark('19470526'),'lundi de Pentecôte');
});
test('documented absence plus customary non-publication is explained',()=>{
  const c=context('19471101','19471104',['19471103'],[0]);
  assert.equal(c.unexplained.length,0);
  assert.equal(c.holidays.length,0);
  assert.equal(flags(c),false);
});
test('holiday is only a clue, not grounds for erasing an alert',()=>{
  const c=context('19460420','19460423');
  assert.equal(c.normalOff.length,1);
  assert.equal(c.holidays[0].label,'lundi de Pâques');
  assert.equal(flags(c),true);
  assert.match(calendar.melDailyGapMessage('Périodicité quotidienne atypique',c,3),/Priorité indicative : modérée/);
});
test('one-day gap: customary Sunday does not alert but weekday does',()=>{
  assert.equal(flags(context('19461214','19461216')),false);
  assert.equal(flags(context('19460101','19460103')),true);
});
test('long unexplained interruption gets elevated priority',()=>{
  const c=context('19451231','19460123');
  assert.ok(c.unexplained.length>10);
  assert.match(calendar.melDailyGapMessage('Périodicité quotidienne atypique',c,23),/Priorité indicative : élevée/);
});
test('ISO view selection is persisted for replay',()=>{
  assert.match(html,/localStorage\.setItem\(MEL_REVIEW_PREFIX\+MelReview\.scope,JSON\.stringify\(melReviewFormat\(\)\)\)/);
  assert.match(html,/selection:aleaRows\.map\(melSampleKey\)/);
});
