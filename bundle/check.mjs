/* Loading safety net for Character Builder (made by Bundle-Modules.mjs from shared-ui/load-check.js; edit it there).
   Runs right after the module's bundle. If the bundle didn't arrive (a slow or dropped connection), it is fetched again
   and Foundry's start is held until it's in (15 seconds at most), so the module starts as normal. If it still can't be
   loaded, the player is told, instead of the module silently missing. */
(() => {
  const ID = "character-builder", TITLE = "Character Builder", LIMIT = 15000;
  const loaded = () => !!globalThis.__campaignLoaded?.[ID];
  if ( loaded() ) return;
  let started = false;
  Hooks.once("init", () => { started = true; });
  Hooks.once("ready", () => {
    if ( loaded() ) return;
    ui.notifications.error(`${TITLE} didn't finish loading, so it's missing until you reload. Press F5 to try again.`, { permanent: true });
  });
  const url = new URL("character-builder.mjs", import.meta.url).href;
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const stop = AbortSignal.timeout(LIMIT);

  async function retry() {
    for ( let n = 1; !started && !stop.aborted; n++ ) {
      let code;
      try {
        const r = await fetch(url, { cache: "reload", signal: stop });
        if ( !r.ok ) throw new Error(`HTTP ${r.status}`);
        code = await r.text();
      } catch (e) {
        console.warn(`${ID} | loading again, try ${n} failed`, e);
        await wait(Math.min(250 * n, 2000));
        continue;
      }
      if ( started ) return;   // too late: its init hook would never run
      const blob = URL.createObjectURL(new Blob([code], { type: "text/javascript" }));
      try { await import(blob); console.log(`${ID} | loaded on retry ${n}`); }
      catch (e) { console.error(`${ID} | the module's code failed`, e); }
      finally { URL.revokeObjectURL(blob); }
      return;
    }
  }
  const done = Promise.race([retry(), wait(LIMIT)]);

  // Only when the bundle is missing: the game object isn't handed over (so "init" doesn't run) until the retry is done.
  const Game = globalThis.foundry?.Game;
  if ( typeof Game?.create !== "function" ) return;
  const create = Game.create;
  Game.create = async function(...args) {
    const [game] = await Promise.all([create.apply(this, args), done]);
    return game;
  };
})();
