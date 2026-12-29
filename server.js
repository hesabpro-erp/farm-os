import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { one, all, run, isSeeded, getSetting, setSetting } from './src/db.js';
import { seedDatabase } from './src/seed.js';
import { hashPassword, verifyPassword, signSession, readSession } from './src/auth.js';
import * as q from './src/queries.js';
import { ctxFor, resolveLang, LANG_COOKIE } from './src/i18n.js';
import { landingPage } from './src/views/landing.js';
import { loginPage } from './src/views/login.js';
import * as admin from './src/views/admin.js';
import { fieldApp, ownerApp, accountPage } from './src/views/mobile.js';
import { noticePage, confirmPage, doc, esc } from './src/views/layout.js';
import { todayIso, dayMonth } from './src/format.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.join(__dirname, 'public');
const PORT = Number(process.env.PORT || 3000);

if (!isSeeded()) {
  seedDatabase();
  console.log('seeded demo database');
}

const MIME = {
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.ico': 'image/x-icon',
};

function parseCookies(header = '') {
  const out = {};
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx > -1) out[part.slice(0, idx).trim()] = decodeURIComponent(part.slice(idx + 1).trim());
  }
  return out;
}

function currentUser(req) {
  const session = readSession(parseCookies(req.headers.cookie || '').fm_session);
  if (!session) return null;
  return one('SELECT * FROM users WHERE id = ?', session.uid) || null;
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (c) => {
      raw += c;
      if (raw.length > 1e6) req.destroy();
    });
    req.on('end', () => resolve(new URLSearchParams(raw)));
    req.on('error', reject);
  });
}

const redirect = (res, location, headers = {}) => {
  res.writeHead(302, { Location: location, ...headers });
  res.end();
};

const sendHtml = (res, html, status = 200) => {
  res.writeHead(status, { 'Content-Type': 'text/html; charset=utf-8' });
  res.end(html);
};

// Nothing from the exception reaches the page. It is logged here, and the
// operator gets a titled page with one sentence: what is still linked, what
// value is taken, or that something unexpected happened.
function failure(res, t, lang, user, err) {
  console.error(err);
  const msg = String((err && err.message) || '');
  const linked = /FOREIGN KEY/i.test(msg);
  const duplicate = /UNIQUE/i.test(msg);
  const notAllowed = /CHECK/i.test(msg);
  const lead = linked ? t('del.failed_lead') : duplicate ? t('del.dup_lead') : notAllowed ? t('del.check_lead') : t('del.generic_lead');
  const status = linked || duplicate || notAllowed ? 409 : 500;
  const heading = t('del.failed_title');
  const body = user
    ? noticePage({ t, lang, user, title: heading, heading, message: lead, backHref: '/app' })
    : doc({ lang, t, title: `${heading} · ${t('brand.name')}`, body: `<main class="section"><h1>${esc(heading)}</h1><p>${esc(lead)}</p><p><a class="btn" href="/">${esc(t('nf.home'))}</a></p></main>` });
  sendHtml(res, body, status);
}

function notFoundPage({ t, lang, user, backHref = '/app', backLabel, heading = t('del.notfound_title'), message = t('del.notfound_lead') }) {
  return user
    ? noticePage({ t, lang, user, title: heading, heading, message, backHref, backLabel })
    : doc({ lang, t, title: `${heading} · ${t('brand.name')}`, body: `<main class="section"><h1>${esc(heading)}</h1><p>${esc(message)}</p><p><a class="btn" href="/">${esc(t('nf.home'))}</a></p></main>` });
}

function blockedPage({ t, lang, user, message, backHref, backLabel }) {
  return noticePage({ t, lang, user, title: t('del.blocked_title'), heading: t('del.blocked_title'), message, backHref, backLabel });
}

function serveStatic(req, res, pathname) {
  const file = path.join(PUBLIC_DIR, pathname.replace(/^\/+/, ''));
  if (!file.startsWith(PUBLIC_DIR) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) return false;
  const body = fs.readFileSync(file);
  res.writeHead(200, {
    'Content-Type': MIME[path.extname(file)] || 'application/octet-stream',
    'Cache-Control': path.extname(file) === '.woff2' ? 'public, max-age=31536000, immutable' : 'public, max-age=60',
    'Content-Length': body.length,
  });
  res.end(body);
  return true;
}

function homeFor(user) {
  if (!user) return '/login';
  if (user.role === 'agent') return '/m/agent';
  if (user.role === 'client') return '/m/client';
  return '/app';
}

function setSession(user) {
  const token = signSession({ uid: user.id, exp: Date.now() + 1000 * 60 * 60 * 24 * 7 });
  return `fm_session=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${60 * 60 * 24 * 7}`;
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const pathname = decodeURIComponent(url.pathname);
  const cookies = parseCookies(req.headers.cookie || '');
  const lang = resolveLang(cookies[LANG_COOKIE], url.searchParams.get('lang'));
  const { t } = ctxFor(lang);
  // ?lang=xx persists: it writes the language cookie so navigation and reload keep it.
  const langParam = url.searchParams.get('lang');
  const langCookie = (langParam === 'ar' || langParam === 'en')
    ? `${LANG_COOKIE}=${langParam}; Path=/; SameSite=Lax; Max-Age=${60 * 60 * 24 * 365}`
    : '';
  if (langCookie && cookies[LANG_COOKIE] !== langParam) res.setHeader('Set-Cookie', langCookie);
  const msgKey = url.searchParams.get('msg') || '';
  const errKey = url.searchParams.get('err') || '';
  const flash = msgKey ? t(msgKey) : '';
  const error = errKey ? t(errKey) : '';

  if (pathname === '/api/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({
      ok: true,
      plots: one('SELECT count(*) AS n FROM plots').n,
      tasks: one("SELECT count(*) AS n FROM tasks WHERE status <> 'منجز'").n,
      users: one('SELECT count(*) AS n FROM users').n,
    }));
    return;
  }

  if (serveStatic(req, res, pathname)) return;

  const user = currentUser(req);

  try {
    // ---- language switch: sets the cookie, then returns to the same page ----
    if (pathname.startsWith('/lang/') && req.method === 'GET') {
      const code = pathname.split('/').pop();
      const next = url.searchParams.get('next') || '/';
      const safeNext = next.startsWith('/') ? next : '/';
      if (code === 'ar' || code === 'en') {
        redirect(res, safeNext, { 'Set-Cookie': `${LANG_COOKIE}=${code}; Path=/; SameSite=Lax; Max-Age=${60 * 60 * 24 * 365}` });
        return;
      }
      redirect(res, safeNext);
      return;
    }

    if (pathname === '/' && req.method === 'GET') {
      const strip = [];
      const pl = q.plots().slice(0, 2);
      const hd = q.herds().filter((h) => h.kind !== 'دواجن').slice(0, 2);
      if (pl[0]) strip.push({ title: pl[0].crop, sub: `${t('fields.harvest_on')} ${dayMonth(lang, pl[0].harvest_day)}`, meta: `${pl[0].area} ${t('land.kpi_area')}`, photo: pl[0].photo, href: '/app/fields' });
      if (pl[1]) strip.push({ title: pl[1].crop, sub: t('irrigation.title'), meta: `${pl[1].area} ${t('land.kpi_area')}`, photo: pl[1].photo, href: '/app/irrigation' });
      if (hd[0]) strip.push({ title: hd[0].kind, sub: `${t('livestock.vaccine')} ${dayMonth(lang, hd[0].vaccine_due)}`, meta: `${hd[0].head} ${t('livestock.head')}`, photo: hd[0].photo, href: '/app/livestock' });
      if (hd[1]) strip.push({ title: hd[1].kind, sub: `${hd[1].head} ${t('livestock.head')}`, meta: hd[1].health, photo: hd[1].photo, href: '/app/livestock' });
      const payload = q.landingPayload();
      sendHtml(res, landingPage({
        t, lang, kpis: payload.kpis, series: payload.series, strip,
        crops: q.crops().slice(0, 4), inputs: payload.inputs, settings: q.brandSettings(),
      }));
      return;
    }

    if (pathname === '/login' && req.method === 'GET') {
      if (user) return redirect(res, homeFor(user));
      sendHtml(res, loginPage({ t, lang, kpis: q.kpis(), next: url.searchParams.get('next') || '' }));
      return;
    }
    if (pathname === '/login' && req.method === 'POST') {
      const b = await readBody(req);
      const email = String(b.get('email') || '').trim().toLowerCase();
      const found = one('SELECT * FROM users WHERE lower(email) = ?', email);
      if (!found || !verifyPassword(String(b.get('password') || ''), found.password_hash)) {
        sendHtml(res, loginPage({ t, lang, error: t('login.err'), kpis: q.kpis(), email }), 401);
        return;
      }
      redirect(res, b.get('next') || homeFor(found), { 'Set-Cookie': langCookie ? [setSession(found), langCookie] : setSession(found) });
      return;
    }
    if (pathname.startsWith('/login/demo/') && req.method === 'GET') {
      const target = one('SELECT * FROM users WHERE role = ?', pathname.split('/').pop());
      if (!target) return redirect(res, '/login');
      redirect(res, homeFor(target), { 'Set-Cookie': setSession(target) });
      return;
    }
    if (pathname === '/logout') {
      redirect(res, '/', { 'Set-Cookie': 'fm_session=; Path=/; HttpOnly; Max-Age=0' });
      return;
    }

    // ---- dashboard -------------------------------------------------------
    if (pathname.startsWith('/app')) {
      if (!user) return redirect(res, `/login?next=${encodeURIComponent(pathname)}`);
      if (user.role !== 'admin') return redirect(res, homeFor(user));
      const pagePath = pathname + (url.search || '');

    if (pathname === '/app') {
        const strip = [];
        const pl = q.plots();
        const hd = q.herds().filter((h) => h.kind !== 'دواجن');
          if (pl[0]) strip.push({ title: pl[0].name, sub: `${t('fields.harvest_on')} ${dayMonth(lang, pl[0].harvest_day)}`, meta: `${pl[0].area} ${t('land.kpi_area')}`, photo: pl[0].photo, href: '/app/fields' });
        if (pl[1]) strip.push({ title: pl[1].name, sub: t('irrigation.title'), meta: `${pl[1].area} ${t('land.kpi_area')}`, photo: pl[1].photo, href: '/app/irrigation' });
        if (hd[0]) strip.push({ title: hd[0].name, sub: `${t('livestock.vaccine')} ${dayMonth(lang, hd[0].vaccine_due)}`, meta: `${hd[0].head} ${t('livestock.head')}`, photo: hd[0].photo, href: '/app/livestock' });
        if (hd[1]) strip.push({ title: hd[1].name, sub: `${hd[1].head} ${t('livestock.head')}`, meta: hd[1].health, photo: hd[1].photo, href: '/app/livestock' });
        sendHtml(res, admin.dashboardPage({
          t, lang, user, kpis: q.kpis(), series: q.dailySeries(14), strip,
          tasks: q.tasks({}).filter((x) => x.status !== 'منجز').slice(0, 6), flash, path: pagePath,
        }));
        return;
      }

      // fields ------------------------------------------------------------
      if (pathname === '/app/fields' && req.method === 'GET') {
        const filters = { q: url.searchParams.get('q') || '', crop: url.searchParams.get('crop') || '', status: url.searchParams.get('status') || '', page: url.searchParams.get('p') || '1', today: todayIso(0), in90: todayIso(90) };
        sendHtml(res, admin.fieldsPage({
          t, lang, user, rows: q.plots(filters, lang), stats: q.plotStats(), opts: q.filterOptions(), filters,
          flash, error, openForm: url.searchParams.get('new') === '1', path: pagePath,
        }));
        return;
      }
      if (pathname === '/app/fields' && req.method === 'POST') {
        const b = await readBody(req);
        const input = {
          name: String(b.get('name') || '').trim(),
          code: String(b.get('code') || '').trim(),
          crop: String(b.get('crop') || '').trim(),
          area: b.get('area'),
          soil: String(b.get('soil') || 'طينية'),
          irrigation: String(b.get('irrigation') || 'تنقيط'),
          planted_day: String(b.get('planted_day') || todayIso(0)),
          harvest_day: String(b.get('harvest_day') || todayIso(90)),
          status: String(b.get('status') || 'قائم'),
          note: String(b.get('note') || ''),
        };
        if (!input.name || !input.crop || !Number(input.area)) return redirect(res, '/app/fields?err=fields.err_name&new=1');
        if (input.code && one('SELECT id FROM plots WHERE code = ?', input.code)) return redirect(res, '/app/fields?err=fields.err_dup&new=1');
        q.createPlot(input);
        return redirect(res, '/app/fields?msg=fields.created');
      }
      const plotDelete = pathname.match(/^\/app\/fields\/(\d+)\/delete$/);
      if (plotDelete) {
        const id = Number(plotDelete[1]);
        const plot = one('SELECT * FROM plots WHERE id = ?', id);
        const back = { backHref: '/app/fields', backLabel: t('fields.title') };
        if (!plot) return sendHtml(res, notFoundPage({ t, lang, user, ...back }), 404);
        const dep = q.plotDependents(id);
        if (dep.total > 0) {
          const parts = [['crops', 'del.n_crops'], ['tasks', 'del.n_tasks'], ['irrigation', 'del.n_irrigation'], ['pests', 'del.n_pests'], ['harvest', 'del.n_harvest']]
            .filter(([k]) => dep[k] > 0).map(([k, key]) => (dep[k] === 1 ? t(`${key}_1`) : `${dep[k]} ${t(key)}`)).join(' · ');
          const message = t('del.plot_blocked').replace('{name}', plot.name).replace('{n}', String(dep.total)).replace('{parts}', parts);
          return sendHtml(res, blockedPage({ t, lang, user, message, ...back }), 409);
        }
        if (req.method === 'POST') {
          q.deletePlot(id);
          return redirect(res, '/app/fields?msg=fields.deleted');
        }
        return sendHtml(res, confirmPage({ t, lang, user, title: t('del.title'), heading: t('del.title'), message: `${t('fields.delete_q')} — ${plot.name}`, action: `/app/fields/${id}/delete`, ...back }));
      }

      // crop cycles -------------------------------------------------------
      if (pathname === '/app/crops' && req.method === 'GET') {
        sendHtml(res, admin.cropsPage({
          t, lang, user, rows: q.crops(),
          stats: { ...q.cropStats(), today: todayIso(0), in120: todayIso(120) },
          plots: q.plots(), flash, error, path: pagePath,
        }));
        return;
      }
      if (pathname === '/app/crops' && req.method === 'POST') {
        const b = await readBody(req);
        const input = {
          name: String(b.get('name') || '').trim(),
          plot_id: b.get('plot_id'),
          planted_day: String(b.get('planted_day') || todayIso(0)),
          expected_day: String(b.get('expected_day') || todayIso(120)),
          area: b.get('area'),
          expected_tons: b.get('expected_tons'),
          progress: b.get('progress'),
        };
        if (!input.name || !input.plot_id) return redirect(res, '/app/crops?err=crops.err');
        q.createCrop(input);
        return redirect(res, '/app/crops?msg=crops.created');
      }
      const cropDelete = pathname.match(/^\/app\/crops\/(\d+)\/delete$/);
      if (cropDelete) {
        const id = Number(cropDelete[1]);
        const crop = one('SELECT * FROM crops WHERE id = ?', id);
        const back = { backHref: '/app/crops', backLabel: t('crops.title') };
        if (!crop) return sendHtml(res, notFoundPage({ t, lang, user, ...back }), 404);
        if (req.method === 'POST') {
          q.deleteCrop(id);
          return redirect(res, '/app/crops?msg=crops.deleted');
        }
        return sendHtml(res, confirmPage({ t, lang, user, title: t('del.title'), heading: t('del.title'), message: `${t('crops.delete_q')} — ${crop.name}`, action: `/app/crops/${id}/delete`, ...back }));
      }

      // tasks -------------------------------------------------------------
      if (pathname === '/app/tasks' && req.method === 'GET') {
        const filters = { q: url.searchParams.get('q') || '', kind: url.searchParams.get('kind') || '', status: url.searchParams.get('status') || '', page: url.searchParams.get('p') || '1' };
        const opts = { kinds: q.filterOptions().kinds, statuses: ['مفتوح', 'قيد التنفيذ', 'منجز'] };
        sendHtml(res, admin.tasksPage({
          t, lang, user, rows: q.tasks(filters, lang), stats: { ...q.taskStats(), today: todayIso(0) }, opts, filters,
          plots: q.plots(), herds: q.herds(), staff: q.staffList(), flash, error, path: pagePath,
        }));
        return;
      }
      if (pathname === '/app/tasks' && req.method === 'POST') {
        const b = await readBody(req);
        const input = {
          title: String(b.get('title') || '').trim(),
          place: String(b.get('place') || ''),
          staff_id: b.get('staff_id'),
          kind: String(b.get('kind') || 'ري'),
          due_day: String(b.get('due_day') || todayIso(0)),
          priority: String(b.get('priority') || 'عادي'),
          status: String(b.get('status') || 'مفتوح'),
          note: String(b.get('note') || ''),
        };
        if (!input.title || !input.staff_id) return redirect(res, '/app/tasks?err=tasks.err');
        q.createTask(input);
        return redirect(res, '/app/tasks?msg=tasks.created');
      }
      const taskDelete = pathname.match(/^\/app\/tasks\/(\d+)\/delete$/);
      if (taskDelete) {
        const id = Number(taskDelete[1]);
        const task = one('SELECT * FROM tasks WHERE id = ?', id);
        const back = { backHref: '/app/tasks', backLabel: t('tasks.title') };
        if (!task) return sendHtml(res, notFoundPage({ t, lang, user, ...back }), 404);
        if (req.method === 'POST') {
          q.deleteTask(id);
          return redirect(res, '/app/tasks?msg=tasks.deleted');
        }
        return sendHtml(res, confirmPage({ t, lang, user, title: t('del.title'), heading: t('del.title'), message: `${t('tasks.delete_q')} — ${task.title}`, action: `/app/tasks/${id}/delete`, ...back }));
      }
      const inputDelete = pathname.match(/^\/app\/inputs\/(\d+)\/delete$/);
      if (inputDelete) {
        const id = Number(inputDelete[1]);
        const row = one('SELECT * FROM inputs WHERE id = ?', id);
        const back = { backHref: '/app/inputs', backLabel: t('inputs.title') };
        if (!row) return sendHtml(res, notFoundPage({ t, lang, user, ...back }), 404);
        if (req.method === 'POST') {
          q.deleteInput(id);
          return redirect(res, '/app/inputs?msg=inputs.deleted');
        }
        return sendHtml(res, confirmPage({ t, lang, user, title: t('del.title'), heading: t('del.title'), message: `${t('inputs.delete_q')} — ${row.name}`, action: `/app/inputs/${id}/delete`, ...back }));
      }
      const irrigationDelete = pathname.match(/^\/app\/irrigation\/(\d+)\/delete$/);
      if (irrigationDelete) {
        const id = Number(irrigationDelete[1]);
        const row = one('SELECT * FROM irrigation WHERE id = ?', id);
        const back = { backHref: '/app/irrigation', backLabel: t('irrigation.title') };
        if (!row) return sendHtml(res, notFoundPage({ t, lang, user, ...back }), 404);
        if (req.method === 'POST') {
          q.deleteIrrigation(id);
          return redirect(res, '/app/irrigation?msg=irrigation.deleted');
        }
        return sendHtml(res, confirmPage({ t, lang, user, title: t('del.title'), heading: t('del.title'), message: `${t('irrigation.delete_q')} — ${row.ref}`, action: `/app/irrigation/${id}/delete`, ...back }));
      }
      const pestDelete = pathname.match(/^\/app\/pests\/(\d+)\/delete$/);
      if (pestDelete) {
        const id = Number(pestDelete[1]);
        const row = one('SELECT * FROM pests WHERE id = ?', id);
        const back = { backHref: '/app/pests', backLabel: t('pests.title') };
        if (!row) return sendHtml(res, notFoundPage({ t, lang, user, ...back }), 404);
        if (req.method === 'POST') {
          q.deletePest(id);
          return redirect(res, '/app/pests?msg=pests.deleted');
        }
        return sendHtml(res, confirmPage({ t, lang, user, title: t('del.title'), heading: t('del.title'), message: `${t('pests.delete_q')} — ${row.ref}`, action: `/app/pests/${id}/delete`, ...back }));
      }
      const herdDelete = pathname.match(/^\/app\/livestock\/(\d+)\/delete$/);
      if (herdDelete) {
        const id = Number(herdDelete[1]);
        const row = one('SELECT * FROM herds WHERE id = ?', id);
        const back = { backHref: '/app/livestock', backLabel: t('livestock.title') };
        if (!row) return sendHtml(res, notFoundPage({ t, lang, user, ...back }), 404);
        const linked = q.herdDependents(id);
        if (linked > 0) {
          const message = t('del.herd_blocked').replace('{name}', row.name).replace('{n}', String(linked));
          return sendHtml(res, blockedPage({ t, lang, user, message, ...back }), 409);
        }
        if (req.method === 'POST') {
          q.deleteHerd(id);
          return redirect(res, '/app/livestock?msg=livestock.deleted');
        }
        return sendHtml(res, confirmPage({ t, lang, user, title: t('del.title'), heading: t('del.title'), message: `${t('livestock.delete_q')} — ${row.name}`, action: `/app/livestock/${id}/delete`, ...back }));
      }
      const harvestDelete = pathname.match(/^\/app\/harvest\/(\d+)\/delete$/);
      if (harvestDelete) {
        const id = Number(harvestDelete[1]);
        const row = one('SELECT * FROM harvest WHERE id = ?', id);
        const back = { backHref: '/app/harvest', backLabel: t('harvest.title') };
        if (!row) return sendHtml(res, notFoundPage({ t, lang, user, ...back }), 404);
        if (req.method === 'POST') {
          q.deleteHarvest(id);
          return redirect(res, '/app/harvest?msg=harvest.deleted');
        }
        return sendHtml(res, confirmPage({ t, lang, user, title: t('del.title'), heading: t('del.title'), message: `${t('harvest.delete_q')} — ${row.ref}`, action: `/app/harvest/${id}/delete`, ...back }));
      }
      const financeDelete = pathname.match(/^\/app\/finance\/(\d+)\/delete$/);
      if (financeDelete) {
        const id = Number(financeDelete[1]);
        const row = one('SELECT * FROM finance WHERE id = ?', id);
        const back = { backHref: '/app/finance', backLabel: t('finance.title') };
        if (!row) return sendHtml(res, notFoundPage({ t, lang, user, ...back }), 404);
        if (req.method === 'POST') {
          q.deleteFinance(id);
          return redirect(res, '/app/finance?msg=finance.deleted');
        }
        return sendHtml(res, confirmPage({ t, lang, user, title: t('del.title'), heading: t('del.title'), message: `${t('finance.delete_q')} — ${row.ref}`, action: `/app/finance/${id}/delete`, ...back }));
      }

      if (pathname === '/app/inputs') {
        const filters = { kind: url.searchParams.get('kind') || '', page: url.searchParams.get('p') || '1' };
        const opts = { kinds: all('SELECT DISTINCT kind AS v FROM inputs ORDER BY v').map((r) => r.v) };
        sendHtml(res, admin.inputsPage({ t, lang, user, rows: q.inputs(filters), stats: q.inputStats(), opts, filters, path: pagePath }));
        return;
      }
      if (pathname === '/app/irrigation') {
        sendHtml(res, admin.irrigationPage({ t, lang, user, rows: q.irrigation(), stats: q.irrigationStats(), path: pagePath }));
        return;
      }
      if (pathname === '/app/pests') {
        const filters = { severity: url.searchParams.get('severity') || '', page: url.searchParams.get('p') || '1' };
        sendHtml(res, admin.pestsPage({
          t, lang, user, rows: q.pests(filters), stats: q.pestStats(),
          opts: { severities: ['منخفض', 'متوسط', 'مرتفع'] }, filters, path: pagePath,
        }));
        return;
      }
      if (pathname === '/app/livestock') {
        sendHtml(res, admin.livestockPage({ t, lang, user, rows: q.herds(), stats: q.herdStats(), path: pagePath }));
        return;
      }
      if (pathname === '/app/harvest') {
        const filters = { crop: url.searchParams.get('crop') || '', page: url.searchParams.get('p') || '1' };
        const opts = { crops: all('SELECT DISTINCT crop AS v FROM harvest ORDER BY v').map((r) => r.v) };
        sendHtml(res, admin.harvestPage({ t, lang, user, rows: q.harvest(filters), stats: q.harvestStats(), opts, filters, path: pagePath }));
        return;
      }
      if (pathname === '/app/finance') {
        sendHtml(res, admin.financePage({ t, lang, user, data: q.finance(), filters: { page: url.searchParams.get('p') || '1' }, path: pagePath }));
        return;
      }
      if (pathname === '/app/reports') {
        sendHtml(res, admin.reportsPage({ t, lang, user, data: q.reportData(), path: pagePath }));
        return;
      }

      // administration ----------------------------------------------------
      if (pathname === '/app/admin' && req.method === 'GET') {
        sendHtml(res, admin.adminPage({
          t, lang, user, accounts: q.userList(), staff: q.staffList(),
          settings: q.brandSettings(), flash, error, path: pagePath,
        }));
        return;
      }
      if (pathname === '/app/admin' && req.method === 'POST') {
        const b = await readBody(req);
        for (const key of ['brand_name', 'address', 'support_phone', 'farm_area']) if (b.has(key)) setSetting(key, String(b.get(key) || ''));
        return redirect(res, '/app/admin?msg=admin.saved');
      }
      if (pathname === '/app/admin/users' && req.method === 'POST') {
        const b = await readBody(req);
        const name = String(b.get('name') || '').trim();
        const email = String(b.get('email') || '').trim().toLowerCase();
        const password = String(b.get('password') || '');
        const role = ['admin', 'agent', 'client'].includes(String(b.get('role'))) ? String(b.get('role')) : 'admin';
        if (!name || !email || !password) return redirect(res, '/app/admin?err=admin.err_fields');
        if (password.length < 8) return redirect(res, '/app/admin?err=admin.err_password');
        if (q.userByEmail(email)) return redirect(res, '/app/admin?err=admin.err_email');
        q.createUser({
          name, email, role,
          password_hash: hashPassword(password),
          job_title: String(b.get('job_title') || '').trim() || (role === 'admin' ? 'مدير المزرعة' : role === 'agent' ? 'مشرف ميداني' : 'مالك المزرعة'),
        });
        return redirect(res, '/app/admin?msg=admin.added');
      }
      const userDelete = pathname.match(/^\/app\/admin\/users\/(\d+)\/delete$/);
      if (userDelete) {
        const id = Number(userDelete[1]);
        const target = one('SELECT * FROM users WHERE id = ?', id);
        const back = { backHref: '/app/admin', backLabel: t('admin.title') };
        if (!target) return sendHtml(res, notFoundPage({ t, lang, user, ...back }), 404);
        if (id === user.id) return sendHtml(res, blockedPage({ t, lang, user, message: t('admin.err_self'), ...back }), 409);
        if (target.role === 'admin' && q.countAdmins() <= 1) return sendHtml(res, blockedPage({ t, lang, user, message: t('admin.err_last_admin'), ...back }), 409);
        if (req.method === 'POST') {
          q.deleteUser(id);
          return redirect(res, '/app/admin?msg=admin.deleted');
        }
        return sendHtml(res, confirmPage({ t, lang, user, title: t('del.title'), heading: t('del.title'), message: `${t('admin.delete_q')} — ${target.email}`, action: `/app/admin/users/${id}/delete`, ...back }));
      }

      sendHtml(res, user ? notFoundPage({ t, lang, user, heading: t('nf.title'), message: t('nf.lead'), backHref: '/app', backLabel: t('del.back') }) : doc({ lang, t, title: `${t('nf.title')} · ${t('brand.name')}`, body: `<main class="section"><h1>${esc(t('nf.title'))}</h1><p>${esc(t('nf.lead'))}</p><p><a class="btn" href="/app">${esc(t('del.back'))}</a></p></main>` }), 404);
      return;
    }

    // ---- field supervisor app -------------------------------------------
    if (pathname.startsWith('/m/agent')) {
      if (!user) return redirect(res, '/login?next=/m/agent');
      if (user.role !== 'agent') return redirect(res, homeFor(user));
      if (pathname === '/m/agent/log' && req.method === 'POST') {
        const b = await readBody(req);
        const n = one('SELECT coalesce(max(id),0) AS m FROM tasks').m;
        run('INSERT INTO tasks (ref, title, plot_id, herd_id, staff_id, kind, due_day, priority, status, note) VALUES (?,?,?,?,?,?,?,?,?,?)',
          `TK-${4100 + n + 1}`, String(b.get('note') || '').slice(0, 80) || t('m.log_activity'), 1, null, user.staff_id || 1,
          String(b.get('kind') || 'ري'), todayIso(0), 'عادي', 'قيد التنفيذ', '');
        return redirect(res, '/m/agent?msg=m.logged');
      }
      if (pathname === '/m/agent/account') {
        const staff = one('SELECT * FROM staff WHERE id = ?', user.staff_id || 1) || {};
        sendHtml(res, accountPage({ t, lang, user, role: 'agent', extra: { area: staff.area, phone: staff.phone }, flash, path: pagePath(pathname, url) }));
        return;
      }
      sendHtml(res, fieldApp({ t, lang, ...q.fieldPayload(user.staff_id || 1), flash, path: pagePath(pathname, url) }));
      return;
    }

    // ---- owner app -------------------------------------------------------
    if (pathname.startsWith('/m/client')) {
      if (!user) return redirect(res, '/login?next=/m/client');
      if (user.role !== 'client') return redirect(res, homeFor(user));
      if (pathname === '/m/client/report' && req.method === 'POST') {
        return redirect(res, '/m/client?msg=m.requested');
      }
      if (pathname === '/m/client/account') {
        sendHtml(res, accountPage({ t, lang, user, role: 'client', extra: { phone: user.phone }, flash, path: pagePath(pathname, url) }));
        return;
      }
      sendHtml(res, ownerApp({ t, lang, ...q.ownerPayload(), flash, path: pagePath(pathname, url) }));
      return;
    }

    sendHtml(res, `<p>404</p>`, 404);
  } catch (e) {
    failure(res, t, lang, user, e);
  }
});

function pagePath(pathname, url) {
  return pathname + (url.search || '');
}

server.listen(PORT, () => console.log(`Farm OS on http://localhost:${PORT}`));
