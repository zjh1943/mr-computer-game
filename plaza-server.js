const { randomUUID } = require("node:crypto");

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

function settings(value) {
  if (typeof value?.name !== "string") return null;
  const { region, point, mode, keep } = value;
  if (!Number.isInteger(region) || region < 0 || region > 5 ||
      !Number.isInteger(point) || point < 0 || point > 99 ||
      !["normal", "easy", "hard"].includes(mode) || typeof keep !== "boolean") return null;
  const name = Array.from(value.name.normalize("NFC").replace(/[<>"'&\p{Cf}\p{Cs}]/gu, "")
    .replace(/[\s\p{Cc}]+/gu, " ").trim()).slice(0, 20).join("").trim();
  const {estate,block,floor}=value;
  const home=Number.isInteger(estate)&&estate>=0&&estate<4&&Number.isInteger(block)&&block>=1&&block<=12&&Number.isInteger(floor)&&floor>=1&&floor<=32?{estate,block,floor}:{};
  return name ? { name, region, point, mode, keep,...home } : null;
}

function createPlazaSync(clock = Date.now) {
  const rooms = [
    { id: "river", name: "河畔广场" },
    { id: "hill", name: "青山公园" },
    { id: "sun", name: "落日街区" }
  ].map(room => ({ ...room, sessions: new Map(), messages: [], visitor: 0 }));
  const worlds = new Map();
  let cleanup;

  function sweep(now) {
    for (const room of [...rooms, ...worlds.values()]) {
      expire(room.sessions, now);
      while (room.messages.length && now - room.messages[0].time >= 60000) room.messages.shift();
      if (!room.sessions.size && !room.messages.length) worlds.delete(room.id);
    }
    if (!worlds.size && rooms.every(r => !r.sessions.size && !r.messages.length)) {
      clearInterval(cleanup);
      cleanup = undefined;
    }
  }

  function expire(sessions, now) {
    for (const [key, session] of sessions) {
      if (now - session.seen >= 5000) sessions.delete(key);
    }
  }

  return function sync(req, res) {
    function reply(status, data) {
      res.writeHead(status, {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "no-store"
      });
      res.end(JSON.stringify(data));
    }
    let url;
    try {
      url = new URL(req.url, "http://localhost");
    } catch {
      return reply(400, { error: "Invalid URL" });
    }
    if (url.pathname === "/plaza-api/rooms") {
      if (req.method !== "GET") return reply(405, { error: "GET required" });
      const now = clock();
      sweep(now);
      const list = rooms.map(({ id, name, sessions }) => ({ id, name, count: sessions.size }));
      for (const { id, metadata, sessions } of worlds.values()) {
        if (metadata && sessions.size) list.push({ id, count: sessions.size, ...metadata });
      }
      return reply(200, list);
    }
    if (url.pathname !== "/plaza-api/sync") return reply(404, { error: "Not found" });
    const roomId = url.searchParams.get("room") ?? "river";
    const publicRoom = rooms.find(r => r.id === roomId);
    if (!publicRoom && !/^w_[a-f0-9]{16}$/.test(roomId)) return reply(404, { error: "Unknown room" });
    if (req.method !== "POST") return reply(405, { error: "POST required" });
    if (!/^application\/json(?:;|$)/i.test(req.headers["content-type"] || "")) {
      return reply(415, { error: "JSON required" });
    }

    const chunks = [];
    let bytes = 0;
    req.on("data", chunk => {
      if (res.writableEnded) return;
      bytes += chunk.length;
      if (bytes > 2048) return reply(413, { error: "Request too large" });
      chunks.push(chunk);
    });
    req.on("end", () => {
      if (res.writableEnded) return;
      let body;
      try {
        body = JSON.parse(Buffer.concat(chunks).toString());
      } catch {
        return reply(400, { error: "Invalid JSON" });
      }
      const { token, x, y, z, yaw, message = "", duel = false, attack = "", zone = "default" } = body || {};
      if (typeof token !== "string" || !/^[a-f0-9]{32}$/i.test(token) ||
          (body.nickname !== undefined && typeof body.nickname !== "string") ||
          typeof zone !== "string" || !/^[a-z0-9_-]{1,80}$/i.test(zone) ||
          typeof duel !== "boolean" || typeof attack !== "string" ||
          ![x, y, z, yaw].every(Number.isFinite) || typeof message !== "string") {
        return reply(400, { error: "Invalid player data" });
      }

      const now = clock();
      let room = publicRoom || worlds.get(roomId);
      if (!room) {
        if (body.leave === true) return reply(200, { left: true });
        if (worlds.size >= 128) sweep(now);
        if (worlds.size >= 128) return reply(503, { error: "World limit reached" });
        room = { id: roomId, sessions: new Map(), messages: [], visitor: 0 };
        worlds.set(roomId, room);
      }
      cleanup ??= setInterval(() => sweep(clock()), 5000).unref();
      const { sessions, messages } = room;
      expire(sessions, now);
      if (!sessions.size){room.metadata=null;room.fleet=null}
      while (messages.length && now - messages[0].time >= 60000) messages.shift();

      if (body.leave === true) { sessions.delete(token); return reply(200, { left: true }); }
      let session = sessions.get(token);
      if (!session) {
        if (sessions.size >= 48) return reply(503, { error: "Plaza full" });
        session = {
          id: randomUUID(), name: "游客" + (++room.visitor),
          seen: now, lastChat: -Infinity, credits: 12, nextHit: 0
        };
        sessions.set(token, session);
      }
      // Allow short bursts from network jitter, then refill at 12 updates/s.
      const credits = Math.min(12, session.credits + (now - session.seen) * 0.012);
      if (credits < 1) return reply(429, { error: "Too many updates" });
      session.credits = credits - 1;
      if (!publicRoom && !room.metadata) room.metadata = settings(body.world);
      session.seen = now;
      const nickname = Array.from((body.nickname || "").normalize("NFC")
        .replace(/[<>\p{Cf}\p{Cs}]/gu, "").replace(/[\s\p{Cc}]+/gu, " ").trim())
        .slice(0, 12).join("").trim();
      if (nickname) session.name = nickname;
      const { id, name } = session;
      session.player = {
        id, name, driving:false, x: clamp(x, -160000, 160000), y: clamp(y, 0, zone==='maxland'?34:10),
        z: clamp(z, -160000, 160000), yaw: yaw % (2 * Math.PI),
        ...(Number.isInteger(body.look)&&body.look>=0&&body.look<6?{look:body.look}:{}),zone, duel, hp: session.player?.hp ?? 100, downUntil: session.player?.downUntil ?? 0
      };
      for (const { player } of sessions.values()) {
        if (player.downUntil && player.downUntil <= now) {
          player.hp = 100;
          player.downUntil = 0;
        }
      }
      const self = session.player;
      const fleet=room.fleet??=new Map();
      const profile=body.garage;
      const owner=session.owner??=(/^[0-9a-f]{48}$/.test(body.garageKey)?require('node:crypto').createHash('sha256').update(roomId+'-'+body.garageKey).digest('hex').slice(0,20):'legacy');
      let own=fleet.get(owner);
      if(!own){
       const good=profile&&[profile.x,profile.z,profile.heading].every(Number.isFinite)&&/^(yard|parking|city[0-5])$/.test(profile.zone);
       own={owner,model:0,zone:'yard',x:10,z:4,heading:0,speed:0,driver:null,passenger:null};
       if(good)Object.assign(own,{zone:profile.zone,x:profile.x,z:profile.z,heading:profile.heading});
       fleet.set(owner,own)
      }
      if(!own.driver&&Number.isInteger(profile?.model)&&profile.model>=0&&profile.model<6)own.model=profile.model;
      const car=[...fleet.values()].find(c=>c.driver===id||c.passenger===id)||fleet.get(body.vehicle)||own;
      const live=who=>Array.from(sessions.values()).some(s=>s.id===who&&s.player?.hp>0);
      for(const key of ['driver','passenger'])if(car[key]&&!live(car[key]))car[key]=null;
      if(!car.driver)car.speed=0;
      const role=()=>car.driver===id?'driver':car.passenger===id?'passenger':null;
      const reqSeat=body.seat;
      let reason='';
      if(reqSeat==='exit'&&role()){
        if(Math.abs(car.speed)>.45)reason='请先停车';
        else{if(role()==='driver')car.speed=0;car[role()]=null}
      }else if((reqSeat==='driver'||reqSeat==='passenger')&&!role()){
        const s=reqSeat==='driver'?-1:1;
        const distance=Math.hypot(x-car.x-s*1.32*Math.cos(car.heading),z-car.z+s*1.32*Math.sin(car.heading));
        if(reqSeat==='driver'&&car.owner!==owner)reason='请从右侧乘坐朋友的车';
        else if(zone!==car.zone||distance>1.16||Math.abs(car.speed)>.45||self.hp<=0)reason='请靠近停稳的车门';
        else if(car[reqSeat])reason='这个座位已经有人了';
        else car[reqSeat]=id
      }
      if(car.driver===id&&!reqSeat&&Number.isFinite(body.speed)&&Number.isFinite(body.heading)){
        if((car.zone===zone&&Math.hypot(x-car.x,z-car.z)<50)||
          (car.zone==='parking'&&/^city[0-5]$/.test(zone))||(/^city[0-5]$/.test(car.zone)&&zone==='parking')||
          (car.zone==='yard'&&/^city\d+$/.test(zone)&&car.z< -5&&car.x>8)){
          Object.assign(car,{zone,x:self.x,z:self.z,heading:body.heading%(2*Math.PI),speed:clamp(body.speed,-6,17)})
        }
      }
      if(role())Object.assign(self,{x:car.x,z:car.z,y:0,zone:car.zone,driving:true,yaw:car.heading+Math.PI});
      
      if (duel && attack && attack !== id && self.hp > 0 && now >= session.nextHit) {
        const target = Array.from(sessions.values()).find(s => s.id === attack)?.player;
        if (target?.duel && target.zone === zone && target.hp > 0 &&
            Math.hypot(self.x-target.x, self.y-target.y, self.z-target.z) <= 3) {
          session.nextHit = now + 600;
          target.hp -= 25;
          if (!target.hp) target.downUntil = now + 4000;
        }
      }

      const text = Array.from(message.replace(/[<>\u202a-\u202e\u2066-\u2069]/g, "")
        .replace(/[\s\p{Cc}]+/gu, " ").trim()).slice(0, 100).join("");
      if (text && now - session.lastChat >= 1000) {
        session.lastChat = now;
        const item = { time: now, data: { id: randomUUID(), name, text } };
        messages.push(item);
        if (messages.length > 24) messages.shift();
      }
      reply(200, {
        id, name, car, fleet:[...fleet.values()].filter(c=>c.zone===zone||c.owner===owner),seat:role(), reason, players: Array.from(sessions.values(), s => s.player).filter(p => p.zone === zone),
        messages: messages.map(m => m.data)
      });
    });
  };
}

module.exports = { createPlazaSync };
