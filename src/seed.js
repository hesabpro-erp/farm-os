import { db, run, setSetting, createSchema } from './db.js';
import { hashPassword } from './auth.js';
import { todayIso, isoDate } from './format.js';

let seed = 20261216;
function rnd() { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; }
function pick(a) { return a[Math.floor(rnd() * a.length)]; }
function int(a, b) { return a + Math.floor(rnd() * (b - a + 1)); }

const FIRST = ['محمود', 'سيد', 'عبد الله', 'رمضان', 'حسن', 'علاء', 'أيمن', 'شعبان', 'كريم', 'إبراهيم', 'مصطفى', 'طارق', 'ناصر', 'سالم', 'فتحي'];
const LAST = ['الطحاوي', 'الجندي', 'عبد الرحمن', 'الششتاوي', 'السيد', 'مرسي', 'الشامي', 'حسنين', 'بدوي', 'النجار', 'رزق', 'غنيم', 'الدسوقي', 'عبد العال', 'الشريف'];

export function seedDatabase() {
  createSchema();
  db.exec('BEGIN');
  try { body(); db.exec('COMMIT'); } catch (e) { db.exec('ROLLBACK'); throw e; }
}

function body() {
  db.exec('DELETE FROM finance; DELETE FROM harvest; DELETE FROM pests; DELETE FROM irrigation; DELETE FROM inputs; DELETE FROM tasks; DELETE FROM herds; DELETE FROM crops; DELETE FROM plots; DELETE FROM staff; DELETE FROM users; DELETE FROM settings;');

  setSetting('brand_name', 'Farm OS');
  setSetting('address', 'طريق أسيوط الزراعي، كيلو ١٤، أسيوط');
  setSetting('support_phone', '0100 662 4417');
  setSetting('footer_note', 'بيانات تجريبية للعرض.');
  setSetting('farm_area', '120');

  const staff = [
    ['محمود الطحاوي', 'مدير المزرعة', 'الحقول الشمالية', 'p-1.jpg'],
    ['سيد الجندي', 'مشرف ميداني', 'القطاع الشرقي', 'p-2.jpg'],
    ['عبد الله الششتاوي', 'مشرف ميداني', 'القطاع الغربي', 'p-3.jpg'],
    ['رمضان السيد', 'مسؤول المواشي', 'حظيرة المواشي', 'p-4.jpg'],
    ['حسن مرسي', 'فني ري', 'محطة المياه', 'p-5.jpg'],
    ['علاء الشامي', 'أمين مخزن', 'المخزن الرئيسي', 'p-6.jpg'],
  ];
  staff.forEach(([name, role, area, photo], i) => {
    run('INSERT INTO staff (name, phone, role, area, photo, hired_at) VALUES (?,?,?,?,?,?)',
      name, `01${pick(['0', '1', '2'])} ${int(200, 999)} ${int(1000, 9999)}`, role, area, `/img/${photo}`, isoDate(new Date(2019 + (i % 5), i % 12, 8)));
  });

  const plots = [
    ['P-01', 'حقل القمح الشمالي', 'قمح', 24, 'طينية', 'محوري', 'plot-wheat.jpg'],
    ['P-02', 'صوبة الطماطم ١', 'طماطم', 18, 'رملية', 'تنقيط', 'plot-tomato.jpg'],
    ['P-03', 'حقل الذرة الشرقي', 'ذرة', 16, 'طينية', 'غمر', 'plot-maize.jpg'],
    ['P-04', 'حقل البطاطس', 'بطاطس', 14, 'رملية', 'رشاش', 'plot-potato.jpg'],
    ['P-05', 'بستان البرتقال', 'برتقال', 12, 'طينية', 'تنقيط', 'plot-orange.jpg'],
    ['P-06', 'مشتل النخيل', 'نخيل بلح', 10, 'رملية', 'تنقيط', 'plot-palm.jpg'],
    ['P-07', 'عرائش العنب', 'عنب', 9, 'طينية', 'تنقيط', 'plot-grape.jpg'],
    ['P-08', 'صوبة الخيار', 'خيار', 7, 'رملية', 'تنقيط', 'plot-cucumber.jpg'],
    ['P-09', 'صوبة الخس', 'خس', 6, 'رملية', 'تنقيط', 'plot-lettuce.jpg'],
    ['P-10', 'حقل الفلفل', 'فلفل', 4, 'طينية', 'تنقيط', 'plot-pepper.jpg'],
  ];
  const statuses = ['قائم', 'قائم', 'قائم', 'حصاد قريب', 'تحت التحضير'];
  plots.forEach(([code, name, crop, area, soil, irrigation, photo], i) => {
    run('INSERT INTO plots (code, name, crop, area, soil, irrigation, planted_day, harvest_day, status, photo, note) VALUES (?,?,?,?,?,?,?,?,?,?,?)',
      code, name, crop, area, soil, irrigation, todayIso(-int(40, 120)), todayIso(int(10, 90)),
      i === 8 ? 'تحت التحضير' : i === 0 ? 'حصاد قريب' : 'قائم', `/img/${photo}`, '');
  });

  const cropCycles = [
    ['قمح', 1, 'crop-wheat.jpg', 24, 96], ['طماطم', 2, 'crop-tomato.jpg', 18, 140],
    ['ذرة', 3, 'crop-maize.jpg', 16, 64], ['بطاطس', 4, 'crop-potato.jpg', 14, 42],
    ['برتقال', 5, 'crop-orange.jpg', 12, 120], ['عنب', 7, 'crop-grape.jpg', 9, 72],
    ['نخيل بلح', 6, 'crop-palm.jpg', 10, 90], ['خيار', 8, 'crop-cucumber.jpg', 7, 36],
  ];
  cropCycles.forEach(([name, plotId, photo, area, exp], i) => {
    const planted = todayIso(-int(50, 110));
    const progress = int(35, 92);
    run('INSERT INTO crops (ref, name, plot_id, planted_day, expected_day, area, expected_tons, actual_tons, status, progress, photo) VALUES (?,?,?,?,?,?,?,?,?,?,?)',
      `CY-${1200 + i}`, name, plotId, planted, todayIso(int(5, 60)), area, exp, i < 2 ? int(20, 60) : 0,
      i === 0 ? 'حصاد قريب' : 'جاري', progress, `/img/${photo}`);
  });

  const herds = [
    ['H-01', 'أبقار', 'قطيع الحلابة', 120, 'حظيرة ١', 'جيد', 'herd-cows.jpg', 12],
    ['H-02', 'عجول', 'عجول التسمين', 60, 'حظيرة ٢', 'جيد', 'herd-calves.jpg', 20],
    ['H-03', 'أغنام', 'قطيع الأغنام', 110, 'حظيرة ٣', 'ممتاز', 'herd-sheep.jpg', 30],
    ['H-04', 'ماعز', 'قطيع الماعز', 50, 'حظيرة ٤', 'جيد', 'herd-goats.jpg', 18],
    ['H-05', 'دواجن', 'عنبر الدواجن', 1200, 'عنبر ٥', 'متابعة', 'herd-chicken.jpg', 6],
  ];
  herds.forEach(([code, kind, name, head, loc, health, photo, days]) => {
    run('INSERT INTO herds (code, kind, name, head, location, health, vaccine_due, feed, photo, note) VALUES (?,?,?,?,?,?,?,?,?,?)',
      code, kind, name, head, loc, health, todayIso(days), pick(['علف مركز', 'برسيم وذرة', 'علف تسمين', 'خلطة دواجن']), `/img/${photo}`, '');
  });

  const taskKinds = ['ري', 'تسميد', 'رش', 'حصاد', 'تطعيم', 'صيانة'];
  const taskTitles = ['ري الحقل', 'تسميد دفعة أولى', 'رش ضد الحشائش', 'حصاد الفدان الأول', 'تطعيم القطيع', 'صيانة شبكة الري', 'فحص عدادات المياه', 'تعشيب يدوي', 'جمع البيض', 'تعبئة محصول'];
  for (let i = 0; i < 46; i++) {
    const open = i < 18;
    run('INSERT INTO tasks (ref, title, plot_id, herd_id, staff_id, kind, due_day, priority, status, note) VALUES (?,?,?,?,?,?,?,?,?,?)',
      `TK-${4100 + i}`, pick(taskTitles), rnd() > 0.35 ? int(1, 10) : null, rnd() > 0.7 ? int(1, 5) : null,
      int(1, 6), pick(taskKinds), todayIso(open ? int(0, 6) : -int(1, 30)),
      pick(['عادي', 'مهم', 'عاجل']), open ? pick(['مفتوح', 'قيد التنفيذ']) : 'منجز', '');
  }

  const inputs = [
    ['بذور قمح', 'بذور', 420, 'كجم', 38, 200, 'شركة التقاوي', 'in-seed.jpg'],
    ['سماد يوريا', 'سماد', 60, 'شيكارة', 720, 25, 'أسمدة أسيوط', 'in-fertilizer.jpg'],
    ['مبيد حشائش', 'مبيد', 6, 'لتر', 340, 10, 'مخزن المبيدات', 'in-pesticide.jpg'],
    ['سولار', 'وقود', 900, 'لتر', 13, 400, 'محطة الوقود', 'in-diesel.jpg'],
    ['شبكة تنقيط', 'أدوات', 1200, 'متر', 9, 500, 'الري الحديث', 'in-drip.jpg'],
    ['أدوات حقل', 'أدوات', 9, 'قطعة', 210, 15, 'ورشة المزرعة', 'in-tools.jpg'],
  ];
  inputs.forEach(([name, kind, qty, unit, cost, reorder, supplier, photo], i) => {
    run('INSERT INTO inputs (code, name, kind, qty, unit, unit_cost, reorder_level, supplier, photo) VALUES (?,?,?,?,?,?,?,?,?)',
      `IN-${310 + i}`, name, kind, qty, unit, cost, reorder, supplier, `/img/${photo}`);
  });

  plots.forEach((p, i) => {
    run('INSERT INTO irrigation (ref, plot_id, source, method, hours, last_run, next_run, status) VALUES (?,?,?,?,?,?,?,?)',
      `IR-${520 + i}`, i + 1, pick(['بئر ١', 'بئر ٢', 'ترعة إبراهيمية']), p[5], int(2, 8),
      todayIso(-int(0, 4)), todayIso(int(0, 3)), pick(['مجدول', 'مجدول', 'جاري', 'متوقف']));
  });

  const pestNames = ['ذبابة الفاكهة', 'البياض الدقيقي', 'حلم العنكبوت', 'دودة الحشد', 'لفحة الأوراق', 'نيماتودا'];
  for (let i = 0; i < 12; i++) {
    run('INSERT INTO pests (ref, plot_id, pest, severity, found_day, treatment, status) VALUES (?,?,?,?,?,?,?)',
      `PS-${700 + i}`, int(1, 10), pick(pestNames), pick(['منخفض', 'متوسط', 'مرتفع']), todayIso(-int(1, 45)),
      pick(['رش مبيد موصى به', 'إزالة الأجزاء المصابة', 'مصائد فيرمون', 'متابعة أسبوعية']),
      pick(['تم العلاج', 'تحت المتابعة', 'تحت المتابعة']));
  }

  // harvest: this month exactly 18.0 tons
  const monthStart = todayIso(0).slice(0, 7);
  const thisMonth = [
    ['قمح', 1, 6.5, 9500], ['طماطم', 2, 4.2, 12000], ['بطاطس', 4, 3.1, 8000],
    ['خيار', 8, 2.4, 14000], ['فلفل', 10, 1.8, 16500],
  ];
  let hRef = 800;
  thisMonth.forEach(([crop, plotId, tons, price], i) => {
    hRef += 1;
    run('INSERT INTO harvest (ref, crop, plot_id, day, tons, price_per_ton, revenue, status) VALUES (?,?,?,?,?,?,?,?)',
      `HV-${hRef}`, crop, plotId, todayIso(-i), tons, price, Math.round(tons * price), 'مكتمل');
  });
  const pastCrops = [['قمح', 1, 9500], ['طماطم', 2, 12000], ['ذرة', 3, 7200], ['بطاطس', 4, 8000], ['برتقال', 5, 11000], ['عنب', 7, 21000], ['خس', 9, 9000], ['فلفل', 10, 16500]];
  for (let i = 0; i < 21; i++) {
    const [crop, plotId, price] = pick(pastCrops);
    const tons = Math.round((0.8 + rnd() * 9) * 10) / 10;
    hRef += 1;
    const back = int(32, 330);
    run('INSERT INTO harvest (ref, crop, plot_id, day, tons, price_per_ton, revenue, status) VALUES (?,?,?,?,?,?,?,?)',
      `HV-${hRef}`, crop, plotId, todayIso(-back), tons, price, Math.round(tons * price), 'مكتمل');
  }

  // finance: revenue from harvest + expenses
  let fRef = 900;
  const harvests = db.prepare('SELECT * FROM harvest').all();
  for (const h of harvests) {
    fRef += 1;
    run('INSERT INTO finance (ref, kind, category, amount, day, note) VALUES (?,?,?,?,?,?)',
      `FN-${fRef}`, 'إيراد', 'بيع محصول', h.revenue, h.day, `${h.crop} — ${h.tons} طن`);
  }
  // daily produce sales over the last 14 days so the dashboard chart has real movement
  for (let i = 0; i < 14; i++) {
    fRef += 1;
    run('INSERT INTO finance (ref, kind, category, amount, day, note) VALUES (?,?,?,?,?,?)',
      `FN-${fRef}`, 'إيراد', 'بيع خضار وفاكهة', int(4200, 26400), todayIso(-i), 'توريد السوق اليومي');
  }
  const expCats = ['أسمدة ومبيدات', 'عمالة', 'وقود', 'صيانة معدات', 'أعلاف', 'نقل وشحن', 'كهرباء ومياه'];
  for (let i = 0; i < 44; i++) {
    fRef += 1;
    run('INSERT INTO finance (ref, kind, category, amount, day, note) VALUES (?,?,?,?,?,?)',
      `FN-${fRef}`, 'مصروف', pick(expCats), int(1500, 38000), todayIso(-int(0, 320)), '');
  }

  const users = [
    ['محمود الطحاوي', 'admin@farmos.app', 'admin1234', 'admin', 'مدير المزرعة', 'p-1.jpg', 1],
    ['سيد الجندي', 'agent@farmos.app', 'agent1234', 'agent', 'مشرف ميداني', 'p-2.jpg', 2],
    ['عبد الله الششتاوي', 'client@farmos.app', 'client1234', 'client', 'مالك المزرعة', 'p-3.jpg', 3],
  ];
  for (const [name, email, pw, role, job, photo, staffId] of users) {
    run('INSERT INTO users (name, email, password_hash, role, job_title, phone, photo, staff_id) VALUES (?,?,?,?,?,?,?,?)',
      name, email, hashPassword(pw), role, job, '0100 662 4417', `/img/${photo}`, staffId);
  }
}
