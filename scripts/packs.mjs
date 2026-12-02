// Equipment packs (Explorer's Pack, Dungeoneer's Pack...): the Content Porter records what's inside a pack in
// flags["content-porter"].packContents = [{ uuid, quantity }]. When a pack lands on a character, however it gets there
// (starting equipment, drag and drop), its contents are added inside it. A pack that already holds items is left alone.

const FLAG = "content-porter";

async function unpack(container) {
  const actor = container.parent;
  const contents = container.flags?.[FLAG]?.packContents;
  if ( !actor || !contents?.length || container.type !== "container" ) return;
  if ( actor.items.some(i => i.system?.container === container.id) ) return;
  const data = [];
  for ( const c of contents ) {
    const doc = await fromUuid(c.uuid);
    if ( !doc ) continue;
    const d = doc.toObject();
    delete d._id;
    d.system.container = container.id;
    d.system.quantity = c.quantity ?? 1;
    foundry.utils.setProperty(d, "_stats.compendiumSource", c.uuid);
    data.push(d);
  }
  if ( data.length ) await actor.createEmbeddedDocuments("Item", data, { cbUnpacked: true });
}

export function registerPackHooks() {
  Hooks.on("createItem", (item, options, userId) => {
    if ( userId !== game.user.id || options.cbUnpacked ) return;
    unpack(item).catch(err => console.warn("character-builder | unpacking", item.name, err));
  });
}
