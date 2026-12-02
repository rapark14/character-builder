// Class resources: link activities that spend another feature's uses (a subclass's Channel Divinity option spending
// Channel Divinity, a Monk feature spending Focus Points...) to that feature on the actor.
//
// Content Porter writes these as an "itemUses" consumption target with a blank target (dnd5e reads blank as "this
// item") and records the feature identifiers to spend from in flags["content-porter"].consumeFrom = { activityId:
// [identifier, ...] }. The real item id only exists once both items are on the actor, so it is filled in here
// whenever items are added, however they get there (the builder, level up, drag and drop).

const pending = new Map();   // actor uuid -> timeout

/** Point each flagged activity at the actor's matching feature. Returns the number of activities changed. */
export async function linkResources(actor) {
  if ( !actor?.isOwner ) return 0;
  // Candidate features by identifier. Repeated features share one (2014 Channel Divinity at 2, 6 and 18), so prefer
  // the one with a uses formula, and the one from the same rule set as the item that spends it.
  const byIdent = new Map();
  for ( const it of actor.items ) {
    const id = it.system?.identifier;
    if ( id && it.type === "feat" ) (byIdent.get(id) ?? byIdent.set(id, []).get(id)).push(it);
  }
  const pick = (idents, spender) => {
    const rules = spender.system.source?.rules;
    const score = it => (it._source.system?.uses?.max ? 2 : 0) + (rules && it.system.source?.rules === rules ? 4 : 0);
    for ( const ident of idents ) {
      const list = (byIdent.get(ident) ?? []).filter(it => it.id !== spender.id);
      if ( list.length ) return list.sort((a, b) => score(b) - score(a))[0];
    }
    return null;
  };
  const updates = [];
  for ( const it of actor.items ) {
    const map = it.flags?.["content-porter"]?.consumeFrom;
    if ( !map ) continue;
    const patch = {};
    for ( const [actId, idents] of Object.entries(map) ) {
      const act = it.system.activities?.get?.(actId);
      if ( !act ) continue;
      const source = pick([].concat(idents), it);
      if ( !source ) continue;
      const targets = act.consumption.targets.map(t => t.toObject?.() ?? { ...t });
      // The flagged target is the item-uses one that is blank or points at another feature with these identifiers.
      const ours = t => !t.target || !actor.items.has(t.target) || [].concat(idents).includes(actor.items.get(t.target)?.system?.identifier);
      const i = targets.findIndex(t => t.type === "itemUses" && ours(t));
      if ( i < 0 || targets[i].target === source.id ) continue;
      targets[i].target = source.id;
      patch[`system.activities.${actId}.consumption.targets`] = targets;
    }
    if ( Object.keys(patch).length ) updates.push({ _id: it.id, ...patch });
  }
  if ( updates.length ) await actor.updateEmbeddedDocuments("Item", updates);
  return updates.length;
}

function schedule(actor) {
  if ( !actor || actor.documentName !== "Actor" ) return;
  clearTimeout(pending.get(actor.uuid));
  pending.set(actor.uuid, setTimeout(() => {
    pending.delete(actor.uuid);
    linkResources(actor).catch(err => console.warn("character-builder | linking class resources failed", err));
  }, 250));
}

export function registerResourceHooks() {
  Hooks.on("createItem", (item, options, userId) => {
    if ( userId === game.user.id ) schedule(item.parent);
  });
}
