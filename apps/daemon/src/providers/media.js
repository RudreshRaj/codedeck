import { execFile, spawn } from 'node:child_process';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

// What is playing on the laptop, from any MPRIS player (Chrome, Spotify, VLC...) through playerctl
const SEP = '\u001f';
const FIELDS = ['playerName', 'playerInstance', 'status', 'title', 'artist', 'album', 'mpris:artUrl', 'mpris:length', 'position', 'shuffle', 'loop'];
const FORMAT = FIELDS.map((f) => `{{${f}}}`).join(SEP);
const COMMANDS = { toggle: 'play-pause', next: 'next', previous: 'previous' };
const LOOPS = ['None', 'Playlist', 'Track'];

function playerctl(args, player) {
  const full = player ? ['-p', player, ...args] : args;
  return new Promise((resolve, reject) => execFile('playerctl', full, { timeout: 3000 }, (err, stdout) => (err ? reject(new Error('Nothing to control')) : resolve(stdout.trim()))));
}

// Most players (Chrome among them) have no shuffle or repeat; playerctl still prints a default for them, so
// each player is asked once whether it really has them
const abilities = new Map();
async function playerAbilities(player) {
  if (!abilities.has(player)) {
    const has = (cmd) => playerctl([cmd], player).then(() => true, () => false);
    abilities.set(player, Promise.all([has('shuffle'), has('loop')]).then(([shuffle, loop]) => ({ shuffle, loop })));
  }
  return abilities.get(player);
}

// Chrome hands its artwork over as a temporary file: send it inline, as long as it is small
function art(url) {
  if (!url) return null;
  if (/^https?:\/\//.test(url)) return url;
  if (!url.startsWith('file://')) return null;
  try {
    const file = fileURLToPath(url);
    const data = fs.readFileSync(file);
    if (data.length > 600 * 1024) return null;
    const type = data[0] === 0x89 ? 'image/png' : 'image/jpeg';
    return `data:${type};base64,${data.toString('base64')}`;
  } catch {
    return null;
  }
}

function parse(line) {
  const [player, instance, status, title, artist, album, artUrl, length, position, shuffle, loop] = line.split(SEP);
  if (!status || status === 'Stopped' || !title) return { playing: false, track: null };
  return {
    playing: status === 'Playing',
    track: {
      player: player.replace(/\.instance\d+$/, ''),
      instance,
      shuffle: shuffle === 'true',
      loop: loop || 'None',
      title,
      artist: artist || null,
      album: album || null,
      art: art(artUrl),
      length: Number(length) / 1000 || null,
      position: Number(position) / 1000 || 0,
      at: Date.now(),
    },
  };
}

// playerctl follows the player used last; when that one stops, another may still be playing or paused
async function otherPlayer() {
  try {
    const all = (await playerctl(['-a', 'metadata', '--format', FORMAT])).split('\n').map(parse).filter((v) => v.track);
    return all.find((v) => v.playing) ?? all[0] ?? null;
  } catch {
    return null;
  }
}

export default {
  match: (topic) => topic === 'media',
  open(topic, out) {
    let proc = null;
    let restart = null;
    let lastArt = null;
    let closed = false;
    let current = null;
    out.set({ playing: false, track: null });

    const emit = async (line) => {
      let value = parse(line);
      if (!value.track) value = (await otherPlayer()) ?? value;
      if (value.track?.art === null && lastArt?.title === value.track.title) value.track.art = lastArt.art;
      if (value.track?.art) lastArt = { title: value.track.title, art: value.track.art };
      if (value.track) {
        const can = await playerAbilities(value.track.instance);
        value.track.shuffle = can.shuffle ? value.track.shuffle : null;
        value.track.loop = can.loop ? value.track.loop : null;
      }
      current = value.track;
      out.set(value);
    };
    const refresh = () => playerctl(['metadata', '--format', FORMAT], current?.instance).then(emit, () => {});

    const follow = () => {
      proc = spawn('playerctl', ['metadata', '--follow', '--format', FORMAT], { stdio: ['ignore', 'pipe', 'ignore'] });
      let buf = '';
      proc.stdout.on('data', (chunk) => {
        buf += chunk;
        let i;
        while ((i = buf.indexOf('\n')) >= 0) {
          emit(buf.slice(0, i));
          buf = buf.slice(i + 1);
        }
      });
      proc.on('exit', () => !closed && (restart = setTimeout(follow, 3000)));
    };
    follow();
    refresh();

    // The follow stream is quiet while a track plays; this keeps the position honest after seeking
    const tick = setInterval(refresh, 15_000);

    // Each action goes to the player on screen, not whichever one playerctl would pick
    const args = (msg) => {
      if (COMMANDS[msg.action]) return [COMMANDS[msg.action]];
      if (!current) throw new Error('Nothing is playing');
      if (msg.action === 'seek') {
        const ms = Number(msg.position);
        if (!current.length || !Number.isFinite(ms)) throw new Error('This track cannot be sought');
        return ['position', (Math.max(0, Math.min(current.length, ms)) / 1000).toFixed(1)];
      }
      if (msg.action === 'shuffle' && current.shuffle !== null) return ['shuffle', current.shuffle ? 'off' : 'on'];
      if (msg.action === 'loop' && current.loop !== null) return ['loop', LOOPS[(LOOPS.indexOf(current.loop) + 1) % LOOPS.length]];
      throw new Error(`Unknown action ${msg.action}`);
    };

    return {
      async action(msg) {
        await playerctl(args(msg), current?.instance);
        await refresh();
      },
      close() {
        closed = true;
        proc?.kill();
        clearTimeout(restart);
        clearInterval(tick);
      },
    };
  },
};
