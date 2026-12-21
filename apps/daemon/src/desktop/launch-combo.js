// Key combos for Launch keys: ['ctrl', 'shift', 't'] is pressed on the laptop with wtype and drawn on the deck as
// keycaps. Only the names below are accepted, so a combo can be put in a command line as it is.
const MODIFIERS = {
  ctrl: { wtype: 'ctrl', cap: 'Ctrl' },
  shift: { wtype: 'shift', cap: '⇧' },
  alt: { wtype: 'alt', cap: 'Alt' },
  super: { wtype: 'logo', cap: 'Super' },
};

const NAMED = {
  left: { sym: 'Left', cap: '←' },
  right: { sym: 'Right', cap: '→' },
  up: { sym: 'Up', cap: '↑' },
  down: { sym: 'Down', cap: '↓' },
  tab: { sym: 'Tab', cap: 'Tab' },
  enter: { sym: 'Return', cap: '↵' },
  esc: { sym: 'Escape', cap: 'Esc' },
  space: { sym: 'space', cap: 'Space' },
  backspace: { sym: 'BackSpace', cap: '⌫' },
  delete: { sym: 'Delete', cap: 'Del' },
  home: { sym: 'Home', cap: 'Home' },
  end: { sym: 'End', cap: 'End' },
  pageup: { sym: 'Prior', cap: 'PgUp' },
  pagedown: { sym: 'Next', cap: 'PgDn' },
  print: { sym: 'Print', cap: 'PrtSc' },
  minus: { sym: 'minus', cap: '-' },
  equal: { sym: 'equal', cap: '=' },
  comma: { sym: 'comma', cap: ',' },
  period: { sym: 'period', cap: '.' },
  slash: { sym: 'slash', cap: '/' },
};

function key(name) {
  if (NAMED[name]) return NAMED[name];
  if (/^[a-z0-9]$/.test(name)) return { sym: name, cap: name.toUpperCase() };
  if (/^f([1-9]|1[0-2])$/.test(name)) return { sym: name.toUpperCase(), cap: name.toUpperCase() };
  return null;
}

// The keys the deck's combo editor offers besides letters, digits and F1–F12
export const NAMED_KEYS = Object.keys(NAMED);
export const MODIFIER_KEYS = Object.keys(MODIFIERS);

// A combo is some modifiers, each once, then one key. Returns the clean list or throws.
export function cleanCombo(combo) {
  if (!Array.isArray(combo) || combo.length < 1 || combo.length > 5) throw new Error('A key combo needs a key');
  const names = combo.map((k) => String(k).toLowerCase());
  const mods = names.slice(0, -1);
  const last = names.at(-1);
  if (!mods.every((m) => MODIFIERS[m]) || new Set(mods).size !== mods.length) throw new Error('Unknown modifier in the combo');
  if (!key(last)) throw new Error(`Unknown key ${last}`);
  return MODIFIER_KEYS.filter((m) => mods.includes(m)).concat(last);
}

export const comboCaps = (combo) => combo.map((k) => MODIFIERS[k]?.cap ?? key(k).cap);

export function comboCommand(combo) {
  const mods = combo.slice(0, -1).map((m) => MODIFIERS[m].wtype);
  const press = mods.map((m) => `-M ${m}`);
  const release = mods.reverse().map((m) => `-m ${m}`);
  return ['wtype', ...press, '-k', key(combo.at(-1)).sym, ...release].join(' ');
}
