import { all, one, run, db, getSetting } from './db.js';
import { todayIso } from './format.js';
import { search } from './search.js';

export function kpis() {
  const area = one('SELECT coalesce(sum(area),0) AS s FROM plots').s;
  const head = one("SELECT coalesce(sum(head),0) AS s FROM herds WHERE kind <> 'دواجن'").s;
  const month = todayIso(0).slice(0, 7);
  const tons = one('SELECT coalesce(sum(tons),0) AS s FROM harvest WHERE substr(day,1,7) = ?', month).s;
  const openTasks = one("SELECT count(*) AS n FROM tasks WHERE status <> 'منجز'").n;
  const plots = one('SELECT count(*) AS n FROM plots').n;
  const herds = one("SELECT count(*) AS n FROM herds WHERE kind <> 'دواجن'").n;
  return { area, head, tons: Math.round(tons * 10) / 10, openTasks, plots, herds };
}

export function dailySeries(days = 14) {
  const out = [];
  for (let i = days - 1; i >= 0; i--) {
    const day = todayIso(-i);
    const tons = one('SELECT coalesce(sum(tons),0) AS s FROM harvest WHERE day = ?', day).s;
    const rev = one("SELECT coalesce(sum(amount),0) AS s FROM finance WHERE day = ? AND kind='إيراد'", day).s;
    out.push({ day, value: Math.round(rev), tons: Math.round(tons * 10) / 10, alt: i % 2 === 0 });
  }
  return out;
}

export function plotStats() {
  const by = Object.fromEntries(all('SELECT status, count(*) AS n FROM plots GROUP BY status').map((r) => [r.status, r.n]));
  return {
    total: one('SELECT count(*) AS n FROM plots').n,
    area: one('SELECT coalesce(sum(area),0) AS s FROM plots').s,
    active: by['قائم'] || 0,
    soon: by['حصاد قريب'] || 0,
    prep: by['تحضير'] || by['تحت التحضير'] || 0,
  };
}

export function plots(filters = {}, lang = 'ar') {
  const where = [];
  const params = [];
  if (filters.crop) { where.push('crop = ?'); params.push(filters.crop); }
  if (filters.status) { where.push('status = ?'); params.push(filters.status); }
  const rows = all(`SELECT p.*, (SELECT count(*) FROM tasks t WHERE t.plot_id = p.id AND t.status <> 'منجز') AS open_tasks
    FROM plots p ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY p.area DESC`, ...params);
  return search(rows, filters.q, lang, (p) => [p.code, p.name, p.crop, p.status, p.soil, p.irrigation, p.area, p.open_tasks]);
}

export function filterOptions() {
  return {
    crops: all('SELECT DISTINCT crop AS v FROM plots ORDER BY v').map((r) => r.v),
    statuses: all('SELECT DISTINCT status AS v FROM plots ORDER BY v').map((r) => r.v),
    kinds: all('SELECT DISTINCT kind AS v FROM tasks ORDER BY v').map((r) => r.v),
  };
}

export function crops() {
  return all(`SELECT c.*, p.name AS plot_name, p.code AS plot_code FROM crops c JOIN plots p ON p.id = c.plot_id ORDER BY c.progress DESC`);
}

export function cropStats() {
  return {
    total: one('SELECT count(*) AS n FROM crops').n,
    running: one("SELECT count(*) AS n FROM crops WHERE status='جاري'").n,
    soon: one("SELECT count(*) AS n FROM crops WHERE status='حصاد قريب'").n,
    expected: one('SELECT coalesce(sum(expected_tons),0) AS s FROM crops').s,
  };
}

export function tasks(filters = {}, lang = 'ar') {
  const where = [];
  const params = [];
  if (filters.status) { where.push('t.status = ?'); params.push(filters.status); }
  if (filters.kind) { where.push('t.kind = ?'); params.push(filters.kind); }
  const rows = all(`SELECT t.*, p.name AS plot_name, h.name AS herd_name, s.name AS staff_name, s.photo AS staff_photo
    FROM tasks t LEFT JOIN plots p ON p.id = t.plot_id LEFT JOIN herds h ON h.id = t.herd_id JOIN staff s ON s.id = t.staff_id
    ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY t.status = 'منجز', t.due_day ASC`, ...params);
  return search(rows, filters.q, lang, (x) => [x.ref, x.title, x.plot_name, x.herd_name, x.staff_name, x.kind, x.priority, x.status, x.due_day]);
}

export function taskStats() {
  const by = Object.fromEntries(all('SELECT status, count(*) AS n FROM tasks GROUP BY status').map((r) => [r.status, r.n]));
  return {
    total: one('SELECT count(*) AS n FROM tasks').n,
    open: by['مفتوح'] || 0,
    doing: by['قيد التنفيذ'] || 0,
    done: by['منجز'] || 0,
    urgent: one("SELECT count(*) AS n FROM tasks WHERE priority='عاجل' AND status <> 'منجز'").n,
  };
}

export function inputs(filters = {}) {
  const where = [];
  const params = [];
  if (filters.kind) { where.push('kind = ?'); params.push(filters.kind); }
  return all(`SELECT *, (qty * unit_cost) AS value, (qty <= reorder_level) AS low FROM inputs ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY kind, name`, ...params);
}

export function inputStats() {
  return {
    total: one('SELECT count(*) AS n FROM inputs').n,
    value: one('SELECT coalesce(sum(qty * unit_cost),0) AS s FROM inputs').s,
    low: one('SELECT count(*) AS n FROM inputs WHERE qty <= reorder_level').n,
    kinds: one('SELECT count(DISTINCT kind) AS n FROM inputs').n,
  };
}

export function irrigation() {
  return all(`SELECT i.*, p.name AS plot_name, p.crop, p.code AS plot_code FROM irrigation i JOIN plots p ON p.id = i.plot_id ORDER BY i.next_run ASC`);
}

export function irrigationStats() {
  return {
    total: one('SELECT count(*) AS n FROM irrigation').n,
    hours: one('SELECT round(sum(hours),1) AS s FROM irrigation').s,
    running: one("SELECT count(*) AS n FROM irrigation WHERE status='جاري'").n,
    stopped: one("SELECT count(*) AS n FROM irrigation WHERE status='متوقف'").n,
  };
}

export function pests(filters = {}) {
  const where = [];
  const params = [];
  if (filters.severity) { where.push('ps.severity = ?'); params.push(filters.severity); }
  return all(`SELECT ps.*, p.name AS plot_name, p.crop FROM pests ps JOIN plots p ON p.id = ps.plot_id
    ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY ps.found_day DESC`, ...params);
}

export function pestStats() {
  return {
    total: one('SELECT count(*) AS n FROM pests').n,
    high: one("SELECT count(*) AS n FROM pests WHERE severity='مرتفع'").n,
    open: one("SELECT count(*) AS n FROM pests WHERE status='تحت المتابعة'").n,
    treated: one("SELECT count(*) AS n FROM pests WHERE status='تم العلاج'").n,
  };
}

export function herds() {
  return all(`SELECT h.*, (SELECT count(*) FROM tasks t WHERE t.herd_id = h.id AND t.status <> 'منجز') AS open_tasks FROM herds h ORDER BY h.head DESC`);
}

export function herdStats() {
  return {
    head: one("SELECT coalesce(sum(head),0) AS s FROM herds WHERE kind <> 'دواجن'").s,
    groups: one('SELECT count(*) AS n FROM herds').n,
    poultry: one("SELECT coalesce(sum(head),0) AS s FROM herds WHERE kind='دواجن'").s,
    attention: one("SELECT count(*) AS n FROM herds WHERE health <> 'ممتاز'").n,
  };
}

export function harvest(filters = {}) {
  const where = [];
  const params = [];
  if (filters.crop) { where.push('h.crop = ?'); params.push(filters.crop); }
  return all(`SELECT h.*, p.name AS plot_name, p.code AS plot_code FROM harvest h JOIN plots p ON p.id = h.plot_id
    ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY h.day DESC`, ...params);
}

export function harvestStats() {
  const month = todayIso(0).slice(0, 7);
  return {
    tonsMonth: one('SELECT coalesce(sum(tons),0) AS s FROM harvest WHERE substr(day,1,7) = ?', month).s,
    tonsYear: one('SELECT coalesce(sum(tons),0) AS s FROM harvest').s,
    revenue: one('SELECT coalesce(sum(revenue),0) AS s FROM harvest').s,
    avgPrice: one('SELECT round(avg(price_per_ton)) AS s FROM harvest').s,
  };
}

export function finance() {
  const month = todayIso(0).slice(0, 7);
  const rows = all('SELECT * FROM finance ORDER BY day DESC');
  const revenue = one("SELECT coalesce(sum(amount),0) AS s FROM finance WHERE kind='إيراد'").s;
  const expense = one("SELECT coalesce(sum(amount),0) AS s FROM finance WHERE kind='مصروف'").s;
  const monthRevenue = one("SELECT coalesce(sum(amount),0) AS s FROM finance WHERE kind='إيراد' AND substr(day,1,7)=?", month).s;
  const monthExpense = one("SELECT coalesce(sum(amount),0) AS s FROM finance WHERE kind='مصروف' AND substr(day,1,7)=?", month).s;
  return { rows, revenue, expense, monthRevenue, monthExpense, profit: revenue - expense };
}

export function reportData() {
  const monthly = all(`SELECT substr(day,1,7) AS month,
      sum(CASE WHEN kind='إيراد' THEN amount ELSE 0 END) AS revenue,
      sum(CASE WHEN kind='مصروف' THEN amount ELSE 0 END) AS expense
    FROM finance GROUP BY month ORDER BY month DESC LIMIT 6`).reverse();
  const byCrop = all(`SELECT crop, count(*) AS n, round(sum(tons),1) AS tons, sum(revenue) AS revenue
    FROM harvest GROUP BY crop ORDER BY revenue DESC`);
  const byCategory = all(`SELECT category, sum(amount) AS amount FROM finance WHERE kind='مصروف' GROUP BY category ORDER BY amount DESC`);
  const topPlots = all(`SELECT p.name, p.code, p.crop, p.area, p.photo, coalesce(sum(h.tons),0) AS tons
    FROM plots p LEFT JOIN harvest h ON h.plot_id = p.id GROUP BY p.id ORDER BY tons DESC LIMIT 6`);
  return { monthly, byCrop, byCategory, topPlots };
}

export function fieldPayload(staffId) {
  const staff = one('SELECT * FROM staff WHERE id = ?', staffId) || one('SELECT * FROM staff ORDER BY id LIMIT 1');
  const mine = all(`SELECT t.*, p.name AS plot_name, h.name AS herd_name FROM tasks t
    LEFT JOIN plots p ON p.id = t.plot_id LEFT JOIN herds h ON h.id = t.herd_id
    WHERE t.staff_id = ? AND t.status <> 'منجز' ORDER BY t.due_day ASC LIMIT 8`, staffId);
  const totals = {
    all: one('SELECT count(*) AS n FROM tasks').n,
    mine: one('SELECT count(*) AS n FROM tasks WHERE staff_id = ?', staffId).n,
    open: one("SELECT count(*) AS n FROM tasks WHERE status <> 'منجز'").n,
  };
  return { staff, mine, totals };
}

export function ownerPayload() {
  const k = kpis();
  const harvests = all('SELECT * FROM harvest ORDER BY day DESC LIMIT 5');
  const fin = finance();
  const cycles = all('SELECT name, progress, expected_day, status, photo FROM crops ORDER BY progress DESC LIMIT 4');
  return { kpis: k, harvests, fin, crops: cycles };
}

export function brandSettings() {
  return {
    brand: getSetting('brand_name', 'Farm OS'),
    address: getSetting('address', ''),
    phone: getSetting('support_phone', ''),
    area: getSetting('farm_area', '120'),
  };
}

export function landingPayload() {
  return {
    kpis: kpis(),
    series: dailySeries(14),
    inputs: inputs().slice(0, 5),
  };
}

export function staffList() {
  return all('SELECT * FROM staff ORDER BY id');
}

export function userList() {
  return all('SELECT * FROM users ORDER BY id');
}

// ---- writes -------------------------------------------------------------

const CROP_PHOTOS = [
  ['قمح', 'plot-wheat.jpg'], ['طماطم', 'plot-tomato.jpg'], ['ذرة', 'plot-maize.jpg'],
  ['بطاطس', 'plot-potato.jpg'], ['برتقال', 'plot-orange.jpg'], ['نخيل', 'plot-palm.jpg'],
  ['عنب', 'plot-grape.jpg'], ['خيار', 'plot-cucumber.jpg'], ['خس', 'plot-lettuce.jpg'],
  ['فلفل', 'plot-pepper.jpg'],
];

export function photoForCrop(crop) {
  const hit = CROP_PHOTOS.find(([name]) => String(crop || '').includes(name));
  return `/img/${hit ? hit[1] : 'plot-maize.jpg'}`;
}

export function nextCode(prefix, table) {
  const rows = all(`SELECT code FROM ${table}`);
  let max = 0;
  for (const r of rows) {
    const n = Number(String(r.code || '').replace(/[^\d]/g, ''));
    if (n > max) max = n;
  }
  return `${prefix}-${String(max + 1).padStart(2, '0')}`;
}

export function createPlot(input) {
  const code = input.code?.trim() || nextCode('P', 'plots');
  const res = run(`INSERT INTO plots (code, name, crop, area, soil, irrigation, planted_day, harvest_day, status, photo, note)
    VALUES (?,?,?,?,?,?,?,?,?,?,?)`,
  code, input.name, input.crop, Number(input.area) || 0, input.soil, input.irrigation,
  input.planted_day, input.harvest_day, input.status, photoForCrop(input.crop), input.note || '');
  return res.lastInsertRowid;
}

export function plotDependents(id) {
  const n = (sql) => one(sql, id).n;
  const crops = n('SELECT count(*) AS n FROM crops WHERE plot_id = ?');
  const tasks = n('SELECT count(*) AS n FROM tasks WHERE plot_id = ?');
  const irrigation = n('SELECT count(*) AS n FROM irrigation WHERE plot_id = ?');
  const pests = n('SELECT count(*) AS n FROM pests WHERE plot_id = ?');
  const harvest = n('SELECT count(*) AS n FROM harvest WHERE plot_id = ?');
  return { crops, tasks, irrigation, pests, harvest, total: crops + tasks + irrigation + pests + harvest };
}

// A plot is never deleted over its children: the caller refuses while anything
// still points at it. If a race slips through, the foreign key refuses and the
// failure handler turns that into a sentence.
export function deletePlot(id) {
  run('DELETE FROM plots WHERE id = ?', id);
}

export function createCrop(input) {
  const n = one('SELECT coalesce(max(id),0) AS m FROM crops').m;
  return run(`INSERT INTO crops (ref, name, plot_id, planted_day, expected_day, area, expected_tons, actual_tons, status, progress, photo)
    VALUES (?,?,?,?,?,?,?,?,?,?,?)`,
  `CY-${1200 + n + 1}`, input.name, Number(input.plot_id), input.planted_day, input.expected_day,
  Number(input.area) || 0, Number(input.expected_tons) || 0, 0, 'جاري',
  Math.max(0, Math.min(100, Number(input.progress) || 0)), photoForCrop(input.name));
}

export function deleteCrop(id) {
  run('DELETE FROM crops WHERE id = ?', id);
}

export function deleteInput(id) { run('DELETE FROM inputs WHERE id = ?', id); }
export function deleteIrrigation(id) { run('DELETE FROM irrigation WHERE id = ?', id); }
export function deletePest(id) { run('DELETE FROM pests WHERE id = ?', id); }
export function deleteHarvest(id) { run('DELETE FROM harvest WHERE id = ?', id); }
export function deleteFinance(id) { run('DELETE FROM finance WHERE id = ?', id); }

export function herdDependents(id) {
  return one('SELECT count(*) AS n FROM tasks WHERE herd_id = ?', id).n;
}
export function deleteHerd(id) { run('DELETE FROM herds WHERE id = ?', id); }

export function createTask(input) {
  const n = one('SELECT coalesce(max(id),0) AS m FROM tasks').m;
  let plotId = null;
  let herdId = null;
  const place = String(input.place || '');
  if (place.startsWith('plot:')) plotId = Number(place.slice(5));
  if (place.startsWith('herd:')) herdId = Number(place.slice(5));
  return run(`INSERT INTO tasks (ref, title, plot_id, herd_id, staff_id, kind, due_day, priority, status, note)
    VALUES (?,?,?,?,?,?,?,?,?,?)`,
  `TK-${4100 + n + 1}`, input.title, plotId, herdId, Number(input.staff_id), input.kind,
  input.due_day, input.priority, input.status, input.note || '');
}

export function deleteTask(id) {
  run('DELETE FROM tasks WHERE id = ?', id);
}

export function createUser(input) {
  return run(`INSERT INTO users (name, email, password_hash, role, job_title, phone, photo, staff_id)
    VALUES (?,?,?,?,?,?,?,?)`,
  input.name, input.email, input.password_hash, input.role, input.job_title || '',
  input.phone || '', input.photo || '/img/p-1.jpg', input.staff_id || null);
}

export function deleteUser(id) {
  run('DELETE FROM users WHERE id = ?', id);
}

export function countAdmins() {
  return one("SELECT count(*) AS n FROM users WHERE role='admin'").n;
}

export function userByEmail(email) {
  return one('SELECT * FROM users WHERE lower(email) = lower(?)', email);
}
