// Run after scripts/offline.mjs. Inspect both delivered versions without a browser.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Script } from 'node:vm';

const read = path => readFileSync(new URL('../'+path, import.meta.url),'utf8');
const source = read('src/scenery.js').trim();
new Script(source,{filename:'scenery.js'});
const attr = (tag, key) => tag.match(new RegExp('\\s'+key+'="([^"]*)"'))?.[1] ?? '';
const hasClass = (tag, name) => attr(tag,'class').split(/\s+/).includes(name);

function inspect(folder) {
  const html=read(folder+'/index.html');
  assert.ok(html.includes(source),folder+' needs an up-to-date scenery script');
  const markup=html.replace(/<(script|style)>[\s\S]*?<\/\1>/g,'');
  const sky=markup.match(/<(\w+)\b([^>]*class="sky(?:\s[^"]*)?"[^>]*)>([\s\S]*?)<\/\1>/);
  assert.ok(sky,folder+' is missing .sky');
  assert.doesNotMatch(sky[2],/aria-hidden="true"|\sinert\b/,'Do not hide interactive controls from keyboard or screen readers');
  assert.doesNotMatch(markup,/<canvas\b[^>]*class="(?:field|pond|studio)\b/,'Previous full-screen canvas is still present');
  const residents=[...sky[3].matchAll(/<button\b([^>]*)>([\s\S]*?)<\/button>/g)].filter(([,tag])=>hasClass(tag,'resident'));
  assert.equal(residents.length,4,'Expected four native resident buttons');
  const friends=new Set();
  for(const [,tag,content] of residents) {
    const name=attr(tag,'data-friend');
    assert.ok(name && !friends.has(name),'Duplicate or missing friend ID '+name);
    friends.add(name);
    assert.equal(attr(tag,'type'),'button',name);
    assert.ok(attr(tag,'aria-label').trim()||attr(tag,'aria-labelledby').trim(),name+' needs an accessible label');
    assert.doesNotMatch(tag,/\sdisabled\b|aria-hidden="true"|tabindex="-1"/);
    assert.equal((content.match(/<canvas\b/g)||[]).length,1,name+' needs its own canvas');
  }
  assert.equal((sky[3].match(/<canvas\b/g)||[]).length,residents.length);
  const css=[...html.matchAll(/<style>([\s\S]*?)<\/style>/g)].map(m=>m[1]).join('\n').replace(/\/\*[\s\S]*?\*\//g,'');
  const rules=[...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)];
  const layers=rules.filter(([,selectors])=>/\.(?:sky|resident)\b/.test(selectors));
  assert.ok(layers.some(([,selectors,body])=>selectors.split(',').some(x=>x.trim()==='.sky')&&/position\s*:\s*absolute\b/.test(body)),
    'The scene must stay in document coordinates');
  for(const [rule] of layers){
    assert.doesNotMatch(rule,/\bposition\s*:\s*(?:fixed|sticky)\b/,'Characters must scroll with the document');
    assert.doesNotMatch(rule,/\banimation(?:-iteration-count)?\s*:[^;}]*\binfinite\b/,'Characters must stay still at rest');
  }
  return {markup:sky[0],styles:layers.map(m=>m[0])};
}

const built=inspect('dist');
assert.deepEqual(inspect('offline'),built,'Resident controls differ in the offline build');
assert.match(source,/\.resident|\[data-friend\]/);
assert.match(source,/\.onclick\s*=|addEventListener\(\s*['"]click['"]/,'Click must work with native keyboard activation');
assert.match(source,/prefers-reduced-motion\s*:\s*reduce/);
assert.match(source,/\.matches\b/,'Read the motion preference before animating');
assert.doesNotMatch(source,/\bsetInterval\s*\(|\biterations\s*:\s*Infinity\b/,'No repeating timer or infinite animation');
assert.doesNotMatch(source,/(?:window|document(?:\.body|\.documentElement)?)\s*\.\s*(?:onpointer(?:move|down)\b|addEventListener\(\s*['"]pointer(?:move|down)['"])/,
  'Pointer events must be scoped to a character');
assert.doesNotMatch(source,/\bfor\s*\([^)]*['"]pointer(?:down|move)['"][^)]*\)\s*\{?\s*(?:window|document)\.addEventListener/,
  'Registering global pointer handlers through a loop is not allowed');
console.log('Four independent document-positioned residents verified in both builds.');
