// Subway Surfers recorder v3: slowed game clock, CDP screencast, vision bot that dodges trains.
const { chromium } = require('playwright');
const fs = require('fs');
const [DUR, OUT, S] = [+process.argv[2]||60, process.argv[3]||'/tmp/clipwork/ss/r1', +process.argv[4]||0.3];
const VW = 640, VH = 780;
fs.mkdirSync(OUT, { recursive: true });
const ANALYZE = () => {
  const c = document.querySelector('canvas'); if (!c) return null;
  const W = 160, H = 195;
  let t = window.__t; if (!t) { t = window.__t = document.createElement('canvas'); t.width = W; t.height = H; }
  const g = t.getContext('2d', { willReadFrequently: true }); g.drawImage(c, 0, 0, W, H);
  const d = g.getImageData(0, 0, W, H).data;
  const Y = new Uint8Array(W*H); let light = 0, sat = 0, red = 0, txt = 0;
  for (let i = 0; i < W*H; i++) { const r=d[i*4], gg=d[i*4+1], b=d[i*4+2];
    if (r>190 && gg>150 && b<130 && r-b>100) Y[i]=1;
    const x=i%W, y=(i/W)|0;
    if (x>50&&x<110&&y>60&&y<130&&r>220&&gg>220&&b>220) light++;
    if (Math.max(r,gg,b)-Math.min(r,gg,b)>150) sat++;
    if (y>=90&&y<102&&x>=40&&x<120&&r>200&&gg>200&&b>200&&Math.max(r,gg,b)-Math.min(r,gg,b)<45) txt++;
    if (y>95&&y<135&&x>60&&x<100&&r>170&&gg<70&&b<80) red++;
  }
  const blobs = []; const seen = new Uint8Array(W*H);
  for (let i = 0; i < W*H; i++) if (Y[i] && !seen[i]) {
    let st=[i]; seen[i]=1; let n=0,x0=W,x1=0,y0=H,y1=0,sx=0;
    while (st.length) { const j=st.pop(); const x=j%W, y=(j/W)|0; n++; sx+=x; if(x<x0)x0=x; if(x>x1)x1=x; if(y<y0)y0=y; if(y>y1)y1=y;
      for (const k of [j-1,j+1,j-W,j+W]) if (k>=0&&k<W*H&&Y[k]&&!seen[k]) { seen[k]=1; st.push(k); } }
    if (n>=5 && y0>30) blobs.push({ xc:(sx/n)*4, w:(x1-x0+1)*4, y0:y0*4, y1:y1*4, n });
  }
  // red/white striped barriers
  const R = new Uint8Array(W*H), WH = new Uint8Array(W*H);
  for (let i = 0; i < W*H; i++) { const r=d[i*4], gg=d[i*4+1], b=d[i*4+2]; if (r>170&&gg<85&&b<95) R[i]=1; if (r>210&&gg>210&&b>210) WH[i]=1; }
  const bars = []; const sn = new Uint8Array(W*H);
  for (let i = 0; i < W*H; i++) if (R[i] && !sn[i]) {
    let st=[i]; sn[i]=1; let n=0,x0=W,x1=0,y0=H,y1=0,sx=0;
    while (st.length) { const j=st.pop(); const x=j%W, y=(j/W)|0; n++; sx+=x; if(x<x0)x0=x; if(x>x1)x1=x; if(y<y0)y0=y; if(y>y1)y1=y;
      for (const k of [j-1,j+1,j-W,j+W,j-W-1,j-W+1,j+W-1,j+W+1]) if (k>=0&&k<W*H&&(R[k]||WH[k])&&!sn[k]) { sn[k]=1; st.push(k); } }
    if (n<6 || y0<30) continue;
    let wc=0, rc=0; for (let y=y0;y<=y1;y++) for (let x=x0;x<=x1;x++){ const k=y*W+x; if(WH[k])wc++; if(R[k])rc++; }
    if (wc > 3 && rc > 3 && wc/(rc+wc) > 0.2) bars.push({ xc:(sx/n)*4, w:(x1-x0+1)*4, h:(y1-y0+1)*4, y0:y0*4, y1:y1*4, n });
  }
  // tutorial text width at full res (Up ~244px, Down ~279px on a 640 wide view)
  let tw = 0;
  if (txt > 25) {
    let t2 = window.__t2; if (!t2) { t2 = window.__t2 = document.createElement('canvas'); t2.width = 640; t2.height = 50; }
    const g2 = t2.getContext('2d', { willReadFrequently: true });
    const sx = c.width / 640, sy = c.height / 780;
    g2.drawImage(c, 0, 360 * sy, c.width, 50 * sy, 0, 0, 640, 50);
    const e = g2.getImageData(0, 0, 640, 50).data; let x0 = 640, x1 = -1;
    for (let y = 0; y < 50; y++) for (let x = 100; x < 540; x++) { const k = (y * 640 + x) * 4; const r = e[k], gg = e[k+1], b = e[k+2];
      if (Math.min(r, gg, b) > 215 && Math.max(r, gg, b) - Math.min(r, gg, b) < 40) { if (x < x0) x0 = x; if (x > x1) x1 = x; } }
    tw = x1 - x0;
  }
  const px = (x, y) => { let r = 0, gg = 0, b = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const k = ((y + dy) * W + x + dx) * 4; r += d[k]; gg += d[k+1]; b += d[k+2]; } return [r / 9, gg / 9, b / 9]; };
  const pan = px(62, 75), key = px(75, 113), play = px(102, 183);
  const saveme = pan[0] > 225 && pan[1] > 225 && pan[2] > 225 && key[2] > key[0] + 30;
  const score = play[1] > 150 && play[1] > play[0] + 15 && play[1] > play[2] + 20;
  return { blobs, bars, light, sat, red, txt, tw, saveme, score };
};
(async () => {
  const b = await chromium.launchPersistentContext(process.env.PROFILE || '/tmp/clipwork/ss/profile', { viewport: { width: VW, height: VH }, args: ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required','--mute-audio'] });
  const ctx = b;
  await ctx.addInitScript(`(() => { const S=${S};
    const pn=performance.now.bind(performance); const b0=pn(); performance.now=()=>b0+(pn()-b0)*S;
    const dn=Date.now; const d0=dn(); Date.now=()=>d0+(dn()-d0)*S;
    const raf=window.requestAnimationFrame.bind(window); window.requestAnimationFrame=cb=>raf(t=>cb(b0+(t-b0)*S));
    const st=window.setTimeout; window.setTimeout=(f,ms,...a)=>st(f,(ms||0)/S,...a);
    const si=window.setInterval; window.setInterval=(f,ms,...a)=>si(f,(ms||0)/S,...a);
    if (location.host.indexOf('gdn.poki.com') >= 0) { try {
      const gs = JSON.parse(localStorage.getItem('GameSettings') || 'null');
      if (gs) { gs.tutorial = true; gs.muted = true; gs.currencies = Object.assign(gs.currencies || {}, { keys: 9999 }); localStorage.setItem('GameSettings', JSON.stringify(gs)); }
      const sh = JSON.parse(localStorage.getItem('ShopSettings') || 'null');
      if (sh && sh.purchased && sh.purchased.boosts) { sh.purchased.boosts.consumables.hoverboard = 999; localStorage.setItem('ShopSettings', JSON.stringify(sh)); }
    } catch (e) {} }
    const gc=HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext=function(t,o){ if(t&&String(t).indexOf('webgl')===0){o=Object.assign({},o||{},{preserveDrawingBuffer:true});} return gc.call(this,t,o); };
  })();`);
  const p = ctx.pages()[0] || await ctx.newPage();
  await p.goto('https://poki.com/en/g/subway-surfers', { waitUntil: 'domcontentloaded', timeout: 60000 });
  await p.waitForTimeout(22000);
  await p.addStyleTag({ content: '#game-element{position:fixed!important;left:0!important;top:0!important;width:100vw!important;height:100vh!important;z-index:2147483647!important;max-width:none!important;max-height:none!important}' });
  await p.evaluate(() => { const g=[...document.querySelectorAll('iframe')].find(x=>(x.src||'').includes('games.poki.com')); if(g){ g.id='game-element'; Object.assign(g.style,{position:'fixed',left:'0',top:'0',width:'100vw',height:'100vh',zIndex:2147483647}); } });
  await p.waitForTimeout(4000);
  const gf = p.frames().find(f => f.url().includes('gdn.poki.com'));
  const cdp = await ctx.newCDPSession(p);
  let n = 0; const times = [];
  cdp.on('Page.screencastFrame', async f => {
    fs.writeFileSync(`${OUT}/${String(n).padStart(6,'0')}.jpg`, Buffer.from(f.data,'base64'));
    times.push(f.metadata.timestamp); n++;
    try { await cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }); } catch (e) {}
  });
  await p.mouse.click(VW/2, VH*0.5);
  await cdp.send('Page.startScreencast', { format:'jpeg', quality:92, everyNthFrame:1 });
  const t0 = Date.now(); const ev = [];
  let lane = 1, lastMove = 0, lastJump = 0, idle = 0, lastSpace = 0, runStart = Date.now();
  const TUTORIAL = !!process.env.TUTORIAL; let lastBoard = 0, shots = 0, lastTut = 0, tutI = 0, tutSince = 0; const TUT = ['ArrowLeft','ArrowRight'];
  const XV = 295, BARW = +process.env.BARW || 56;
  while (Date.now() - t0 < DUR*1000) {
    let a = null; try { a = await gf.evaluate(ANALYZE); } catch (e) {}
    const now = Date.now(), gt = (now - t0) * S / 1000;
    if (!a) { await p.waitForTimeout(50); continue; }
    if (a.saveme || a.score || a.sat > 18000) {
      if (!idle) ev.push({ t: now, gt, e: 'menu', frame: n, kind: a.saveme ? 'saveme' : a.score ? 'score' : 'rainbow' });
      idle++;
      if (now - lastSpace > 1200) {
        if (a.saveme) await p.mouse.click(320, 454); else if (a.score) await p.mouse.click(400, 733); else await p.keyboard.press('Space');
        lastSpace = now; }
      await p.waitForTimeout(100); continue;
    }
    if (TUTORIAL && a.txt > 25) { // tutorial prompt (only when the save has no tutorial flag)
      if (!tutSince) tutSince = now;
      if (now - lastTut > 2500 / S) {
        let k;
        if (a.tw < 258) k = 'ArrowUp'; else if (a.tw < 272) k = (tutI++ % 2) ? 'ArrowRight' : 'ArrowLeft';
        else if (a.tw < 284) k = 'ArrowDown'; else k = (tutI++ % 2) ? 'ArrowLeft' : 'ArrowRight';
        await p.keyboard.press(k); lastTut = now; lastJump = now; ev.push({ t: now, gt, e: 'tut', k, tw: a.tw });
      }
      await p.waitForTimeout(30); continue;
    } else { tutI = 0; tutSince = 0; }
    if (idle) { ev.push({ t: now, gt, e: 'play', frame: n }); idle = 0; lane = 1; runStart = now; }
    if (now - lastBoard > 32000 / S) { await p.keyboard.press('Space'); await p.waitForTimeout(40); await p.keyboard.press('Space'); lastBoard = now; ev.push({ t: now, gt, e: 'board' }); }
    // lane occupancy from yellow train windows
    const occ = { '-1': 0, '0': 0, '1': 0, '2': 0, '-2': 0 };
    for (const bl of a.blobs) {
      if (bl.w < 28 || bl.y1 > 560) continue;
      const off = (bl.xc - XV) * 0.6 / bl.w; const k = Math.round(off);
      if (Math.abs(off - k) > 0.42 || Math.abs(k) > 2) continue;
      occ[k] = Math.max(occ[k], bl.w);
    }
    const settle = (now - lastMove) > 260 / S;
    const DANGER = 55;
    if (settle && occ[0] >= DANGER) {
      const opts = [];
      if (lane > 0) opts.push([-1, occ[-1]]);
      if (lane < 2) opts.push([1, occ[1]]);
      opts.sort((x, y) => x[1] - y[1] || Math.random() - 0.5);
      if (opts.length && opts[0][1] < DANGER * 0.8) {
        const dir = opts[0][0]; await p.keyboard.press(dir < 0 ? 'ArrowLeft' : 'ArrowRight'); lane += dir; lastMove = now;
        ev.push({ t: now, gt, e: 'move', dir, lane, occ: { ...occ } });
      } else if (now - lastJump > 500 / S) { await p.keyboard.press('ArrowUp'); lastJump = now; ev.push({ t: now, gt, e: 'jump-stuck', occ: { ...occ } }); }
    } else if (now - lastJump > 450 / S) {
      const bar = a.bars.filter(x => Math.abs((x.xc - XV) * 0.8 / x.w) < 0.5 && x.w >= BARW && x.y1 > 380).sort((x, y) => y.w - x.w)[0];
      if (bar) { const tall = bar.h / bar.w > 0.8; await p.keyboard.press(tall ? 'ArrowDown' : 'ArrowUp'); lastJump = now; ev.push({ t: now, gt, e: tall ? 'roll' : 'jump', bar }); }
    }
    await p.waitForTimeout(30);
  }
  await cdp.send('Page.stopScreencast');
  fs.writeFileSync(`${OUT}/times.json`, JSON.stringify(times));
  fs.writeFileSync(`${OUT}/events.json`, JSON.stringify(ev));
  const runs = ev.filter(e => e.e === 'menu').length;
  console.log('frames', n, 'fps', (n / DUR).toFixed(1), 'menus', runs, 'gameSec', (DUR*S).toFixed(1));
  console.log(ev.filter(e=>e.e!=='move').map(e => e.e + '@' + e.gt.toFixed(1)).join(' '));
  await b.close();
})();
