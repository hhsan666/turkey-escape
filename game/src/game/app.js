// The game's screens and how play moves between them: title, how-to-play, each stage's intro card, play, pause,
// the stage-clear tally and the ending (escaped or caught), with the controls mapped to the turkey's intent, the
// music following Clem's mood, and the best score and badges kept in the browser.

import { STAGES } from '../world/stages.js';
import { createWorld, screenToWorld, stepWorld, threatLevel } from '../world/world.js';
import { useItem } from '../world/pickups.js';
import { bankEscape, bankStageClear, createSession, mergeTotals, rankFor } from './session.js';
import { newBadges } from './badges.js';
import { loadRecord, saveRecord } from './storage.js';
import { DIFFICULTY_ORDER, FIELD, SIDEBAR, VIEW } from '../core/config.js';
import { createStageView, drawPlayFrame } from '../render/frame.js';
import { drawEnd, drawHowTo, drawPause, drawStageClear, drawStageIntro, drawTitle } from '../render/screens.js';
import { INK, PAL, ellipse } from '../render/art.js';

export const SCREEN = { TITLE: 'title', HOWTO: 'howto', INTRO: 'intro', PLAY: 'play', PAUSE: 'pause', CLEAR: 'clear', END: 'end' };

const MOODS = ['calm', 'tense', 'chase'];

/** The turkey's intent from the keys held and pressed, and a click on the field (decoy) or an item slot. */
export function readIntent(input, clicks, world) {
  const right = input.isDown('KeyD') || input.isDown('ArrowRight');
  const left = input.isDown('KeyA') || input.isDown('ArrowLeft');
  const down = input.isDown('KeyS') || input.isDown('ArrowDown');
  const up = input.isDown('KeyW') || input.isDown('ArrowUp');
  const intent = {
    moveX: (right ? 1 : 0) - (left ? 1 : 0),
    moveY: (down ? 1 : 0) - (up ? 1 : 0),
    hop: input.wasPressed('Space'),
    dash: input.wasPressed('ShiftLeft', 'ShiftRight'),
    use: input.wasPressed('KeyE'),
    swap: input.wasPressed('KeyQ'),
    throwAt: null,
  };
  for (const click of clicks) {
    if (click.x < FIELD.x + FIELD.width && click.y > FIELD.y && click.y < FIELD.y + FIELD.height) {
      intent.throwAt = screenToWorld(world, click.x - FIELD.x, click.y - FIELD.y);
    } else if (click.x > SIDEBAR.x && click.y > 482 && click.y < 566) {
      const slot = Math.floor((click.x - SIDEBAR.x - 26) / 92.7);
      if (slot >= 0 && slot < world.session.items.length) {
        world.session.selected = slot;
        intent.use = true;
      }
    }
  }
  return intent;
}

export function createApp({ makeCanvas, sound, baseSeed, record = loadRecord(), persist = true }) {
  const app = { screen: SCREEN.TITLE, t: 0, screenT: 0, session: null, world: null, view: null, clearResult: null, endInfo: null, record, runIndex: 0, baseSeed };

  const go = (screen) => {
    app.screen = screen;
    app.screenT = 0;
  };
  const save = () => {
    if (persist) saveRecord(app.record);
  };

  app.difficulty = DIFFICULTY_ORDER.includes(record.difficulty) ? record.difficulty : 'normal';
  app.cycleDifficulty = (step) => {
    const i = DIFFICULTY_ORDER.indexOf(app.difficulty);
    app.difficulty = DIFFICULTY_ORDER[(i + step + DIFFICULTY_ORDER.length) % DIFFICULTY_ORDER.length];
    app.record.difficulty = app.difficulty;
    save();
  };

  app.startRun = (seed = app.baseSeed + app.runIndex, difficulty = app.difficulty) => {
    app.runIndex += 1;
    app.session = createSession(seed, difficulty);
    app.record.runs += 1;
    save();
    app.beginStage(0);
  };

  app.beginStage = (index) => {
    app.session.stageIndex = index;
    app.world = createWorld(STAGES[index], app.session);
    app.view = createStageView(app.world, makeCanvas);
    go(SCREEN.INTRO);
  };

  app.clearStage = () => {
    app.clearResult = bankStageClear(app.session, app.world);
    sound.play('stageClear');
    go(SCREEN.CLEAR);
  };

  app.finishRun = (outcome) => {
    const s = app.session;
    if (outcome === 'escaped') {
      bankEscape(s);
      sound.play('escaped');
    } else {
      s.outcome = 'caught';
      mergeTotals(s, app.world);
    }
    const fresh = newBadges(s, app.record.badges).map((b) => b.id);
    app.record.badges.push(...fresh);
    const best = app.record.best;
    app.record.best = Math.max(app.record.best, s.score);
    if (outcome === 'escaped') app.record.escapes += 1;
    save();
    app.endInfo = { best, rank: rankFor(s), owned: app.record.badges.length, ownedIds: [...app.record.badges], fresh };
    go(SCREEN.END);
  };

  /** One fixed step of whichever screen is up. */
  app.update = (input, dt) => {
    app.t += dt;
    app.screenT += dt;
    const clicks = input.takeClicks();
    if (input.wasPressed('KeyM')) sound.toggleMute();
    const confirm = input.wasPressed('Enter', 'Space') || clicks.length > 0;
    switch (app.screen) {
      case SCREEN.TITLE:
        sound.setMood('menu');
        if (input.wasPressed('ArrowLeft', 'KeyA') || clicks.some((c) => c.y > 370 && c.y < 414 && c.x > 466 && c.x < 514)) {
          app.cycleDifficulty(-1);
          sound.play('select');
          break;
        }
        if (input.wasPressed('ArrowRight', 'KeyD') || clicks.some((c) => c.y > 370 && c.y < 414 && c.x > 766 && c.x < 814)) {
          app.cycleDifficulty(1);
          sound.play('select');
          break;
        }
        if (confirm) {
          sound.unlock();
          sound.play('select');
          app.startRun();
        } else if (input.wasPressed('KeyH')) {
          sound.unlock();
          go(SCREEN.HOWTO);
        }
        break;
      case SCREEN.HOWTO:
        if (input.wasPressed('KeyH', 'Escape', 'Enter') || clicks.length > 0) go(SCREEN.TITLE);
        break;
      case SCREEN.INTRO:
        if ((app.screenT > 0.5 && (input.anyPressed() || clicks.length > 0)) || app.screenT > 6) {
          sound.unlock();
          sound.play('gobble');
          go(SCREEN.PLAY);
        }
        break;
      case SCREEN.PLAY: {
        if (input.wasPressed('KeyP', 'Escape')) {
          go(SCREEN.PAUSE);
          break;
        }
        const world = app.world;
        const events = stepWorld(world, readIntent(input, clicks, world));
        sound.onEvents(events);
        sound.setMood(MOODS[threatLevel(world)]);
        if (world.result === 'clear' && world.resultT > 0.9) app.clearStage();
        else if (world.result === 'caught' && world.resultT > 1.8) app.finishRun('caught');
        break;
      }
      case SCREEN.PAUSE:
        if (input.wasPressed('KeyP', 'Escape')) go(SCREEN.PLAY);
        else if (input.wasPressed('KeyT')) go(SCREEN.TITLE);
        break;
      case SCREEN.CLEAR:
        stepWorld(app.world, { moveX: 0, moveY: 0 });
        if (app.screenT > 0.6 && confirm) {
          const next = app.session.stageIndex + 1;
          if (next < STAGES.length) app.beginStage(next);
          else app.finishRun('escaped');
        }
        break;
      case SCREEN.END:
        sound.setMood('menu');
        if (app.screenT > 0.8 && (confirm || input.wasPressed('KeyR'))) app.startRun();
        else if (input.wasPressed('KeyT')) go(SCREEN.TITLE);
        break;
      default:
        break;
    }
    sound.update();
  };

  app.render = (ctx, mouse) => {
    const t = app.t;
    switch (app.screen) {
      case SCREEN.TITLE:
        drawTitle(ctx, t, { best: app.record.best, badges: app.record.badges.length, escapes: app.record.escapes, difficulty: app.difficulty });
        break;
      case SCREEN.HOWTO:
        drawTitle(ctx, t, { best: app.record.best, badges: app.record.badges.length, escapes: app.record.escapes, difficulty: app.difficulty });
        drawHowTo(ctx, t);
        break;
      case SCREEN.INTRO:
        drawPlayFrame(ctx, app.view, app.world, t);
        drawStageIntro(ctx, app.world.stage, app.screenT, t);
        break;
      case SCREEN.PLAY:
        drawPlayFrame(ctx, app.view, app.world, t);
        if (mouse && mouse.inside && mouse.x < FIELD.width && mouse.y > FIELD.y && mouse.y < FIELD.y + FIELD.height && app.session.items.some((it) => it.kind === 'decoy')) drawReticle(ctx, mouse.x, mouse.y);
        break;
      case SCREEN.PAUSE:
        drawPlayFrame(ctx, app.view, app.world, t);
        drawPause(ctx);
        break;
      case SCREEN.CLEAR:
        drawPlayFrame(ctx, app.view, app.world, t);
        drawStageClear(ctx, app.clearResult, app.session, t);
        break;
      case SCREEN.END:
        drawEnd(ctx, app.session, app.endInfo, t);
        break;
      default:
        ctx.fillStyle = '#000';
        ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    }
  };

  app.useSelected = () => useItem(app.world);
  return app;
}

function drawReticle(ctx, x, y) {
  ctx.strokeStyle = PAL.gold;
  ctx.lineWidth = 3;
  ellipse(ctx, x, y, 12, 12);
  ctx.stroke();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x - 18, y);
  ctx.lineTo(x - 6, y);
  ctx.moveTo(x + 6, y);
  ctx.lineTo(x + 18, y);
  ctx.moveTo(x, y - 18);
  ctx.lineTo(x, y - 6);
  ctx.moveTo(x, y + 6);
  ctx.lineTo(x, y + 18);
  ctx.strokeStyle = PAL.gold;
  ctx.lineWidth = 2.5;
  ctx.stroke();
}
