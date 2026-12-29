import { doc, publicNav, publicFooter, esc, icon } from './layout.js';
import { num, arDayMonth } from '../format.js';

function bigChart(series) {
  const max = Math.max(...series.map((s) => s.value), 1);
  return `<div class="aq-bars">
    ${series.map((s) => {
      const h = Math.max(14, Math.round((s.value / max) * 100));
      return `<span class="${s.alt ? 'alt' : ''}" style="height:${h}%" title="${esc(arDayMonth(s.day))} · ${esc(num(s.tons))} طن"></span>`;
    }).join('')}
  </div>`;
}

export function landingPage({ kpis, series, strip, crops, plans }) {
  const body = `${publicNav({ active: 'الرئيسية' })}
<main id="top">
  <section class="hero">
    <div class="hero-inner">
      <div class="hero-copy">
        <h1>مزرعتك تحت السيطرة<br />من موبايلك</h1>
        <p>نظام سهل وسريع على الكمبيوتر والموبايل، بالعربي والإنجليزي.</p>
        <div class="hero-actions">
          <a class="btn btn-cta" href="/login">جرّب دلوقتي</a>
          <a class="btn btn-ghost" href="#crops">شاهد العرض</a>
        </div>
      </div>
      <div class="hero-card">
        <div class="mini-grid">
          <div class="mini-kpi"><div class="v">${num(kpis.area)}</div><div class="l">فدان</div></div>
          <div class="mini-kpi"><div class="v">${num(kpis.head)}</div><div class="l">رأس ماشية</div></div>
          <div class="mini-kpi"><div class="v">${num(kpis.tons)} طن</div><div class="l">إنتاج الشهر</div></div>
        </div>
        ${bigChart(series.slice(-12))}
      </div>
    </div>
    <div class="hero-phone">
      <div class="phone-mock">
        <div class="phone-screen">
          <div class="phone-head">سجل الحقل</div>
          <div class="phone-rows">
            ${strip.map((s) => `<div class="phone-row"><span>${esc(s.title)}</span><img class="phone-av" src="${esc(s.photo)}" alt="" loading="lazy" /></div>`).join('')}
          </div>
        </div>
      </div>
    </div>
  </section>

  <section class="products-strip" id="crops">
    <div class="strip-inner">
      <div class="strip-head"><h2>فئات المزرعة</h2><p>أهم المحاصيل والقطعان دلوقتي — بحالتها الحقيقية.</p></div>
      <div class="strip-cards">
        ${strip.map((s) => `<div class="product-card">
          <div class="product-thumb"><img src="${esc(s.photo)}" alt="${esc(s.title)}" loading="lazy" /></div>
          <h4>${esc(s.title)}</h4>
          <div class="sub">${esc(s.sub)}</div>
          <div class="price">${esc(s.meta)}</div>
        </div>`).join('')}
      </div>
    </div>
  </section>

  <section class="section" style="padding-top:0">
    <div class="section-head">
      <h2>دورات المحاصيل الجارية</h2>
      <p>${esc(num(crops.length))} دورة مفتوحة على ${esc(num(kpis.area))} فدان، مع موعد الحصاد المتوقع.</p>
    </div>
    <div class="cards-4">
      ${crops.map((c) => `<article class="listing-card">
        <div class="listing-thumb"><img src="${esc(c.photo)}" alt="${esc(c.name)}" loading="lazy" /><span class="tag">${esc(c.status)}</span></div>
        <div class="listing-body">
          <div class="listing-top"><h3>${esc(c.name)}</h3><span class="chip">${num(c.progress)}%</span></div>
          <div class="muted small">${esc(c.plot_name)} · ${esc(arDayMonth(c.expected_day))}</div>
          <div class="progress"><i style="width:${num(c.progress)}%"></i></div>
        </div>
      </article>`).join('')}
    </div>
  </section>

  <section class="section" id="livestock">
    <div class="section-head"><h2>المواشي</h2><p>${esc(num(kpis.head))} رأس ماشية موزّعة على حظائر المزرعة، مع مواعيد التطعيم والعلف.</p></div>
    <div class="feature-grid">
      <div class="feature">${icon('cow', 22)}<h4>متابعة القطعان</h4><p>عدد الرؤوس والحالة الصحية ومواعيد التطعيم لكل حظيرة.</p></div>
      <div class="feature">${icon('drop', 22)}<h4>جدول الري</h4><p>ري لكل حقل بالمصدر والمدة، وتنبيه لو الشبكة متوقفة.</p></div>
      <div class="feature">${icon('bug', 22)}<h4>رصد الآفات</h4><p>بلاغ من المشرف الميداني بالصورة ودرجة الإصابة والعلاج.</p></div>
      <div class="feature">${icon('basket', 22)}<h4>الحصاد والمالية</h4><p>الأطنان والسعر والإيراد لكل محصول، مع مصاريف المزرعة.</p></div>
    </div>
  </section>

  <section class="section" id="store" style="padding-top:0">
    <div class="section-head"><h2>المخزن والمدخلات</h2><p>بذور وأسمدة ومبيدات ووقود — مع حد إعادة الطلب لكل صنف.</p></div>
    <div class="cta-band">
      <div>
        <h2>سجّل كل عملية من الحقل</h2>
        <p>المشرف الميداني يسجّل الري والتسميد والرش من الموبايل، والإدارة تشوف كل حاجة لحظة بلحظة.</p>
      </div>
      <a class="btn btn-cta" href="/login">ابدأ مجانًا</a>
    </div>
  </section>

  <section class="section" id="pricing">
    <div class="section-head"><h2>الأسعار</h2><p>حسب مساحة المزرعة وعدد الحقول اللي هتديرها.</p></div>
    <div class="plans">
      ${plans.map((p, i) => `<div class="plan${i === 1 ? ' plan-featured' : ''}">
        <h3>${esc(p.name)}</h3>
        <div class="plan-price">${num(p.price)} <span>ج/شهر</span></div>
        <ul>${p.items.map((it) => `<li>${esc(it)}</li>`).join('')}</ul>
        <a class="btn ${i === 1 ? 'btn-cta' : 'btn-outline'} btn-block" href="/login">اختار ${esc(p.name)}</a>
      </div>`).join('')}
    </div>
  </section>
</main>
${publicFooter()}`;
  return doc({ title: 'Farm OS · مزرعتك تحت السيطرة من موبايلك', description: 'نظام إدارة مزرعة بالعربي', body });
}
