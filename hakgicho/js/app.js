/* 화면, 명단, 내려받기 */
(function () {
  const $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const KEY = 'hakgicho-kit-v1', { S, sheet } = LAY;
  const SAMPLE = '강다온 고은호 김하늘 김시우 나예린 류지안 문서준 박소율 배도현 서아인 손유찬 신채원 안지호 오하린 유건우 윤슬기 이도윤 이서아 장민재 정루아 조은성 차나윤 최이든 한별'.split(' ');
  let st = { set: { school: '', grade: '', cls: '', teacher: '', open: '2027-03-02', named: false, font: '맑은 고딕' }, roster: '', f: {}, v: {}, seed: {}, pack: [], lv: 0, sync: false, at: 0 };
  const take = o => { if (o && typeof o === 'object') st = Object.assign(st, o, { set: Object.assign(st.set, o.set) }); };
  try { take(JSON.parse(localStorage.getItem(KEY))); } catch (e) { }
  let cloud = null, ct;
  function save() { st.at = Date.now(); try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { } if (st.sync && cloud) { clearTimeout(ct); ct = setTimeout(() => cloud.set({ json: JSON.stringify(st), at: st.at }).catch(() => toast('클라우드에 저장하지 못했어요. 이 컴퓨터에는 저장됐어요.')), 900); } }
  let tt; function toast(m, ms) { const t = $('#toast'); t.textContent = m; t.hidden = false; clearTimeout(tt); tt = setTimeout(() => t.hidden = true, ms || 2800); }

  /* 명단 읽기: "1 김하늘", "김하늘", 표에서 복사한 줄, 쉼표로 이은 이름 */
  function parse(txt) {
    const out = [];
    String(txt || '').split(/\n/).forEach(line => {
      const parts = /[,，]/.test(line) ? line.split(/[,，]/) : [line];
      parts.forEach(p => {
        p = p.trim(); if (!p || /^(번호|이름|성명|순)/.test(p)) return;
        const m = p.match(/^(\d{1,2})\s*[.):\t ]?\s*(.*)$/); let no = m ? +m[1] : 0, rest = (m ? m[2] : p).trim();
        let c = rest.split('\t').map(s => s.trim()).filter(Boolean); if (c.length === 1) { c = rest.replace(/(^|\s)([가-힣])\s+(?=[가-힣]{1,3}(\s|$))/, '$1$2').split(/\s+/); if (c.length > 1 && !/^(남|여|남자|여자)$/.test(c[1]) && !/[가-힣]/.test(rest)) c = [rest]; else if (c.length > 1 && c.every(t => /^[가-힣]{2,4}$/.test(t)) && !no && !/^(남자|여자)$/.test(c[1])) { c.forEach(n => out.push([0, n])); return; } }
        const nm = c.find(t => /^[가-힣]{2,6}$/.test(t) && !/^(남자|여자)$/.test(t)) || c[0]; if (nm && !/^\d+$/.test(nm)) out.push([no, nm.slice(0, 20)]);
      });
    });
    let last = 0; return out.map(([n, name]) => ({ no: last = n || last + 1, name }));
  }
  window.__parse = parse;
  const roster = () => { const r = parse(st.roster); return r.length ? r : SAMPLE.map((name, i) => ({ no: i + 1, name })); }, isSample = () => !parse(st.roster).length;

  /* 활동에 넘길 재료 */
  const cat = a => CATS[a.c - 1], A = id => ACTS.find(a => a.id === id);
  function rng(s) { return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function ctx(a) {
    const s = st.set, R = roster(), gr = st.lv || +s.grade || Math.min(Math.max(3, a.g[0]), a.g[1]), seed = (st.seed[a.id] || 1) * 7919, short = [s.grade && s.grade + '학년', s.cls && s.cls + '반'].filter(Boolean).join(' ');
    return { set: s, R, N: R.map(p => p.name), lv: gr, G: (lo, hi) => gr <= 2 ? lo : hi, v: st.v[a.id] || 0, b(k) { return a.bank[(this.v + k) % a.bank.length]; },
      f: k => { const d = (a.f || []).find(q => q[0] === k), o = st.f[a.id]; return o && k in o ? o[k] : d ? d[2] : ''; },
      shuf: (L, salt) => { const r = rng(seed + (salt || 0) * 131), o = L.slice(); for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; } return o; },
      cls: { short, full: [s.school, short].filter(Boolean).join(' '), doc: [s.school, short].filter(Boolean).join('  ') || ' ' } };
  }
  function deck(a) {
    const x = ctx(a), c = Object.assign({}, cat(a), { img: a.img, t: a.n }), L = [S.cover(c, a, x.cls.full || c.name)].concat(a.s(x).map(([k, ...r], i) => S[k](Object.assign({}, c, { i }), ...r)));
    L.forEach(p => { p.w = EN.SL.w; p.h = EN.SL.h; }); L[0].note = (a.say ? '여는 말: ' + a.say + '\n\n' : '') + '걸리는 시간: ' + a.min + '분\n준비: ' + a.prep + '\n\n' + a.tip.map(t => '• ' + t).join('\n'); return L;
  }
  /* 1, 2학년은 줄 수를 줄여 글씨 쓸 칸을 넓혀요 */
  const wide = b => b[0] === 'row' ? [b[0], b[1].map(wide)].concat(b.slice(2)) : b[0] === 'ln' && b[2] > 1 ? ['ln', b[1], Math.ceil(b[2] * .6)] : b;
  const canName = a => !a.must && (!a.teacher || a.each);
  function sheets(a, named) {
    const x = ctx(a), c = cat(a), per = a.must || (named && canName(a)), mk = (s, w) => sheet(c, a, x.lv <= 2 && s.b && !s.doc && !a.teacher ? Object.assign({}, s, { b: s.b.map(wide) }) : s, w, x.cls);
    if (!per) return a.w(x, null, 0).map(s => mk(s, null));
    const out = []; let once = []; x.R.forEach((p, i) => { const L = a.w(x, p, i); L.filter(s => !s.once).forEach(s => out.push(mk(s, p))); if (!i) once = L.filter(s => s.once).map(s => mk(s, null)); }); return out.concat(once);
  }
  window.__deck = deck; window.__sheets = sheets; window.__st = () => st;

  /* 저장 */
  let dl; const dlp = window.claude && claude.use ? claude.use('downloads').then(d => dl = d).catch(() => { }) : null;
  const fn = s => s.replace(/[^가-힣A-Za-z0-9 ._()-]/g, '').replace(/\s+/g, '_');
  async function give(name, blob) {
    if (dlp && !dl) await Promise.race([dlp, new Promise(r => setTimeout(r, 4000))]);
    if (dl) { try { await dl.save({ filename: name, data: blob }); toast('저장했어요: ' + name); } catch (e) { toast({ declined: '저장을 취소했어요.', rate_limited: '저장 창이 이미 열려 있어요. 잠시 뒤 다시 눌러 주세요.', host_unavailable: '이 앱에서는 저장이 안 돼요. 컴퓨터 브라우저에서 열어 주세요.' }[e && e.code] || '여기서는 파일을 저장할 수 없어요. 컴퓨터에서 다시 열어 주세요.', 5000); } return; }
    const u = URL.createObjectURL(blob), l = document.createElement('a'); l.href = u; l.download = name; document.body.append(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000); toast('내려받기를 시작했어요: ' + name);
  }
  async function make(ids, kind) {
    const L = ids.map(A), base = '학기초_' + (L.length === 1 ? fn(L[0].n) : `묶음_${L.length}가지`), step = m => toast(m, 60000), files = [];
    const P = kind === 'pdf' || kind === 'wppt' ? [] : L.flatMap(deck), W = kind === 'ppt' ? [] : L.flatMap(a => sheets(a, st.set.named));
    step('만드는 중이에요'); await EN.ready(P.concat(W)); 
    if (P.length) { step(`수업 PPT ${P.length}쪽 만드는 중`); files.push([base + '_수업.pptx', await EN.pptx(P, EN.SL, L[0].n, st.set.font)]); }
    if (kind === 'pdf' || kind === 'all') files.push([base + '_활동지.pdf', await EN.pdf(W, (i, n) => i % 5 && i !== n || step(`활동지 ${i}/${n}쪽 만드는 중`))]);
    if (kind === 'wppt' || kind === 'all') { step('수정용 활동지 만드는 중'); const wide = W.filter(p => p.w > p.h), tall = W.filter(p => p.w <= p.h); if (tall.length) files.push([base + '_활동지_수정용.pptx', await EN.pptx(tall, EN.A4, L[0].n + ' 활동지', st.set.font)]); if (wide.length) files.push([base + '_활동지_수정용_가로.pptx', await EN.pptx(wide, { w: EN.A4.h, h: EN.A4.w }, L[0].n + ' 활동지', st.set.font)]); }
    if (files.length === 1) return give(...files[0]);
    const z = new JSZip(); files.forEach(([n, b]) => z.file(n, b)); step('한 파일로 묶는 중'); await give(base + '.zip', await z.generateAsync({ type: 'blob' }));
  }
  window.__make = make;
  async function run(btn, ids, kind) { const bs = $$('[data-dl]'); bs.forEach(b => b.disabled = true); try { await new Promise(r => setTimeout(r, 30)); await make(ids, kind); } catch (e) { console.error(e); toast('만들다가 문제가 생겼어요. 한 번 더 눌러 주세요.', 5000); } bs.forEach(b => b.disabled = false); }

  /* 화면 조각 */
  const main = $('#main');
  const img = n => ['p_', 'c_'].map((k, i) => `<img class="${i ? 'd' : 'l'}" src="art/${k}${n}.webp" alt="" loading="lazy" width="480" height="480">`).join('');
  const gl = a => a.g[0] === 1 && a.g[1] === 6 ? '모든 학년' : a.g[0] === a.g[1] ? a.g[0] + '학년' : `${a.g[0]}~${a.g[1]}학년`, fit = a => !st.lv || a.g[0] <= st.lv && st.lv <= a.g[1];
  const lvBar = () => `<div class="lv" role="group" aria-label="학년 고르기">${[0, 1, 2, 3, 4, 5, 6].map(i => `<button class="b" data-lv="${i}" aria-pressed="${i === st.lv}">${i ? i + '<span>학년</span>' : '모든 학년'}</button>`).join('')}</div>`;
  const pickB = id => { const on = st.pack.includes(id); return `<button class="b s pick${on ? ' on' : ''}" data-pick="${id}" aria-pressed="${on}" aria-label="${esc(A(id).n)} ${on ? '빼기' : '담기'}">${on ? '담음' : '담기'}</button>`; };
  const get = (a, k, t) => `<button class="t" data-dl="${k}" data-ids="${a.id}" aria-label="${esc(a.n)} ${t} 받기">${t}</button>`;
  const row = a => `<li class="r"><span class="tm">${a.min}분</span><a href="#a-${a.id}"><b>${esc(a.n)}</b><span>${esc(a.d)}</span></a><span class="g">${gl(a)}</span><span class="dl">${a.yt ? `<a class="t" href="${a.yt.url}" target="_blank" rel="noopener" aria-label="${esc(a.n)} 영상 보기">영상</a>` : ''}${get(a, 'ppt', 'PPT')}${get(a, 'pdf', a.teacher ? '인쇄물' : '활동지')}</span>${pickB(a.id)}</li>`;
  const list = L => `<ul class="rows">${L.map(row).join('')}</ul>`;
  const block = (t, d, L, m, x) => `<section class="day"><div class="dh"><h2>${t}</h2>${d ? `<p>${d}</p>` : ''}${m ? img(m) : ''}${x || ''}</div>${typeof L === 'string' ? L : list(L)}</section>`;
  const GROUP = { room: ['교실 준비', [1]], start: ['첫 주', [2, 3, 4, 5]], class: ['수업', [6, 9, 10, 12]], play: ['놀이', [11]], paper: ['안내문과 상담', [7, 8]] }, gOf = c => Object.keys(GROUP).find(k => GROUP[k][1].includes(c));
  function head() {
    $('#cnt').textContent = st.pack.length; const r = parse(st.roster), x = ctx(ACTS[0]);
    $('#bRoster').textContent = r.length ? `명단 ${r.length}명` : '우리 반 명단';
    if ($('#who')) $('#who').textContent = r.length ? `${x.cls.full || '우리 반'} ${r.length}명의 이름으로 만들어요` : '지금은 예시 이름 24명으로 만들어요';
  }
  function nav() { const h = location.hash.slice(1) || 'home', a = h.startsWith('a-') && A(h.slice(2)), on = a ? gOf(a.c) : h.startsWith('c-') ? gOf(+h.slice(2)) : h.startsWith('g-') ? 'home' : h; $('#shelf').innerHTML = [['home', '차례'], ...Object.entries(GROUP).map(([k, v]) => [k, v[0]])].map(([k, n]) => `<a href="#${k}"${k === on ? ' aria-current="page"' : ''}>${n}</a>`).join(''); const c = $('#shelf [aria-current]'); if (c) $('#shelf').scrollLeft = c.offsetLeft - 20; }

  /* 차례: 개학하는 날부터 날짜에 맞춰 나눠요 */
  const D1 = 864e5, WD = '일월화수목금토', dn = d => `${d.getMonth() + 1}월 ${d.getDate()}일 ${WD[d.getDay()]}`;
  function plan() {
    const [y, m, d] = st.set.open.split('-').map(Number), o = new Date(y, m - 1, d), t = new Date(); t.setHours(0, 0, 0, 0); const k = Math.round((o - t) / D1), days = [], next = q => { q = new Date(q); q.setDate(q.getDate() + 1); return q; };
    const first = k > -7, G = GRADES[st.lv]; let q = first ? o : t; while (q.getDay() % 6 === 0) q = next(q); if (!first) while (q.getDay() > 1) { q = new Date(q); q.setDate(q.getDate() - 1); }
    do { if (q.getDay() % 6) days.push(q); q = next(q); } while (days.length < 5 && (q.getDay() % 6 || days.length < 3));
    let ids;
    if (first) ids = G ? G.first : ['day1', 'fake', 'scoop', 'norule', 'hunt', 'job', 'signal', 'town', 'lab'];
    else { const mo = ({ 4: ['m4', 'm4b'], 5: ['m5'], 6: ['m6'], 7: ['m7'], 8: ['m8'], 9: ['m9'], 10: ['m10'], 11: ['m11'], 12: ['m12'], 1: ['m1'], 2: ['m2'] })[t.getMonth() + 1] || []; ids = k > -30 ? SETS[3].ids : ['monday', 'eye', 'vs', 'draw', 'write', 'wave'].concat(mo, 'phone', 'friday', 'meet'); }
    const L = ids.map(A).filter(a => a && fit(a)), n = days.length, out = days.map(() => []); L.forEach((a, i) => out[Math.min(n - 1, Math.floor(i * n / L.length))].push(a));
    return { first, before: k > 0, days, out, ids: L.map(a => a.id) };
  }
  function home() {
    const P = plan(), { days, out } = P, z = days[days.length - 1], own = st.lv ? ACTS.filter(a => a.g[1] - a.g[0] < 2 && fit(a) && !P.ids.includes(a.id)) : [];
    main.innerHTML = `<section class="hero"><div><h1>${P.first ? '개학 첫 주' : '이번 주'}</h1><p>${dn(days[0])}요일부터 ${dn(z)}요일까지</p>${lvBar()}<p class="who" id="who"></p></div><img src="art/hero.webp" alt="칠판에 분필로 그린 학교와 손 흔드는 아이들" width="1500" height="620"></section>
      ${P.before ? block('개학 전', '미리 인쇄해 두는 것', ['giant', 'tent', 'seat', 'letter'].map(A), 'crayon') : ''}${days.map((d, i) => out[i].length ? block(dn(d), '', out[i]) : '').join('')}
      <div class="after"><button class="b k" data-dl="all" data-ids="${P.ids}">${P.first ? '첫 주' : '이번 주'} ${P.ids.length}가지 한 번에 받기</button><button class="b" data-gset="${P.ids}">모두 담기</button></div>
      ${own.length ? block(st.lv + '학년만', '', own, GRADES[st.lv].kid) : ''}
      ${block('묶음', 'PPT 하나, 활동지 하나로 합쳐요', `<ul class="rows">${SETS.map((s, i) => `<li class="r set"><span class="tm">${s.ids.length}가지</span><div><b>${esc(s.n)}</b><span>${esc(s.d)}</span></div><span class="dl"><button class="t" data-dl="all" data-ids="${s.ids}" aria-label="${esc(s.n)} 한 번에 받기">한 번에 받기</button></span><button class="b s" data-set="${i}" aria-label="${esc(s.n)} 모두 담기">담기</button></li>`).join('')}</ul>`, 'milk')}
      ${block('전체', '', '<div id="whl"></div>', '', `<label class="fld">시기<select id="f-when"><option value="">언제나</option>${Object.entries(WHEN).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select></label><label class="fld">과목<select id="f-sub"><option value="">모든 과목</option>${SUBS.map(v => `<option>${v}</option>`).join('')}</select></label><p id="fn" role="status"></p>`)}`;
    [['#f-when', 'when'], ['#f-sub', 'sub']].forEach(([q, k]) => { const e = $(q); e.value = flt[k]; e.onchange = () => { flt[k] = e.value; filter(); }; }); filter(); head();
  }
  const flt = { when: '', sub: '' };
  function filter() { const L = ACTS.filter(a => fit(a) && (!flt.when || a.when === flt.when) && (!flt.sub || (a.sub || []).includes(flt.sub))); $('#fn').textContent = L.length + '가지'; $('#whl').innerHTML = L.length ? list(L) : '<p class="none">맞는 활동이 없어요. 시기나 과목을 바꿔 보세요.</p>'; }
  function groupView(k, id) {
    const [n, C] = GROUP[k];
    main.innerHTML = `<div class="gh"><h1>${n}</h1>${lvBar()}</div>${C.map(i => { const c = CATS[i - 1], L = ACTS.filter(a => a.c === i && fit(a)); return `<div id="s-${i}">${block(C.length > 1 ? esc(c.name) : L.length + '가지', esc(c.desc), L.length ? L : `<p class="none">${st.lv}학년에 맞는 활동이 없어요.</p>`, c.img)}</div>`; }).join('')}`;
    if (id) $('#s-' + id).scrollIntoView();
  }
  function packView() {
    const L = st.pack.map(A).filter(Boolean);
    main.innerHTML = `<div class="gh"><h1>담은 활동 ${L.length}가지</h1>${L.length ? `<div class="row"><button class="b k" data-dl="all" data-ids="${st.pack}">PPT와 활동지 한 번에 받기</button><button class="b" data-dl="ppt" data-ids="${st.pack}">PPT만</button><button class="b" data-dl="pdf" data-ids="${st.pack}">활동지만</button><button class="b" id="clr">비우기</button></div>` : ''}</div>${L.length ? `<ol class="rows pk">${L.map((a, i) => `<li class="r"><span class="tm">${i + 1}</span><a href="#a-${a.id}"><b>${esc(a.n)}</b><span>${a.min}분, ${gl(a)}</span></a><span class="dl"><button class="b s" data-mv="${i},-1" aria-label="${esc(a.n)} 위로"${i ? '' : ' disabled'}>위로</button><button class="b s" data-mv="${i},1" aria-label="${esc(a.n)} 아래로"${i < L.length - 1 ? '' : ' disabled'}>아래로</button></span>${pickB(a.id)}</li>`).join('')}</ol>` : `<p class="none">활동 옆의 "담기"를 누르면 여기에 모여요.</p><ul class="rows">${SETS.map((s, i) => `<li class="r set"><span class="tm">${s.ids.length}가지</span><div><b>${esc(s.n)}</b><span>${esc(s.d)}</span></div><button class="b s" data-set="${i}">담기</button></li>`).join('')}</ul>`}`;
  }

  let cur, slides = [], io;
  function actView(id) {
    const a = A(id); if (!a) return home(); cur = a; const c = cat(a);
    main.innerHTML = `<div class="ah"><div><a class="t up" href="#c-${a.c}">${esc(c.name)}</a><h1>${esc(a.n)}</h1><p>${esc(a.d)}</p></div>${img(a.img)}</div><div class="det"><div>${lvBar()}
      ${a.yt ? `<a class="yt" href="${a.yt.url}" target="_blank" rel="noopener"><b>유튜브에서 영상 보기</b><span>${esc(a.yt.by)}, ${a.yt.len}. 새 창</span></a>` : ""}${a.bank ? `<div class="bank"><label class="fld">${esc(a.bankName)} ${a.bank.length}개 가운데 고르기<select id="bank">${a.bank.map((b, i) => `<option value="${i}">${i + 1}. ${esc(b)}</option>`).join('')}</select></label><div class="row"><button class="b s" id="nx">다음 질문</button><button class="b s" id="rd">아무거나</button></div></div>` : ''}
      <div class="sub"><h3>수업 화면 <span id="sn"></span></h3><div class="row">${a.rnd ? '<button class="b s" id="mix">다시 섞기</button>' : ''}<button class="b s k" id="play">크게 띄우기</button></div></div><div class="reel" id="r1"></div>
      <div class="sub"><h3>${a.teacher ? '인쇄물' : '활동지'} <span id="wn"></span></h3>${canName(a) ? '<label class="ck"><input type="checkbox" id="nm"> 이름 넣어 한 명씩</label>' : ''}</div><div class="reel" id="r2"></div></div>
      <aside class="side"><div class="box"><button class="b k" data-dl="all" data-ids="${id}">PPT와 활동지 한 번에 받기</button><button class="b" data-dl="ppt" data-ids="${id}">수업 PPT</button><button class="b" data-dl="pdf" data-ids="${id}">활동지 PDF (바로 인쇄)</button><button class="b" data-dl="wppt" data-ids="${id}">활동지 PPT (고쳐 쓰기)</button><button class="b ${st.pack.includes(id) ? 'on' : ''}" data-pickw="${id}">${st.pack.includes(id) ? '담았어요' : '꾸러미에 담기'}</button></div>
      ${a.f ? `<div class="box"><h3>우리 반에 맞게 고치기</h3>${a.f.map(([k, l, , o]) => `<label class="fld">${esc(l)}${o ? `<select id="f-${id}-${k}" data-f="${k}">${o.map(v => `<option>${esc(v)}</option>`).join('')}</select>` : `<textarea id="f-${id}-${k}" data-f="${k}" rows="2"></textarea>`}</label>`).join('')}<button class="b s" id="undo">처음 내용으로</button></div>` : ''}
      <div class="box"><h3>쓰는 법</h3><dl><dt>학년</dt><dd>${gl(a)}</dd><dt>시간</dt><dd>${a.min}분</dd><dt>시기</dt><dd>${WHEN[a.when]}</dd>${a.sub && a.sub.length ? `<dt>과목</dt><dd>${a.sub.join(', ')}</dd>` : ''}<dt>준비</dt><dd>${esc(a.prep)}</dd></dl>${a.say ? `<p class="say">"${esc(a.say)}"</p>` : ''}<ul>${a.tip.map(t => `<li>${esc(t)}</li>`).join('')}</ul></div></aside></div>`;
    if (a.bank) { const s = $('#bank'), go = v => { st.v[id] = v % a.bank.length; s.value = st.v[id]; save(); paint(); }; s.value = st.v[id] || 0; s.onchange = () => go(+s.value); $('#nx').onclick = () => go((st.v[id] || 0) + 1); $('#rd').onclick = () => go(Math.floor(Math.random() * a.bank.length)); }
    if (a.rnd) $('#mix').onclick = () => { st.seed[id] = (st.seed[id] || 1) + 1; save(); paint(); toast('새로 섞었어요'); };
    if ($('#nm')) { $('#nm').checked = st.set.named; $('#nm').onchange = e => { st.set.named = e.target.checked; save(); paint(); }; }
    const x = ctx(a); let ft; $$('[data-f]').forEach(t => { t.value = x.f(t.dataset.f); t.oninput = () => { (st.f[id] = st.f[id] || {})[t.dataset.f] = t.value; save(); clearTimeout(ft); ft = setTimeout(paint, 450); }; });
    if ($('#undo')) $('#undo').onclick = () => { delete st.f[id]; save(); actView(id); };
    $('#play').onclick = () => present(0); paint();
  }
  let pt = 0;
  async function paint() {
    const a = cur, my = ++pt; let D, W; await EN.ready([]); if (my !== pt || cur !== a) return; D = deck(a); W = sheets(a, st.set.named); await EN.ready(D.concat(W)); if (my !== pt || cur !== a || !$('#r1')) return; slides = D;
    $('#sn').textContent = D.length + '쪽'; $('#wn').textContent = `${W.length}쪽` + (W.length > 6 ? ' (앞 6쪽 미리 보기)' : ''); if (io) io.disconnect();
    const jobs = new Map(); io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting && jobs.has(e.target)) { EN.draw(e.target, jobs.get(e.target), e.target.className === 'sl' ? 1000 : 780); jobs.delete(e.target); } }), { rootMargin: '300px' });
    [['#r1', D, 'sl'], ['#r2', W.slice(0, 6), 'sh']].forEach(([q, L, k]) => { const r = $(q), sc = r.scrollLeft; r.replaceChildren(...L.map((p, i) => { const v = document.createElement('canvas'); v.className = k; v.width = 100; v.height = Math.round(100 * p.h / p.w); v.setAttribute('role', 'img'); v.setAttribute('aria-label', EN.textOf(p)); if (k === 'sl') v.onclick = () => present(i); jobs.set(v, p); return v; })); r.scrollLeft = sc; [...r.children].forEach(v => io.observe(v)); });
  }

  /* 크게 띄우기 */
  const show = $('#show'); let pi = 0, iv;
  function present(i) {
    pi = i; show.hidden = false; show.innerHTML = '<canvas></canvas><div class="ctl"><a class="b" id="vb" target="_blank" rel="noopener">영상 열기</a><button class="b" data-k="t" id="tb">시작</button><button class="b" data-k="-1" aria-label="앞 화면">←</button><button class="b" data-k="1" aria-label="다음 화면">→</button><button class="b" data-k="x">닫기</button></div>';
    show.onclick = e => { if (e.target.id === 'vb') return; const k = e.target.dataset.k; if (k === 'x') close(); else if (k === 't') timer(); else step(k ? +k : 1); }; try { const p = show.requestFullscreen && show.requestFullscreen(); p && p.catch(() => { }); } catch (e) { } page();
  }
  function page() { clearInterval(iv); iv = 0; const p = slides[pi], w = Math.min(innerWidth, innerHeight * 16 / 9); EN.draw($('canvas', show), p, Math.max(960, Math.min(1920, w * (devicePixelRatio || 1)))); $('#tb').hidden = !p.timer; $('#vb').hidden = !p.href; if (p.href) $('#vb').href = p.href; $('#tb').textContent = '시작'; }
  function step(d) { const n = pi + d; if (n < 0) return; if (n >= slides.length) return toast('마지막 화면이에요'); pi = n; page(); }
  let left; function timer() { const p = slides[pi]; if (iv) { clearInterval(iv); iv = 0; $('#tb').textContent = '이어서'; return; } if ($('#tb').textContent === '시작') left = p.timer; $('#tb').textContent = '멈춤'; const c = $('canvas', show); const tick = () => { const ti = p.ops.findIndex(z => z.tm), o = p.ops[ti], q = Object.assign({}, p, { ops: p.ops.slice() }); q.ops[ti] = EN.T(o.x, o.y, o.w, o.h, left > 0 ? `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}` : '끝!', { s: 190, b: 1, c: '#FFFFFF', al: 'c', va: 'm', lh: 1.05 }); EN.draw(c, q, c.width); if (left <= 0) { clearInterval(iv); iv = 0; $('#tb').textContent = '시작'; ding(); } left--; }; iv = setInterval(tick, 1000); tick(); }
  function ding() { try { const x = new AudioContext(); [880, 660, 1046].forEach((f, i) => { const o = x.createOscillator(), g = x.createGain(); o.frequency.value = f; g.gain.setValueAtTime(.2, x.currentTime + i * .25); g.gain.exponentialRampToValueAtTime(.001, x.currentTime + i * .25 + .4); o.connect(g).connect(x.destination); o.start(x.currentTime + i * .25); o.stop(x.currentTime + i * .25 + .4); }); } catch (e) { } }
  function close() { clearInterval(iv); iv = 0; show.hidden = true; if (document.fullscreenElement) document.exitFullscreen().catch(() => { }); }
  document.addEventListener('fullscreenchange', () => { if (!show.hidden) setTimeout(() => iv || page(), 60); });
  addEventListener('keydown', e => { if (e.key === 'Escape') { if (!show.hidden) close(); $('#dlg').hidden = true; } if (show.hidden || e.target.closest('.ctl') && (e.key === ' ' || e.key === 'Enter')) return; if (['ArrowRight', 'PageDown', ' ', 'Enter'].includes(e.key)) { e.preventDefault(); step(1); } if (['ArrowLeft', 'PageUp'].includes(e.key)) { e.preventDefault(); step(-1); } });

  /* 명단 창 */
  const dlg = $('#dlg');
  function openRoster() {
    const s = st.set; dlg.hidden = false; dlg.innerHTML = `<form><h2>우리 반 명단</h2><p class="note" style="margin:6px 0 14px">나이스나 엑셀 명단을 그대로 복사해 붙이면 번호와 이름만 골라 읽어요.</p><div class="two"><div><label class="fld">이름 (한 줄에 한 명)<textarea id="rt" placeholder="1 김하늘&#10;2 이도윤&#10;3 박소율"></textarea></label><label class="b s" for="rf">엑셀·CSV 파일로 넣기</label><input id="rf" type="file" accept=".xlsx,.xls,.csv,.txt" class="sr"><p class="note" id="rc" style="margin-top:8px"></p></div>
      <div><label class="fld">학교 이름<input id="r-school"></label><div class="two" style="grid-template-columns:1fr 1fr;gap:10px"><label class="fld">학년<select id="r-grade"><option value="">고르기</option>${[1, 2, 3, 4, 5, 6].map(i => `<option>${i}</option>`).join('')}</select></label><label class="fld">반<input id="r-cls"></label></div><label class="fld">선생님 이름<input id="r-teacher"></label><label class="fld">개학하는 날<input id="r-open" type="date"></label><label class="fld">PPT 글꼴<select id="r-font"><option>맑은 고딕</option><option value="Paperlogy">페이퍼로지와 스위트 (설치된 컴퓨터만)</option></select></label><label class="ck"><input type="checkbox" id="r-named"> 활동지에 이름 넣어 한 명씩 만들기</label><label class="ck" id="syl" hidden><input type="checkbox" id="r-sync"> <span>다른 컴퓨터에서도 쓰기<br><span class="note">켜면 명단이 내 Claude 계정의 비공개 공간에도 저장돼요. 끄면 이 브라우저에만 있어요.</span></span></label></div></div>
      <div class="row" style="margin-top:12px"><button class="b k">저장하고 닫기</button><button type="button" class="b" id="rx">명단 지우기</button></div></form>`;
    const rt = $('#rt'), cnt = () => { const r = parse(rt.value); $('#rc').textContent = r.length ? `${r.length}명: ${r.slice(0, 5).map(p => p.no + ' ' + p.name).join(', ')}${r.length > 5 ? ' …' : ''}` : '비어 있으면 예시 명단 24명을 써요.'; };
    rt.value = st.roster; cnt(); rt.oninput = () => { st.roster = rt.value; cnt(); save(); };
    ['school', 'grade', 'cls', 'teacher', 'open', 'font'].forEach(k => { const e = $('#r-' + k); e.value = s[k]; e.oninput = () => { if (k === 'open' && !e.value) return; s[k] = e.value; if (k === 'grade') st.lv = +e.value || 0; save(); }; }); $('#r-named').checked = s.named; $('#r-named').onchange = e => { s.named = e.target.checked; save(); };
    if (cloud) { $('#syl').hidden = false; $('#r-sync').checked = st.sync; $('#r-sync').onchange = e => { st.sync = e.target.checked; if (!st.sync) cloud.delete().then(() => toast('계정에 저장된 명단을 지웠어요')).catch(() => toast('계정에 저장된 명단을 지우지 못했어요')); save(); }; }
    $('#rx').onclick = () => { rt.value = st.roster = ''; cnt(); save(); rt.focus(); };
    $('#rf').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; try { let t; if (/\.(txt|csv)$/i.test(f.name)) { const b = await f.arrayBuffer(); try { t = new TextDecoder('utf-8', { fatal: true }).decode(b); } catch (_) { t = new TextDecoder('euc-kr').decode(b); } t = /\.csv$/i.test(f.name) ? rows(t.split(/\r?\n/).map(l => l.split(',').map(q => q.replace(/^"|"$/g, '')))) : t; } else { toast('엑셀을 읽는 중', 20000); if (!window.XLSX) await new Promise((r, j) => { const s = document.createElement('script'); s.src = 'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js'; s.onload = r; s.onerror = j; document.head.append(s); }); const wb = XLSX.read(await f.arrayBuffer()); t = wb.SheetNames.map(n => rows(XLSX.utils.sheet_to_json(wb.Sheets[n], { header: 1, raw: false, defval: '' }))).find(q => parse(q).length) || ''; } const n = parse(t).length; if (!n) return toast('파일에서 이름을 찾지 못했어요. 이름 줄을 복사해서 붙여 주세요.', 5000); rt.value = st.roster = t; cnt(); save(); toast(n + '명을 읽었어요'); } catch (err) { toast('이 파일은 읽을 수 없어요. 이름 줄을 복사해서 붙여 주세요.', 5000); } };
    $('form', dlg).onsubmit = e => { e.preventDefault(); shut(); }; rt.focus();
  }
  /* 표에서 '이름/성명' 칸 찾기 */
  function rows(R) {
    let h = -1, ni = -1, bi = -1; R.some((r, i) => { const k = r.findIndex(q => /^(이름|성명|학생명|학생 ?이름)$/.test(String(q).replace(/\s/g, ''))); if (k >= 0) { h = i; ni = k; bi = r.findIndex(q => /^(번호|출석번호|순번?)$/.test(String(q).replace(/\s/g, ''))); return true; } });
    if (ni < 0) return R.map(r => r.map(q => String(q).trim()).filter(Boolean).join('\t')).filter(l => /[가-힣]{2,}/.test(l)).join('\n');
    return R.slice(h + 1).filter(r => String(r[ni] || '').trim()).map(r => `${bi >= 0 && /^\d+$/.test(String(r[bi]).trim()) ? String(r[bi]).trim() + ' ' : ''}${String(r[ni]).trim().replace(/\s+/g, '')}`).join('\n');
  }
  window.__rows = rows;
  function shut() { dlg.hidden = true; head(); route(); }
  dlg.onclick = e => { if (e.target === dlg) shut(); };

  /* 누르기와 이동 */
  $('#bRoster').onclick = openRoster;
  document.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.pick || d.pickw) { const id = d.pick || d.pickw, i = st.pack.indexOf(id); i < 0 ? st.pack.push(id) : st.pack.splice(i, 1); save(); head(); const on = i < 0; if (location.hash === '#pack') return packView(); if (d.pickw) { b.textContent = on ? '담았어요' : '꾸러미에 담기'; b.classList.toggle('on', on); } else $$(`[data-pick="${id}"]`).forEach(q => q.outerHTML = pickB(id)); }
    else if (d.dl) run(b, d.ids.split(',').filter(A), d.dl);
    else if (d.set) { SETS[+d.set].ids.forEach(id => st.pack.includes(id) || st.pack.push(id)); save(); head(); if (location.hash === '#pack') packView(); else location.hash = 'pack'; }
    else if (d.gset) { d.gset.split(',').forEach(id => st.pack.includes(id) || st.pack.push(id)); save(); head(); location.hash = 'pack'; }
    else if ('lv' in d) { st.lv = +d.lv; save(); if (location.hash.startsWith('#g-')) location.hash = 'home'; else { const y = scrollY; route(); scrollTo(0, y); } const f = $(`[data-lv="${st.lv}"]`); if (f) f.focus({ preventScroll: true }); }
    else if (d.mv) { const [i, k] = d.mv.split(',').map(Number), j = i + k; if (j >= 0 && j < st.pack.length) { [st.pack[i], st.pack[j]] = [st.pack[j], st.pack[i]]; save(); packView(); } }
    else if (b.id === 'clr') { st.pack = []; save(); head(); packView(); }
  });
  $('#find').oninput = e => { const q = e.target.value.trim(); if (!q) return route(); cur = null; const L = ACTS.filter(a => q.split(/\s+/).every(w => (a.n + a.d + (a.sub || []).join() + cat(a).name + WHEN[a.when] + a.tip.join()).includes(w))); main.innerHTML = `<div class="gh"><h1>${esc(q)}</h1><p>${L.length ? L.length + '가지' : '찾는 활동이 없어요. 더 짧은 낱말로 찾아보세요.'}</p></div>${list(L)}`; };
  function route(e) {
    const h = location.hash.slice(1); if (e) $('#find').value = ''; cur = null; nav(); 
    if (h.startsWith('a-')) actView(h.slice(2)); else if (/^g-[1-6]$/.test(h)) { st.lv = +h.slice(2); save(); home(); } else if (GROUP[h]) groupView(h); else if (gOf(+h.slice(2))) { groupView(gOf(+h.slice(2)), e && h.slice(2)); return; } else if (h === 'pack') packView(); else home(); if (e) scrollTo(0, 0);
  }
  addEventListener('hashchange', route); head(); route();

  /* 다른 컴퓨터와 맞추기 (켠 사람만) */
  if (window.claude && claude.use) (async () => {
    try { const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]); if (!db || !user) return; const id = await user.id(); if (!id) return; const doc = db.collection('data/users/' + id).doc('kit'); const s = await doc.get(); cloud = doc;
      if (s.exists) { const o = JSON.parse(s.data().json); if (o.at > (st.at || 0) || !st.roster) { take(o); st.sync = true; try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { } head(); if (dlg.hidden && !dlg.contains(document.activeElement)) route(); } } } catch (e) { }
  })();
})();
