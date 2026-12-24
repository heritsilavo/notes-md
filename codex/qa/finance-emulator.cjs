// Contrôles UI Android pour le paquet Finance de recette uniquement.
const {spawnSync} = require('node:child_process');

const PACKAGE = 'com.notemd.dev.financerecette';
const WINDOW = '/sdcard/notemd-finance-qa.xml';
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));

function adb(...args) {
  const result = spawnSync('adb', args, {encoding: 'utf8', timeout: 60000, maxBuffer: 8 * 1024 * 1024});
  if (result.error || result.status !== 0) {
    throw new Error(`adb ${args[0]} a échoué ${result.error?.message ?? result.stderr}`);
  }
  return result.stdout.trim();
}

function decode(value) {
  return value.replace(/&(#x[\da-f]+|#\d+|amp|quot|apos|lt|gt);/gi, (_, entity) => {
    const named = {amp: '&', quot: '"', apos: "'", lt: '<', gt: '>'};
    if (entity[0] === '#') {
      return String.fromCodePoint(entity[1].toLowerCase() === 'x'
        ? parseInt(entity.slice(2), 16) : Number(entity.slice(1)));
    }
    return named[entity.toLowerCase()];
  });
}

function guard() {
  if (adb('shell', 'am', 'get-current-user') !== '0') {
    throw new Error('Le profil Android actif doit être 0.');
  }
  const activities = adb('shell', 'dumpsys', 'activity', 'activities');
  if (!activities.split('\n').some(line => /topResumedActivity|mResumedActivity/.test(line) && line.includes(PACKAGE + '/'))) {
    throw new Error('Le paquet isolé de recette doit être au premier plan.');
  }
}

function windowNodes() {
  adb('shell', 'uiautomator', 'dump', '--compressed', WINDOW);
  const xml = adb('exec-out', 'cat', WINDOW);
  return [...xml.matchAll(/<node\b([^>]+)>/g)].map(match => {
    const attrs = Object.fromEntries([...match[1].matchAll(/([\w-]+)="([^"]*)"/g)]
      .map(([, key, value]) => [key, decode(value)]));
    const bounds = (attrs.bounds ?? '').match(/\[(\d+),(\d+)\]\[(\d+),(\d+)\]/);
    if (!bounds) {return null;}
    const [, l, t, r, b] = bounds.map(Number);
    if (r <= l || b <= t) {return null;}
    return {...attrs, x: Math.round((l + r) / 2), y: Math.round((t + b) / 2), top: t, bottom: b};
  }).filter(Boolean);
}

function matchLabel(nodes, label, first = false) {
  const find = predicate => first ? nodes.find(predicate) : nodes.findLast(predicate);
  return find(node => node['content-desc'] === label) ?? find(node => node.text === label);
}

function swipe(down) {
  const size = adb('shell', 'wm', 'size').match(/(\d+)x(\d+)\s*$/);
  if (!size) {throw new Error('Dimensions Android inconnues.');}
  const x = Math.round(Number(size[1]) * 0.5);
  const high = Math.round(Number(size[2]) * 0.29);
  const low = Math.round(Number(size[2]) * 0.76);
  adb('shell', 'input', 'swipe', String(x), String(down ? low : high), String(x), String(down ? high : low), '520');
}

async function locate(label, field = false, assertion = false, first = false) {
  for (let attempt = 0; attempt < 19; attempt++) {
    const nodes = windowNodes();
    const searchable = assertion ? nodes.filter(node => node.class !== 'android.widget.EditText') : nodes;
    const labelNode = matchLabel(searchable, label, first);
    if (labelNode) {
      if (!field || labelNode.class === 'android.widget.EditText') {return labelNode;}
      const candidates = nodes.filter(node => node.class === 'android.widget.EditText'
        && node.y >= labelNode.y - 40 && node.y <= labelNode.y + 190);
      candidates.sort((a, b) => Math.abs(a.y - labelNode.y) - Math.abs(b.y - labelNode.y));
      if (candidates[0]) {return candidates[0];}
    }
    if (nodes.some(node => node['content-desc'] === 'Close modal')) {
      throw new Error(`Contrôle absent de la fenêtre ouverte ${label}`);
    }
    if (attempt < 18) {swipe(attempt >= 3 && attempt < 12); await wait(450);}
  }
  throw new Error(`Contrôle introuvable ${label}`);
}

async function main() {
  const [action, label, value] = process.argv.slice(2);
  guard();
  if (action === 'list') {
    for (const node of windowNodes()) {
      if (node.text || node['content-desc']) {
        process.stdout.write(`${node.text || ''} | ${node['content-desc'] || ''} | ${node.x},${node.y}\n`);
      }
    }
  } else if (action === 'tabs') {
    for (const node of windowNodes().filter(item => item['content-desc'] && item.selected === 'true')) {
      process.stdout.write(`${node['content-desc']} · sélectionné\n`);
    }
  } else if (action === 'tab') {
    const node = matchLabel(windowNodes(), label);
    if (!node || node.selected !== 'true') {throw new Error(`Onglet non sélectionné ${label}`);}
    process.stdout.write(`OK onglet ${label}\n`);
  } else if (action === 'absent') {
    if (matchLabel(windowNodes(), label)) {throw new Error(`Contrôle encore visible ${label}`);}
    process.stdout.write(`OK masqué ${label}\n`);
  } else if (action === 'field') {
    const node = await locate(label, true);
    if (node.text !== value) {throw new Error(`Brouillon inattendu dans ${label}`);}
    process.stdout.write(`OK brouillon ${label}\n`);
  } else if (['tap', 'first', 'assert', 'focus', 'fill', 'firstfill'].includes(action)) {
    const filling = action === 'fill' || action === 'firstfill';
    const node = await locate(label, filling || action === 'focus', action === 'assert', action === 'first' || action === 'firstfill');
    if (action === 'assert') {process.stdout.write(`OK ${label}\n`); return;}
    adb('shell', 'input', 'tap', String(node.x), String(node.y));
    await wait(650);
    if (filling) {
      if (!/^[a-zA-Z0-9 _.\-]*$/.test(value ?? '')) {throw new Error('Valeur de test ASCII simple requise.');}
      adb('shell', 'input', 'keycombination', '113', '29');
      adb('shell', 'input', 'keyevent', '67');
      if (value) {adb('shell', 'input', 'text', value.replace(/ /g, '%s'));}
      await wait(700);
      const ime = adb('shell', 'dumpsys', 'input_method');
      if (/mInputShown=true|mIsInputViewShown=true|mImeWindowVis=0x[37]/.test(ime)) {
        adb('shell', 'input', 'keyevent', '4');
        await wait(650);
      }
    }
  } else if (action === 'back') {
    adb('shell', 'input', 'keyevent', '4');
  } else if (action === 'near') {
    const anchor = await locate(label, false, true);
    const target = windowNodes().filter(node => (node.text === value || node['content-desc'] === value)
      && node.y > anchor.y && node.y < anchor.y + 350).sort((a, b) => a.y - b.y)[0];
    if (!target) {throw new Error(`Bouton absent près de ${label}`);}
    adb('shell', 'input', 'tap', String(target.x), String(target.y));
    await wait(650);
  } else if (action === 'scroll') {
    swipe(label !== 'up');
  } else if (action === 'top' || action === 'bottom') {
    for (let i = 0; i < 5; i++) {swipe(action === 'bottom'); await wait(200);}
  } else {
    throw new Error('Actions disponibles list, tabs, tab, absent, field, focus, tap, first, assert, fill, firstfill, near, back, scroll, top, bottom.');
  }
}

main().catch(error => {process.stderr.write(error.message + '\n'); process.exitCode = 1;});
