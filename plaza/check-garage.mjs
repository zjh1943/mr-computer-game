import {chromium} from 'playwright';
import {createPlazaHost} from '../plaza-host.cjs';
import {once} from 'node:events';
import assert from 'node:assert/strict';
const host=createPlazaHost();host.listen(0,'127.0.0.1');await once(host,'listening');
const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']});
const p=await browser.newPage({viewport:{width:1080,height:740}}),errors=[];
p.setDefaultTimeout(45000);p.on('pageerror',e=>{console.log(e.message.slice(0,140));errors.push(e.message)});
const key=k=>p.keyboard.press(k),click=id=>p.click('#'+id),snap=n=>p.screenshot({path:'output/simulator/'+n+'.png'});
async function move(k,fn){await p.keyboard.down(k);try{await p.waitForFunction(fn)}finally{await p.keyboard.up(k)}}
async function enter(){
 await p.fill('#nickname','林川');await click('agree');if(!await p.evaluate(()=>localStorage.simGuideV2))await click('go');await p.waitForFunction(()=>window.plaza.atHome&&window.plaza.joined)
}
try{
 await p.goto('http://127.0.0.1:'+host.address().port+'/');await click('start');await click('create');await p.fill('#worldName','车库验证');await p.selectOption('#floor','1');await p.selectOption('#spawn',{label:'深圳'});await p.selectOption('#point',{label:'宝安西乡大仟里'});await click('make');await enter();
 await key('f');await p.waitForFunction(()=>window.plaza.stage==='lobby');await move('w',()=>window.plaza.z>4.8);await key('f');await p.waitForFunction(()=>window.plaza.stage==='yard');
 await move('a',()=>window.plaza.x< -5);await key('e');await p.waitForSelector('#garageDialog[open]');
 for(const i of [1,2,3,4,5]){await p.locator('#gList button').nth(i).click();await p.waitForTimeout(1400);await snap('dealer'+i)}
 await click('gBuy');await p.waitForFunction(()=>window.plaza.garage.model===5);assert.equal(await p.evaluate(()=>window.plaza.money),8);await click('gClose');console.log('purchase PASS');
 await move('d',()=>window.plaza.x>8.12);await move('w',()=>window.plaza.z<4.48);await snap('tesla');await key('v');await p.waitForFunction(()=>window.plaza.seat==='driver'&&!window.plaza.boarding);
 await move('w',()=>!window.plaza.inside);await move('w',()=>window.plaza.zone==='parking',{timeout:65000});await p.waitForFunction(()=>window.plaza.carSpeed===0);
 await move('w',()=>window.plaza.z< -2.8);await move('Space',()=>window.plaza.carSpeed===0);await snap('b2');await key('v');await p.waitForFunction(()=>!window.plaza.driving);
 await move('d',()=>window.plaza.x>9.8);await move('s',()=>window.plaza.z>7.2);await key('e');await p.waitForSelector('#mallLiftDialog[open]');await p.locator('#mallLiftDialog [data-floor="L3"]').click();await p.waitForFunction(()=>window.plaza.level==='L3',{timeout:10000});assert.equal(await p.evaluate(()=>window.plaza.zone),'maxland');
 const before=await p.evaluate(()=>window.plaza.garage);console.log(before);assert.equal(before.zone,'parking');await p.evaluate(()=>{for(const k of Object.keys(localStorage))if(k.startsWith('garage.v1.')&&!k.endsWith('.key'))localStorage.removeItem(k)});await click('exit');await p.waitForSelector('#start');await click('start');await p.locator('#owned button').first().click();await enter();
 const after=await p.evaluate(()=>window.plaza.garage);assert.deepEqual(before,after);await click('garageBtn');await snap('saved');await click('gFind');await p.waitForFunction(()=>window.plaza.zone==='parking');await snap('retrieved');await key('v');await p.waitForFunction(()=>window.plaza.seat==='driver');assert.deepEqual(errors,[]);console.log('restore PASS')
}catch(e){console.log(await p.evaluate(()=>window.plaza));await snap('garage-error');throw e}finally{await browser.close();host.close()}
