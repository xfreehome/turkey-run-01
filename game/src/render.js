// All drawing: the farm, the barn, the kitchen, the turkey, the farmer,
// the obstacles, the HUD and every screen. Canvas 2D, one logical field of
// 1280x720 scaled to the window. Autumn palette throughout; the kitchen
// stage turns the backdrop into a warm interior.
import { FIELD, PALETTE, FONT, STAGES, ESCAPE_M } from './config.js';
import { farmerX } from './farmer.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';
export const SCREEN_ESCAPED = 'escaped';

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  function resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.floor(canvas.clientWidth * dpr);
    canvas.height = Math.floor(canvas.clientHeight * dpr);
  }
  window.addEventListener('resize', resize);
  resize();

  function fit() {
    const scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
    const ox = (canvas.width - FIELD.width * scale) / 2;
    const oy = (canvas.height - FIELD.height * scale) / 2;
    ctx.setTransform(scale, 0, 0, scale, ox, oy);
  }

  function sky(state) {
    const kitchen = state.stageIndex === 2;
    if (kitchen) {
      ctx.fillStyle = '#7c4a26';
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
      ctx.fillStyle = '#8a5630';
      ctx.fillRect(0, 0, FIELD.width, 120);
      ctx.fillStyle = '#f7e3b0';
      ctx.fillRect(90, 40, 150, 110);
      ctx.fillStyle = '#5d3a1e';
      ctx.fillRect(90, 40, 150, 10);
      ctx.fillRect(90, 140, 150, 10);
      ctx.fillRect(160, 40, 10, 110);
      ctx.fillStyle = '#a8642f';
      for (let i = 0; i < 8; i += 1) ctx.fillRect(0, 170 + i * 56, FIELD.width, 4);
      return;
    }
    const g = ctx.createLinearGradient(0, 0, 0, FIELD.height);
    g.addColorStop(0, PALETTE.skyTop);
    g.addColorStop(0.55, PALETTE.skyMid);
    g.addColorStop(1, PALETTE.skyLow);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.fillStyle = PALETTE.sun;
    ctx.beginPath();
    ctx.arc(1080, 110, 52, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.cloud;
    const cx = (state.scrollX * 0.2) % 1400;
    for (const [bx, by, bw] of [[100, 90, 150], [520, 60, 190], [900, 140, 130]]) {
      const x = ((bx - cx) % 1400 + 1400) % 1400 - 100;
      ctx.beginPath();
      ctx.ellipse(x, by, bw / 2, 26, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = PALETTE.farHill;
    ctx.beginPath();
    ctx.moveTo(0, 560);
    for (let x = 0; x <= FIELD.width; x += 80) {
      ctx.lineTo(x, 520 + Math.sin((x + state.scrollX * 0.15) * 0.004) * 34);
    }
    ctx.lineTo(FIELD.width, 620);
    ctx.lineTo(0, 620);
    ctx.closePath();
    ctx.fill();
    // The red barn, far off, scrolling slowly.
    const bx = 900 - ((state.scrollX * 0.3) % 1600);
    ctx.fillStyle = PALETTE.barn;
    ctx.fillRect(bx, 470, 190, 150);
    ctx.fillStyle = PALETTE.barnRoof;
    ctx.beginPath();
    ctx.moveTo(bx - 12, 470);
    ctx.lineTo(bx + 95, 410);
    ctx.lineTo(bx + 202, 470);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fff6e0';
    ctx.fillRect(bx + 78, 540, 34, 80);
  }

  function ground(state) {
    if (state.stageIndex === 2) {
      ctx.fillStyle = '#a9762f';
      ctx.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);
      ctx.fillStyle = '#8a5a2b';
      for (let x = -((state.scrollX * 1) % 120); x < FIELD.width; x += 120) {
        ctx.fillRect(x, FIELD.groundY, 60, FIELD.height - FIELD.groundY);
      }
      return;
    }
    ctx.fillStyle = PALETTE.ground;
    ctx.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);
    ctx.fillStyle = PALETTE.grass;
    ctx.fillRect(0, FIELD.groundY, FIELD.width, 14);
    ctx.fillStyle = PALETTE.grassDark;
    const off = state.scrollX % 90;
    for (let x = -off; x < FIELD.width; x += 90) {
      ctx.beginPath();
      ctx.moveTo(x, FIELD.groundY + 14);
      ctx.lineTo(x + 8, FIELD.groundY - 6);
      ctx.lineTo(x + 16, FIELD.groundY + 14);
      ctx.closePath();
      ctx.fill();
    }
  }

  function drawFence(x, y, w, h) {
    ctx.fillStyle = PALETTE.fence;
    ctx.fillRect(x, y, 6, h);
    ctx.fillRect(x + w - 6, y, 6, h);
    ctx.fillRect(x, y + 8, w, 7);
    ctx.fillRect(x, y + h / 2, w, 7);
  }

  function drawBale(x, y, w, h) {
    ctx.fillStyle = PALETTE.hay;
    ctx.beginPath();
    ctx.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = PALETTE.hayDark;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(x + w / 2, y + h / 2, w / 2 - 8, h / 2 - 8, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(x + w / 2, y + h / 2, w / 2 - 18, h / 2 - 18, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  function drawCrate(x, y, w, h) {
    ctx.fillStyle = '#b07a3e';
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = '#7c5426';
    ctx.lineWidth = 3;
    ctx.strokeRect(x + 2, y + 2, w - 4, h - 4);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + w, y + h);
    ctx.moveTo(x + w, y);
    ctx.lineTo(x, y + h);
    ctx.stroke();
  }

  function drawPitchfork(x, y, w, h) {
    ctx.strokeStyle = '#8a8f96';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x + w / 2, y + h);
    ctx.lineTo(x + w / 2, y + 12);
    ctx.stroke();
    for (const dx of [-12, 0, 12]) {
      ctx.beginPath();
      ctx.moveTo(x + w / 2 + dx, y + 14);
      ctx.lineTo(x + w / 2 + dx, y);
      ctx.stroke();
    }
    ctx.strokeStyle = '#6b4423';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(x + w / 2, y + h);
    ctx.lineTo(x + w / 2, y + h + 22);
    ctx.stroke();
  }

  function drawOven(x, y, w, h, t) {
    ctx.fillStyle = PALETTE.oven;
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = '#23262e';
    ctx.fillRect(x + 10, y + 10, w - 20, h - 26);
    const flick = 0.7 + Math.sin(t * 9) * 0.3;
    ctx.fillStyle = PALETTE.ovenGlow;
    ctx.globalAlpha = flick;
    ctx.beginPath();
    ctx.moveTo(x + 22, y + h - 18);
    ctx.quadraticCurveTo(x + w / 2, y + 6, x + w - 22, y + h - 18);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = PALETTE.ovenFire;
    ctx.beginPath();
    ctx.moveTo(x + 34, y + h - 18);
    ctx.quadraticCurveTo(x + w / 2, y + 22, x + w - 34, y + h - 18);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#c9ced6';
    ctx.fillRect(x + 8, y + h - 8, w - 16, 5);
  }

  function drawPot(x, y, w, h) {
    ctx.fillStyle = PALETTE.pot;
    ctx.fillRect(x, y + 10, w, h - 10);
    ctx.fillStyle = '#7d838f';
    ctx.beginPath();
    ctx.ellipse(x + w / 2, y + 10, w / 2, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e8ecf2';
    ctx.beginPath();
    ctx.ellipse(x + w / 2, y + 10, w / 2 - 6, 4, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawMud(x, y, w) {
    ctx.fillStyle = PALETTE.mud;
    ctx.beginPath();
    ctx.ellipse(x + w / 2, y + 6, w / 2, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#4a3319';
    ctx.beginPath();
    ctx.ellipse(x + w / 2 - 18, y + 6, 16, 5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawCorn(x, y, gold, t, bob) {
    const yy = y + Math.sin(t * 3 + bob) * 3;
    ctx.fillStyle = gold ? PALETTE.cornGold : PALETTE.corn;
    ctx.beginPath();
    ctx.ellipse(x, yy, 11, 15, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = gold ? '#b8860b' : '#c99a2e';
    ctx.lineWidth = 2;
    for (let i = -1; i <= 1; i += 1) {
      ctx.beginPath();
      ctx.moveTo(x - 6, yy + i * 7);
      ctx.lineTo(x + 6, yy + i * 7 - 4);
      ctx.stroke();
    }
    ctx.fillStyle = '#5da24a';
    ctx.beginPath();
    ctx.moveTo(x, yy - 12);
    ctx.lineTo(x - 7, yy - 22);
    ctx.lineTo(x + 2, yy - 14);
    ctx.closePath();
    ctx.fill();
  }

  function drawKnife(x, y, state) {
    if (state === 'warn') {
      ctx.fillStyle = PALETTE.danger;
      ctx.beginPath();
      ctx.moveTo(x, y - 26);
      ctx.lineTo(x - 10, y - 6);
      ctx.lineTo(x + 10, y - 6);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(255,90,60,0.25)';
      ctx.fillRect(x - 12, y - 4, 24, 130);
      return;
    }
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(0.5);
    ctx.fillStyle = PALETTE.knife;
    ctx.beginPath();
    ctx.moveTo(-6, -26);
    ctx.lineTo(6, -26);
    ctx.lineTo(10, 6);
    ctx.lineTo(0, 18);
    ctx.lineTo(-10, 6);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.knifeHandle;
    ctx.fillRect(-7, -40, 14, 16);
    ctx.restore();
  }

  function drawTurkey(turkey, state) {
    if (turkey.invulnerable > 0 && Math.floor(state.time * 12) % 2 === 0) return;
    const x = turkey.x;
    const y = turkey.y;
    const w = turkey.width;
    const h = turkey.height;
    const ducking = turkey.ducking || turkey.hiding;
    const legSwing = Math.sin(turkey.legPhase * 10) * (turkey.onGround ? 10 : 0);
    ctx.save();
    if (turkey.hiding) ctx.globalAlpha = 0.92;
    // Tail fan.
    ctx.fillStyle = PALETTE.turkeyTail[0];
    for (let i = 0; i < 5; i += 1) {
      const ang = -0.9 + i * 0.45;
      ctx.save();
      ctx.translate(x + 8, y + h * 0.55);
      ctx.rotate(ang);
      ctx.fillStyle = PALETTE.turkeyTail[i % PALETTE.turkeyTail.length];
      ctx.beginPath();
      ctx.ellipse(-16, 0, 20, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    // Body.
    ctx.fillStyle = PALETTE.turkeyBody;
    ctx.beginPath();
    ctx.ellipse(x + w / 2, y + h * 0.62, w * 0.48, h * 0.42, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.turkeyDark;
    ctx.beginPath();
    ctx.ellipse(x + w / 2, y + h * 0.72, w * 0.4, h * 0.26, 0, 0, Math.PI * 2);
    ctx.fill();
    // Wing.
    ctx.fillStyle = PALETTE.turkeyDark;
    const flap = turkey.flap > 0 ? -14 : Math.sin(turkey.legPhase * 10) * 3;
    ctx.beginPath();
    ctx.ellipse(x + w / 2 - 4, y + h * 0.6 + flap, 16, 10, -0.4, 0, Math.PI * 2);
    ctx.fill();
    // Legs: on the ground they reach the floor and run; in the air they tuck
    // under the body instead of stretching down to the ground.
    ctx.strokeStyle = PALETTE.beak;
    ctx.lineWidth = 4;
    if (turkey.onGround) {
      ctx.beginPath();
      ctx.moveTo(x + w * 0.4, y + h - 4);
      ctx.lineTo(x + w * 0.4 + legSwing, FIELD.groundY);
      ctx.moveTo(x + w * 0.62, y + h - 4);
      ctx.lineTo(x + w * 0.62 - legSwing, FIELD.groundY);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(x + w * 0.4, y + h - 4);
      ctx.lineTo(x + w * 0.4 + 6, y + h + 10);
      ctx.moveTo(x + w * 0.62, y + h - 4);
      ctx.lineTo(x + w * 0.62 - 6, y + h + 10);
      ctx.stroke();
    }
    // Head.
    const hx = x + w - 8;
    const hy = ducking ? y + 12 : y + 2;
    ctx.fillStyle = PALETTE.turkeyHead;
    ctx.beginPath();
    ctx.arc(hx, hy, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#222';
    ctx.beginPath();
    ctx.arc(hx + 4, hy - 2, 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.beak;
    ctx.beginPath();
    ctx.moveTo(hx + 8, hy);
    ctx.lineTo(hx + 20, hy + 3);
    ctx.lineTo(hx + 8, hy + 6);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.wattle;
    ctx.beginPath();
    ctx.ellipse(hx + 2, hy + 10, 4, 7, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawFarmer(farmer, turkeyX, state) {
    const x = farmerX(turkeyX, farmer);
    const y = FIELD.groundY - 92;
    const searching = farmer.state === 'searching';
    const cornering = farmer.state === 'cornering';
    const swing = Math.sin(farmer.legPhase * 10) * 12;
    ctx.save();
    if (cornering) ctx.translate(6, 4);
    // Legs.
    ctx.strokeStyle = '#2b2f36';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(x + 22, y + 52);
    ctx.lineTo(x + 22 + swing, FIELD.groundY);
    ctx.moveTo(x + 34, y + 52);
    ctx.lineTo(x + 34 - swing, FIELD.groundY);
    ctx.stroke();
    // Overalls.
    ctx.fillStyle = PALETTE.farmerOveralls;
    ctx.fillRect(x + 12, y + 34, 32, 40);
    ctx.fillStyle = PALETTE.farmerShirt;
    ctx.fillRect(x + 12, y + 18, 32, 20);
    // Arms, one holding a pitchfork.
    ctx.strokeStyle = PALETTE.farmerShirt;
    ctx.lineWidth = 7;
    const arm = Math.sin(farmer.armSwing) * 6;
    ctx.beginPath();
    ctx.moveTo(x + 40, y + 24);
    ctx.lineTo(x + 52, y + 44 + arm);
    ctx.stroke();
    ctx.strokeStyle = '#8a8f96';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x + 52, y + 44 + arm);
    ctx.lineTo(x + 58, y - 6);
    ctx.stroke();
    for (const dx of [-6, 0, 6]) {
      ctx.beginPath();
      ctx.moveTo(x + 58 + dx, y - 6);
      ctx.lineTo(x + 58 + dx, y - 18);
      ctx.stroke();
    }
    // Head and hat.
    ctx.fillStyle = PALETTE.farmerSkin;
    ctx.beginPath();
    ctx.arc(x + 28, y + 8, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#5d4126';
    ctx.beginPath();
    ctx.arc(x + 28, y + 12, 12, 0, Math.PI);
    ctx.fill();
    ctx.fillStyle = PALETTE.farmerHat;
    ctx.beginPath();
    ctx.ellipse(x + 28, y - 2, 20, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(x + 16, y - 14, 24, 12);
    if (searching) {
      ctx.fillStyle = PALETTE.text;
      ctx.font = 'bold 34px ' + FONT;
      ctx.fillText('?', x + 48, y - 22);
    }
    if (cornering) {
      ctx.fillStyle = PALETTE.danger;
      ctx.font = 'bold 26px ' + FONT;
      ctx.fillText('!', x + 48, y - 22);
    }
    ctx.restore();
  }

  function drawHUD(state) {
    ctx.fillStyle = 'rgba(42,31,20,0.82)';
    ctx.fillRect(0, 0, FIELD.width, 64);
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 24px ' + FONT;
    ctx.textAlign = 'left';
    ctx.fillText('SCORE ' + state.score, 18, 40);
    ctx.fillText(STAGES[state.stageIndex].name.toUpperCase(), 300, 40);
    // Distance bar to the woods.
    const bx = 560;
    const bw = 300;
    ctx.fillStyle = '#4a3319';
    ctx.fillRect(bx, 22, bw, 18);
    ctx.fillStyle = PALETTE.good;
    ctx.fillRect(bx, 22, bw * Math.min(1, state.distanceM / ESCAPE_M), 18);
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 2;
    ctx.strokeRect(bx, 22, bw, 18);
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 18px ' + FONT;
    ctx.fillText(Math.floor(state.distanceM) + 'm / ' + ESCAPE_M + 'm', bx + bw + 12, 38);
    // Lives as feathers.
    for (let i = 0; i < 3; i += 1) {
      ctx.fillStyle = i < state.lives ? PALETTE.corn : '#5d4a33';
      ctx.beginPath();
      ctx.ellipse(1080 + i * 30, 32, 8, 14, 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
    // Feather bursts left.
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 20px ' + FONT;
    ctx.fillText('BURST x' + state.turkey.burstLeft, 1180, 40);
    // Farmer proximity: its own line under the bar, so it never crowds the
    // score, the distance or the lives.
    const gap = state.farmer.gap;
    const closeness = Math.max(0, Math.min(1, 1 - gap / 400));
    ctx.fillStyle = closeness > 0.66 ? PALETTE.danger : PALETTE.text;
    ctx.font = 'bold 20px ' + FONT;
    ctx.textAlign = 'center';
    ctx.fillText(gap <= 120 ? 'FARMER RIGHT BEHIND YOU!' : gap <= 240 ? 'FARMER CLOSING IN' : 'FARMER ' + Math.floor(gap / 8) + 'm BACK', FIELD.width / 2, 92);
    ctx.textAlign = 'left';
    if (state.flash > 0) {
      ctx.fillStyle = 'rgba(255,60,40,' + (state.flash * 0.9) + ')';
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    }
  }

  function panel(title, lines, best) {
    ctx.fillStyle = 'rgba(20,12,6,0.72)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.fillStyle = PALETTE.panel;
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 4;
    const pw = 760;
    const ph = 430;
    const px = (FIELD.width - pw) / 2;
    const py = (FIELD.height - ph) / 2;
    ctx.fillRect(px, py, pw, ph);
    ctx.strokeRect(px, py, pw, ph);
    ctx.fillStyle = PALETTE.text;
    ctx.textAlign = 'center';
    ctx.font = 'bold 64px ' + FONT;
    ctx.fillText(title, FIELD.width / 2, py + 96);
    ctx.font = '24px ' + FONT;
    let y = py + 150;
    for (const line of lines) {
      ctx.fillText(line, FIELD.width / 2, y);
      y += 38;
    }
    if (best !== null && best !== undefined) {
      ctx.fillStyle = PALETTE.muted;
      ctx.font = '20px ' + FONT;
      ctx.fillText('Best distance: ' + Math.floor(best) + 'm', FIELD.width / 2, py + ph - 66);
    }
    ctx.fillStyle = PALETTE.good;
    ctx.font = 'bold 26px ' + FONT;
    ctx.fillText('Press Enter or Click to start', FIELD.width / 2, py + ph - 28);
    ctx.textAlign = 'left';
  }

  function draw(state, screen, best) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    fit();
    sky(state);
    ground(state);
    if (screen === SCREEN_TITLE) {
      // A calm farmyard behind the title: the turkey and the farmer at rest.
      const demo = { ...state.turkey, x: 420, y: FIELD.groundY - 56, legPhase: 0, flap: 0, invulnerable: 0, hiding: false, ducking: false };
      drawTurkey(demo, state);
      drawFarmer({ ...state.farmer, gap: 320, state: 'chasing', legPhase: 0, armSwing: 0 }, 420, state);
      panel('GOBBLE RUN', [
        'A turkey escape — outrun the farmer before Thanksgiving dinner.',
        'Right / D run faster · Left / A slow down · Space / Click jump',
        'Down hide behind a hay bale · Shift feather burst · P pause · M mute',
        'Reach the woods, 1000m away. Dodge the oven and the carving knives.',
      ], best);
      return;
    }
    // World.
    for (const ob of state.obstacles) {
      const sx = ob.worldX - state.scrollX;
      if (sx < -240 || sx > FIELD.width + 60) continue;
      const top = FIELD.groundY - ob.height;
      if (ob.kind === 'fence') drawFence(sx, top, ob.width, ob.height);
      else if (ob.kind === 'bale') drawBale(sx, top, ob.width, ob.height);
      else if (ob.kind === 'crate') drawCrate(sx, top, ob.width, ob.height);
      else if (ob.kind === 'pitchfork') drawPitchfork(sx, top, ob.width, ob.height);
      else if (ob.kind === 'oven') drawOven(sx, top, ob.width, ob.height, state.time);
      else if (ob.kind === 'pot') drawPot(sx, top, ob.width, ob.height);
      else if (ob.kind === 'mud') drawMud(sx, FIELD.groundY, ob.width);
    }
    for (const corn of state.corns) {
      if (corn.taken) continue;
      const sx = corn.worldX - state.scrollX;
      if (sx < -40 || sx > FIELD.width + 40) continue;
      drawCorn(sx, corn.y, corn.kind === 'gold', state.time, corn.bob);
    }
    for (const knife of state.knives) {
      if (knife.state === 'gone') continue;
      if (knife.state === 'warn') drawKnife(knife.targetX, FIELD.groundY - 150, 'warn');
      else drawKnife(knife.targetX, knife.y, 'fall');
    }
    drawTurkey(state.turkey, state);
    drawFarmer(state.farmer, state.turkey.x, state);
    drawHUD(state);
    if (screen === SCREEN_PAUSED) {
      panel('PAUSED', ['Take a breath. The farmer waits for no turkey.', 'Press P or Enter to keep running.'], null);
    } else if (screen === SCREEN_OVER) {
      panel('CAUGHT!', [
        'The farmer got you at ' + Math.floor(state.distanceM) + 'm.',
        'Score: ' + state.score,
        'The oven was already warm. Run again?',
      ], best);
    } else if (screen === SCREEN_ESCAPED) {
      panel('ESCAPED!', [
        'You made it to the woods — no Thanksgiving dinner for you!',
        'Distance: ' + Math.floor(state.distanceM) + 'm  ·  Score: ' + state.score,
        'The farmer is still looking. Run again?',
      ], best);
    }
  }

  return { draw, resize };
}
