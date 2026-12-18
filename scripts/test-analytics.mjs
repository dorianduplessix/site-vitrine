import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import assert from 'node:assert/strict';

const source=readFileSync(new URL('../dist/assets/site.js',import.meta.url),'utf8');
const production='renovation-guidel.fr';
const session=new Map();
function visit(hostname,consent,pathname='/'){
  const callbacks={};
  const window={};
  const location={hostname,pathname,origin:'https://'+hostname};
  const listen=(name,fn)=>{callbacks[name]=fn;};
  const form={elements:{service:{value:''}},addEventListener:listen};
  const document={
    querySelector:selector=>selector.startsWith('form[')&&pathname==='/contact'?form:null,
    querySelectorAll:()=>[],addEventListener:listen,
    createElement:()=>({setAttribute(){},querySelectorAll:()=>[]}),
    body:{appendChild(){},classList:{add(){}}},
    head:{appendChild(){callbacks.loaded=true;}}
  };
  const localStorage={getItem:()=>consent};
  const sessionStorage={getItem:key=>session.get(key),setItem:(k,v)=>session.set(k,v),removeItem:key=>session.delete(key)};
  runInNewContext(source,{window,document,location,localStorage,sessionStorage});
  const click=(href,area)=>{const a={href,origin:location.origin,pathname:href,textContent:'Contact',
    closest:s=>s===area,classList:{contains:()=>false},getAttribute:()=>href,matches:()=>false};
    callbacks.click({target:{closest:()=>a}});
  };
  return {callbacks,click,events:()=>Array.from(window.dataLayer||[]).filter(e=>e[0]==='event')};
}
for(const [host,choice] of [['127.0.0.1','granted'],['localhost','granted'],['preview.netlify.app','granted'],[production,'denied'],[production,null]]){
  const page=visit(host,choice);
  page.click('/contact','.nav-links');
  assert.ok(!page.callbacks.loaded && !page.events().length);
}
const home=visit(production,'granted');
assert.ok(home.callbacks.loaded);
home.click('/contact','.nav-links');
home.click('/contact','.mobile-contact-bar');
home.click('/contact');
home.click('tel:+33659735020','header');
assert.deepEqual(home.events().map(e=>[e[1],e[2].placement]),[
  ['quote_request_click','menu'],['quote_request_click','mobile_sticky_bar'],
  ['quote_request_click','page_content'],['phone_click','header']
]);
const thanks=()=>visit(production,'granted','/merci').events().map(e=>e[1]);
assert.deepEqual(thanks(),[]);
visit(production,'granted','/contact').callbacks.submit();
assert.deepEqual(thanks(),['generate_lead']);
assert.deepEqual(thanks(),[]);
console.log('Tests Analytics réussis');
