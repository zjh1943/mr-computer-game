import {chromium} from 'playwright';
import {createPlazaHost} from '../plaza-host.cjs';
import {once} from 'node:events';
import assert from 'node:assert/strict';

const host=createPlazaHost();host.listen(0,'127.0.0.1');await once(host,'listening');
const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader','--disable-background-timer-throttling']});
const page=await browser.newPage({viewport:{width:1080,height:740}});page.setDefaultTimeout(60000);
const errors=[];page.on('pageerror',e=>errors.push(e.message));
const move=async(k,fn)=>{await page.keyboard.down(k);try{await page.waitForFunction(fn)}finally{await page.keyboard.up(k)}};
try{
 await page.goto('http://127.0.0.1:'+host.address().port+'/');await page.evaluate(()=>localStorage.clear());await page.reload();
 await page.click('#start');await page.click('#create');await page.fill('#worldName','坡道电梯验证');await page.selectOption('#floor','1');await page.selectOption('#spawn',{label:'深圳'});await page.selectOption('#point',{label:'宝安西乡大仟里'});await page.click('#make');
 await page.fill('#nickname','坡道测试');await page.click('#agree');if(await page.isVisible('#go'))await page.click('#go');await page.waitForFunction(()=>window.plaza?.atHome);
 await page.keyboard.press('f');await page.waitForFunction(()=>window.plaza.stage==='lobby');await move('w',()=>window.plaza.z>4.8);await page.keyboard.press('f');await page.waitForFunction(()=>window.plaza.stage==='yard');
 await page.keyboard.press('v');await move('d',()=>window.plaza.x>8.12);await move('w',()=>window.plaza.z<4.48);await page.keyboard.press('v');await page.waitForFunction(()=>window.plaza.seat==='driver'&&!window.plaza.boarding);
 await move('w',()=>!window.plaza.inside);await move('w',()=>window.plaza.zone==='parking');await page.waitForFunction(()=>window.plaza.carSpeed===0);
 assert.equal(await page.evaluate(()=>window.plaza.zone),'parking');await page.keyboard.press('v');await page.waitForFunction(()=>!window.plaza.driving);
 await move('d',()=>window.plaza.x>9.8);await move('s',()=>window.plaza.z>7.2);await page.keyboard.press('e');await page.waitForSelector('#mallLiftDialog[open]');await page.locator('#mallLiftDialog [data-floor="L4"]').click();await page.waitForFunction(()=>window.plaza.level==='L4',{timeout:10000});
 assert.equal(await page.evaluate(()=>window.plaza.zone),'maxland');assert.deepEqual(errors,[]);console.log('PASS parking ramp and elevator',await page.evaluate(()=>({zone:window.plaza.zone,level:window.plaza.level})))
}finally{await browser.close();host.close()}
