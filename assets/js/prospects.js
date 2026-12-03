/**
 * Prospects — researched businesses you have not heard back from yet.
 *
 * Lives in RTDB `agencyProspects` (admin-only), separate from `pipelineLeads`
 * so the pipeline and "Script results" only count real conversations. A
 * prospect moves to the pipeline when they reply or ask for a mockup.
 *
 * Flow: import a list (CSV upload / pasted rows / one at a time) → work the
 * "Due today" list → log each outcome → follow-ups schedule themselves →
 * promote replies to Leads Pipeline.
 *
 * Cadence (outbound touches with no reply, counted in distinct days):
 *   1st day → follow up in 3 days · 2nd → 4 days later (day 7) ·
 *   3rd → nurture, check back in 30 days.
 */
(function (global) {
  'use strict';

  // This file only loads for a signed-in admin, so mark this browser: preview pages
  // (https://<slug>.rubenjimenez.dev, preview/shared/preview-bar.js) don't count
  // Ruben's own opens. A cookie on .rubenjimenez.dev reaches every preview subdomain.
  try {
    if (/(^|\.)rubenjimenez\.dev$/.test(global.location.hostname)) {
      global.document.cookie = 'cwr_preview_self=1; domain=.rubenjimenez.dev; path=/; max-age=31536000; secure; samesite=lax';
    }
  } catch (e) { /* cookies blocked */ }

  var PATH = 'agencyProspects';
  // Prospect previews at https://<slug>.rubenjimenez.dev (preview/README.md).
  // agencyPreviews/<slug> = { client, prospectId, updatedAt, stats } — stats come from
  // the previewOpen function (functions/preview-opens.js).
  var PREVIEWS_PATH = 'agencyPreviews';
  var PREVIEW_SLUG_RE = /^[a-z0-9][a-z0-9-]{1,58}$/;
  var PIPELINE_PATH = 'pipelineLeads';
  var DAILY_GOAL = 30;
  // Council plan (2026-10-10): quote at least 3 explicit prices a day.
  var QUOTE_GOAL = 3;
  // One-tap deposit text (card → "Text deposit"). Terms: 50% to start, 50% at launch
  // (project_pricing). No fixed amount: the price depends on the package they picked.
  var ZELLE_ID = 'ruben.jim.co@gmail.com';

  var STATUS = {
    new: 'New',
    working: 'Contacted',
    replied: 'Replied',
    mockup: 'Wants mockup',
    promoted: 'In pipeline',
    nurture: 'Nurture',
    dead: 'Closed'
  };
  // Outbound touches never move a prospect backwards from these.
  var ENGAGED = { replied: 1, mockup: 1, promoted: 1 };

  var OUTCOMES = [
    { id: 'no-answer', label: 'No answer', outbound: true },
    { id: 'voicemail', label: 'Voicemail', outbound: true },
    { id: 'texted', label: 'Texted', outbound: true },
    { id: 'emailed', label: 'Emailed', outbound: true },
    { id: 'dm', label: 'DM sent', outbound: true },
    { id: 'walked-in', label: 'Walked in', outbound: true },
    { id: 'talked', label: 'Talked', status: 'replied', next: 2 },
    { id: 'replied', label: 'They replied', status: 'replied', next: 1 },
    { id: 'wants-mockup', label: 'Wants mockup', status: 'mockup', next: 1, promote: true },
    // A deposit link carries a price, so both count toward the daily quote goal.
    { id: 'quoted', label: 'Price quoted', status: 'replied', next: 1, quote: true },
    { id: 'deposit-sent', label: 'Deposit link sent', status: 'replied', next: 1, quote: true },
    { id: 'paid', label: 'Deposit paid', status: 'mockup', next: 1, promote: true, paid: true },
    { id: 'not-interested', label: 'Not interested', status: 'dead' },
    { id: 'bad-number', label: 'Wrong number', status: 'dead' }
  ];
  var OUTCOME_BY_ID = {};
  OUTCOMES.forEach(function (o) { OUTCOME_BY_ID[o.id] = o; });

  // ——— pure helpers (also exercised by scripts/test-prospects.mjs) ———

  function pad(n) { return String(n).padStart(2, '0'); }

  function dateKey(d) {
    d = d || new Date();
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }

  function addDays(days, from) {
    var d = from ? new Date(from) : new Date();
    d.setDate(d.getDate() + days);
    return dateKey(d);
  }

  function digits(v) { return String(v || '').replace(/\D/g, '').slice(-10); }

  function normName(v) {
    return String(v || '').toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]/g, '')
      .replace(/(llc|inc|co)$/, '');
  }

  /** RFC-4180-ish: quoted fields, "" escapes, newlines inside quotes. Tabs when pasted from a sheet. */
  function parseTable(text) {
    text = String(text || '').replace(/^﻿/, '').replace(/\r\n?/g, '\n');
    var firstLine = text.split('\n')[0] || '';
    var delim = firstLine.indexOf('\t') !== -1 && firstLine.indexOf(',') === -1 ? '\t' : ',';
    var rows = [];
    var row = [];
    var field = '';
    var quoted = false;
    for (var i = 0; i < text.length; i++) {
      var c = text[i];
      if (quoted) {
        if (c === '"' && text[i + 1] === '"') { field += '"'; i++; }
        else if (c === '"') quoted = false;
        else field += c;
      } else if (c === '"' && field === '') {
        quoted = true;
      } else if (c === delim) {
        row.push(field); field = '';
      } else if (c === '\n') {
        row.push(field); rows.push(row); row = []; field = '';
      } else {
        field += c;
      }
    }
    if (field !== '' || row.length) { row.push(field); rows.push(row); }
    return rows.filter(function (r) { return r.some(function (f) { return String(f).trim(); }); });
  }

  var HEADERS = {
    order: ['#', 'order', 'priority', 'no'],
    business: ['business', 'businessname', 'company', 'name'],
    owner: ['owner', 'ownername', 'contactname'],
    phone: ['phone', 'phonenumber', 'tel', 'mobile'],
    email: ['email', 'emailaddress'],
    website: ['website', 'site', 'url'],
    city: ['city', 'town', 'location'],
    niche: ['niche', 'category', 'industry', 'type'],
    reviews: ['googlereviews', 'reviews', 'rating'],
    finding: ['whatwefound', 'finding', 'findings', 'notes', 'note'],
    scriptId: ['script', 'scriptid'],
    contactHow: ['howtocontact', 'contact', 'contactmethod', 'when']
  };

  function headerKey(h) {
    var raw = String(h || '').trim().toLowerCase();
    var k = raw === '#' ? '#' : raw.replace(/[^a-z0-9]/g, '');
    for (var field in HEADERS) if (HEADERS[field].indexOf(k) !== -1) return field;
    return '';
  }

  /** Table rows → prospect records. The first row must be a header row. */
  function rowsToProspects(rows, defaults) {
    defaults = defaults || {};
    if (!rows.length) return { records: [], error: 'No rows found.' };
    var map = rows[0].map(headerKey);
    if (map.indexOf('business') === -1) {
      return { records: [], error: 'Missing a "Business" (or "Company") header in the first row.' };
    }
    var records = rows.slice(1).map(function (r) {
      var rec = {};
      map.forEach(function (field, i) {
        if (field) rec[field] = String(r[i] == null ? '' : r[i]).trim();
      });
      return rec;
    }).filter(function (rec) { return rec.business; }).map(function (rec, i) {
      var n = parseInt(rec.order, 10);
      var website = /^none$/i.test(rec.website || '') ? '' : (rec.website || '');
      return {
        business: rec.business.slice(0, 160),
        owner: (rec.owner || '').slice(0, 120),
        phone: (rec.phone || '').slice(0, 40),
        email: (rec.email || '').slice(0, 160),
        website: website.slice(0, 300),
        city: (rec.city || defaults.city || '').slice(0, 80),
        niche: (rec.niche || defaults.niche || 'Other').slice(0, 60),
        reviews: (rec.reviews || '').slice(0, 40),
        finding: (rec.finding || '').slice(0, 600),
        scriptId: (rec.scriptId || '').replace(/\s*\(.*\)\s*$/, '').trim().slice(0, 80),
        contactHow: (rec.contactHow || '').slice(0, 120),
        // Numbered rows keep their order; "BACKUP" and blanks go after them.
        order: isNaN(n) ? 900 + i : n,
        list: (defaults.list || '').slice(0, 80)
      };
    });
    return { records: records, error: '' };
  }

  /** Same phone, email, or business name — the shared rules in lead-match.js. */
  function findMatch(rec, pool) {
    return global.CWR_LEAD_MATCH.findMatch(rec, pool);
  }

  /** Split an import into new rows and duplicates (of saved prospects, pipeline leads, or earlier rows). */
  function dedupe(records, existing, leads) {
    var fresh = [];
    var dupes = [];
    records.forEach(function (rec) {
      var hit = findMatch(rec, existing) || findMatch(rec, leads || []) || findMatch(rec, fresh);
      if (hit) dupes.push({ rec: rec, hit: hit });
      else fresh.push(rec);
    });
    return { fresh: fresh, dupes: dupes };
  }

  function touchList(p) {
    var t = p && p.touches;
    if (!t || typeof t !== 'object') return [];
    return Object.keys(t).map(function (k) { return Object.assign({ id: k }, t[k]); })
      .filter(function (x) { return x && x.at; })
      .sort(function (a, b) { return a.at - b.at; });
  }

  /** Distinct local days with an outbound touch, counting `extraDay` too. */
  function outboundDays(touches, extraDay) {
    var days = {};
    touches.forEach(function (t) {
      var o = OUTCOME_BY_ID[t.kind];
      if (o && o.outbound) days[dateKey(new Date(t.at))] = 1;
    });
    if (extraDay) days[extraDay] = 1;
    return Object.keys(days).length;
  }

  /** What logging `outcomeId` today does to status and the next follow-up. */
  function applyOutcome(p, outcomeId, now) {
    var o = OUTCOME_BY_ID[outcomeId];
    if (!o) return null;
    now = now || new Date();
    var today = dateKey(now);
    var status = p.status || 'new';
    if (o.status) {
      return {
        status: o.status === 'replied' && status === 'promoted' ? 'promoted' : o.status,
        nextAt: o.next ? addDays(o.next, now) : ''
      };
    }
    if (ENGAGED[status]) return { status: status, nextAt: addDays(2, now) };
    var days = outboundDays(touchList(p), today);
    if (days >= 3) return { status: 'nurture', nextAt: addDays(30, now) };
    return { status: 'working', nextAt: addDays(days === 1 ? 3 : 4, now) };
  }

  // Free builders and subdomains read as "weak" even when the notes say nothing.
  var WEAK_HOSTS = /sites\.google\.|\.wordpress\.com|\.square\.site|\.wixsite\.|\.ueniweb\.|\.manus\.space|\.lovable\.app|\.godaddysites\.|\.weebly\.|\.carrd\.co/i;
  var WEAK_NOTES = /\b(19|20)[01]\d\b|outdated|not mobile|no viewport|wix|godaddy|google sites|wordpress\.com|square site|site (is )?down|\berror\b|broken/i;

  /** 'none' (blank, NONE, or a Facebook/IG page only) · 'weak' · 'has'. */
  function websiteKind(p) {
    var w = String(p.website || '').trim();
    if (!w || /^none$/i.test(w) || /\s/.test(w) || /(^|\.)(facebook|instagram)\.com/i.test(w)) return 'none';
    if (WEAK_HOSTS.test(w) || WEAK_NOTES.test(String(p.finding || ''))) return 'weak';
    return 'has';
  }

  var WEBSITE_LABELS = { none: 'No website', weak: 'Weak or outdated site', has: 'Has a website' };

  function isDue(p, today) {
    today = today || dateKey();
    if (p.status === 'dead' || p.status === 'promoted') return false;
    if (p.status === 'new') return true;
    return !!p.nextAt && p.nextAt <= today;
  }

  function sortProspects(list, today) {
    today = today || dateKey();
    return list.slice().sort(function (a, b) {
      var da = isDue(a, today) ? 0 : 1;
      var db = isDue(b, today) ? 0 : 1;
      if (da !== db) return da - db;
      // Follow-ups that are due come before brand-new rows.
      var na = a.status === 'new' ? 1 : 0;
      var nb = b.status === 'new' ? 1 : 0;
      if (na !== nb) return na - nb;
      if (a.status === 'new') return (a.order || 0) - (b.order || 0);
      return String(a.nextAt || '9999').localeCompare(String(b.nextAt || '9999'));
    });
  }

  /** Scoreboard numbers for today and per niche. */
  function scoreboard(list, now) {
    var today = dateKey(now);
    var contactedToday = 0;
    var repliesToday = 0;
    var quotedToday = 0;
    var depositsSentToday = 0;
    var paidToday = 0;
    var niches = {};
    list.forEach(function (p) {
      var touches = touchList(p);
      var todays = touches.filter(function (t) { return dateKey(new Date(t.at)) === today; });
      if (todays.length) contactedToday += 1;
      if (todays.some(function (t) { var o = OUTCOME_BY_ID[t.kind]; return o && !o.outbound && o.status !== 'dead'; })) {
        repliesToday += 1;
      }
      if (todays.some(function (t) { return (OUTCOME_BY_ID[t.kind] || {}).quote; })) quotedToday += 1;
      if (todays.some(function (t) { return t.kind === 'deposit-sent'; })) depositsSentToday += 1;
      if (todays.some(function (t) { return t.kind === 'paid'; })) paidToday += 1;
      var key = p.niche || 'Other';
      var row = niches[key] || (niches[key] = { niche: key, total: 0, contacted: 0, replied: 0, mockup: 0, promoted: 0 });
      row.total += 1;
      if (touches.length) row.contacted += 1;
      if (ENGAGED[p.status] || touches.some(function (t) {
        var o = OUTCOME_BY_ID[t.kind]; return o && (o.status === 'replied' || o.status === 'mockup');
      })) row.replied += 1;
      if (p.status === 'mockup' || touches.some(function (t) { return t.kind === 'wants-mockup'; })) row.mockup += 1;
      if (p.status === 'promoted') row.promoted += 1;
    });
    return {
      contactedToday: contactedToday,
      repliesToday: repliesToday,
      quotedToday: quotedToday,
      depositsSentToday: depositsSentToday,
      paidToday: paidToday,
      due: list.filter(function (p) { return isDue(p, today) && p.status !== 'new'; }).length,
      fresh: list.filter(function (p) { return p.status === 'new'; }).length,
      niches: Object.keys(niches).map(function (k) { return niches[k]; })
        .sort(function (a, b) { return b.total - a.total; })
    };
  }

  /** Prefilled deposit text for the one-tap SMS link. */
  function depositMessage(p) {
    var first = String((p && p.owner) || '').trim().split(/\s+/)[0];
    return (first ? 'Hi ' + first + ', ' : 'Hi, ') +
      'to get started it\'s 50% of the price up front, and the other 50% when your site goes live. ' +
      'Easiest is Apple Cash right here in Messages, or Zelle ' + ZELLE_ID + '. ' +
      'Once it lands I lock in your start date. — Ruben, CodeWithRuben';
  }

  /** sms: link with the body prefilled. `?&body=` opens correctly on both iOS and Android. */
  function depositSmsHref(p) {
    var tel = digits(p && p.phone);
    if (!tel) return '';
    return 'sms:' + (tel.length === 10 ? '+1' + tel : tel) + '?&body=' + encodeURIComponent(depositMessage(p));
  }

  function csvCell(v) {
    var s = String(v == null ? '' : v);
    return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }

  function toCsv(list) {
    var head = ['Business', 'Owner', 'Phone', 'Email', 'Website', 'City', 'Niche', 'Google reviews', 'What we found',
      'Script', 'How to contact', 'Status', 'Next follow-up', 'Touches', 'Last outcome', 'Touch log', 'Pipeline lead', 'List'];
    var lines = [head.join(',')];
    list.forEach(function (p) {
      var touches = touchList(p);
      var last = touches[touches.length - 1];
      lines.push([
        p.business, p.owner, p.phone, p.email, p.website, p.city, p.niche, p.reviews, p.finding,
        p.scriptId, p.contactHow, STATUS[p.status] || p.status, p.nextAt, touches.length,
        last ? (OUTCOME_BY_ID[last.kind] || {}).label || last.kind : '',
        touches.map(function (t) {
          return dateKey(new Date(t.at)) + ' ' + ((OUTCOME_BY_ID[t.kind] || {}).label || t.kind) + (t.note ? ' (' + t.note + ')' : '');
        }).join('; '),
        p.leadId || '', p.list
      ].map(csvCell).join(','));
    });
    return lines.join('\n');
  }

  // ——— state ———

  var prospects = [];
  var byId = {};
  var previews = {};
  var unsub = null;
  var unsubPreviews = null;
  var els = {};
  var bound = false;
  var filter = 'due';
  var nicheFilter = '';
  var websiteFilter = '';
  var query = '';
  var pendingImport = null;
  var expanded = {};
  // Niche table is folded away by default so the list starts near the top.
  var NICHES_KEY = 'cwrProspectsShowNiches';
  var showNiches = (function () {
    try { return localStorage.getItem(NICHES_KEY) === '1'; } catch (e) { return false; }
  })();

  function esc(t) {
    return String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function ready() {
    if (!global.rtdb || !global.rtdbRef || !global.rtdbOnValue || !global.rtdbUpdate || !global.rtdbPush) return false;
    return typeof global.isAdminSession === 'function' ? !!global.isAdminSession() : true;
  }

  function waitReady(ms) {
    return new Promise(function (resolve) {
      var waited = 0;
      (function tick() {
        if (ready()) return resolve(true);
        if (waited >= ms) return resolve(false);
        waited += 250;
        setTimeout(tick, 250);
      })();
    });
  }

  function ref(path) { return global.rtdbRef(global.rtdb, path); }

  function now() { return Date.now(); }

  function status(msg, isError) {
    if (!els.status) return;
    els.status.textContent = msg || '';
    els.status.hidden = !msg;
    els.status.classList.toggle('is-error', !!isError);
  }

  var firstLoad = null;
  var resolveFirstLoad = null;

  function subscribePreviews() {
    if (unsubPreviews) return;
    unsubPreviews = global.rtdbOnValue(ref(PREVIEWS_PATH), function (snap) {
      previews = (snap && typeof snap.val === 'function' ? snap.val() : null) || {};
      if (prospects.length) renderList();
    }, function (err) { console.warn('Previews:', err); });
  }

  function subscribe() {
    subscribePreviews();
    if (unsub) return;
    firstLoad = firstLoad || new Promise(function (r) { resolveFirstLoad = r; });
    unsub = global.rtdbOnValue(ref(PATH), function (snap) {
      var val = snap && typeof snap.val === 'function' ? snap.val() : null;
      byId = {};
      prospects = Object.keys(val || {}).map(function (id) {
        var p = Object.assign({ id: id }, val[id]);
        byId[id] = p;
        return p;
      });
      render();
      if (resolveFirstLoad) { resolveFirstLoad(); resolveFirstLoad = null; }
      try { document.dispatchEvent(new CustomEvent('cwrProspectsChanged')); } catch (e) { /* old browsers */ }
    }, function (err) {
      console.warn('Prospects:', err);
      status('Could not load prospects — make sure you’re signed in and the database rules are deployed.', true);
    });
  }

  async function loadLeads() {
    var snap = await global.rtdbGet(ref(PIPELINE_PATH));
    var val = snap && typeof snap.val === 'function' ? snap.val() : null;
    return Object.keys(val || {}).map(function (id) { return Object.assign({ id: id }, val[id]); });
  }

  // ——— writes ———

  async function logTouch(id, kind, note) {
    var p = byId[id];
    if (!p || !OUTCOME_BY_ID[kind]) return;
    var res = applyOutcome(p, kind);
    var key = global.rtdbPush(ref(PATH + '/' + id + '/touches')).key;
    var patch = {
      status: res.status,
      nextAt: res.nextAt || null,
      lastTouchAt: now(),
      updatedAt: now()
    };
    patch['touches/' + key] = { at: now(), kind: kind, note: note ? String(note).slice(0, 300) : null };
    await global.rtdbUpdate(ref(PATH + '/' + id), patch);
    if (OUTCOME_BY_ID[kind].promote && !p.leadId) {
      await promote(id);
    }
  }

  async function scriptLabel(scriptId) {
    if (!scriptId) return '';
    try {
      var snap = await global.rtdbGet(ref('agencyOutreachScripts/' + scriptId + '/label'));
      return (snap && snap.val && snap.val()) || scriptId;
    } catch (e) { return scriptId; }
  }

  function leadNotes(p) {
    var lines = ['Prospect · ' + [p.niche, p.city, p.reviews ? 'Google ★ ' + p.reviews : ''].filter(Boolean).join(' · ')];
    if (p.website) lines.push('Website: ' + p.website);
    if (p.finding) lines.push('Found: ' + p.finding);
    var touches = touchList(p);
    if (touches.length) {
      lines.push('', 'Outreach log:');
      touches.forEach(function (t) {
        lines.push('- ' + dateKey(new Date(t.at)) + ' ' + ((OUTCOME_BY_ID[t.kind] || {}).label || t.kind) + (t.note ? ' — ' + t.note : ''));
      });
    }
    return lines.join('\n');
  }

  /**
   * Create (or link) a Leads Pipeline lead for this prospect. The prospect's
   * touches carry over as the lead's history and "last contacted" methods, so
   * one timeline follows the business from cold to client.
   */
  async function promote(id, extra) {
    var p = byId[id];
    if (!p) return null;
    if (p.leadId) { status('“' + p.business + '” is already in Leads Pipeline.'); return p.leadId; }
    var M = global.CWR_LEAD_MATCH;
    extra = extra || {};
    var leads = await loadLeads();
    var dup = findMatch(p, leads);
    var leadId;
    if (dup) {
      leadId = dup.id;
      var patch = M.fillBlanks(dup, {
        name: p.owner || p.business, company: p.business, phone: p.phone, email: p.email,
        packageId: extra.packageId, packageOfferPrice: extra.packageOfferPrice, value: extra.value
      });
      patch.notes = (dup.notes ? String(dup.notes) + '\n\n' : '') + leadNotes(p);
      patch.outreach = M.outreachFromTouches(p.touches, dup.outreach);
      patch.history = M.mergeHistory(dup.history, p.touches, 'prospect');
      patch.prospectId = id;
      patch.updatedAt = now();
      await global.rtdbUpdate(ref(PIPELINE_PATH + '/' + dup.id), patch);
    } else {
      var leadRef = global.rtdbPush(ref(PIPELINE_PATH));
      leadId = leadRef.key;
      var scriptId = extra.scriptId || p.scriptId || null;
      await global.rtdbSet(leadRef, {
        name: p.owner || p.business,
        company: p.business,
        phone: p.phone || '',
        email: p.email || '',
        projectType: extra.projectType || 'web',
        value: extra.value || 0,
        packageId: extra.packageId || null,
        packageOfferPrice: extra.packageOfferPrice || null,
        stage: 'lead',
        source: 'cold',
        notes: leadNotes(p),
        outreach: M.outreachFromTouches(p.touches),
        history: M.mergeHistory(null, p.touches, 'prospect'),
        prospectId: id,
        followUpAt: p.nextAt || addDays(1),
        outreachScriptId: scriptId,
        outreachScriptLabel: scriptId ? await scriptLabel(scriptId) : null,
        createdAt: now(),
        updatedAt: now()
      });
    }
    await linkLead(id, leadId);
    status((dup ? 'Linked “' : 'Added “') + p.business + '” to Leads Pipeline.');
    return leadId;
  }

  /**
   * Save a business you just contacted from Outreach Scripts as a prospect
   * (status Contacted, first touch logged, follow-up scheduled). Callers match
   * against existing leads and prospects first — see CWR_OUTREACH.
   */
  async function createContacted(fields, kind) {
    var rec = {
      business: String(fields.business || fields.owner || '').slice(0, 160),
      owner: String(fields.owner || '').slice(0, 120),
      phone: String(fields.phone || '').slice(0, 40),
      email: String(fields.email || '').slice(0, 160),
      website: '',
      city: String(fields.city || '').slice(0, 80),
      niche: String(fields.niche || 'Other').slice(0, 60),
      reviews: '',
      finding: String(fields.finding || '').slice(0, 600),
      scriptId: String(fields.scriptId || '').slice(0, 80),
      contactHow: String(fields.contactHow || '').slice(0, 120),
      order: 900,
      list: 'Outreach Scripts',
      status: 'new',
      createdAt: now(),
      updatedAt: now()
    };
    var newRef = global.rtdbPush(ref(PATH));
    await global.rtdbSet(newRef, rec);
    byId[newRef.key] = Object.assign({ id: newRef.key }, rec);
    if (kind) await logTouch(newRef.key, kind, fields.note || null);
    return newRef.key;
  }

  async function linkLead(id, leadId) {
    if (!byId[id] || !leadId) return;
    await global.rtdbUpdate(ref(PATH + '/' + id), { leadId: leadId, status: 'promoted', updatedAt: now() });
  }

  async function saveFields(id, fields) {
    fields.updatedAt = now();
    await global.rtdbUpdate(ref(PATH + '/' + id), fields);
  }

  // Registers the slug so previewOpen counts it (unregistered slugs are ignored).
  // Keeps any stats already collected.
  async function registerPreview(slug, id) {
    var p = byId[id];
    await global.rtdbUpdate(ref(PREVIEWS_PATH + '/' + slug), {
      client: (p && p.business) || slug,
      prospectId: id,
      updatedAt: now()
    });
  }

  async function removeProspect(id) {
    if (!global.rtdbRemove) return;
    await global.rtdbRemove(ref(PATH + '/' + id));
  }

  // ——— import ———

  async function prepareImport(text, source) {
    var parsed = rowsToProspects(parseTable(text), {
      city: (els.importCity && els.importCity.value || '').trim(),
      list: (els.importList && els.importList.value || '').trim() || source + ' ' + dateKey()
    });
    if (parsed.error) { pendingImport = null; renderImportPreview(parsed.error, true); return; }
    var leads = [];
    try { leads = await loadLeads(); } catch (e) { /* pipeline unreadable — prospects-only dedupe */ }
    pendingImport = dedupe(parsed.records, prospects, leads);
    renderImportPreview();
  }

  async function commitImport() {
    if (!pendingImport || !pendingImport.fresh.length) return;
    var writes = {};
    var t = now();
    pendingImport.fresh.forEach(function (rec) {
      var key = global.rtdbPush(ref(PATH)).key;
      writes[key] = Object.assign({}, rec, { status: 'new', nextAt: null, createdAt: t, updatedAt: t });
    });
    await global.rtdbUpdate(ref(PATH), writes);
    var n = pendingImport.fresh.length;
    pendingImport = null;
    if (els.importText) els.importText.value = '';
    if (els.importFile) els.importFile.value = '';
    renderImportPreview();
    setAddOpen(false);
    filter = 'due';
    status('Imported ' + n + ' prospect' + (n === 1 ? '' : 's') + '.');
  }

  async function addOne(form) {
    var get = function (name) { var el = form.elements[name]; return el ? String(el.value || '').trim() : ''; };
    if (!get('business')) { status('Add the business name first.', true); return; }
    var rec = rowsToProspects([
      ['Business', 'Owner', 'Phone', 'Website', 'City', 'Niche', 'Script', 'What we found'],
      [get('business'), get('owner'), get('phone'), get('website'), get('city'), get('niche'), get('script'), get('finding')]
    ], { list: 'Added by hand' }).records[0];
    var hit = findMatch(rec, prospects);
    if (hit) { status('“' + hit.business + '” is already in Prospects.', true); return; }
    rec.order = 0;
    var r = global.rtdbPush(ref(PATH));
    await global.rtdbSet(r, Object.assign(rec, { status: 'new', createdAt: now(), updatedAt: now() }));
    form.reset();
    status('Added “' + rec.business + '”.');
  }

  function exportCsv() {
    var blob = new Blob([toCsv(sortProspects(prospects))], { type: 'text/csv' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'prospects-' + dateKey() + '.csv';
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }

  // ——— open in Outreach Scripts ———

  function openScript(id) {
    var p = byId[id];
    if (!p || !global.CWR_OUTREACH || typeof global.CWR_OUTREACH.prefill !== 'function') return;
    var tab = document.getElementById('admin-tab-outreach');
    if (tab) tab.click();
    global.CWR_OUTREACH.prefill({
      prospectId: id,
      scriptId: p.scriptId,
      name: p.owner || '',
      company: p.business,
      city: p.city || '',
      phone: p.phone || '',
      email: p.email || ''
    });
  }

  // ——— render ———

  function filtered() {
    var today = dateKey();
    var q = query.toLowerCase();
    return sortProspects(prospects, today).filter(function (p) {
      if (nicheFilter && (p.niche || 'Other') !== nicheFilter) return false;
      if (websiteFilter && websiteKind(p) !== websiteFilter) return false;
      if (q && [p.business, p.owner, p.phone, p.city, p.niche, p.finding].join(' ').toLowerCase().indexOf(q) === -1) return false;
      if (filter === 'all') return true;
      if (filter === 'due') return isDue(p, today);
      return (p.status || 'new') === filter;
    });
  }

  function renderScore() {
    if (!els.score) return;
    var s = scoreboard(prospects);
    var pct = Math.min(100, Math.round((s.contactedToday / DAILY_GOAL) * 100));
    var nicheRows = s.niches.map(function (r) {
      var rate = r.contacted ? Math.round((r.replied / r.contacted) * 100) + '%' : '—';
      return '<tr><td>' + esc(r.niche) + '</td><td>' + r.total + '</td><td>' + r.contacted + '</td><td>' + r.replied +
        '</td><td>' + rate + '</td><td>' + r.mockup + '</td><td>' + r.promoted + '</td></tr>';
    }).join('');
    els.score.innerHTML =
      '<div class="prospects-goal">' +
        '<div class="prospects-goal-count"><strong>' + s.contactedToday + '</strong>/' + DAILY_GOAL + ' <span>today</span></div>' +
        '<div class="prospects-goal-bar" role="progressbar" aria-label="Businesses contacted today" aria-valuemin="0" aria-valuemax="' + DAILY_GOAL + '" aria-valuenow="' + s.contactedToday + '"><span style="width:' + pct + '%"></span></div>' +
        '<div class="prospects-goal-meta">' + s.repliesToday + ' repl' + (s.repliesToday === 1 ? 'y' : 'ies') + ' · ' +
          s.due + ' due · ' + s.fresh + ' new</div>' +
        '<div class="prospects-goal-meta prospects-goal-money">' +
          '<strong>' + s.quotedToday + '</strong>/' + QUOTE_GOAL + ' prices quoted · ' +
          s.depositsSentToday + ' deposit link' + (s.depositsSentToday === 1 ? '' : 's') + ' · ' +
          s.paidToday + ' paid</div>' +
        (nicheRows
          ? '<button type="button" class="prospects-niche-toggle" data-act="toggle-niches" aria-expanded="' + (showNiches ? 'true' : 'false') + '">' +
              (showNiches ? 'Hide niches' : 'Niche breakdown') + '</button>'
          : '') +
      '</div>' +
      (nicheRows && showNiches
        ? '<div class="prospects-table-wrap"><table class="outreach-stats-table prospects-niche-table"><thead><tr><th>Niche</th><th>Total</th><th>Contacted</th><th>Replied</th><th>Reply rate</th><th>Mockups</th><th>Pipeline</th></tr></thead><tbody>' + nicheRows + '</tbody></table></div>'
        : '');
  }

  function renderFilters() {
    if (!els.filters) return;
    var today = dateKey();
    var counts = { due: 0, all: prospects.length };
    Object.keys(STATUS).forEach(function (k) { counts[k] = 0; });
    prospects.forEach(function (p) {
      counts[p.status || 'new'] = (counts[p.status || 'new'] || 0) + 1;
      if (isDue(p, today)) counts.due += 1;
    });
    var chips = [['due', 'Due today']].concat(
      ['new', 'working', 'replied', 'mockup', 'nurture', 'promoted', 'dead'].map(function (k) { return [k, STATUS[k]]; }),
      [['all', 'All']]
    );
    els.filters.innerHTML = chips.map(function (c) {
      return '<button type="button" class="prospects-chip' + (filter === c[0] ? ' is-active' : '') + '" data-prospect-filter="' + c[0] + '">' +
        esc(c[1]) + ' <span>' + (counts[c[0]] || 0) + '</span></button>';
    }).join('');
    if (els.niche && typeof global.setBusinessDocSelectOptions === 'function') {
      var niches = {};
      prospects.forEach(function (p) { niches[p.niche || 'Other'] = 1; });
      if (nicheFilter && !niches[nicheFilter]) nicheFilter = '';
      global.setBusinessDocSelectOptions(els.niche, [{ value: '', label: 'All niches' }].concat(
        Object.keys(niches).sort().map(function (n) { return { value: n, label: n }; })
      ), { value: nicheFilter, keepValue: false });
    }
    if (els.website && typeof global.setBusinessDocSelectOptions === 'function') {
      var kinds = { none: 0, weak: 0, has: 0 };
      prospects.forEach(function (p) { kinds[websiteKind(p)] += 1; });
      global.setBusinessDocSelectOptions(els.website, [{ value: '', label: 'All websites' }].concat(
        ['none', 'weak', 'has'].map(function (k) { return { value: k, label: WEBSITE_LABELS[k] + ' (' + kinds[k] + ')' }; })
      ), { value: websiteFilter, keepValue: false });
    }
  }

  function siteHref(w) {
    if (!w || /\s/.test(w) && !/^https?:/i.test(w)) return '';
    return /^https?:\/\//i.test(w) ? w : 'https://' + w;
  }

  function previewUrl(slug) { return 'https://' + slug + '.rubenjimenez.dev/'; }

  function agoText(ms) {
    var mins = Math.round((Date.now() - ms) / 60000);
    if (mins < 1) return 'just now';
    if (mins < 60) return mins + ' min ago';
    var hrs = Math.round(mins / 60);
    if (hrs < 24) return hrs + ' h ago';
    return new Date(ms).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  }

  function previewLine(p) {
    if (!p.previewSlug) return '';
    var st = (previews[p.previewSlug] || {}).stats || {};
    var visits = Number(st.visits) || 0;
    var seen = visits
      ? '<strong>Opened ' + visits + (visits === 1 ? ' visit' : ' visits') + '</strong> · last ' + esc(agoText(Number(st.lastOpenedAt))) +
        (st.pages ? ' · ' + esc(Object.keys(st.pages).join(', ')) : '')
      : 'Not opened yet';
    return '<div class="prospect-preview">' +
      '<p class="prospect-preview-text"><a href="' + esc(previewUrl(p.previewSlug)) + '?me=1" target="_blank" rel="noopener">Preview</a> · ' + seen + '</p>' +
      '<div class="prospect-preview-btns">' +
        '<button type="button" class="prospect-mini-btn" data-act="copy-preview">Copy link</button>' +
        '<button type="button" class="prospect-mini-btn" data-act="add-preview">Change</button>' +
      '</div>' +
    '</div>';
  }

  function card(p, today) {
    var touches = touchList(p);
    var last = touches[touches.length - 1];
    var st = p.status || 'new';
    var due = isDue(p, today);
    var meta = [p.niche, p.city, p.reviews && !/^none$/i.test(p.reviews) ? '★ ' + p.reviews : ''].filter(Boolean).map(esc).join(' · ');
    var href = siteHref(p.website);
    var tel = digits(p.phone);
    var nextLine = st === 'dead' ? 'Closed'
      : st === 'promoted' ? 'In Leads Pipeline'
      : st === 'new' ? (p.contactHow ? esc(p.contactHow) : 'Not contacted yet')
      : 'Next: ' + esc(p.nextAt || '—') + (due ? ' · <strong>due</strong>' : '');
    var open = expanded[p.id];
    return '<div class="prospect-card prospect-card--' + st + (due ? ' is-due' : '') + '" data-id="' + esc(p.id) + '">' +
      '<div class="prospect-card-head">' +
        '<div><h4 class="prospect-name"><button type="button" class="prospect-name-btn" data-act="edit" aria-label="Edit ' + esc(p.business) + '">' + esc(p.business) + '</button>' + (p.owner ? ' <span>· ' + esc(p.owner) + '</span>' : '') + '</h4>' +
        '<p class="prospect-meta">' + meta + '</p></div>' +
        '<span class="prospect-pill">' + esc(STATUS[st] || st) + '</span>' +
      '</div>' +
      (p.finding ? '<p class="prospect-finding">' + esc(p.finding) + '</p>' : '') +
      '<p class="prospect-links">' +
        (p.phone ? '<a href="tel:' + esc(tel) + '">' + esc(p.phone) + '</a>' : '') +
        (href ? '<a href="' + esc(href) + '" target="_blank" rel="noopener">Website</a>' : (p.website ? '' : '<span>No website</span>')) +
        (p.scriptId ? '<span>Script: ' + esc(p.scriptId) + '</span>' : '') +
      '</p>' +
      previewLine(p) +
      '<p class="prospect-next">' + nextLine + (last ? ' · last: ' + esc((OUTCOME_BY_ID[last.kind] || {}).label || last.kind) + ' ' + esc(dateKey(new Date(last.at))) : '') + '</p>' +
      '<div class="prospect-actions">' +
        (p.scriptId ? '<button type="button" class="outreach-btn outreach-btn--primary" data-act="script">Open script</button>' : '') +
        (tel && st !== 'dead' ? '<a class="outreach-btn" data-act="deposit-text" href="' + esc(depositSmsHref(p)) + '">Text deposit</a>' : '') +
        ((st === 'replied' || st === 'mockup') && !p.leadId ? '<button type="button" class="outreach-btn outreach-btn--pipeline" data-act="promote">Add to pipeline</button>' : '') +
        (!p.previewSlug && st !== 'dead' ? '<button type="button" class="outreach-btn" data-act="add-preview">Add preview</button>' : '') +
        '<button type="button" class="outreach-btn" data-act="toggle" aria-expanded="' + (open ? 'true' : 'false') + '">' + (open ? 'Close' : 'Log outcome') + '</button>' +
      '</div>' +
      (open ? detail(p, touches) : '') +
    '</div>';
  }

  function detail(p, touches) {
    return '<div class="prospect-detail">' +
      '<div class="prospect-outcomes" role="group" aria-label="Log outcome">' +
        OUTCOMES.map(function (o) {
          return '<button type="button" class="prospects-chip' + (o.outbound ? '' : ' prospects-chip--result') + '" data-outcome="' + o.id + '">' + esc(o.label) + '</button>';
        }).join('') +
      '</div>' +
      '<label class="prospect-field">Note for this outcome <em>(optional)</em><input type="text" class="form-input" data-field="touch-note" maxlength="300" placeholder="Owner is Maria, call back after 3"></label>' +
      (touches.length
        ? '<ol class="prospect-log">' + touches.slice().reverse().map(function (t) {
            return '<li><span>' + esc(new Date(t.at).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })) + '</span> ' +
              esc((OUTCOME_BY_ID[t.kind] || {}).label || t.kind) + (t.note ? ' — ' + esc(t.note) : '') + '</li>';
          }).join('') + '</ol>'
        : '<p class="prospect-log-empty">No outreach logged yet.</p>') +
    '</div>';
  }

  function renderList() {
    if (!els.list) return;
    var today = dateKey();
    var rows = filtered();
    if (!prospects.length) {
      els.list.innerHTML = window.CwrUI.emptyHtml({ icon: 'list-outline', title: 'No prospects yet', text: 'Tap “+ Add” above to upload your list.' });
      return;
    }
    if (!rows.length) {
      els.list.innerHTML = '<p class="prospects-empty">' + (filter === 'due' ? 'Nothing due today. Nice work — add new prospects or check Nurture.' : 'No prospects match.') + '</p>';
      return;
    }
    els.list.innerHTML = rows.map(function (p) { return card(p, today); }).join('');
  }

  function renderImportPreview(error, isError) {
    if (!els.importPreview) return;
    if (error) {
      els.importPreview.innerHTML = '<p class="prospects-import-msg' + (isError ? ' is-error' : '') + '">' + esc(error) + '</p>';
      els.importPreview.hidden = false;
      return;
    }
    if (!pendingImport) { els.importPreview.hidden = true; els.importPreview.innerHTML = ''; return; }
    var f = pendingImport.fresh;
    var d = pendingImport.dupes;
    els.importPreview.innerHTML =
      '<p class="prospects-import-msg"><strong>' + f.length + ' new</strong> · ' + d.length + ' already saved (skipped)</p>' +
      (d.length ? '<p class="prospects-import-dupes">Skipped: ' + d.map(function (x) { return esc(x.rec.business); }).join(', ') + '</p>' : '') +
      (f.length ? '<ul class="prospects-import-list">' + f.slice(0, 8).map(function (r) {
        return '<li>' + esc(r.business) + ' <span>' + esc([r.niche, r.city, r.phone].filter(Boolean).join(' · ')) + '</span></li>';
      }).join('') + (f.length > 8 ? '<li><span>…and ' + (f.length - 8) + ' more</span></li>' : '') + '</ul>' : '') +
      '<div class="prospect-actions">' +
        (f.length ? '<button type="button" class="outreach-btn outreach-btn--primary" data-act="commit-import">Import ' + f.length + '</button>' : '') +
        '<button type="button" class="outreach-btn" data-act="cancel-import">Cancel</button>' +
      '</div>';
    els.importPreview.hidden = false;
  }

  function render() {
    // Clear "Loading…" once data arrives, but keep messages like "Imported 12".
    if (els.status && /^Loading/.test(els.status.textContent)) status('');
    renderScore();
    renderFilters();
    renderList();
  }

  // ——— edit drawer (tap a card) ———
  // Built on first use and reused. Uses the lead drawer's look (style.css .lead-drawer*)
  // and body.lead-drawer-open, which hides the admin bottom bars and locks the page.

  var EDIT_FIELDS = [
    { k: 'business', label: 'Business', max: 160, required: true },
    { k: 'owner', label: 'Owner', max: 120 },
    { k: 'phone', label: 'Phone', max: 40, type: 'tel' },
    { k: 'email', label: 'Email', max: 160, type: 'email' },
    { k: 'website', label: 'Website', max: 300, placeholder: 'Blank = no website' },
    { k: 'city', label: 'City', max: 80 },
    { k: 'niche', label: 'Niche', max: 60 },
    { k: 'reviews', label: 'Google reviews', max: 40, placeholder: 'e.g. 264 (4.8)' },
    { k: 'finding', label: 'What you found', max: 600, area: true, wide: true },
    { k: 'contactHow', label: 'How to contact', max: 120, placeholder: 'e.g. Call 7:30–9am', wide: true },
    { k: 'scriptId', label: 'Script id', max: 80, code: true },
    { k: 'nextAt', label: 'Next follow-up', type: 'date' },
    { k: 'previewSlug', label: 'Preview slug', max: 59, hint: '<slug>.rubenjimenez.dev', placeholder: 'fresno-indoor', code: true, wide: true },
    { k: 'status', label: 'Status', select: STATUS, wide: true }
  ];

  var editor = null;
  var editingId = '';
  var editorReturnFocus = null;

  function buildEditor() {
    var overlay = document.createElement('div');
    overlay.className = 'lead-drawer-overlay';
    overlay.setAttribute('data-layer-backdrop', 'drawer');
    overlay.hidden = true;
    var box = document.createElement('aside');
    box.className = 'lead-drawer prospect-drawer';
    box.id = 'prospect-edit-drawer';
    box.setAttribute('data-layer', 'drawer');
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');
    box.setAttribute('aria-labelledby', 'prospect-drawer-title');
    box.tabIndex = -1;
    box.hidden = true;
    box.innerHTML =
      '<div class="lead-drawer-header">' +
        '<h3 class="h3" id="prospect-drawer-title">Edit prospect</h3>' +
        '<button type="button" class="lead-drawer-close" data-ed="close" aria-label="Close"><ion-icon name="close-outline" aria-hidden="true"></ion-icon></button>' +
      '</div>' +
      '<form class="lead-drawer-body has-scrollbar prospect-drawer-form" novalidate data-lenis-prevent></form>' +
      '<div class="lead-drawer-footer">' +
        '<button type="button" class="outreach-btn outreach-btn--primary" data-ed="save">Save</button>' +
        '<button type="button" class="outreach-btn prospect-delete" data-ed="delete">Delete</button>' +
      '</div>';
    document.body.appendChild(overlay);
    document.body.appendChild(box);
    overlay.addEventListener('click', closeEditor);
    box.addEventListener('click', function (e) {
      var b = e.target.closest('[data-ed]');
      if (!b) return;
      var a = b.getAttribute('data-ed');
      if (a === 'close') closeEditor();
      else if (a === 'save') run(saveEditor());
      else if (a === 'delete') deleteFromEditor();
    });
    box.querySelector('form').addEventListener('submit', function (e) { e.preventDefault(); run(saveEditor()); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && editor && !editor.box.hidden && !document.querySelector('[data-layer="confirm"]:not([hidden])')) {
        e.stopPropagation();
        closeEditor();
      }
    }, true);
    editor = { overlay: overlay, box: box, form: box.querySelector('form') };
  }

  function editorFieldHtml(f, p) {
    var v = p[f.k] == null ? '' : String(p[f.k]);
    var id = 'pe-' + f.k;
    var label = '<label class="prospect-field' + (f.wide ? ' prospect-field--wide' : '') + '" for="' + id + '">' + esc(f.label) +
      (f.hint ? ' <em>(' + esc(f.hint) + ')</em>' : '');
    var common = ' id="' + id + '" name="' + f.k + '" class="form-input"';
    if (f.select) {
      return label + '<select' + common + '>' + Object.keys(f.select).map(function (k) {
        return '<option value="' + k + '"' + ((v || 'new') === k ? ' selected' : '') + '>' + esc(f.select[k]) + '</option>';
      }).join('') + '</select></label>';
    }
    if (f.area) return label + '<textarea' + common + ' rows="3" maxlength="' + f.max + '">' + esc(v) + '</textarea></label>';
    return label + '<input' + common + ' type="' + (f.type || 'text') + '" value="' + esc(v) + '"' +
      (f.max ? ' maxlength="' + f.max + '"' : '') +
      (f.placeholder ? ' placeholder="' + esc(f.placeholder) + '"' : '') +
      (f.type === 'tel' ? ' inputmode="tel"' : '') +
      (f.required ? ' required' : '') +
      (f.code ? ' autocapitalize="off" spellcheck="false"' : '') +
      ' autocomplete="off"></label>';
  }

  function openEditor(id, focusField) {
    var p = byId[id];
    if (!p) return;
    if (!editor) buildEditor();
    editingId = id;
    editorReturnFocus = document.activeElement;
    editor.box.querySelector('#prospect-drawer-title').textContent = p.business || 'Edit prospect';
    editor.form.innerHTML = '<div class="prospect-edit">' + EDIT_FIELDS.map(function (f) { return editorFieldHtml(f, p); }).join('') + '</div>' +
      '<p class="prospect-drawer-note">Log calls and texts with <strong>Log outcome</strong> on the card. That keeps follow-ups on schedule.</p>';
    editor.overlay.hidden = false;
    editor.box.hidden = false;
    editor.box.setAttribute('aria-hidden', 'false');
    document.body.classList.add('lead-drawer-open');
    editor.form.scrollTop = 0;
    // Focus the drawer itself (no phone keyboard), or the field a button asked for.
    var el = focusField ? editor.form.querySelector('[name="' + focusField + '"]') : editor.box;
    if (el) { try { el.focus({ preventScroll: true }); } catch (err) { el.focus(); } if (focusField) el.scrollIntoView({ block: 'center' }); }
  }

  function closeEditor() {
    if (!editor || editor.box.hidden) return;
    editor.overlay.hidden = true;
    editor.box.hidden = true;
    editor.box.setAttribute('aria-hidden', 'true');
    editingId = '';
    if (!document.querySelector('#lead-detail-drawer:not([hidden])')) document.body.classList.remove('lead-drawer-open');
    if (editorReturnFocus && document.contains(editorReturnFocus)) { try { editorReturnFocus.focus({ preventScroll: true }); } catch (err) { /* old browsers */ } }
  }

  async function saveEditor() {
    var id = editingId;
    var p = byId[id];
    if (!p) { closeEditor(); return; }
    var form = editor.form;
    var val = function (k) { var el = form.elements[k]; return el ? String(el.value || '').trim() : ''; };
    var fields = {};
    EDIT_FIELDS.forEach(function (f) {
      var v = val(f.k);
      fields[f.k] = f.max ? v.slice(0, f.max) : v;
    });
    if (!fields.business) { toastOrStatus('Add the business name.', true); form.elements.business.focus(); return; }
    fields.previewSlug = fields.previewSlug.toLowerCase();
    if (fields.previewSlug && !PREVIEW_SLUG_RE.test(fields.previewSlug)) {
      toastOrStatus('Preview slug: lowercase letters, numbers and dashes, like fresno-indoor.', true);
      form.elements.previewSlug.focus();
      return;
    }
    if (fields.website && /^none$/i.test(fields.website)) fields.website = '';
    if (!fields.niche) fields.niche = 'Other';
    if (!STATUS[fields.status]) fields.status = p.status || 'new';
    fields.nextAt = fields.nextAt || null;
    fields.previewSlug = fields.previewSlug || null;
    await saveFields(id, fields);
    if (fields.previewSlug) await registerPreview(fields.previewSlug, id);
    closeEditor();
    toastOrStatus('Saved “' + fields.business + '”.');
  }

  function deleteFromEditor() {
    var id = editingId;
    var p = byId[id];
    if (!p) return;
    global.CwrUI.confirm({ title: 'Delete prospect?', message: 'Delete “' + p.business + '” from Prospects? Its outreach log goes with it.', confirmLabel: 'Delete', tone: 'danger' })
      .then(function (ok) {
        if (!ok) return;
        delete expanded[id];
        closeEditor();
        run(removeProspect(id));
      });
  }

  function toastOrStatus(msg, isError) {
    if (global.CwrUI && typeof global.CwrUI.toast === 'function') global.CwrUI.toast(msg, { tone: isError ? 'error' : 'success' });
    else status(msg, isError);
  }

  // ——— events ———

  function setAddOpen(open) {
    if (!els.addPanel) return;
    els.addPanel.hidden = !open;
    var btn = els.root.querySelector('[data-act="toggle-add"]');
    if (btn) {
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      btn.textContent = open ? 'Close' : '+ Add';
    }
  }

  function cardId(el) {
    var c = el.closest('[data-id]');
    return c ? c.getAttribute('data-id') : '';
  }

  function run(promise) {
    Promise.resolve(promise).catch(function (err) {
      console.warn('Prospects:', err);
      status(err && err.message ? err.message : 'Something went wrong.', true);
    });
  }

  function bind() {
    if (bound) return;
    bound = true;

    els.root.addEventListener('click', function (e) {
      var chip = e.target.closest('[data-prospect-filter]');
      if (chip) { filter = chip.getAttribute('data-prospect-filter'); renderFilters(); renderList(); return; }

      var outcome = e.target.closest('[data-outcome]');
      if (outcome) {
        var oid = cardId(outcome);
        var noteEl = outcome.closest('.prospect-card').querySelector('[data-field="touch-note"]');
        run(logTouch(oid, outcome.getAttribute('data-outcome'), noteEl ? noteEl.value.trim() : ''));
        return;
      }

      var btn = e.target.closest('[data-act]');
      if (!btn) {
        // Tap anywhere on a card that isn't a link, field or the open outcome panel → edit.
        var tapped = e.target.closest('.prospect-card');
        if (tapped && !e.target.closest('a, button, input, select, textarea, label, .prospect-detail') &&
            !(global.getSelection && String(global.getSelection())).length) {
          openEditor(tapped.getAttribute('data-id'));
        }
        return;
      }
      var act = btn.getAttribute('data-act');
      var id = cardId(btn);
      if (act === 'toggle') { expanded[id] = !expanded[id]; renderList(); }
      else if (act === 'edit') openEditor(id);
      else if (act === 'add-preview') openEditor(id, 'previewSlug');
      else if (act === 'toggle-add') setAddOpen(els.addPanel.hidden);
      else if (act === 'toggle-niches') {
        showNiches = !showNiches;
        try { localStorage.setItem(NICHES_KEY, showNiches ? '1' : '0'); } catch (err) { /* private mode */ }
        renderScore();
      }
      else if (act === 'script') openScript(id);
      // The link opens Messages; log the touch so it counts toward today's quotes.
      else if (act === 'deposit-text') run(logTouch(id, 'deposit-sent', 'One-tap deposit text (50% to start)'));
      else if (act === 'promote') run(promote(id));
      else if (act === 'copy-preview') {
        var pp = byId[id];
        if (pp && pp.previewSlug) {
          var url = previewUrl(pp.previewSlug);
          var done = function () { if (global.CwrUI) global.CwrUI.toast('Preview link copied'); };
          if (global.navigator.clipboard) global.navigator.clipboard.writeText(url).then(done, function () { status(url); });
          else status(url);
        }
      } else if (act === 'commit-import') run(commitImport());
      else if (act === 'cancel-import') { pendingImport = null; renderImportPreview(); }
      else if (act === 'paste-preview') run(prepareImport(els.importText.value, 'Pasted'));
      else if (act === 'export') exportCsv();
    });

    if (els.filters && typeof global.cwrBindDragScroll === 'function') global.cwrBindDragScroll(els.filters);
    if (els.search) els.search.addEventListener('input', function () { query = els.search.value.trim(); renderList(); });
    if (els.niche) els.niche.addEventListener('change', function () { nicheFilter = els.niche.value; renderList(); });
    if (els.website) els.website.addEventListener('change', function () { websiteFilter = els.website.value; renderList(); });
    if (els.importFile) els.importFile.addEventListener('change', function () {
      var file = els.importFile.files && els.importFile.files[0];
      if (!file) return;
      var reader = new FileReader();
      reader.onload = function () { run(prepareImport(String(reader.result || ''), file.name.replace(/\.[^.]+$/, ''))); };
      reader.readAsText(file);
    });
    if (els.addForm) els.addForm.addEventListener('submit', function (e) { e.preventDefault(); run(addOne(els.addForm)); });
  }

  function cache() {
    els = {
      root: document.getElementById('prospects-root'),
      status: document.getElementById('prospects-status'),
      score: document.getElementById('prospects-score'),
      filters: document.getElementById('prospects-filters'),
      niche: document.getElementById('prospects-niche'),
      website: document.getElementById('prospects-website'),
      search: document.getElementById('prospects-search'),
      list: document.getElementById('prospects-list'),
      importFile: document.getElementById('prospects-import-file'),
      importText: document.getElementById('prospects-import-text'),
      importCity: document.getElementById('prospects-import-city'),
      importList: document.getElementById('prospects-import-list'),
      importPreview: document.getElementById('prospects-import-preview'),
      addForm: document.getElementById('prospects-add-form'),
      addPanel: document.getElementById('prospects-add')
    };
  }

  var opening = null;

  /** Live prospects without opening the tab (composer matching, Overview). */
  async function ensureSubscribed() {
    if (!unsub) {
      if (!(await waitReady(30000))) return;
      cache();
      subscribe();
    }
    return firstLoad;
  }

  function open() {
    // Overview / Outreach may have subscribed already: the tab's clicks still need binding.
    if (unsub && els.root) { bind(); return Promise.resolve(); }
    if (!opening) opening = openOnce().then(function () { opening = null; }, function () { opening = null; });
    return opening;
  }

  async function openOnce() {
    cache();
    if (!els.root) return;
    bind();
    status('Loading prospects…');
    if (!(await waitReady(30000))) {
      status('Could not reach your prospects — make sure you’re signed in, then reopen this tab.', true);
      return;
    }
    subscribe();
    // Already subscribed in the background (composer / Overview): draw now.
    if (firstLoad) firstLoad.then(render);
  }

  global.CWR_PROSPECTS = {
    open: open,
    logTouch: function (id, kind, note) { return byId[id] ? logTouch(id, kind, note) : Promise.resolve(); },
    linkLead: linkLead,
    promote: promote,
    createContacted: createContacted,
    saveFields: saveFields,
    get: function (id) { return byId[id] || null; },
    /** Prospects loaded so far (live once the tab or composer subscribed). */
    list: function () { return Object.keys(byId).map(function (k) { return byId[k]; }); },
    /** Subscribe without rendering the tab — the composer needs the list. */
    ensureLoaded: function () { return ensureSubscribed(); },
    /** Prospects due today, for the Overview "Do today" list. */
    dueToday: function () {
      var today = dateKey();
      return Object.keys(byId).map(function (k) { return byId[k]; })
        .filter(function (p) { return p.status !== 'new' && isDue(p, today); });
    },
    OUTCOME_LABELS: OUTCOMES.reduce(function (acc, o) { acc[o.id] = o.label; return acc; }, {}),
    _test: {
      parseTable: parseTable, rowsToProspects: rowsToProspects, dedupe: dedupe, applyOutcome: applyOutcome,
      isDue: isDue, websiteKind: websiteKind, sortProspects: sortProspects, scoreboard: scoreboard, toCsv: toCsv, depositMessage: depositMessage, depositSmsHref: depositSmsHref, dateKey: dateKey, addDays: addDays
    }
  };

  // The admin can reopen straight onto this tab before this file loads.
  var panel = typeof document !== 'undefined' && document.getElementById('admin-panel-prospects');
  if (panel && !panel.hidden) open();
})(typeof window !== 'undefined' ? window : globalThis);
