/**
 * CodeWithRuben Agency Tools — Template Matcher, Project Hub, Case Studies,
 * Client Portal, Maintenance, Content Repurposing, Referrals, Studio Costs, Firebase Health.
 */
(function () {
  'use strict';

  var PATHS = {
    projects: 'agencyProjects',
    matcher: 'agencyMatcherSubmissions',
    maintenance: 'agencyMaintenance',
    referrals: 'agencyReferrals',
    studioCosts: 'agencyStudioCosts',
    studioDocs: 'agencyStudioDocs',
    kitOrders: 'kitOrders',
    clientPortals: 'agencyClientPortals',
    firebaseHealth: 'agencyFirebaseHealth',
    timeEntries: 'agencyTimeEntries',
    ticketNotes: 'agencyTicketNotes'
  };

  var MICRO_SAAS_MODULES = [
    {
      id: 'link-tree',
      name: 'Link Tree',
      // {pkg_*}: fill with PackagePricing.fill() wherever this is shown.
      price: '{pkg_linktree_range}',
      industries: ['lawn', 'landscaping', 'home-service', 'barber', 'salon', 'beauty', 'ecommerce', 'retail', 'shop'],
      description: 'Branded Instagram/TikTok bio link page with stacked action links and social icons.'
    },
    {
      id: 'route-planner',
      name: 'Route Planner',
      price: '$400+',
      industries: ['lawn', 'landscaping', 'home-service'],
      description: 'Weekly route view and crew assignment for recurring lawn routes.'
    },
    {
      id: 'appointment-deposits',
      name: 'Appointment Deposits',
      price: '$350+',
      industries: ['barber', 'salon', 'beauty'],
      description: 'Collect deposits at booking to reduce no-shows.'
    },
    {
      id: 'hoa-dues',
      name: 'HOA Dues & Announcements',
      price: '$500+',
      industries: ['hoa', 'community'],
      description: 'Dues reminders, community posts, and document hub.'
    },
    {
      id: 'stripe-flip',
      name: 'COD to Stripe Checkout',
      price: '$450+',
      industries: ['ecommerce', 'retail', 'shop'],
      description: 'Upgrade cash-on-delivery MVP to card payments when ready.'
    }
  ];

  var MATCHER_RULES = {
    lawn: ['lawn', 'landscap', 'mow', 'ruiz', 'cleaning', 'pro cleaning'],
    barber: ['barber', 'salon', 'rosa', 'beauty', 'chair & studio', 'tattoo'],
    food: ['pizza', 'rizo', 'restaurant', 'food'],
    hoa: ['hoa', 'shelton', 'community', 'home owner'],
    shop: ['grippy', 'sock', 'shop', 'ecommerce', 'store'],
    repair: ['gadget', 'garage', 'repair', 'tech']
  };

  var agencyProjects = [];
  /** @type {Record<string, object>} */
  var agencyHealthByProject = {};
  var healthSelectedProjectId = '';
  var agencyMaintenance = [];
  var agencyTimeEntries = [];
  var agencyReferrals = [];
  var agencyStudioCosts = [];
  var kitOrders = null; // null until the first snapshot
  var kitOrdersError = false; // the database refused the read (rules not deployed yet)
  var agencyStudioDocs = [];
  var studioCostsSeedAttempted = false;
  var agencyUnsubs = [];

  // First-response tracking per dataset. The dashboard is revealed as soon as AUTH
  // resolves, but each RTDB subscription answers later — so without this every
  // panel renders "No X yet" against a still-empty array and briefly tells you
  // your data is gone. False means "no answer yet", not "empty".
  var agencyLoaded = {
    projects: false,
    maintenance: false,
    timeEntries: false,
    referrals: false,
    studioCosts: false,
    studioDocs: false
  };

  function resetAgencyLoaded() {
    Object.keys(agencyLoaded).forEach(function (k) {
      agencyLoaded[k] = false;
    });
  }

  function skeletonRowsHtml(colspan, rows) {
    var out = '';
    for (var i = 0; i < (rows || 3); i++) {
      out +=
        '<tr class="agency-skeleton-row" aria-hidden="true"><td colspan="' +
        colspan +
        '"><span class="agency-skeleton-bar"></span></td></tr>';
    }
    return out;
  }

  function skeletonListHtml(rows) {
    var out = '<div class="agency-skeleton-list" aria-hidden="true">';
    for (var i = 0; i < (rows || 3); i++) {
      out += '<span class="agency-skeleton-bar"></span>';
    }
    return out + '</div>';
  }

  function esc(s) {
    if (s == null) return '';
    return String(s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function cpFieldValue(id) {
    var el = document.getElementById(id);
    return el && el.value != null ? String(el.value).trim() : '';
  }

  function normalizeHubExternalUrl(raw) {
    var u = String(raw || '').trim();
    if (!u || u === '#') return '';
    if (/^https?:\/\//i.test(u)) return u.slice(0, 500);
    if (/^\/\//.test(u)) return ('https:' + u).slice(0, 500);
    if (/^[a-z0-9][a-z0-9.-]*\.[a-z]{2,}([/:?#].*)?$/i.test(u)) {
      return ('https://' + u).slice(0, 500);
    }
    return u.slice(0, 500);
  }

  function isAdmin() {
    if (typeof window.isAdminSession === 'function') return window.isAdminSession();
    return !!(window.currentUser && window.currentUser.role === 'admin');
  }

  function rtdbReady() {
    return !!(
      window.rtdb &&
      window.rtdbRef &&
      window.rtdbGet &&
      window.rtdbSet &&
      window.rtdbPush &&
      window.rtdbOnValue
    );
  }

  var agencySubscribeRetryTimer = null;
  var agencySubscribeRetryCount = 0;
  var AGENCY_SUBSCRIBE_MAX_RETRIES = 40;

  function ts() {
    return window.rtdbServerTimestamp ? window.rtdbServerTimestamp() : Date.now();
  }

  function getPortfolioList() {
    if (typeof window.getPortfolioProjectsSnapshot === 'function') {
      var snap = window.getPortfolioProjectsSnapshot();
      if (Array.isArray(snap) && snap.length) return snap;
    }
    if (Array.isArray(window.portfolioProjects) && window.portfolioProjects.length) {
      return window.portfolioProjects;
    }
    var built = window.DEFAULT_PORTFOLIO_PROJECTS;
    if (!Array.isArray(built)) return [];
    return built.map(function (p, i) {
      return Object.assign({}, p, { id: 'builtin-' + i });
    });
  }

  function isPortfolioEntryPublic(p) {
    if (typeof window.isPortfolioPublic === 'function') return window.isPortfolioPublic(p);
    return !p || String(p.visibility || 'public').toLowerCase() !== 'private';
  }

  function scoreProject(p, industry, need) {
    var title = String(p.title || '').toLowerCase();
    var desc = String(p.description || '').toLowerCase();
    var combined = title + ' ' + desc;
    var score = 0;
    var keys = MATCHER_RULES[industry] || [];
    keys.forEach(function (k) {
      if (combined.indexOf(k) >= 0) score += 3;
    });
    if (need === 'booking' && /book|appoint|schedule|quote/i.test(combined)) score += 2;
    if (need === 'shop' && /shop|cart|order|ecommerce/i.test(combined)) score += 2;
    if (need === 'admin' && /admin|dashboard|manage/i.test(combined)) score += 2;
    if (need === 'community' && /hoa|community|resident/i.test(combined)) score += 2;
    if (Array.isArray(p.bestFor)) {
      p.bestFor.forEach(function (b) {
        if (keys.some(function (k) { return String(b).toLowerCase().indexOf(k) >= 0; })) score += 1;
      });
    }
    return score;
  }

  function priceBandForBudget(budget, project) {
    if (project && project.buyNowLabel) return project.buyNowLabel;
    if (project && project.buyPremiumLabel) return project.buyPremiumLabel;
    var bands = {
      low: 'Typical range: $500 – $1,500 (base template)',
      mid: 'Typical range: $1,500 – $2,750 (customized build)',
      high: 'Typical range: $2,500 – $4,000+ (premium + integrations)'
    };
    return bands[budget] || bands.mid;
  }

  // ——— Template Fit Matcher (public) ———
  var matcherState = { industry: '', need: '', budget: '', email: '' };

  function openModal(id) {
    var m = document.getElementById(id);
    if (!m) return;
    m.classList.add('active');
    m.setAttribute('aria-hidden', 'false');
  }

  function closeModal(id) {
    var m = document.getElementById(id);
    if (!m) return;
    m.classList.remove('active');
    m.setAttribute('aria-hidden', 'true');
  }

  function bindModalClose(modalId, overlaySel, closeSel) {
    var modal = document.getElementById(modalId);
    if (!modal) return;
    var overlay = modal.querySelector(overlaySel);
    var closeBtn = modal.querySelector(closeSel);
    if (overlay) overlay.addEventListener('click', function () { closeModal(modalId); });
    if (closeBtn) closeBtn.addEventListener('click', function () { closeModal(modalId); });
  }

  function showMatcherStep(n) {
    var steps = document.querySelectorAll('#template-matcher-modal .matcher-step');
    steps.forEach(function (el, i) {
      el.classList.toggle('active', i === n);
    });
  }

  function renderMatcherResults() {
    var container = document.getElementById('matcher-results');
    if (!container) return;
    var list = getPortfolioList()
      .map(function (p) {
        return { p: p, score: scoreProject(p, matcherState.industry, matcherState.need) };
      })
      .filter(function (x) { return x.score > 0; })
      .sort(function (a, b) { return b.score - a.score; })
      .slice(0, 3);

    if (!list.length) {
      list = getPortfolioList().slice(0, 2).map(function (p) {
        return { p: p, score: 1 };
      });
    }

    var html = '';
    list.forEach(function (item, idx) {
      var p = item.p;
      var url = p.projectUrl && p.projectUrl !== '#' ? p.projectUrl : '#contact';
      var band = priceBandForBudget(matcherState.budget, p);
      html +=
        '<div class="matcher-result-card">' +
        '<h4>' + esc(p.title || 'Project') + (idx === 0 ? ' <span class="matcher-price-band">Best match</span>' : '') + '</h4>' +
        '<p>' + esc(String(p.description || '').slice(0, 220)) + (String(p.description || '').length > 220 ? '…' : '') + '</p>' +
        '<p class="matcher-price-band">' + esc(band) + '</p>' +
        (url.indexOf('contact') >= 0
          ? '<a class="btn btn-secondary btn-sm" href="/hire-me" data-nav-link>Start a project</a>'
          : '<a class="btn btn-secondary btn-sm" href="' + esc(url) + '" target="_blank" rel="noopener">View demo</a>') +
        '</div>';
    });
    container.innerHTML = html;
    showMatcherStep(3);
  }

  function saveMatcherSubmission() {
    if (!rtdbReady()) return;
    var ref = window.rtdbPush(window.rtdbRef(window.rtdb, PATHS.matcher));
    window.rtdbSet(ref, {
      industry: matcherState.industry,
      need: matcherState.need,
      budget: matcherState.budget,
      email: String(matcherState.email || '').slice(0, 160),
      createdAt: ts()
    }).catch(function (e) { console.warn('matcher save', e); });
  }

  function initTemplateMatcher() {
    var openBtn = document.getElementById('open-template-matcher-btn');
    if (openBtn) {
      openBtn.addEventListener('click', function () {
        matcherState = { industry: '', need: '', budget: '', email: '' };
        showMatcherStep(0);
        openModal('template-matcher-modal');
      });
    }
    bindModalClose('template-matcher-modal', '.agency-modal-overlay', '.agency-modal-close');

    var next1 = document.getElementById('matcher-next-1');
    var next2 = document.getElementById('matcher-next-2');
    var next3 = document.getElementById('matcher-next-3');
    var back2 = document.getElementById('matcher-back-2');
    var back3 = document.getElementById('matcher-back-3');

    if (next1) {
      next1.addEventListener('click', function () {
        var sel = document.querySelector('input[name="matcher-industry"]:checked');
        if (!sel) return;
        matcherState.industry = sel.value;
        showMatcherStep(1);
      });
    }
    if (next2) {
      next2.addEventListener('click', function () {
        var sel = document.querySelector('input[name="matcher-need"]:checked');
        if (!sel) return;
        matcherState.need = sel.value;
        showMatcherStep(2);
      });
    }
    if (back2) back2.addEventListener('click', function () { showMatcherStep(0); });
    if (next3) {
      next3.addEventListener('click', function () {
        var sel = document.querySelector('input[name="matcher-budget"]:checked');
        if (!sel) return;
        matcherState.budget = sel.value;
        renderMatcherResults();
      });
    }
    if (back3) back3.addEventListener('click', function () { showMatcherStep(1); });

    var finish = document.getElementById('matcher-finish');
    if (finish) {
      finish.addEventListener('click', function () {
        var emailIn = document.getElementById('matcher-email');
        matcherState.email = emailIn ? emailIn.value.trim() : '';
        saveMatcherSubmission();
        closeModal('template-matcher-modal');
        if (typeof window.switchToPage === 'function') window.switchToPage('hire-me');
      });
    }
  }

  function applyAgencyProjectsFromVal(val) {
    agencyProjects = [];
    if (val && typeof val === 'object' && !Array.isArray(val)) {
      Object.keys(val).forEach(function (id) {
        agencyProjects.push(normalizeProject(id, val[id]));
      });
    }
    agencyProjects.sort(function (a, b) {
      var aT = typeof a.updatedAt === 'number' ? a.updatedAt : 0;
      var bT = typeof b.updatedAt === 'number' ? b.updatedAt : 0;
      return bT - aT;
    });
    renderProjectHubList();
    renderFirebaseHealthProjectSelect();
    refreshClientProjectsPicker();
    refreshClientProjectsWorkspace();
    renderTimeCapacityPanel();
    fetchFirebaseHealthOnce().then(function () {
      if (healthSelectedProjectId) {
        return loadHealthForProject(healthSelectedProjectId);
      }
    });
    if (typeof window.renderAdminOverview === 'function') window.renderAdminOverview();
    if (typeof window.refreshPipelineBoard === 'function') window.refreshPipelineBoard();
  }

  function fetchAgencyProjectsOnce() {
    if (!rtdbReady()) return Promise.resolve();
    return window
      .rtdbGet(window.rtdbRef(window.rtdb, PATHS.projects))
      .then(function (snap) {
        applyAgencyProjectsFromVal(snap.val());
      })
      .catch(function (err) {
        console.warn('Project Hub: could not load agencyProjects', err);
      });
  }

  // ——— RTDB subscriptions (admin) ———
  function subscribeAgencyData() {
    if (!isAdmin()) return;

    if (!rtdbReady()) {
      if (agencySubscribeRetryCount < AGENCY_SUBSCRIBE_MAX_RETRIES) {
        agencySubscribeRetryCount += 1;
        if (agencySubscribeRetryTimer) clearTimeout(agencySubscribeRetryTimer);
        agencySubscribeRetryTimer = setTimeout(subscribeAgencyData, 150);
      }
      return;
    }

    agencySubscribeRetryCount = 0;
    if (agencySubscribeRetryTimer) {
      clearTimeout(agencySubscribeRetryTimer);
      agencySubscribeRetryTimer = null;
    }

    agencyUnsubs.forEach(function (u) { if (typeof u === 'function') u(); });
    agencyUnsubs = [];

    fetchAgencyProjectsOnce();

    agencyUnsubs.push(
      window.rtdbOnValue(window.rtdbRef(window.rtdb, PATHS.projects), function (snap) {
        agencyLoaded.projects = true;
        applyAgencyProjectsFromVal(snap.val());
      })
    );

    agencyUnsubs.push(
      window.rtdbOnValue(window.rtdbRef(window.rtdb, PATHS.maintenance), function (snap) {
        agencyLoaded.maintenance = true;
        var val = snap.val();
        agencyMaintenance = [];
        if (val && typeof val === 'object') {
          Object.keys(val).forEach(function (id) {
            agencyMaintenance.push(normalizeMaintenance(id, val[id]));
          });
        }
        renderMaintenanceList();
        refreshClientProjectsWorkspace();
        renderTimeCapacityPanel();
        if (typeof window.renderAdminOverview === 'function') window.renderAdminOverview();
      })
    );

    agencyUnsubs.push(
      window.rtdbOnValue(window.rtdbRef(window.rtdb, PATHS.timeEntries), function (snap) {
        agencyLoaded.timeEntries = true;
        applyTimeEntriesFromVal(snap.val());
      })
    );

    agencyUnsubs.push(
      window.rtdbOnValue(window.rtdbRef(window.rtdb, PATHS.referrals), function (snap) {
        agencyLoaded.referrals = true;
        var val = snap.val();
        agencyReferrals = [];
        if (val && typeof val === 'object') {
          Object.keys(val).forEach(function (id) {
            agencyReferrals.push(normalizeReferral(id, val[id]));
          });
        }
        renderReferralTable();
      })
    );

    agencyUnsubs.push(
      window.rtdbOnValue(window.rtdbRef(window.rtdb, PATHS.studioCosts), function (snap) {
        agencyLoaded.studioCosts = true;
        applyStudioCostsFromVal(snap.val());
      })
    );

    // Kit sales (Studio Costs). Admin-read only; written by the stripeKitWebhook function.
    agencyUnsubs.push(
      window.rtdbOnValue(window.rtdbRef(window.rtdb, PATHS.kitOrders), function (snap) {
        kitOrdersError = false;
        applyKitOrdersFromVal(snap.val());
      }, function (err) {
        console.warn('Kit orders:', err && err.message);
        kitOrdersError = true;
        applyKitOrdersFromVal(null);
      })
    );

    agencyUnsubs.push(
      window.rtdbOnValue(window.rtdbRef(window.rtdb, PATHS.studioDocs), function (snap) {
        agencyLoaded.studioDocs = true;
        applyStudioDocsFromVal(snap.val());
      })
    );

    agencyUnsubs.push(
      window.rtdbOnValue(window.rtdbRef(window.rtdb, PATHS.firebaseHealth), function (snap) {
        mergeHealthSnapshot(snap.val());
        refreshHealthUiAfterData(false);
      })
    );

    fetchFirebaseHealthOnce();
  }

  function unsubscribeAgencyData() {
    if (agencySubscribeRetryTimer) {
      clearTimeout(agencySubscribeRetryTimer);
      agencySubscribeRetryTimer = null;
    }
    agencySubscribeRetryCount = 0;
    agencyUnsubs.forEach(function (u) { if (typeof u === 'function') u(); });
    agencyUnsubs = [];
    agencyProjects = [];
    agencyMaintenance = [];
    agencyTimeEntries = [];
    agencyReferrals = [];
    agencyStudioCosts = [];
    kitOrders = null;
    agencyStudioDocs = [];
    closeOpsDocSheet();
    resetAgencyLoaded();
    studioCostsSeedAttempted = false;
    agencyHealthByProject = {};
    healthSelectedProjectId = '';
    closeCpClientDrawer();
    closeTcAddDrawer();
    renderProjectHubList();
    renderMaintenanceList();
    renderReferralTable();
    renderStudioCostsTable();
    renderTimeCapacityPanel();
    renderFirebaseHealthProjectSelect();
    clearHealthForm(true);
    refreshClientProjectsPicker();
  }

  function deliveryStageOf(row) {
    var s = String((row && row.deliveryStage) || 'demo').toLowerCase();
    if (s === 'converting' || s === 'client') return s;
    return 'demo';
  }

  function deliveryStageLabel(stage) {
    var s = deliveryStageOf({ deliveryStage: stage });
    if (s === 'converting') return 'Converting';
    if (s === 'client') return 'Client';
    return 'Demo';
  }

  function isPortfolioTemplate(p) {
    return !!(p && (p.isTemplate === true || p.isTemplate === 'true' || p.isTemplate === 1));
  }

  function getTemplatePortfolioList() {
    return getPortfolioList().filter(isPortfolioTemplate);
  }

  function findTemplateById(id) {
    if (!id) return null;
    return getPortfolioList().find(function (p) {
      return p.id === id;
    }) || null;
  }

  function copyDeliveryFields(existing) {
    existing = existing || {};
    return {
      demoBranch: String(existing.demoBranch || '').slice(0, 120),
      deliveryStage: deliveryStageOf(existing),
      clientRepoUrl: String(existing.clientRepoUrl || '').slice(0, 500),
      graduatedAt: existing.graduatedAt || null
    };
  }

  /** A client's own yearly discount, or null to follow the site rate. */
  function clientYearlyPct(v) {
    if (v === '' || v == null) return null;
    return window.CarePricing ? window.CarePricing.clampPct(v) : null;
  }

  function buildHubWritePayload(existing, overrides) {
    existing = existing || {};
    overrides = overrides || {};
    var base = {
      leadId: existing.leadId || '',
      clientName: existing.clientName || '',
      clientEmail: existing.clientEmail || '',
      title: existing.title || '',
      repoUrl: existing.repoUrl || '',
      expoUrl: existing.expoUrl || '',
      clientLogo: existing.clientLogo || '',
      appStoreUrl: existing.appStoreUrl || '',
      playStoreUrl: existing.playStoreUrl || '',
      firebaseProjectId: existing.firebaseProjectId || '',
      businessDocId: existing.businessDocId || '',
      portfolioProjectId: existing.portfolioProjectId || '',
      linktreeSlug: existing.linktreeSlug || '',
      notes: existing.notes || '',
      milestones: Array.isArray(existing.milestones) ? existing.milestones : [],
      enabledModules: Array.isArray(existing.enabledModules) ? existing.enabledModules.slice() : [],
      showMaintenanceInPortal: existing.showMaintenanceInPortal !== false,
      yearlyDiscountPct: clientYearlyPct(existing.yearlyDiscountPct),
      buildHoursEstimate: Math.max(0, Number(existing.buildHoursEstimate) || 0),
      buildHoursSpent: Math.max(0, Number(existing.buildHoursSpent) || 0),
      updatedAt: ts()
    };
    Object.assign(base, copyDeliveryFields(existing));
    Object.assign(base, copyPortalGuideFields(existing));
    Object.assign(base, overrides);
    if (overrides.deliveryStage != null) {
      base.deliveryStage = deliveryStageOf({ deliveryStage: overrides.deliveryStage });
    }
    return base;
  }

  function normalizeProject(id, row) {
    row = row || {};
    var milestones = Array.isArray(row.milestones) ? row.milestones : [];
    var guideFields = portalGuideFieldsFromList(normalizePortalGuides(row));
    return {
      id: id,
      leadId: String(row.leadId || ''),
      clientName: String(row.clientName || '').slice(0, 120),
      clientEmail: String(row.clientEmail || '').slice(0, 180),
      title: String(row.title || '').slice(0, 200),
      repoUrl: String(row.repoUrl || '').slice(0, 500),
      expoUrl: String(row.expoUrl || '').slice(0, 500),
      clientLogo: String(row.clientLogo || '').slice(0, 200),
      appStoreUrl: String(row.appStoreUrl || '').slice(0, 500),
      playStoreUrl: String(row.playStoreUrl || '').slice(0, 500),
      firebaseProjectId: String(row.firebaseProjectId || '').slice(0, 120),
      businessDocId: String(row.businessDocId || '').slice(0, 80),
      portfolioProjectId: String(row.portfolioProjectId || '').slice(0, 80),
      linktreeSlug: String(row.linktreeSlug || '').toLowerCase().slice(0, 60),
      demoBranch: String(row.demoBranch || '').slice(0, 120),
      deliveryStage: deliveryStageOf(row),
      clientRepoUrl: String(row.clientRepoUrl || '').slice(0, 500),
      graduatedAt: row.graduatedAt || null,
      notes: String(row.notes || '').slice(0, 4000),
      enabledModules: Array.isArray(row.enabledModules) ? row.enabledModules.slice(0, 12) : [],
      portalToken: String(row.portalToken || '').replace(/[^a-f0-9]/gi, '').slice(0, 64),
      portalExpiresAt: Number(row.portalExpiresAt) || 0,
      showMaintenanceInPortal: row.showMaintenanceInPortal !== false,
      yearlyDiscountPct: clientYearlyPct(row.yearlyDiscountPct),
      portalGuides: guideFields.portalGuides,
      portalCanvasDocUrl: guideFields.portalCanvasDocUrl,
      portalCanvasDocTitle: guideFields.portalCanvasDocTitle,
      buildHoursEstimate: Math.max(0, Number(row.buildHoursEstimate) || 0),
      buildHoursSpent: Math.max(0, Number(row.buildHoursSpent) || 0),
      milestones: milestones.map(function (m, i) {
        return {
          id: m.id || 'm' + i,
          label: String(m.label || '').slice(0, 120),
          done: !!m.done
        };
      }),
      updatedAt: row.updatedAt || null,
      createdAt: row.createdAt || null
    };
  }

  function defaultMilestones() {
    return [
      { id: 'm1', label: 'Template assigned', done: false },
      { id: 'm2', label: 'Demo branch created', done: false },
      { id: 'm3', label: 'Preview deployed (EAS)', done: false },
      { id: 'm4', label: 'Rebrand / copy pass', done: false },
      { id: 'm5', label: 'Deposit paid', done: false },
      { id: 'm6', label: 'Client codebase created', done: false },
      { id: 'm7', label: 'Client Firebase / launch', done: false }
    ];
  }

  function formatMaintTimestamp(value) {
    if (!value) return '';
    try {
      var d = new Date(value);
      if (isNaN(d.getTime())) return '';
      return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
    } catch (e) {
      return '';
    }
  }

  function inferMaintenancePlanStatus(row) {
    var ps = String((row && row.planStatus) || '').toLowerCase();
    if (ps === 'pending' || ps === 'active' || ps === 'none') return ps;
    if (row && (row.renewalDate || Number(row.hoursIncluded) > 0)) return 'active';
    return 'none';
  }

  function maintenanceTierDefaults(tier) {
    var t = String(tier || 'standard').toLowerCase();
    if (t === 'priority') {
      return { planTier: 'priority', slaHours: 3, hoursIncluded: 10 };
    }
    if (t === 'essential') {
      return { planTier: 'essential', slaHours: 120, hoursIncluded: 2 };
    }
    return { planTier: 'standard', slaHours: 48, hoursIncluded: 6 };
  }

  function normalizeMaintenance(id, row) {
    row = row || {};
    var normalized = {
      id: id,
      clientName: String(row.clientName || '').slice(0, 120),
      leadId: String(row.leadId || ''),
      projectId: String(row.projectId || ''),
      planTier: String(row.planTier || 'standard').slice(0, 40),
      planStatus: String(row.planStatus || '').toLowerCase().slice(0, 20),
      // Plans created before self-serve signup have no paymentStatus and are
      // already being billed, so a missing value means paid, not awaiting.
      paymentStatus: String(row.paymentStatus || 'paid').toLowerCase().slice(0, 20),
      billingPreference: String(row.billingPreference || 'monthly').slice(0, 20),
      planRequestedAt: row.planRequestedAt || null,
      hoursIncluded: Number(row.hoursIncluded) || 6,
      hoursUsed: Number(row.hoursUsed) || 0,
      renewalDate: String(row.renewalDate || ''),
      slaHours: Number(row.slaHours) || 48,
      promoPct: Number(row.promoPct) || 0,
      promoMonthsLeft: Math.max(0, Number(row.promoMonthsLeft) || 0),
      notes: String(row.notes || '').slice(0, 2000),
      tickets: Array.isArray(row.tickets) ? row.tickets : [],
      updatedAt: row.updatedAt || null
    };
    normalized.effectivePlanStatus = inferMaintenancePlanStatus(normalized);
    return normalized;
  }

  function normalizeReferral(id, row) {
    row = row || {};
    return {
      id: id,
      name: String(row.name || '').slice(0, 120),
      email: String(row.email || '').slice(0, 160),
      commissionPct: Math.min(100, Math.max(0, Number(row.commissionPct) || 10)),
      leadsReferred: Number(row.leadsReferred) || 0,
      notes: String(row.notes || '').slice(0, 1000),
      active: row.active !== false
    };
  }

  // ——— Project Hub ———
  function renderProjectHubList() {
    var list =
      document.querySelector('#admin-dashboard-content #project-hub-list') ||
      document.getElementById('project-hub-list');
    if (!list) return;
    if (!agencyLoaded.projects) {
      list.innerHTML = skeletonListHtml(3);
      return;
    }
    if (!agencyProjects.length) {
      list.innerHTML = '<p class="form-hint">No project hubs yet. Create one from a pipeline lead or here.</p>';
      return;
    }
    list.innerHTML = agencyProjects
      .map(function (p) {
        var done = p.milestones.filter(function (m) { return m.done; }).length;
        var total = p.milestones.length || 1;
        var stage = deliveryStageOf(p);
        var previewOn = !!(p.expoUrl && String(p.expoUrl).trim());
        return (
          '<li class="hub-list-item">' +
          '<button type="button" class="hub-list-item-open" data-hub-id="' + esc(p.id) + '" aria-label="Open project hub for ' + esc(p.clientName || p.title || 'Untitled') + '">' +
          '<span class="hub-list-item-main">' +
          '<strong class="hub-list-item-title">' + esc(p.clientName || p.title || 'Untitled') + '</strong>' +
          '<span class="hub-list-item-meta">' + done + '/' + total + ' milestones</span>' +
          '<span class="hub-list-item-badges">' +
          '<span class="hub-delivery-badge hub-delivery-badge--' + esc(stage) + '">' + esc(deliveryStageLabel(stage)) + '</span>' +
          (previewOn
            ? '<span class="hub-delivery-badge hub-delivery-badge--preview">Preview live</span>'
            : '<span class="hub-delivery-badge hub-delivery-badge--no-preview">No preview</span>') +
          '</span>' +
          '</span>' +
          '<span class="hub-list-chevron" aria-hidden="true"><ion-icon name="chevron-forward-outline"></ion-icon></span>' +
          '</button>' +
          '<button type="button" class="hub-list-btn hub-list-btn-delete" data-hub-delete="' + esc(p.id) + '" aria-label="Delete project hub">' +
          '<ion-icon name="trash-outline"></ion-icon></button>' +
          '</li>'
        );
      })
      .join('');
    list.querySelectorAll('.hub-list-item-open[data-hub-id]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        openProjectHubEditor(btn.getAttribute('data-hub-id'));
      });
    });
    list.querySelectorAll('[data-hub-delete]').forEach(function (btn) {
      btn.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        confirmDeleteProjectHub(btn.getAttribute('data-hub-delete'));
      });
    });
  }

  /** Ask first with the shared dialog (CwrUI), then delete. */
  async function confirmDeleteProjectHub(id) {
    if (!id) return;
    var p = agencyProjects.find(function (x) { return x.id === id; });
    var label = p ? (p.clientName || p.title || 'Untitled') : 'this project hub';
    var ok = await window.CwrUI.confirm({
      title: 'Delete project hub?',
      message: 'Permanently delete the project hub for “' + label + '”? Any client portal link for this hub will stop working. This cannot be undone.',
      confirmLabel: 'Delete',
      tone: 'danger'
    });
    if (!ok || !rtdbReady()) return;
    try {
      await performDeleteProjectHub(id);
      window.CwrUI.toast('Project hub deleted.', { tone: 'success' });
    } catch (err) {
      console.error(err);
      window.CwrUI.toast((err && err.message) || 'Could not delete project hub.', { tone: 'error' });
    }
  }

  async function performDeleteProjectHub(id) {
    if (!id || !rtdbReady()) return;
    var p = agencyProjects.find(function (x) { return x.id === id; });

    if (p && p.portalToken && typeof window.rtdbRemove === 'function') {
      await window.rtdbRemove(window.rtdbRef(window.rtdb, PATHS.clientPortals + '/' + p.portalToken));
    }
    await window.rtdbRemove(window.rtdbRef(window.rtdb, PATHS.projects + '/' + id));

    if (clientProjectsSelectedId === id) {
      clientProjectsSelectedId = '';
      closeCpClientDrawer();
    }

    var editorModal = document.getElementById('project-hub-editor-modal');
    var editId = document.getElementById('hub-edit-id');
    if (editorModal && editorModal.classList.contains('active') && editId && editId.value === id) {
      closeModal('project-hub-editor-modal');
    }

    refreshClientProjectsPicker();
  }

  function expandAllCpSectionsForHub(hubId) {
    cpSectionCollapseByHub[hubId] = {
      hub: true,
      guide: true,
      maintenance: true,
      health: true,
      pipeline: true,
      docs: true,
      portfolio: true
    };
  }

  function buildNewClientHubPayload(clientName, title, leadId) {
    return {
      leadId: leadId || '',
      clientName: String(clientName || '').trim(),
      clientEmail: '',
      title: String(title || '').trim(),
      repoUrl: '',
      expoUrl: '',
      firebaseProjectId: '',
      businessDocId: '',
      portfolioProjectId: '',
      demoBranch: '',
      deliveryStage: 'demo',
      clientRepoUrl: '',
      graduatedAt: null,
      notes: '',
      milestones: defaultMilestones(),
      enabledModules: [],
      showMaintenanceInPortal: true,
      portalGuides: [],
      portalCanvasDocUrl: '',
      portalCanvasDocTitle: 'Project guide',
      buildHoursEstimate: 0,
      buildHoursSpent: 0,
      updatedAt: ts()
    };
  }

  function setNewClientFormError(message) {
    var el = document.getElementById('new-client-form-error');
    if (!el) return;
    if (message) {
      el.textContent = message;
      el.hidden = false;
    } else {
      el.textContent = '';
      el.hidden = true;
    }
  }

  function openNewClientModal(options) {
    options = options || {};
    var leadEl = document.getElementById('new-client-lead-id');
    var nameEl = document.getElementById('new-client-name');
    var titleEl = document.getElementById('new-client-title');
    if (!nameEl || !titleEl) return;
    if (leadEl) leadEl.value = options.leadId || '';
    nameEl.value = options.clientName || '';
    titleEl.value = options.title || '';
    setNewClientFormError('');
    openModal('new-client-modal');
    window.setTimeout(function () {
      try {
        if (options.clientName && !options.title) titleEl.focus();
        else nameEl.focus();
      } catch (fe) {}
    }, 40);
  }

  async function createNewClientFromModal() {
    if (!rtdbReady()) {
      setNewClientFormError('Realtime Database is not ready. Try again in a moment.');
      return;
    }
    var nameEl = document.getElementById('new-client-name');
    var titleEl = document.getElementById('new-client-title');
    var leadEl = document.getElementById('new-client-lead-id');
    var createBtn = document.getElementById('new-client-create');
    if (!nameEl || !titleEl) return;
    var clientName = nameEl.value.trim();
    var title = titleEl.value.trim();
    var leadId = leadEl ? leadEl.value.trim() : '';
    if (!clientName) {
      setNewClientFormError('Enter a client name.');
      nameEl.focus();
      return;
    }
    if (!title) {
      setNewClientFormError('Enter a project title.');
      titleEl.focus();
      return;
    }
    setNewClientFormError('');
    if (createBtn) createBtn.disabled = true;
    try {
      var savedId = await saveProjectHubRecord('', buildNewClientHubPayload(clientName, title, leadId), false);
      closeModal('new-client-modal');
      if (savedId) {
        expandAllCpSectionsForHub(savedId);
        if (typeof window.adminActivateTab === 'function') window.adminActivateTab('client-projects');
        openClientProjectWorkspace(savedId);
        if (typeof window.renderAdminOverview === 'function') window.renderAdminOverview();
      }
    } catch (err) {
      console.error(err);
      setNewClientFormError((err && err.message) || 'Could not create client.');
    } finally {
      if (createBtn) createBtn.disabled = false;
    }
  }

  function initNewClientModal() {
    bindModalClose('new-client-modal', '.agency-modal-overlay', '.agency-modal-close');
    var cancelBtn = document.getElementById('new-client-cancel');
    if (cancelBtn && !cancelBtn.dataset.cpBound) {
      cancelBtn.dataset.cpBound = '1';
      cancelBtn.addEventListener('click', function () {
        closeModal('new-client-modal');
      });
    }
    var form = document.getElementById('new-client-form');
    if (form && !form.dataset.cpBound) {
      form.dataset.cpBound = '1';
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        createNewClientFromModal().catch(console.error);
      });
    }
  }

  var graduateModalSource = '';
  var graduateModalBound = false;

  function setGraduateClientFormError(message) {
    var el = document.getElementById('graduate-client-form-error');
    if (!el) return;
    if (message) {
      el.textContent = message;
      el.hidden = false;
    } else {
      el.textContent = '';
      el.hidden = true;
    }
  }

  function openGraduateClientModal(source, defaults) {
    defaults = defaults || {};
    var modal = document.getElementById('graduate-client-confirm-modal');
    var repoEl = document.getElementById('graduate-client-repo');
    var fbEl = document.getElementById('graduate-client-firebase');
    if (!modal || !repoEl || !fbEl) return;
    graduateModalSource = source || 'workspace';
    repoEl.value = defaults.repo || '';
    fbEl.value = defaults.firebase || '';
    setGraduateClientFormError('');
    if (modal.parentElement !== document.body) {
      document.body.appendChild(modal);
    }
    modal.classList.add('active');
    modal.setAttribute('aria-hidden', 'false');
    window.setTimeout(function () {
      try {
        repoEl.focus();
        repoEl.select();
      } catch (fe) {}
    }, 40);
  }

  function closeGraduateClientModal() {
    var modal = document.getElementById('graduate-client-confirm-modal');
    if (!modal) return;
    modal.classList.remove('active');
    modal.setAttribute('aria-hidden', 'true');
    graduateModalSource = '';
  }

  async function applyGraduateFromWorkspace(clientRepo, clientFb) {
    var hubId = clientProjectsSelectedId;
    if (!hubId || !rtdbReady()) throw new Error('No client selected.');
    var existing = getHubById(hubId);
    if (!existing) throw new Error('Client hub not found.');
    var stageEl = document.getElementById('cp-hub-delivery-stage');
    var clientRepoEl = document.getElementById('cp-hub-client-repo');
    var fbEl = document.getElementById('cp-hub-firebase');
    if (stageEl) stageEl.value = 'client';
    if (clientRepoEl) clientRepoEl.value = clientRepo;
    if (fbEl && clientFb) fbEl.value = clientFb;
    await saveHubFromClientWorkspace('hub');
    setCpFeedback('hub', 'Graduated to client stage.', false);
  }

  async function applyGraduateFromEditor(clientRepo, clientFb) {
    var stageEl = document.getElementById('hub-delivery-stage');
    var clientRepoEl = document.getElementById('hub-client-repo-url');
    var fbEl = document.getElementById('hub-firebase-id');
    if (stageEl) stageEl.value = 'client';
    updateHubEditorDeliveryLabels('client');
    if (clientRepoEl) clientRepoEl.value = clientRepo;
    if (fbEl && clientFb) fbEl.value = clientFb;
    await saveProjectHub();
  }

  async function confirmGraduateClientFromModal() {
    var repoEl = document.getElementById('graduate-client-repo');
    var fbEl = document.getElementById('graduate-client-firebase');
    var confirmBtn = document.getElementById('graduate-client-confirm');
    if (!repoEl || !fbEl) return;
    var clientRepo = String(repoEl.value || '').trim();
    var clientFb = String(fbEl.value || '').trim();
    setGraduateClientFormError('');
    if (confirmBtn) confirmBtn.disabled = true;
    try {
      if (graduateModalSource === 'editor') {
        await applyGraduateFromEditor(clientRepo, clientFb);
      } else {
        await applyGraduateFromWorkspace(clientRepo, clientFb);
      }
      closeGraduateClientModal();
    } catch (err) {
      console.error(err);
      setGraduateClientFormError((err && err.message) || 'Graduate failed.');
    } finally {
      if (confirmBtn) confirmBtn.disabled = false;
    }
  }

  function initGraduateClientModal() {
    if (graduateModalBound) return;
    var modal = document.getElementById('graduate-client-confirm-modal');
    if (!modal) return;
    graduateModalBound = true;

    var overlay = document.getElementById('graduate-client-confirm-overlay');
    var btnClose = document.getElementById('graduate-client-confirm-close');
    var btnCancel = document.getElementById('graduate-client-confirm-cancel');
    var btnConfirm = document.getElementById('graduate-client-confirm');

    function onClose() {
      closeGraduateClientModal();
    }
    if (overlay) overlay.addEventListener('click', onClose);
    if (btnClose) btnClose.addEventListener('click', onClose);
    if (btnCancel) btnCancel.addEventListener('click', onClose);
    if (btnConfirm) {
      btnConfirm.addEventListener('click', function () {
        confirmGraduateClientFromModal().catch(console.error);
      });
    }

    var repoEl = document.getElementById('graduate-client-repo');
    var fbEl = document.getElementById('graduate-client-firebase');
    function onEnter(e) {
      if (e.key !== 'Enter') return;
      e.preventDefault();
      confirmGraduateClientFromModal().catch(console.error);
    }
    if (repoEl) repoEl.addEventListener('keydown', onEnter);
    if (fbEl) fbEl.addEventListener('keydown', onEnter);

    document.addEventListener(
      'keydown',
      function graduateEsc(ev) {
        if (ev.key !== 'Escape') return;
        var m = document.getElementById('graduate-client-confirm-modal');
        if (!m || !m.classList.contains('active')) return;
        ev.stopImmediatePropagation();
        closeGraduateClientModal();
      },
      true
    );
  }

  function fillHubTemplateSelect(selectedId) {
    var sel = document.getElementById('hub-template-select');
    if (!sel) return;
    var templates = getTemplatePortfolioList();
    var opts =
      '<option value="">No template assigned…</option>' +
      templates
        .map(function (p) {
          var best =
            Array.isArray(p.bestFor) && p.bestFor.length
              ? ' — ' + p.bestFor.slice(0, 2).join(', ')
              : '';
          var selected = selectedId && selectedId === p.id ? ' selected' : '';
          return (
            '<option value="' +
            esc(p.id) +
            '"' +
            selected +
            '>' +
            esc(p.title || p.id) +
            esc(best) +
            '</option>'
          );
        })
        .join('');
    if (selectedId && !templates.some(function (p) { return p.id === selectedId; })) {
      var linked = findTemplateById(selectedId);
      opts +=
        '<option value="' +
        esc(selectedId) +
        '" selected>' +
        esc((linked && linked.title) || selectedId) +
        ' (not marked template)</option>';
    }
    sel.innerHTML = opts;
  }

  function updateHubEditorDeliveryLabels(stage) {
    stage = deliveryStageOf({ deliveryStage: stage });
    var repoLabel = document.getElementById('hub-repo-label');
    var fbLabel = document.getElementById('hub-firebase-label');
    var expoLabel = document.getElementById('hub-expo-label');
    if (repoLabel) {
      repoLabel.textContent =
        stage === 'client' ? 'Working / template repo URL' : 'Template / working repo URL';
    }
    if (fbLabel) {
      fbLabel.textContent =
        stage === 'client' ? 'Client Firebase project ID' : 'Demo Firebase project ID';
    }
    if (expoLabel) {
      expoLabel.textContent = stage === 'client' ? 'Live / Expo URL' : 'EAS preview URL';
    }
  }

  function applyTemplatePrefillFromSelect(selectEl, opts) {
    opts = opts || {};
    var templateId = selectEl ? selectEl.value.trim() : '';
    var template = findTemplateById(templateId);
    if (!template || !isPortfolioTemplate(template)) return;
    var stageEl = opts.stageEl || document.getElementById('hub-delivery-stage');
    var stage = deliveryStageOf({
      deliveryStage: stageEl ? stageEl.value : opts.stage || 'demo'
    });
    var repoEl = opts.repoEl || document.getElementById('hub-repo-url');
    var fbEl = opts.fbEl || document.getElementById('hub-firebase-id');
    if (stage === 'demo') {
      if (repoEl && template.templateRepoUrl && (!repoEl.value.trim() || opts.force)) {
        repoEl.value = template.templateRepoUrl;
      }
      if (fbEl && template.demoFirebaseProjectId && (!fbEl.value.trim() || opts.force)) {
        fbEl.value = template.demoFirebaseProjectId;
      }
    }
  }

  function openProjectHubEditor(id) {
    var p = agencyProjects.find(function (x) { return x.id === id; });
    if (!p && id !== 'new') return;
    if (id === 'new') {
      p = {
        id: '',
        leadId: '',
        clientName: '',
        clientEmail: '',
        title: '',
        repoUrl: '',
        expoUrl: '',
        firebaseProjectId: '',
        businessDocId: '',
        portfolioProjectId: '',
        demoBranch: '',
        deliveryStage: 'demo',
        clientRepoUrl: '',
        graduatedAt: null,
        notes: '',
        enabledModules: [],
        milestones: defaultMilestones()
      };
    }
    document.getElementById('hub-edit-id').value = p.id || '';
    document.getElementById('hub-lead-id').value = p.leadId || '';
    document.getElementById('hub-client-name').value = p.clientName || '';
    var hubClientEmail = document.getElementById('hub-client-email');
    if (hubClientEmail) hubClientEmail.value = p.clientEmail || '';
    document.getElementById('hub-title').value = p.title || '';
    document.getElementById('hub-repo-url').value = p.repoUrl || '';
    document.getElementById('hub-expo-url').value = p.expoUrl || '';
    var appStoreEl = document.getElementById('hub-app-store-url');
    if (appStoreEl) appStoreEl.value = p.appStoreUrl || '';
    var playStoreEl = document.getElementById('hub-play-store-url');
    if (playStoreEl) playStoreEl.value = p.playStoreUrl || '';
    document.getElementById('hub-firebase-id').value = p.firebaseProjectId || '';
    document.getElementById('hub-business-doc-id').value = p.businessDocId || '';
    var demoBranchEl = document.getElementById('hub-demo-branch');
    if (demoBranchEl) demoBranchEl.value = p.demoBranch || '';
    var clientRepoEl = document.getElementById('hub-client-repo-url');
    if (clientRepoEl) clientRepoEl.value = p.clientRepoUrl || '';
    var linktreeSlugEl = document.getElementById('hub-linktree-slug');
    if (linktreeSlugEl) linktreeSlugEl.value = p.linktreeSlug || '';
    var stageEl = document.getElementById('hub-delivery-stage');
    if (stageEl) stageEl.value = deliveryStageOf(p);
    fillHubTemplateSelect(p.portfolioProjectId || '');
    updateHubEditorDeliveryLabels(p.deliveryStage);
    document.getElementById('hub-notes').value = p.notes || '';
    renderHubMilestones(p.milestones);
    renderHubPortalLink(p);
    if (p.id && !p.portalToken) {
      backfillHubPortalLink(p);
    }
    openModal('project-hub-editor-modal');
  }

  function renderHubMilestones(milestones) {
    var wrap = document.getElementById('hub-milestones-list');
    if (!wrap) return;
    wrap.innerHTML = (milestones || []).map(function (m, i) {
      return (
        '<li class="hub-milestone">' +
        '<label class="custom-switch-label">' +
        '<input type="checkbox" class="custom-switch-input" data-milestone-idx="' + i + '" ' + (m.done ? 'checked' : '') + '>' +
        '<span class="custom-switch" aria-hidden="true"></span>' +
        '</label>' +
        '<input type="text" class="form-input hub-milestone-label" data-milestone-label-idx="' + i + '" value="' + esc(m.label) + '">' +
        '</li>'
      );
    }).join('');
  }

  function collectHubMilestonesFromDom() {
    var labels = document.querySelectorAll('#hub-milestones-list .hub-milestone-label');
    var checks = document.querySelectorAll('#hub-milestones-list input[type="checkbox"]');
    var out = [];
    labels.forEach(function (inp, i) {
      out.push({
        id: 'm' + i,
        label: inp.value.trim(),
        done: checks[i] ? checks[i].checked : false
      });
    });
    return out;
  }

  async function saveProjectHubRecord(id, payload, closeModalAfter) {
    if (!rtdbReady()) return null;
    var existing = id ? agencyProjects.find(function (x) { return x.id === id; }) : null;
    if (existing && existing.portalToken) {
      payload.portalToken = existing.portalToken;
      payload.portalExpiresAt = existing.portalExpiresAt || 0;
    }
    var savedId = id;
    if (id) {
      await window.rtdbSet(window.rtdbRef(window.rtdb, PATHS.projects + '/' + id), payload);
    } else {
      payload.createdAt = ts();
      var ref = window.rtdbPush(window.rtdbRef(window.rtdb, PATHS.projects));
      savedId = ref.key;
      await window.rtdbSet(ref, payload);
    }
    // Public projection for the /get/<id> install page: only the fields that
    // page shows, so crew never need read access to the full hub record.
    // Best-effort — a permission error must not fail the hub save.
    try {
      await window.rtdbSet(
        window.rtdbRef(window.rtdb, 'agencyInstallPages/' + savedId),
        {
          clientName: payload.clientName || '',
          title: payload.title || '',
          clientLogo: payload.clientLogo || '',
          expoUrl: payload.expoUrl || '',
          appStoreUrl: payload.appStoreUrl || '',
          playStoreUrl: payload.playStoreUrl || '',
          updatedAt: ts()
        }
      );
    } catch (e) {
      console.warn('Install page projection not written (rules not deployed?)', e);
    }

    // Link Tree slug → project index for the public linktreeShows function.
    var oldSlug = existing ? existing.linktreeSlug || '' : '';
    var newSlug = payload.linktreeSlug || '';
    if (oldSlug !== newSlug) {
      try {
        if (oldSlug) await window.rtdbSet(window.rtdbRef(window.rtdb, 'linktreeSites/' + oldSlug), null);
        if (newSlug) await window.rtdbSet(window.rtdbRef(window.rtdb, 'linktreeSites/' + newSlug), { projectId: savedId });
      } catch (e) {
        console.warn('Link Tree slug index not written (rules not deployed?)', e);
        if (window.CwrUI) window.CwrUI.toast('Saved, but the Link Tree slug did not link up. Deploy the database rules, then save again.', { tone: 'danger' });
      }
    }

    await fetchAgencyProjectsOnce();
    if (closeModalAfter) closeModal('project-hub-editor-modal');
    return savedId;
  }

  async function saveProjectHub() {
    if (!rtdbReady()) return;
    var id = document.getElementById('hub-edit-id').value.trim();
    var existing = id ? agencyProjects.find(function (x) { return x.id === id; }) : null;
    var templateSelect = document.getElementById('hub-template-select');
    var portfolioProjectId = templateSelect
      ? templateSelect.value.trim()
      : existing
        ? existing.portfolioProjectId || ''
        : '';
    var stageEl = document.getElementById('hub-delivery-stage');
    var deliveryStage = stageEl ? stageEl.value : 'demo';
    // Link Tree slug turns on "My shows" in the portal (functions/linktree-shows.js).
    var linktreeSlug = ((document.getElementById('hub-linktree-slug') || {}).value || '').trim().toLowerCase();
    if (linktreeSlug && !/^[a-z0-9][a-z0-9-]{1,58}$/.test(linktreeSlug)) {
      if (window.CwrUI) window.CwrUI.toast('Link Tree slug: lowercase letters, numbers and dashes only.', { tone: 'danger' });
      return;
    }
    var slugOwner = linktreeSlug && agencyProjects.find(function (x) { return x.linktreeSlug === linktreeSlug && x.id !== id; });
    if (slugOwner) {
      if (window.CwrUI) window.CwrUI.toast('That Link Tree slug is already used by ' + (slugOwner.clientName || 'another project') + '.', { tone: 'danger' });
      return;
    }
    var payload = buildHubWritePayload(existing || {}, {
      linktreeSlug: linktreeSlug,
      leadId: document.getElementById('hub-lead-id').value.trim(),
      clientName: document.getElementById('hub-client-name').value.trim(),
      clientEmail: (document.getElementById('hub-client-email') || {}).value.trim(),
      title: document.getElementById('hub-title').value.trim(),
      repoUrl: document.getElementById('hub-repo-url').value.trim(),
      expoUrl: document.getElementById('hub-expo-url').value.trim(),
      appStoreUrl: (document.getElementById('hub-app-store-url') || {}).value
        ? document.getElementById('hub-app-store-url').value.trim()
        : '',
      playStoreUrl: (document.getElementById('hub-play-store-url') || {}).value
        ? document.getElementById('hub-play-store-url').value.trim()
        : '',
      firebaseProjectId: document.getElementById('hub-firebase-id').value.trim(),
      businessDocId: document.getElementById('hub-business-doc-id').value.trim(),
      portfolioProjectId: portfolioProjectId,
      demoBranch: (document.getElementById('hub-demo-branch') || {}).value.trim(),
      deliveryStage: deliveryStage,
      clientRepoUrl: (document.getElementById('hub-client-repo-url') || {}).value.trim(),
      graduatedAt:
        deliveryStage === 'client'
          ? (existing && existing.graduatedAt) || ts()
          : existing
            ? existing.graduatedAt || null
            : null,
      notes: document.getElementById('hub-notes').value.trim(),
      milestones: collectHubMilestonesFromDom(),
      enabledModules: existing && Array.isArray(existing.enabledModules) ? existing.enabledModules.slice() : [],
      showMaintenanceInPortal: existing ? existing.showMaintenanceInPortal !== false : true
    });
    var savedId = await saveProjectHubRecord(id, payload, true);
    if (savedId) openClientProjectWorkspace(savedId);
  }

  async function graduateHubFromEditor() {
    var clientRepoEl = document.getElementById('hub-client-repo-url');
    var fbEl = document.getElementById('hub-firebase-id');
    openGraduateClientModal('editor', {
      repo: clientRepoEl ? clientRepoEl.value : '',
      firebase: fbEl ? fbEl.value : ''
    });
  }

  function initProjectHub() {
    var addBtn = document.getElementById('project-hub-add-btn');
    if (addBtn) addBtn.addEventListener('click', function () { openProjectHubEditor('new'); });
    bindModalClose('project-hub-editor-modal', '.agency-modal-overlay', '.agency-modal-close');
    var saveBtn = document.getElementById('hub-save-btn');
    if (saveBtn) saveBtn.addEventListener('click', function () { saveProjectHub().catch(console.error); });
    var portalBtn = document.getElementById('hub-generate-portal-btn');
    if (portalBtn) {
      portalBtn.addEventListener('click', function () {
        generateClientPortalLink(document.getElementById('hub-edit-id').value.trim());
      });
    }
    var graduateBtn = document.getElementById('hub-graduate-btn');
    if (graduateBtn && !graduateBtn.dataset.bound) {
      graduateBtn.dataset.bound = '1';
      graduateBtn.addEventListener('click', function () {
        graduateHubFromEditor().catch(console.error);
      });
    }
    var stageEl = document.getElementById('hub-delivery-stage');
    if (stageEl && !stageEl.dataset.bound) {
      stageEl.dataset.bound = '1';
      stageEl.addEventListener('change', function () {
        updateHubEditorDeliveryLabels(stageEl.value);
      });
    }
    var templateSel = document.getElementById('hub-template-select');
    if (templateSel && !templateSel.dataset.bound) {
      templateSel.dataset.bound = '1';
      templateSel.addEventListener('change', function () {
        applyTemplatePrefillFromSelect(templateSel, { force: true });
      });
    }
  }

  // ——— Case Study Generator ———
  function generateCaseStudy(projectId) {
    var list = getPortfolioList();
    var p = list.find(function (x) { return x.id === projectId; });
    if (!p) return { md: '', social: '' };
    var urls = [];
    if (Array.isArray(p.imageUrls) && p.imageUrls.length) urls = p.imageUrls;
    else if (p.imageUrl) urls = [p.imageUrl];
    var tech = Array.isArray(p.techTags) ? p.techTags.join(', ') : String(p.techTags || '');
    var best = Array.isArray(p.bestFor) ? p.bestFor.map(function (b) { return '- ' + b; }).join('\n') : '';
    var md =
      '# Case Study: ' + (p.title || 'Project') + '\n\n' +
      '## Overview\n' + (p.description || '') + '\n\n' +
      '## Tech stack\n' + tech + '\n\n' +
      '## Outcome\n' + (p.outcome || 'Delivered on time with a production-ready client experience.') + '\n\n' +
      (best ? '## Best for\n' + best + '\n\n' : '') +
      (p.projectUrl && p.projectUrl !== '#' ? '**Live demo:** ' + p.projectUrl + '\n' : '');
    var social =
      '🚀 ' + (p.title || 'New project') + ' — built with ' + (tech || 'React Native & Firebase') + '.\n\n' +
      (p.outcome ? p.outcome + '\n\n' : '') +
      'Need something similar? → rubenjimenez.dev #CodeWithRuben #Expo #Firebase';
    return { md: md, social: social };
  }

  function initCaseStudyGenerator() {
    var btn = document.getElementById('case-study-generate-btn');
    var select = document.getElementById('case-study-project-select');
    if (!btn || !select) return;

    function fillSelect() {
      var list = getPortfolioList();
      if (typeof window.setBusinessDocSelectOptions === 'function') {
        window.setBusinessDocSelectOptions(
          select,
          list.map(function (p) {
            return { value: p.id, label: p.title || p.id };
          }),
          { placeholder: 'Choose a portfolio project…', keepValue: true }
        );
      } else {
        select.innerHTML =
          '<option value="">Choose a portfolio project…</option>' +
          list.map(function (p) {
            return '<option value="' + esc(p.id) + '">' + esc(p.title || p.id) + '</option>';
          }).join('');
      }
    }
    fillSelect();
    window.addEventListener('portfolioProjectsLoaded', fillSelect);
    setTimeout(fillSelect, 2000);

    btn.addEventListener('click', function () {
      var id = select.value;
      if (!id) return;
      var out = generateCaseStudy(id);
      document.getElementById('case-study-output-md').value = out.md;
      document.getElementById('case-study-output-social').value = out.social;
      openModal('case-study-modal');
    });

    document.querySelectorAll('.agency-output-tab').forEach(function (tab) {
      tab.addEventListener('click', function () {
        document.querySelectorAll('.agency-output-tab').forEach(function (t) {
          t.classList.toggle('active', t === tab);
        });
        var which = tab.getAttribute('data-output');
        document.getElementById('case-study-output-md').hidden = which !== 'md';
        document.getElementById('case-study-output-social').hidden = which !== 'social';
      });
    });

    var copyMd = document.getElementById('case-study-copy-md');
    var copySocial = document.getElementById('case-study-copy-social');
    if (copyMd) {
      copyMd.addEventListener('click', function () {
        navigator.clipboard.writeText(document.getElementById('case-study-output-md').value);
      });
    }
    if (copySocial) {
      copySocial.addEventListener('click', function () {
        navigator.clipboard.writeText(document.getElementById('case-study-output-social').value);
      });
    }
    bindModalClose('case-study-modal', '.agency-modal-overlay', '.agency-modal-close');
  }

  // ——— Client Portal ———
  function randomToken() {
    var a = new Uint8Array(16);
    crypto.getRandomValues(a);
    return Array.from(a, function (b) { return b.toString(16).padStart(2, '0'); }).join('');
  }

  function normalizePortalCanvasDocUrl(url) {
    var s = String(url || '').trim();
    if (!s) return '';
    var match = s.match(/assets\/(?:docs\/)?[A-Za-z0-9._/-]+\.(?:md|pdf|canvas\.tsx)/i);
    if (match) return '/' + match[0].replace(/^\/+/, '');
    if (/^\.?\/?assets\//i.test(s)) return '/' + s.replace(/^\.?\//, '');
    return s;
  }

  var MAX_PORTAL_GUIDES = 8;

  function normalizePortalGuides(row) {
    row = row || {};
    var out = [];
    var seen = {};
    function pushGuide(url, title) {
      var normalized = normalizePortalCanvasDocUrl(url);
      if (!normalized || seen[normalized]) return;
      seen[normalized] = true;
      out.push({
        url: normalized.slice(0, 500),
        title: String(title || 'Project guide').trim().slice(0, 120) || 'Project guide'
      });
    }
    if (Array.isArray(row.portalGuides)) {
      row.portalGuides.forEach(function (g) {
        if (!g || typeof g !== 'object') return;
        pushGuide(g.url || g.portalCanvasDocUrl, g.title || g.portalCanvasDocTitle);
      });
    }
    if (!out.length && row.portalCanvasDocUrl) {
      pushGuide(row.portalCanvasDocUrl, row.portalCanvasDocTitle);
    }
    return out.slice(0, MAX_PORTAL_GUIDES);
  }

  function portalGuideFieldsFromList(guides) {
    var list = Array.isArray(guides) ? guides.slice(0, MAX_PORTAL_GUIDES) : [];
    return {
      portalGuides: list,
      portalCanvasDocUrl: list[0] ? list[0].url : '',
      portalCanvasDocTitle: list[0] ? list[0].title : 'Project guide'
    };
  }

  function copyPortalGuideFields(existing) {
    return portalGuideFieldsFromList(normalizePortalGuides(existing || {}));
  }

  function clientPortalUrl(token) {
    var base = String(window.PORTFOLIO_PUBLIC_ORIGIN || location.origin || '').replace(/\/$/, '');
    return base + '/portal.html?token=' + encodeURIComponent(token);
  }

  /** The portal link opening straight on one guide: …&guide=platform-guide (openGuideFromLink in client-portal.js). */
  function clientGuideUrl(token, guideUrl) {
    var name = String(guideUrl || '').split(/[?#]/)[0].split('/').pop().replace(/\.(md|pdf)$/i, '').toLowerCase();
    return clientPortalUrl(token) + (name ? '&guide=' + encodeURIComponent(name) : '');
  }

  function formatPortalExpiry(expiresAt) {
    if (!expiresAt) return '';
    try {
      return new Date(expiresAt).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
    } catch (e) {
      return '';
    }
  }

  async function backfillHubPortalLink(project) {
    if (!project || !project.id || !rtdbReady()) return;
    try {
      var snap = await window.rtdbGet(window.rtdbRef(window.rtdb, PATHS.clientPortals));
      var val = snap.val();
      if (!val || typeof val !== 'object') return;
      var now = Date.now();
      var bestToken = '';
      var bestExpires = 0;
      Object.keys(val).forEach(function (tok) {
        var row = val[tok];
        if (!row || row.projectId !== project.id) return;
        if (row.expiresAt && row.expiresAt < now) return;
        if (!bestToken || (row.expiresAt || 0) > bestExpires) {
          bestToken = tok;
          bestExpires = row.expiresAt || 0;
        }
      });
      if (!bestToken) return;
      project.portalToken = bestToken;
      project.portalExpiresAt = bestExpires;
      await window.rtdbUpdate(window.rtdbRef(window.rtdb, PATHS.projects + '/' + project.id), {
        portalToken: bestToken,
        portalExpiresAt: bestExpires,
        updatedAt: ts()
      });
      renderHubPortalLink(project);
    } catch (e) {
      console.warn('Portal link backfill failed', e);
    }
  }

  function renderHubPortalLink(project) {
    var out = document.getElementById('hub-portal-link-out');
    if (!out) return;

    var token = project && project.portalToken;
    var expires = project && project.portalExpiresAt;
    if (!token || (expires && expires < Date.now())) {
      out.hidden = true;
      out.innerHTML = '';
      return;
    }

    var url = clientPortalUrl(token);
    var expiryLabel = formatPortalExpiry(expires);
    out.hidden = false;
    out.className = 'hub-portal-link-box';
    out.innerHTML =
      '<span class="hub-portal-link-label">Client link' + (expiryLabel ? ' · expires ' + esc(expiryLabel) : ' (90 days)') + '</span>' +
      '<a class="hub-portal-link-url" href="' + esc(url) + '" target="_blank" rel="noopener">' + esc(url) + '</a>' +
      '<div class="cp-hub-portal-actions">' +
      '<button type="button" class="btn btn-secondary btn-sm" id="hub-portal-copy-btn">Copy link</button>' +
      '<button type="button" class="btn btn-primary btn-sm" id="hub-portal-email-btn">Email portal link</button>' +
      '<button type="button" class="btn btn-secondary btn-sm" id="hub-invite-schedule-btn">Invite to schedule</button>' +
      '</div>';
    var copyBtn = document.getElementById('hub-portal-copy-btn');
    if (copyBtn) {
      copyBtn.onclick = function () {
        navigator.clipboard.writeText(url).catch(function () {});
      };
    }
    var emailBtn = document.getElementById('hub-portal-email-btn');
    if (emailBtn) {
      emailBtn.onclick = function () {
        var hubId = (document.getElementById('hub-edit-id') || {}).value.trim();
        var hub = hubId ? getHubById(hubId) : project;
        if (hub) {
          emailPortalLinkToClient(hub)
            .then(function () {
              window.CwrUI.toast('Portal link emailed to ' + (hub.clientEmail || 'client') + '.', { tone: 'success' });
            })
            .catch(function (err) {
              window.CwrUI.toast((err && err.message) || 'Could not send portal email.', { tone: 'error' });
            });
        }
      };
    }
    var inviteBtn = document.getElementById('hub-invite-schedule-btn');
    if (inviteBtn) {
      inviteBtn.onclick = function () {
        var hubId = (document.getElementById('hub-edit-id') || {}).value.trim();
        var hub = hubId ? getHubById(hubId) : project;
        if (!hub) return;
        var schedName = String(hub.clientName || '').trim();
        var schedEmail = String(hub.clientEmail || '').trim();
        var openInvite = function (callTypeId) {
          var schedLink =
            typeof window.buildScheduleInviteUrl === 'function'
              ? window.buildScheduleInviteUrl({
                  name: schedName,
                  email: schedEmail,
                  hubId: hub.id || hubId,
                  type: callTypeId || ''
                })
              : String(window.PORTFOLIO_PUBLIC_ORIGIN || location.origin || '').replace(/\/$/, '') + '/schedule';
          if (typeof window.openAdminClientEmailCompose === 'function') {
            window.openAdminClientEmailCompose({
              name: schedName,
              email: schedEmail,
              link: schedLink,
              templateId: 'schedule-call',
              nextStep: 'Book a slot that works for you',
              hubId: hub.id || hubId,
              callTypeId: callTypeId || ''
            });
          }
        };
        if (typeof window.getDefaultScheduleCallType === 'function') {
          window.getDefaultScheduleCallType().then(function (ct) {
            openInvite(ct && ct.id ? ct.id : '');
          }).catch(function () {
            openInvite('');
          });
        } else {
          openInvite('');
        }
      };
    }
  }

  function isClientEmailValid(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || '').trim());
  }

  async function emailPortalLinkToClient(hub) {
    if (!hub || !hub.portalToken) {
      throw new Error('Generate a client portal link first.');
    }
    if (hub.portalExpiresAt && hub.portalExpiresAt < Date.now()) {
      throw new Error('Portal link expired — regenerate the link first.');
    }
    var email = String(hub.clientEmail || '').trim();
    if (!isClientEmailValid(email)) {
      throw new Error('Add a valid client email on the hub, then save.');
    }
    if (typeof sendPortfolioEmailRequest !== 'function') {
      throw new Error('Email API is not configured.');
    }
    var url = clientPortalUrl(hub.portalToken);
    await sendPortfolioEmailRequest(
      {
        type: 'portal_invite',
        payload: {
          to_email: email,
          to_name: String(hub.clientName || 'there').trim(),
          portal_url: url,
          project_title: String(hub.title || hub.clientName || 'your project').trim(),
          from_name: 'Ruben Jimenez'
        }
      },
      { requireAdmin: true }
    );
  }

  async function generateClientPortalLink(projectId) {
    if (!projectId || !rtdbReady()) {
      window.CwrUI.toast('Save the project hub first.', { tone: 'error' });
      return;
    }
    var existing = agencyProjects.find(function (x) { return x.id === projectId; });
    var token = randomToken();
    var expires = Date.now() + 90 * 24 * 60 * 60 * 1000;

    if (existing && existing.portalToken && typeof window.rtdbRemove === 'function') {
      try {
        await window.rtdbRemove(window.rtdbRef(window.rtdb, PATHS.clientPortals + '/' + existing.portalToken));
      } catch (e) {
        console.warn('Could not remove previous portal token', e);
      }
    }

    await window.rtdbSet(window.rtdbRef(window.rtdb, PATHS.clientPortals + '/' + token), {
      projectId: projectId,
      expiresAt: expires,
      createdAt: ts()
    });

    var portalFields = { portalToken: token, portalExpiresAt: expires, updatedAt: ts() };
    await window.rtdbUpdate(window.rtdbRef(window.rtdb, PATHS.projects + '/' + projectId), portalFields);

    if (existing) {
      existing.portalToken = token;
      existing.portalExpiresAt = expires;
    }

    renderHubPortalLink({ portalToken: token, portalExpiresAt: expires });
    navigator.clipboard.writeText(clientPortalUrl(token)).catch(function () {});
  }

  // ——— Maintenance ———
  function renderMaintenanceList() {
    var list = document.getElementById('maintenance-list');
    if (!list) return;
    if (!agencyLoaded.maintenance) {
      list.innerHTML = skeletonListHtml(3);
      return;
    }
    if (!agencyMaintenance.length) {
      list.innerHTML = '<p class="form-hint">No maintenance clients yet.</p>';
      return;
    }
    list.innerHTML = agencyMaintenance
      .map(function (m) {
        return (
          '<li class="hub-list-item">' +
          '<button type="button" class="hub-list-item-open" data-maint-id="' + esc(m.id) + '" aria-label="Open maintenance for ' + esc(m.clientName) + '">' +
          '<span class="hub-list-item-main">' +
          '<strong class="hub-list-item-title">' + esc(m.clientName) + '</strong>' +
          '<span class="hub-list-item-meta">' +
          (m.effectivePlanStatus === 'pending'
            ? '<span class="cp-maint-pending-badge">Pending</span> · ' + esc(m.planTier || 'standard') + ' · ' + esc(m.billingPreference || 'monthly')
            : m.hoursUsed + '/' + m.hoursIncluded + ' hrs · SLA ' + m.slaHours + 'h') +
          '</span>' +
          '</span>' +
          '<span class="hub-list-chevron" aria-hidden="true"><ion-icon name="chevron-forward-outline"></ion-icon></span>' +
          '</button>' +
          '<button type="button" class="hub-list-btn hub-list-btn-delete" data-maint-delete="' + esc(m.id) + '" aria-label="Delete maintenance client">' +
          '<ion-icon name="trash-outline"></ion-icon></button>' +
          '</li>'
        );
      })
      .join('');
    list.querySelectorAll('.hub-list-item-open[data-maint-id]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        openMaintenanceEditor(btn.getAttribute('data-maint-id'));
      });
    });
    list.querySelectorAll('[data-maint-delete]').forEach(function (btn) {
      btn.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        confirmDeleteMaintenance(btn.getAttribute('data-maint-delete'));
      });
    });
  }

  /** Ask first with the shared dialog (CwrUI), then delete. */
  async function confirmDeleteMaintenance(id) {
    if (!id) return;
    var m = agencyMaintenance.find(function (x) { return x.id === id; });
    var label = m ? (m.clientName || 'this client') : 'this client';
    var ok = await window.CwrUI.confirm({
      title: 'Delete maintenance client?',
      message: 'Permanently delete maintenance record for “' + label + '”? This cannot be undone.',
      confirmLabel: 'Delete',
      tone: 'danger'
    });
    if (!ok || !rtdbReady()) return;
    try {
      await performDeleteMaintenance(id);
      window.CwrUI.toast('Maintenance client deleted.', { tone: 'success' });
    } catch (err) {
      console.error(err);
      window.CwrUI.toast((err && err.message) || 'Could not delete maintenance client.', { tone: 'error' });
    }
  }

  async function performDeleteMaintenance(id) {
    if (!id || !rtdbReady()) return;
    await window.rtdbRemove(window.rtdbRef(window.rtdb, PATHS.maintenance + '/' + id));

    var editorModal = document.getElementById('maintenance-editor-modal');
    var editId = document.getElementById('maint-edit-id');
    if (editorModal && editorModal.classList.contains('active') && editId && editId.value === id) {
      closeModal('maintenance-editor-modal');
    }

    if (clientProjectsSelectedId) renderClientProjectsWorkspace();
  }

  function openMaintenanceEditor(id) {
    var m = agencyMaintenance.find(function (x) { return x.id === id; });
    if (!m && id !== 'new') return;
    if (id === 'new') {
      m = {
        id: '',
        clientName: '',
        leadId: '',
        projectId: '',
        planTier: 'standard',
        planStatus: 'active',
        billingPreference: 'monthly',
        hoursIncluded: 6,
        hoursUsed: 0,
        renewalDate: '',
        slaHours: 48,
        notes: ''
      };
    }
    document.getElementById('maint-edit-id').value = m.id || '';
    document.getElementById('maint-client-name').value = m.clientName || '';
    document.getElementById('maint-hours-included').value = m.hoursIncluded;
    document.getElementById('maint-hours-used').value = m.hoursUsed;
    document.getElementById('maint-renewal').value = m.renewalDate || '';
    document.getElementById('maint-sla').value = m.slaHours;
    document.getElementById('maint-notes').value = m.notes || '';
    openModal('maintenance-editor-modal');
  }

  async function saveMaintenance() {
    if (!rtdbReady()) return;
    var id = document.getElementById('maint-edit-id').value.trim();
    var existing = id ? agencyMaintenance.find(function (x) { return x.id === id; }) : null;
    var payload = {
      clientName: document.getElementById('maint-client-name').value.trim(),
      hoursIncluded: Number(document.getElementById('maint-hours-included').value) || 6,
      hoursUsed: Number(document.getElementById('maint-hours-used').value) || 0,
      renewalDate: document.getElementById('maint-renewal').value,
      slaHours: Number(document.getElementById('maint-sla').value) || 48,
      notes: document.getElementById('maint-notes').value.trim(),
      updatedAt: ts()
    };
    if (existing) {
      payload.planTier = existing.planTier;
      payload.planStatus = existing.planStatus || existing.effectivePlanStatus || 'active';
      payload.paymentStatus = existing.paymentStatus || 'paid';
      payload.billingPreference = existing.billingPreference || 'monthly';
      payload.planRequestedAt = existing.planRequestedAt || null;
      payload.projectId = existing.projectId || '';
      payload.leadId = existing.leadId || '';
    } else {
      payload.planTier = 'standard';
      payload.planStatus = 'active';
      payload.billingPreference = 'monthly';
    }
    if (id) {
      await window.rtdbSet(window.rtdbRef(window.rtdb, PATHS.maintenance + '/' + id), payload);
    } else {
      payload.createdAt = ts();
      payload.tickets = [];
      var ref = window.rtdbPush(window.rtdbRef(window.rtdb, PATHS.maintenance));
      await window.rtdbSet(ref, payload);
    }
    closeModal('maintenance-editor-modal');
  }

  function initMaintenance() {
    var add = document.getElementById('maintenance-add-btn');
    if (add) add.addEventListener('click', function () { openMaintenanceEditor('new'); });
    bindModalClose('maintenance-editor-modal', '.agency-modal-overlay', '.agency-modal-close');
    var save = document.getElementById('maint-save-btn');
    if (save) save.addEventListener('click', function () { saveMaintenance().catch(console.error); });
    initCarePricingSettings();
  }

  // ——— Care plan pricing (site-wide yearly discount + new-client promo) ———
  function readCarePricingForm() {
    function num(id) { return (document.getElementById(id) || {}).value; }
    return {
      yearlyDiscountPct: num('care-pricing-yearly'),
      promo: {
        enabled: !!(document.getElementById('care-pricing-promo-enabled') || {}).checked,
        months: num('care-pricing-promo-months'),
        pct: num('care-pricing-promo-pct')
      }
    };
  }

  function fillCarePricingForm(cfg) {
    var set = function (id, v) { var el = document.getElementById(id); if (el) el.value = v; };
    set('care-pricing-yearly', cfg.yearlyDiscountPct);
    set('care-pricing-promo-months', cfg.promo.months);
    set('care-pricing-promo-pct', cfg.promo.pct);
    var en = document.getElementById('care-pricing-promo-enabled');
    if (en) en.checked = !!cfg.promo.enabled;
    renderCarePricingPreview();
  }

  /** Shows the prices a save would publish, before saving. */
  function renderCarePricingPreview() {
    var out = document.getElementById('care-pricing-preview');
    var CP = window.CarePricing;
    if (!out || !CP) return;
    var form = readCarePricingForm();
    var pct = CP.clampPct(form.yearlyDiscountPct);
    if (pct === null) {
      out.textContent = 'Yearly discount must be between 0 and 90%.';
      return;
    }
    var parts = CP.TIERS.map(function (t) {
      var q = CP.quote(t, pct);
      return t.charAt(0).toUpperCase() + t.slice(1) + ' ' + CP.money(q.annual) + '/yr (save ' + CP.money(q.save) + ')';
    });
    var text = 'Yearly at ' + CP.pctLabel(pct) + ': ' + parts.join(' · ') + '.';
    if (form.promo.enabled) {
      var pp = CP.clampPct(form.promo.pct) || 0;
      var months = Math.round(Number(form.promo.months)) || 0;
      var promoParts = CP.TIERS.map(function (t) {
        return CP.money(Math.ceil((CP.MONTHLY[t] * (1000 - pp * 10)) / 1000 - 1e-9)) + '/mo';
      });
      text += ' Promo: first ' + months + ' month' + (months === 1 ? '' : 's') + ' at ' + CP.pctLabel(pp) + ' off monthly — ' + promoParts.join(' · ') + '.';
    }
    out.textContent = text;
  }

  // ——— Package prices + offers (Pricing tab) ———
  // Regular prices and limited-time offers save together; see care-pricing.js.
  // One short line per package; an offer's fields open under its row only while
  // its switch is on (switching off keeps the numbers), so nothing scrolls sideways.

  /** "Nov 9" from "2026-11-09", read as a local date. */
  function offerShortDate(key) {
    var d = String(key || '').split('-');
    return new Date(Number(d[0]), Number(d[1]) - 1, Number(d[2])).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  }

  /** What the saved offer is doing on the site now; '' when it's off. */
  function packageOfferStatus(PP, id) {
    var o = PP.offers[id] || {};
    var live = PP.activeOffer(id);
    if (live) {
      var bits = ['Live'];
      if (live.endsAt) bits.push('ends ' + offerShortDate(live.endsAt));
      if (live.spots) bits.push(live.spotsLeft + (live.spotsLeft === 1 ? ' spot left' : ' spots left'));
      if (bits.length === 1) bits.push('no end set');
      return bits.join(' · ');
    }
    if (!o.enabled) return '';
    if (o.spots && o.claimed >= o.spots) return 'Ended · all spots claimed';
    if (o.endsAt && o.endsAt < new Date().toISOString().slice(0, 10)) return 'Ended · past end date';
    return 'Not live · check price';
  }

  function renderPackageOffersTable() {
    var table = document.getElementById('package-offers-table');
    var PP = window.PackagePricing;
    if (!table || !PP) return;
    // Pricing-page packages first (Link Tree, Starter, Business, Premium), then
    // the ones that never show on the pricing page (scoped builds, retired).
    var onPage = PP.PACKAGES.filter(function (p) { return (p.offerable || p.monthly) && !p.retired; });
    var offPage = PP.PACKAGES.filter(function (p) { return !(p.offerable || p.monthly) || p.retired; });
    // Monthly package (Link Tree): three tiers, each with a monthly and a yearly price.
    var monthlyRowHtml = function (p) {
      var tiers = [['Foundation', 'monthly', 'price', 'yearly'], ['Enhanced', 'mid', 'mid', 'midYearly'], ['Premium', 'max', 'max', 'maxYearly']];
      var input = function (field, value, label) {
        return '<input class="form-input" type="number" min="1" step="1" data-field="' + field + '" value="' + (value || '') +
          '" aria-label="' + esc(p.name + ' ' + label) + '">';
      };
      return (
        '<div class="package-offers-row package-offers-row--monthly" data-package="' + esc(p.id) + '" data-monthly="1">' +
        '<div class="package-offers-name">' + esc(p.name) + '<span class="package-offers-sub">Monthly · no setup fee</span></div>' +
        '<div class="package-offers-tiers">' +
          tiers.map(function (t) {
            return '<div class="package-offers-tier">' +
              '<span class="package-offers-tier-name">' + t[0] + '</span>' +
              '<label class="package-offers-field"><span>Monthly $</span>' + input(t[1], p[t[2]], t[0] + ' monthly price') + '</label>' +
              '<label class="package-offers-field"><span>Yearly $</span>' + input(t[3], p[t[3]], t[0] + ' yearly price') + '</label>' +
              '</div>';
          }).join('') +
        '</div>' +
        '<div class="package-offers-na">Monthly plan · no limited-time offer. The Services card shows Foundation–Premium per month.</div>' +
        '</div>'
      );
    };
    var rowHtml = function (p) {
      if (p.monthly) return monthlyRowHtml(p);
      var range = !!PP.DEFAULT_PRICES[p.id].max;
      var head =
        '<div class="package-offers-name">' + esc(p.name) + '</div>' +
        '<div class="package-offers-price' + (range ? ' is-range' : '') + '">' +
        '<input class="form-input" type="number" min="1" step="1" data-field="regular" value="' + p.price + '" aria-label="' +
        esc(p.name) + (range ? ' price from' : ' regular price') + '">' +
        (range
          ? '<span aria-hidden="true">to</span><input class="form-input" type="number" min="1" step="1" data-field="regularMax" value="' +
            (p.max || '') + '" aria-label="' + esc(p.name) + ' price to">'
          : '') +
        '</div>';
      if (!p.offerable) {
        return (
          '<div class="package-offers-row' + (p.retired ? ' is-retired' : '') + '" data-package="' + esc(p.id) + '">' + head +
          '<div class="package-offers-na">' + (p.retired
            ? 'Retired · not on the pricing page or offered; kept so older leads and proposals still read right'
            : 'Scoped per client, so no limited-time offer') + '</div>' +
          '</div>'
        );
      }
      var o = PP.offers[p.id] || {};
      var status = packageOfferStatus(PP, p.id);
      var field = function (label, input) {
        return '<label class="package-offers-field"><span>' + label + '</span>' + input + '</label>';
      };
      return (
        '<div class="package-offers-row" data-package="' + esc(p.id) + '">' + head +
        '<div class="package-offers-offer">' +
          '<label class="custom-switch-label package-offers-on">' +
            '<input type="checkbox" class="custom-switch-input" data-field="enabled"' + (o.enabled ? ' checked' : '') +
            ' aria-label="' + esc(p.name) + ' limited-time offer">' +
            '<span class="custom-switch" aria-hidden="true"></span>' +
            '<span data-offer-state>' + (o.enabled ? 'On' : 'Off') + '</span>' +
          '</label>' +
          (status ? '<span class="package-offers-status' + (PP.activeOffer(p.id) ? ' is-live' : '') + '">' + esc(status) + '</span>' : '') +
        '</div>' +
        '<div class="package-offers-box"' + (o.enabled ? '' : ' hidden') + '>' +
          field('Offer price', '<input class="form-input" type="number" min="1" step="1" data-field="price" placeholder="Offer $" value="' + (o.price || '') + '" aria-label="' + esc(p.name) + ' offer price">') +
          field('Ends', '<input class="form-input" type="date" data-field="endsAt" value="' + esc(o.endsAt || '') + '" aria-label="' + esc(p.name) + ' offer end date">') +
          field('Spots', '<input class="form-input" type="number" min="0" step="1" data-field="spots" placeholder="No limit" value="' + (o.spots || '') + '" aria-label="' + esc(p.name) + ' spots">') +
          field('Claimed', '<input class="form-input" type="number" min="0" step="1" data-field="claimed" value="' + (o.claimed || 0) + '" aria-label="' + esc(p.name) + ' spots claimed">') +
        '</div>' +
        '</div>'
      );
    };
    table.innerHTML =
      '<p class="package-offers-group">On the pricing page and compare table</p>' +
      '<div class="package-offers-head" aria-hidden="true"><span>Package</span><span>Price</span><span>Limited-time offer</span></div>' +
      onPage.map(rowHtml).join('') +
      (offPage.length
        ? '<p class="package-offers-group">Not on the pricing page</p>' + offPage.map(rowHtml).join('')
        : '');
    renderPackageFilesNotice();
  }

  function readPackagePricingTable() {
    var PP = window.PackagePricing;
    var prices = {};
    var offers = {};
    document.querySelectorAll('#package-offers-table [data-package]').forEach(function (tr) {
      var id = tr.getAttribute('data-package');
      var get = function (f) { return tr.querySelector('[data-field="' + f + '"]'); };
      if (tr.getAttribute('data-monthly') === '1') {
        prices[id] = {};
        ['monthly', 'mid', 'max', 'yearly', 'midYearly', 'maxYearly'].forEach(function (f) { prices[id][f] = get(f).value; });
        return;
      }
      prices[id] = { price: get('regular').value };
      if (get('regularMax')) prices[id].max = get('regularMax').value;
      if (!get('enabled')) return;
      offers[id] = {
        enabled: !!get('enabled').checked,
        price: get('price').value,
        endsAt: get('endsAt').value,
        spots: get('spots').value,
        claimed: get('claimed').value
      };
    });
    // Packages without offer inputs keep whatever is stored for them.
    if (PP) Object.keys(PP.offers).forEach(function (id) { if (!offers[id]) offers[id] = PP.offers[id]; });
    return { prices: prices, offers: offers };
  }

  /** The site files carry the prices the code shipped with; say when they're behind. */
  function renderPackageFilesNotice() {
    var el = document.getElementById('package-files-notice');
    var PP = window.PackagePricing;
    if (!el || !PP || typeof PP.filesBehind !== 'function') return;
    var behind = PP.filesBehind();
    el.hidden = !behind.length;
    el.innerHTML = behind.length
      ? 'Live on the site now. The site files (llms.txt and the text search engines read) still show ' +
        behind.map(function (b) { return esc(b.name) + ' ' + esc(b.files) + ' (live: ' + esc(b.live) + ')'; }).join(', ') +
        '. Before your next push, run <code>node scripts/sync-prices.mjs</code>.'
      : '';
  }

  function initPackageOffersSettings() {
    var section = document.getElementById('package-offers-section');
    if (!section || section.dataset.bound || !window.PackagePricing) return;
    section.dataset.bound = '1';
    renderPackageOffersTable();
    window.PackagePricing.load().then(renderPackageOffersTable).catch(function () {});
    // The switch opens or closes the row's offer fields; the numbers stay either way.
    section.addEventListener('change', function (e) {
      var sw = e.target.closest('[data-field="enabled"]');
      var row = sw && sw.closest('[data-package]');
      if (!row) return;
      var box = row.querySelector('.package-offers-box');
      var state = row.querySelector('[data-offer-state]');
      if (box) box.hidden = !sw.checked;
      if (state) state.textContent = sw.checked ? 'On' : 'Off';
      var price = row.querySelector('[data-field="price"]');
      if (sw.checked && price) price.focus();
    });
    var btn = document.getElementById('package-offers-save');
    var feedback = document.getElementById('package-offers-feedback');
    if (!btn) return;
    btn.addEventListener('click', async function () {
      var PP = window.PackagePricing;
      var next = readPackagePricingTable();
      var errors = PP.validatePricing(next.prices, next.offers);
      if (errors.length) {
        if (feedback) feedback.textContent = errors.join(' ');
        return;
      }
      var before = PP.PACKAGES.map(function (p) { return { id: p.id, name: p.name, price: p.price, max: p.max || 0 }; });
      btn.disabled = true;
      if (feedback) feedback.textContent = 'Saving…';
      try {
        await PP.savePricing(next.prices, next.offers);
        renderPackageOffersTable();
        if (feedback) {
          feedback.textContent = PP.filesBehind().length
            ? 'Saved. Live on the site, scripts and proposals now; the site files update on your next push.'
            : 'Saved. Live on the site, scripts and proposals.';
        }
        var changes = priceChanges(before, PP);
        if (changes.length) openPackageContentReview(changes).catch(console.error);
      } catch (err) {
        console.error(err);
        if (feedback) feedback.textContent = (err && err.message) || 'Save failed.';
      } finally {
        btn.disabled = false;
      }
    });
    var review = document.getElementById('package-content-review');
    if (review && !review.dataset.bound) {
      review.dataset.bound = '1';
      review.addEventListener('click', function (e) {
        if (e.target.closest('[data-review-apply]')) applyPackageContentReview().catch(console.error);
        else if (e.target.closest('[data-review-skip]')) closePackageContentReview();
      });
      review.addEventListener('change', function () {
        var n = review.querySelectorAll('[data-review-hit]:checked').length;
        var apply = review.querySelector('[data-review-apply]');
        if (apply) {
          apply.disabled = !n;
          apply.textContent = 'Update ' + n + (n === 1 ? ' line' : ' lines');
        }
      });
    }
  }

  // ——— Old prices in saved content ———
  // Scripts and drafts are Ruben's own text in the database, so no file sync
  // reaches them. After a price change, every old figure found there is listed
  // for him to tick; only ticked ones change. [package] text follows the live
  // price already, so it never appears here.
  var PRICE_CONTENT_SOURCES = [
    { path: 'agencyOutreachScripts', kind: 'Outreach script', fields: ['text', 'subject', 'email', 'call'], title: 'label' },
    { path: 'agencyEmailDrafts', kind: 'Email draft', fields: ['subject', 'message'], title: 'subject' }
  ];
  var packageContentReview = null;

  /** [{ name, from, to }] for every regular figure that changed in this save. */
  function priceChanges(before, PP) {
    var out = [];
    before.forEach(function (b) {
      var p = PP.packageById(b.id);
      if (!p) return;
      if (p.price !== b.price) out.push({ name: b.name, from: b.price, to: p.price });
      if (b.max && p.max && p.max !== b.max) out.push({ name: b.name, from: b.max, to: p.max });
    });
    return out;
  }

  /** The figure with or without its thousands comma, not part of a bigger number or "k" shorthand. */
  function oldPricePattern(amount) {
    var digits = Number(amount).toLocaleString('en-US').replace(/,/g, ',?');
    return new RegExp('\\$' + digits + '(?![\\d,]*\\d|k)', 'g');
  }

  function hitContext(text, start, end, replacement) {
    var from = Math.max(0, text.lastIndexOf('\n', start - 1) + 1, start - 60);
    var lineEnd = text.indexOf('\n', end);
    var to = Math.min(lineEnd === -1 ? text.length : lineEnd, end + 60);
    var lead = (from > 0 && text[from - 1] !== '\n' ? '…' : '') + text.slice(from, start);
    var tail = text.slice(end, to) + (to < text.length && text[to] !== '\n' ? '…' : '');
    return { lead: lead, old: text.slice(start, end), next: replacement, tail: tail };
  }

  async function findOldPricesInContent(changes) {
    var hits = [];
    for (var s = 0; s < PRICE_CONTENT_SOURCES.length; s++) {
      var src = PRICE_CONTENT_SOURCES[s];
      var snap = await window.rtdbGet(window.rtdbRef(window.rtdb, src.path));
      var rows = (snap && snap.val()) || {};
      Object.keys(rows).forEach(function (id) {
        var row = rows[id] || {};
        src.fields.forEach(function (field) {
          var text = row[field];
          if (typeof text !== 'string' || !text) return;
          changes.forEach(function (c) {
            var re = oldPricePattern(c.from);
            var m;
            while ((m = re.exec(text))) {
              hits.push({
                path: src.path + '/' + id,
                kind: src.kind,
                title: String(row[src.title] || row.name || id),
                field: field,
                index: m.index,
                length: m[0].length,
                replacement: money(c.to),
                pkg: c.name,
                context: hitContext(text, m.index, m.index + m[0].length, money(c.to))
              });
            }
          });
        });
      });
    }
    return hits;
  }

  function money(n) {
    return window.CarePricing ? window.CarePricing.money(n) : '$' + Number(n || 0).toLocaleString('en-US');
  }

  async function openPackageContentReview(changes) {
    var box = document.getElementById('package-content-review');
    if (!box || !rtdbReady()) return;
    var hits = await findOldPricesInContent(changes);
    packageContentReview = { hits: hits };
    if (!hits.length) {
      closePackageContentReview();
      return;
    }
    box.hidden = false;
    box.innerHTML =
      '<p class="package-content-review-head">Your saved scripts and drafts still mention the old price</p>' +
      '<p class="care-pricing-admin-lead">Untick anything that isn\'t that package\'s price, like an agency comparison. Only ticked lines change.</p>' +
      '<ul class="package-content-review-list">' +
      hits
        .map(function (h, i) {
          return (
            '<li><label>' +
            '<input type="checkbox" data-review-hit="' + i + '" checked>' +
            '<span class="package-content-review-where">' + esc(h.kind) + ' · ' + esc(h.title) + ' · ' + esc(h.field) + ' · ' + esc(h.pkg) + '</span>' +
            '<span class="package-content-review-line">' + esc(h.context.lead) +
            '<del>' + esc(h.context.old) + '</del> <ins>' + esc(h.context.next) + '</ins>' + esc(h.context.tail) + '</span>' +
            '</label></li>'
          );
        })
        .join('') +
      '</ul>' +
      '<div class="care-pricing-admin-actions">' +
      '<button type="button" class="btn btn-primary btn-sm" data-review-apply>Update ' + hits.length + (hits.length === 1 ? ' line' : ' lines') + '</button>' +
      '<button type="button" class="btn btn-secondary btn-sm" data-review-skip>Leave them</button>' +
      '</div>';
  }

  function closePackageContentReview() {
    var box = document.getElementById('package-content-review');
    packageContentReview = null;
    if (!box) return;
    box.hidden = true;
    box.innerHTML = '';
  }

  /** Applies the ticked hits, last first per field so earlier positions stay valid. */
  async function applyPackageContentReview() {
    var box = document.getElementById('package-content-review');
    if (!box || !packageContentReview) return;
    var picked = Array.prototype.map.call(box.querySelectorAll('[data-review-hit]:checked'), function (el) {
      return packageContentReview.hits[Number(el.getAttribute('data-review-hit'))];
    });
    if (!picked.length) return;
    var byRecord = {};
    picked.forEach(function (h) {
      (byRecord[h.path] = byRecord[h.path] || []).push(h);
    });
    var paths = Object.keys(byRecord);
    for (var i = 0; i < paths.length; i++) {
      var path = paths[i];
      var snap = await window.rtdbGet(window.rtdbRef(window.rtdb, path));
      var row = (snap && snap.val()) || {};
      var patch = { updatedAt: ts() };
      var fields = {};
      byRecord[path].forEach(function (h) {
        (fields[h.field] = fields[h.field] || []).push(h);
      });
      Object.keys(fields).forEach(function (field) {
        var text = String(row[field] || '');
        fields[field]
          .sort(function (a, b) { return b.index - a.index; })
          .forEach(function (h) {
            // Skip a spot that changed since it was listed rather than clobber it.
            var current = text.slice(h.index, h.index + h.length);
            if (current !== h.context.old) return;
            text = text.slice(0, h.index) + h.replacement + text.slice(h.index + h.length);
          });
        patch[field] = text;
      });
      await window.rtdbUpdate(window.rtdbRef(window.rtdb, path), patch);
    }
    closePackageContentReview();
    window.CwrUI.toast('Updated ' + picked.length + (picked.length === 1 ? ' line' : ' lines') + ' in your saved scripts and drafts.', { tone: 'success' });
  }

  function initCarePricingSettings() {
    initPackageOffersSettings();
    var section = document.getElementById('care-pricing-section');
    if (!section || section.dataset.bound || !window.CarePricing) return;
    section.dataset.bound = '1';
    fillCarePricingForm(window.CarePricing.config);
    window.CarePricing.load().then(fillCarePricingForm).catch(function () {});
    section.addEventListener('input', renderCarePricingPreview);
    section.addEventListener('change', renderCarePricingPreview);
    var btn = document.getElementById('care-pricing-save');
    var feedback = document.getElementById('care-pricing-feedback');
    if (!btn) return;
    btn.addEventListener('click', async function () {
      var form = readCarePricingForm();
      if (window.CarePricing.clampPct(form.yearlyDiscountPct) === null) {
        if (feedback) feedback.textContent = 'Yearly discount must be between 0 and 90%.';
        return;
      }
      btn.disabled = true;
      if (feedback) feedback.textContent = 'Saving…';
      try {
        var cfg = await window.CarePricing.save(form);
        fillCarePricingForm(cfg);
        if (feedback) feedback.textContent = 'Pricing saved — live on the site and portals.';
      } catch (err) {
        console.error(err);
        if (feedback) feedback.textContent = (err && err.message) || 'Save failed.';
      } finally {
        btn.disabled = false;
      }
    });
  }

  // ——— Content Repurposing ———
  async function fetchBlogPostsForRepurpose() {
    if (!window.db || !window.getDocs || !window.collection) return [];
    try {
      var snap = await window.getDocs(window.collection(window.db, 'blogPosts'));
      var rows = [];
      snap.forEach(function (doc) {
        var d = doc.data();
        rows.push({ id: doc.id, title: d.title || 'Untitled', excerpt: d.excerpt || '', content: d.content || '' });
      });
      return rows;
    } catch (e) {
      return [];
    }
  }

  function repurposeContent(post) {
    var text = (post.content || post.excerpt || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    var sentences = text.split(/(?<=[.!?])\s+/).filter(Boolean).slice(0, 6);
    var linkedin = sentences.map(function (s, i) {
      return (i + 1) + '. ' + s;
    }).join('\n\n');
    linkedin = '📝 ' + (post.title || 'New post') + '\n\n' + linkedin + '\n\n→ Full article: rubenjimenez.dev #CodeWithRuben';
    var script =
      'HOOK: ' + (sentences[0] || post.title) + '\n\n' +
      'BODY: ' + sentences.slice(1, 4).join(' ') + '\n\n' +
      'CTA: Visit rubenjimenez.dev for the full breakdown.';
    return { linkedin: linkedin, script: script };
  }

  function initContentRepurposing() {
    var btn = document.getElementById('content-repurpose-btn');
    var select = document.getElementById('content-repurpose-select');
    if (!btn || !select) return;

    async function fill() {
      var posts = await fetchBlogPostsForRepurpose();
      if (typeof window.setBusinessDocSelectOptions === 'function') {
        window.setBusinessDocSelectOptions(
          select,
          posts.map(function (p) {
            return { value: p.id, label: p.title };
          }),
          { placeholder: 'Select blog post…', keepValue: true }
        );
      } else {
        select.innerHTML =
          '<option value="">Select blog post…</option>' +
          posts.map(function (p) {
            return '<option value="' + esc(p.id) + '" data-title="' + esc(p.title) + '">' + esc(p.title) + '</option>';
          }).join('');
      }
      select._posts = posts;
    }
    fill();

    btn.addEventListener('click', async function () {
      await fill();
      var id = select.value;
      if (!id) return;
      var post = (select._posts || []).find(function (p) { return p.id === id; });
      if (!post) return;
      var out = repurposeContent(post);
      document.getElementById('content-output-linkedin').value = out.linkedin;
      document.getElementById('content-output-script').value = out.script;
      openModal('content-repurpose-modal');
    });

    document.querySelectorAll('[data-content-tab]').forEach(function (tab) {
      tab.addEventListener('click', function () {
        var which = tab.getAttribute('data-content-tab');
        document.querySelectorAll('[data-content-tab]').forEach(function (t) {
          t.classList.toggle('active', t === tab);
        });
        document.getElementById('content-output-linkedin').hidden = which !== 'linkedin';
        document.getElementById('content-output-script').hidden = which !== 'script';
      });
    });

    bindModalClose('content-repurpose-modal', '.agency-modal-overlay', '.agency-modal-close');
  }

  // ——— Referrals ———
  function renderReferralTable() {
    var tbody = document.getElementById('referral-tbody');
    if (!tbody) return;
    if (!agencyLoaded.referrals) {
      tbody.innerHTML = skeletonRowsHtml(5, 3);
      return;
    }
    if (!agencyReferrals.length) {
      tbody.innerHTML = '<tr class="admin-empty-row"><td colspan="5">' +
        window.CwrUI.emptyHtml({ icon: 'people-outline', title: 'No referral partners yet', text: 'Add a partner to track the leads they send and their commission.' }) +
        '</td></tr>';
      return;
    }
    tbody.innerHTML = agencyReferrals
      .map(function (r) {
        return (
          '<tr data-ref-id="' + esc(r.id) + '">' +
          '<td>' + esc(r.name) + '</td>' +
          '<td>' + esc(r.email) + '</td>' +
          '<td>' + r.commissionPct + '%</td>' +
          '<td>' + r.leadsReferred + '</td>' +
          '<td class="referral-table-actions">' +
          '<button type="button" class="btn btn-secondary btn-sm" data-edit-ref="' + esc(r.id) + '">Edit</button>' +
          '<button type="button" class="hub-list-btn hub-list-btn-delete" data-ref-delete="' + esc(r.id) + '" aria-label="Delete referral partner">' +
          '<ion-icon name="trash-outline"></ion-icon></button>' +
          '</td></tr>'
        );
      })
      .join('');
    tbody.querySelectorAll('[data-edit-ref]').forEach(function (btn) {
      btn.addEventListener('click', function (e) {
        e.stopPropagation();
        openReferralEditor(btn.getAttribute('data-edit-ref'));
      });
    });
    tbody.querySelectorAll('[data-ref-delete]').forEach(function (btn) {
      btn.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        confirmDeleteReferral(btn.getAttribute('data-ref-delete'));
      });
    });
  }

  /** Ask first with the shared dialog (CwrUI), then delete. */
  async function confirmDeleteReferral(id) {
    if (!id) return;
    var r = agencyReferrals.find(function (x) { return x.id === id; });
    var label = r ? (r.name || r.email || 'this partner') : 'this partner';
    var ok = await window.CwrUI.confirm({
      title: 'Delete referral partner?',
      message: 'Permanently delete referral partner “' + label + '”? This cannot be undone.',
      confirmLabel: 'Delete',
      tone: 'danger'
    });
    if (!ok || !rtdbReady()) return;
    try {
      await performDeleteReferral(id);
      window.CwrUI.toast('Referral partner deleted.', { tone: 'success' });
    } catch (err) {
      console.error(err);
      window.CwrUI.toast((err && err.message) || 'Could not delete referral partner.', { tone: 'error' });
    }
  }

  async function performDeleteReferral(id) {
    if (!id || !rtdbReady()) return;
    await window.rtdbRemove(window.rtdbRef(window.rtdb, PATHS.referrals + '/' + id));

    var editorModal = document.getElementById('referral-editor-modal');
    var editId = document.getElementById('ref-edit-id');
    if (editorModal && editorModal.classList.contains('active') && editId && editId.value === id) {
      closeModal('referral-editor-modal');
    }
  }

  function openReferralEditor(id) {
    var r = agencyReferrals.find(function (x) { return x.id === id; });
    if (!r && id !== 'new') return;
    if (id === 'new') r = { id: '', name: '', email: '', commissionPct: 10, leadsReferred: 0, notes: '' };
    document.getElementById('ref-edit-id').value = r.id || '';
    document.getElementById('ref-name').value = r.name || '';
    document.getElementById('ref-email').value = r.email || '';
    document.getElementById('ref-commission').value = r.commissionPct;
    document.getElementById('ref-notes').value = r.notes || '';
    openModal('referral-editor-modal');
  }

  async function saveReferral() {
    if (!rtdbReady()) return;
    var id = document.getElementById('ref-edit-id').value.trim();
    var payload = {
      name: document.getElementById('ref-name').value.trim(),
      email: document.getElementById('ref-email').value.trim(),
      commissionPct: Number(document.getElementById('ref-commission').value) || 10,
      notes: document.getElementById('ref-notes').value.trim(),
      active: true,
      updatedAt: ts()
    };
    if (id) {
      var existing = agencyReferrals.find(function (r) { return r.id === id; });
      if (existing) payload.leadsReferred = existing.leadsReferred;
      await window.rtdbSet(window.rtdbRef(window.rtdb, PATHS.referrals + '/' + id), payload);
    } else {
      payload.leadsReferred = 0;
      payload.createdAt = ts();
      var ref = window.rtdbPush(window.rtdbRef(window.rtdb, PATHS.referrals));
      await window.rtdbSet(ref, payload);
    }
    closeModal('referral-editor-modal');
  }

  function initReferrals() {
    var add = document.getElementById('referral-add-btn');
    if (add) add.addEventListener('click', function () { openReferralEditor('new'); });
    bindModalClose('referral-editor-modal', '.agency-modal-overlay', '.agency-modal-close');
    var save = document.getElementById('ref-save-btn');
    if (save) save.addEventListener('click', function () { saveReferral().catch(console.error); });
  }

  // ——— Studio Costs (what CWR pays) ———
  var STUDIO_COST_VENDORS = {
    eas: 'Expo EAS',
    porkbun: 'Porkbun',
    app_store: 'App Store Connect',
    play: 'Google Play',
    firebase: 'Firebase',
    apple_dev: 'Apple Developer',
    other: 'Other'
  };

  var STUDIO_COST_SEEDS = [
    {
      id: 'seed-eas',
      name: 'Expo EAS',
      vendor: 'eas',
      status: 'active',
      url: 'https://expo.dev/',
      amount: 0,
      billingCycle: 'monthly',
      renewalDate: '',
      notes: 'Hosting / builds',
      order: 10
    },
    {
      id: 'seed-porkbun',
      name: 'Porkbun',
      vendor: 'porkbun',
      status: 'active',
      url: 'https://porkbun.com/account/login',
      amount: 0,
      billingCycle: 'annual',
      renewalDate: '',
      notes: 'Custom domains',
      order: 20
    },
    {
      id: 'seed-app-store',
      name: 'App Store Connect',
      vendor: 'app_store',
      status: 'active',
      url: 'https://appstoreconnect.apple.com/',
      amount: 0,
      billingCycle: 'annual',
      renewalDate: '',
      notes: 'iOS listings (Apple Developer fee is separate)',
      order: 30
    },
    {
      id: 'seed-play',
      name: 'Google Play Console',
      vendor: 'play',
      status: 'active',
      url: 'https://play.google.com/console',
      amount: 0,
      billingCycle: 'once',
      renewalDate: '',
      notes: 'Android listings',
      order: 40
    }
  ];

  function normalizeStudioCostVendor(raw) {
    var v = String(raw || 'other').toLowerCase();
    if (STUDIO_COST_VENDORS[v]) return v;
    return 'other';
  }

  function normalizeStudioCostStatus(raw) {
    var s = String(raw || 'active').toLowerCase();
    if (s === 'paused' || s === 'cancelled') return s;
    return 'active';
  }

  function normalizeStudioCostCycle(raw) {
    var c = String(raw || 'monthly').toLowerCase();
    if (c === 'annual' || c === 'once') return c;
    return 'monthly';
  }

  function normalizeStudioCost(id, row) {
    row = row || {};
    return {
      id: id,
      name: String(row.name || '').slice(0, 120),
      vendor: normalizeStudioCostVendor(row.vendor),
      status: normalizeStudioCostStatus(row.status),
      url: String(row.url || '').trim().slice(0, 500),
      amount: Math.max(0, Number(row.amount) || 0),
      billingCycle: normalizeStudioCostCycle(row.billingCycle),
      currency: String(row.currency || 'USD').slice(0, 8),
      renewalDate: String(row.renewalDate || '').slice(0, 12),
      lastPaidAt: String(row.lastPaidAt || '').slice(0, 12),
      notes: String(row.notes || '').slice(0, 2000),
      order: Number(row.order) || 0,
      externalRef: String(row.externalRef || '').slice(0, 120),
      updatedAt: row.updatedAt || null,
      createdAt: row.createdAt || null
    };
  }

  function studioCostMonthlyAmount(row) {
    if (!row || row.status !== 'active') return 0;
    var amount = Number(row.amount) || 0;
    if (row.billingCycle === 'annual') return amount / 12;
    if (row.billingCycle === 'once') return 0;
    return amount;
  }

  function studioCostDaysUntilRenewal(dateStr) {
    if (!dateStr) return null;
    var parts = String(dateStr).split('-');
    if (parts.length !== 3) return null;
    var y = Number(parts[0]);
    var m = Number(parts[1]);
    var d = Number(parts[2]);
    if (!y || !m || !d) return null;
    var target = new Date(y, m - 1, d);
    var now = new Date();
    var start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    return Math.round((target.getTime() - start.getTime()) / 86400000);
  }

  var STUDIO_COST_MONTHS = [
    'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
    'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'
  ];

  function studioCostParseDate(dateStr) {
    var parts = String(dateStr || '').split('-');
    if (parts.length !== 3) return null;
    var y = Number(parts[0]);
    var m = Number(parts[1]);
    var d = Number(parts[2]);
    if (!y || !m || !d) return null;
    return new Date(y, m - 1, d);
  }

  function studioCostToISODate(date) {
    var m = String(date.getMonth() + 1);
    var d = String(date.getDate());
    return (
      date.getFullYear() +
      '-' +
      (m.length < 2 ? '0' + m : m) +
      '-' +
      (d.length < 2 ? '0' + d : d)
    );
  }

  // Short label for the table. Parses the parts by hand rather than through
  // new Date('2026-08-11'), which JS reads as UTC and renders a day early in Pacific.
  function formatStudioCostDateShort(dateStr) {
    var parts = String(dateStr || '').split('-');
    if (parts.length !== 3) return '';
    var m = Number(parts[1]);
    var d = Number(parts[2]);
    if (!m || !d || m < 1 || m > 12) return '';
    return STUDIO_COST_MONTHS[m - 1] + ' ' + d;
  }

  function studioCostAddCycle(date, cycle) {
    var y = date.getFullYear();
    var m = date.getMonth();
    var d = date.getDate();
    if (cycle === 'annual') y += 1;
    else m += 1;
    // Clamp to the last real day of the target month so Jan 31 lands on Feb 28,
    // not Mar 3.
    var lastDay = new Date(y, m + 1, 0).getDate();
    return new Date(y, m, Math.min(d, lastDay));
  }

  function studioCostToday() {
    var now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate());
  }

  // Next renewal after a payment. Advances until the date is past `paidOnStr`, so
  // a cost that sat overdue for months lands on a real upcoming date rather than
  // another past one. Measured against the payment date, not today — backdating a
  // payment to last month should not push the renewal an extra cycle out.
  // One-time costs have no next renewal.
  function studioCostNextRenewal(dateStr, cycle, paidOnStr) {
    if (cycle === 'once') return '';
    var paidOn = studioCostParseDate(paidOnStr) || studioCostToday();
    var next = studioCostAddCycle(studioCostParseDate(dateStr) || paidOn, cycle);
    var guard = 0;
    while (next.getTime() <= paidOn.getTime() && guard < 120) {
      next = studioCostAddCycle(next, cycle);
      guard += 1;
    }
    return studioCostToISODate(next);
  }

  function formatStudioCostMoney(amount) {
    var n = Number(amount) || 0;
    if (n >= 100) return '$' + Math.round(n).toLocaleString();
    return (
      '$' +
      n.toLocaleString(undefined, {
        minimumFractionDigits: n % 1 ? 2 : 0,
        maximumFractionDigits: 2
      })
    );
  }

  function studioCostCycleLabel(cycle) {
    if (cycle === 'annual') return '/yr';
    if (cycle === 'once') return ' once';
    return '/mo';
  }

  function studioCostVendorLabel(vendor) {
    return STUDIO_COST_VENDORS[vendor] || STUDIO_COST_VENDORS.other;
  }

  function getStudioCostsSummary() {
    var monthly = 0;
    var active = 0;
    var renewals = 0;
    agencyStudioCosts.forEach(function (row) {
      if (row.status === 'active') {
        active += 1;
        monthly += studioCostMonthlyAmount(row);
      }
      var days = studioCostDaysUntilRenewal(row.renewalDate);
      if (days != null && days >= 0 && days <= 30 && row.status === 'active') renewals += 1;
    });
    return { monthly: monthly, active: active, renewals: renewals };
  }

  function renderStudioCostsSummary() {
    var summary = getStudioCostsSummary();
    var monthlyEl = document.getElementById('studio-costs-monthly');
    var activeEl = document.getElementById('studio-costs-active-count');
    var renewalsEl = document.getElementById('studio-costs-renewals-count');
    var kpiEl = document.getElementById('kpi-studio-costs');
    // Before the first snapshot the totals would compute to $0 / 0 from an empty
    // array, which reads as real data. Show a placeholder until we actually know.
    var pending = !agencyLoaded.studioCosts;
    if (monthlyEl) monthlyEl.textContent = pending ? '—' : formatStudioCostMoney(summary.monthly);
    if (activeEl) activeEl.textContent = pending ? '—' : String(summary.active);
    if (renewalsEl) renewalsEl.textContent = pending ? '—' : String(summary.renewals);
    if (kpiEl) kpiEl.textContent = pending ? '—' : formatStudioCostMoney(summary.monthly);
  }

  // ── Kit sales (Studio Costs) ── docs/KIT_STORE.md
  // Money in next to the costs. Test-mode orders are listed with a "Test" chip but
  // never counted; only orders Stripe marked live add to the totals.
  var KIT_NAMES = { courses: 'Courses Kit Pro' };
  var KIT_STATUS = {
    invited: { label: 'Invited', tone: 'ok' },
    invite_failed: { label: 'Invite failed', tone: 'bad' },
    paid: { label: 'Paid, inviting…', tone: 'wait' }
  };

  function applyKitOrdersFromVal(val) {
    kitOrders = [];
    if (val && typeof val === 'object') {
      Object.keys(val).forEach(function (id) {
        var o = val[id] || {};
        kitOrders.push({
          id: id,
          kit: String(o.kit || ''),
          github: String(o.github || ''),
          email: String(o.email || ''),
          amount: Number(o.amount) || 0,
          status: String(o.status || 'paid'),
          live: o.livemode === true,
          createdAt: Number(o.createdAt) || 0
        });
      });
    }
    kitOrders.sort(function (a, b) { return b.createdAt - a.createdAt; });
    renderKitSales();
  }

  function renderKitSales() {
    var list = document.getElementById('kit-sales-list');
    if (!list) return;
    var monthEl = document.getElementById('kit-sales-month');
    var netEl = document.getElementById('kit-sales-net');
    var totalEl = document.getElementById('kit-sales-total');
    var empty = document.getElementById('kit-sales-empty');
    if (kitOrders === null) {
      [monthEl, netEl, totalEl].forEach(function (el) { if (el) el.textContent = '—'; });
      return;
    }
    var now = new Date();
    var monthStart = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
    var month = 0;
    var total = 0;
    kitOrders.forEach(function (o) {
      if (!o.live) return;
      total += o.amount;
      if (o.createdAt >= monthStart) month += o.amount;
    });
    var costs = agencyLoaded.studioCosts ? getStudioCostsSummary().monthly : null;
    if (monthEl) monthEl.textContent = formatStudioCostMoney(month / 100);
    if (totalEl) totalEl.textContent = formatStudioCostMoney(total / 100);
    if (netEl) {
      if (costs == null) netEl.textContent = '—';
      else {
        var net = month / 100 - costs;
        netEl.textContent = (net < 0 ? '−' : '') + formatStudioCostMoney(Math.abs(net));
        netEl.classList.toggle('is-negative', net < 0);
      }
    }
    if (empty) {
      empty.hidden = kitOrders.length > 0 && !kitOrdersError;
      empty.textContent = kitOrdersError
        ? "Can't read kit orders yet: the database rules for kitOrders still need to be deployed."
        : 'No kit sales yet.';
    }
    if (kitOrdersError) {
      [monthEl, netEl, totalEl].forEach(function (el) { if (el) el.textContent = '—'; });
      list.innerHTML = '';
      return;
    }
    list.innerHTML = kitOrders.slice(0, 25).map(function (o) {
      var st = KIT_STATUS[o.status] || { label: o.status, tone: 'wait' };
      var when = o.createdAt ? new Date(o.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '';
      return '<li class="kit-sale" data-kit-order="' + esc(o.id) + '">' +
        '<div class="kit-sale-main">' +
          '<span class="kit-sale-name">' + esc(KIT_NAMES[o.kit] || o.kit) + (o.live ? '' : ' <span class="kit-sale-chip kit-sale-chip--test">Test</span>') + '</span>' +
          '<span class="kit-sale-who">' +
            (o.github ? '<a href="https://github.com/' + encodeURIComponent(o.github) + '" target="_blank" rel="noopener">@' + esc(o.github) + '</a>' : '') +
          '</span>' +
          (o.email ? '<span class="kit-sale-who">' + esc(o.email) + '</span>' : '') +
          '<span class="kit-sale-when">' + esc(when) + '</span>' +
        '</div>' +
        '<div class="kit-sale-side">' +
          '<span class="kit-sale-amount">' + formatStudioCostMoney(o.amount / 100) + '</span>' +
          '<span class="kit-sale-chip kit-sale-chip--' + st.tone + '">' + esc(st.label) + '</span>' +
          (o.status === 'invite_failed'
            ? '<button type="button" class="btn btn-secondary btn-sm" data-kit-retry="' + esc(o.id) + '">Retry invite</button>'
            : '') +
        '</div></li>';
    }).join('');
  }

  async function retryKitInvite(btn) {
    var id = btn.getAttribute('data-kit-retry');
    btn.disabled = true;
    btn.textContent = 'Retrying…';
    try {
      var token = await window.getAdminIdToken();
      var base = String(window.CWR_FUNCTIONS_BASE || '').replace(/\/$/, '');
      var res = await fetch(base + '/retryKitInvite', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
        body: JSON.stringify({ orderId: id })
      });
      var out = await res.json().catch(function () { return {}; });
      if (!res.ok || !out.ok) throw new Error(out.error || 'Could not retry the invite.');
      if (out.status === 'invited') {
        window.CwrUI.toast('Invite sent. The buyer got an email with the link.', { tone: 'success' });
      } else {
        throw new Error('GitHub still refused the invite (' + out.inviteStatus + '). Check the token and the username.');
      }
    } catch (err) {
      btn.disabled = false;
      btn.textContent = 'Retry invite';
      window.CwrUI.toast((err && err.message) || 'Could not retry the invite.', { tone: 'error' });
    }
  }

  document.addEventListener('click', function (e) {
    var btn = e.target.closest && e.target.closest('[data-kit-retry]');
    if (btn && !btn.disabled) retryKitInvite(btn);
  });

  function renderStudioCostsTable() {
    var tbody = document.getElementById('studio-costs-tbody');
    renderStudioCostsSummary();
    renderKitSales(); // "After costs" uses the monthly cost total
    if (!tbody) return;
    if (!agencyLoaded.studioCosts) {
      tbody.innerHTML = skeletonRowsHtml(5, 3);
      return;
    }
    if (!agencyStudioCosts.length) {
      tbody.innerHTML =
        '<tr><td colspan="5">No studio costs yet. Add EAS, Porkbun, App Store, or Play.</td></tr>';
      return;
    }
    var sorted = agencyStudioCosts.slice().sort(function (a, b) {
      if (a.order !== b.order) return a.order - b.order;
      return String(a.name).localeCompare(String(b.name), undefined, { sensitivity: 'base' });
    });
    tbody.innerHTML = sorted
      .map(function (row) {
        var days = studioCostDaysUntilRenewal(row.renewalDate);
        var renewLabel = row.renewalDate || '—';
        var renewClass = '';
        if (days != null && row.status === 'active') {
          if (days < 0) {
            renewLabel = row.renewalDate + ' · overdue';
            renewClass = ' is-overdue';
          } else if (days <= 30) {
            renewLabel = row.renewalDate + ' · ' + (days === 0 ? 'today' : days + 'd');
            renewClass = ' is-soon';
          }
        }
        var openBtn = row.url
          ? '<a class="btn btn-secondary btn-sm" href="' +
            esc(row.url) +
            '" target="_blank" rel="noopener">Open</a>'
          : '';
        return (
          '<tr data-studio-cost-id="' +
          esc(row.id) +
          '">' +
          '<td><strong>' +
          esc(row.name || 'Untitled') +
          '</strong><div class="studio-costs-meta">' +
          esc(studioCostVendorLabel(row.vendor)) +
          '</div></td>' +
          '<td>' +
          formatStudioCostMoney(row.amount) +
          esc(studioCostCycleLabel(row.billingCycle)) +
          '</td>' +
          '<td class="studio-costs-renewal' +
          renewClass +
          '">' +
          esc(renewLabel) +
          (row.lastPaidAt
            ? '<div class="studio-costs-meta studio-costs-paid">Paid ' +
              esc(formatStudioCostDateShort(row.lastPaidAt)) +
              '</div>'
            : '') +
          '</td>' +
          '<td><span class="studio-cost-status studio-cost-status--' +
          esc(row.status) +
          '">' +
          esc(row.status) +
          '</span></td>' +
          '<td class="referral-table-actions">' +
          (row.status === 'cancelled'
            ? ''
            : '<button type="button" class="btn btn-secondary btn-sm" data-studio-cost-paid="' +
              esc(row.id) +
              '">Mark paid</button>') +
          openBtn +
          '<button type="button" class="btn btn-secondary btn-sm" data-edit-studio-cost="' +
          esc(row.id) +
          '">Edit</button>' +
          '<button type="button" class="hub-list-btn hub-list-btn-delete" data-studio-cost-delete="' +
          esc(row.id) +
          '" aria-label="Delete studio cost"><ion-icon name="trash-outline"></ion-icon></button>' +
          '</td></tr>'
        );
      })
      .join('');

    tbody.querySelectorAll('[data-edit-studio-cost]').forEach(function (btn) {
      btn.addEventListener('click', function (e) {
        e.stopPropagation();
        openStudioCostEditor(btn.getAttribute('data-edit-studio-cost'));
      });
    });
    tbody.querySelectorAll('[data-studio-cost-paid]').forEach(function (btn) {
      btn.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        openStudioCostPaidModal(btn.getAttribute('data-studio-cost-paid'));
      });
    });
    tbody.querySelectorAll('[data-studio-cost-delete]').forEach(function (btn) {
      btn.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        deleteStudioCost(btn.getAttribute('data-studio-cost-delete')).catch(console.error);
      });
    });
  }

  async function seedStudioCostsIfEmpty() {
    if (studioCostsSeedAttempted || !rtdbReady()) return;
    studioCostsSeedAttempted = true;
    if (agencyStudioCosts.length) return;
    try {
      var snap = await window.rtdbGet(window.rtdbRef(window.rtdb, PATHS.studioCosts));
      if (snap.val()) return;
      var writes = {};
      STUDIO_COST_SEEDS.forEach(function (seed) {
        writes[seed.id] = {
          name: seed.name,
          vendor: seed.vendor,
          status: seed.status,
          url: seed.url,
          amount: seed.amount,
          billingCycle: seed.billingCycle,
          currency: 'USD',
          renewalDate: seed.renewalDate,
          notes: seed.notes,
          order: seed.order,
          externalRef: '',
          createdAt: ts(),
          updatedAt: ts()
        };
      });
      if (typeof window.rtdbUpdate === 'function') {
        await window.rtdbUpdate(window.rtdbRef(window.rtdb, PATHS.studioCosts), writes);
      } else {
        var keys = Object.keys(writes);
        for (var i = 0; i < keys.length; i++) {
          await window.rtdbSet(
            window.rtdbRef(window.rtdb, PATHS.studioCosts + '/' + keys[i]),
            writes[keys[i]]
          );
        }
      }
    } catch (err) {
      console.warn('Studio costs seed skipped', err);
      studioCostsSeedAttempted = false;
    }
  }

  function applyStudioCostsFromVal(val) {
    agencyStudioCosts = [];
    if (val && typeof val === 'object') {
      Object.keys(val).forEach(function (id) {
        // "_" keys aren't services: _claudeUsage comes from scripts/claude-usage.mjs.
        if (id.charAt(0) === '_') return;
        agencyStudioCosts.push(normalizeStudioCost(id, val[id]));
      });
    }
    renderClaudeUsage(val && val._claudeUsage);
    renderStudioCostsTable();
    if (!agencyStudioCosts.length) {
      seedStudioCostsIfEmpty().catch(console.error);
    }
    if (typeof window.renderAdminOverview === 'function') window.renderAdminOverview();
  }

  // ── Claude usage (Studio Costs). Counts only, uploaded by `node scripts/claude-usage.mjs`
  // from Claude Code's local logs: free, it never calls Claude. ──

  function claudeShort(v) {
    var x = Number(v) || 0;
    if (x >= 1e9) return (Math.round(x / 1e8) / 10) + 'B';
    if (x >= 1e6) return (Math.round(x / 1e5) / 10) + 'M';
    if (x >= 1e3) return (Math.round(x / 1e2) / 10) + 'k';
    return String(Math.round(x));
  }

  function claudeDayTotal(d) {
    return (Number(d.input) || 0) + (Number(d.output) || 0) + (Number(d.cacheWrite) || 0) + (Number(d.cacheRead) || 0);
  }

  function claudeDayKey(offset) {
    var d = new Date();
    d.setDate(d.getDate() - offset);
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  var claudeUsageRaw = null;
  var claudeUsageYear = '';
  var MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  /** 'YYYY-MM-DD' for a local date. */
  function claudeKeyOf(d) {
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  /** Monday of the week `back` weeks before this one (local time, midnight). */
  function claudeWeekStart(back) {
    var d = new Date();
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - ((d.getDay() + 6) % 7) - back * 7);
    return d;
  }

  var claudeWeekBack = 0;
  var claudeWeekPick = '';
  var WEEKDAYS_SHORT = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

  /** One calendar week, Mon–Sun bars, ‹ › to step back; tap a bar for that day's detail. */
  function renderClaudeUsageWeek(days) {
    var bars = document.getElementById('claude-usage-weekdays');
    if (!bars) return;
    var label = document.getElementById('claude-usage-week-label');
    var totalEl = document.getElementById('claude-usage-week-total');
    var detail = document.getElementById('claude-usage-week-detail');
    var prevBtn = document.getElementById('claude-usage-week-prev');
    var nextBtn = document.getElementById('claude-usage-week-next');
    var keys = Object.keys(days).sort();
    var oldest = keys[0] || claudeDayKey(0);
    var todayKey = claudeDayKey(0);

    var start = claudeWeekStart(claudeWeekBack);
    var week = [];
    for (var i = 0; i < 7; i++) {
      var d = new Date(start);
      d.setDate(start.getDate() + i);
      week.push({ key: claudeKeyOf(d), date: d });
    }
    var prevStart = claudeWeekStart(claudeWeekBack + 1);
    var lastWeekTotal = 0;
    for (var j = 0; j < 7; j++) {
      var pd = new Date(prevStart);
      pd.setDate(prevStart.getDate() + j);
      var pk = claudeKeyOf(pd);
      if (days[pk]) lastWeekTotal += claudeDayTotal(days[pk]);
    }
    var totals = week.map(function (w) { return days[w.key] ? claudeDayTotal(days[w.key]) : 0; });
    var weekTotal = totals.reduce(function (s, v) { return s + v; }, 0);
    var max = Math.max.apply(null, totals.concat([1]));

    var fmt = function (d, opts) { return d.toLocaleDateString('en-US', opts); };
    var range = fmt(week[0].date, { month: 'short', day: 'numeric' }) + '–' +
      (week[0].date.getMonth() === week[6].date.getMonth()
        ? fmt(week[6].date, { day: 'numeric' })
        : fmt(week[6].date, { month: 'short', day: 'numeric' }));
    if (label) {
      label.textContent = claudeWeekBack === 0 ? 'This week · ' + range
        : claudeWeekBack === 1 ? 'Last week · ' + range
        : 'Week of ' + range;
    }
    if (totalEl) {
      var text = claudeShort(weekTotal) + ' tokens';
      if (lastWeekTotal) {
        var pct = Math.round(((weekTotal - lastWeekTotal) / lastWeekTotal) * 100);
        text += ' · week before ' + claudeShort(lastWeekTotal) + ' (' + (pct >= 0 ? '+' : '') + pct + '%)';
      }
      if (claudeWeekBack === 0) text += ' · so far';
      totalEl.textContent = text;
    }
    if (prevBtn) prevBtn.disabled = week[0].key <= oldest;
    if (nextBtn) nextBtn.disabled = claudeWeekBack === 0;

    // Detail: the tapped day if it's in this week, else today, else the busiest day.
    var inWeek = function (k) { return week.some(function (w) { return w.key === k; }); };
    if (!inWeek(claudeWeekPick)) {
      var busiest = week[totals.indexOf(Math.max.apply(null, totals))].key;
      claudeWeekPick = inWeek(todayKey) ? todayKey : busiest;
    }

    bars.replaceChildren();
    week.forEach(function (w, idx) {
      var total = totals[idx];
      var future = w.key > todayKey;
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'claude-usage-wd' +
        (w.key === todayKey ? ' is-today' : '') +
        (w.key === claudeWeekPick ? ' is-picked' : '') +
        (future ? ' is-future' : '');
      btn.disabled = future;
      btn.setAttribute('aria-pressed', w.key === claudeWeekPick ? 'true' : 'false');
      btn.setAttribute('aria-label', fmt(w.date, { weekday: 'long', month: 'short', day: 'numeric' }) + ': ' + (total ? claudeShort(total) + ' tokens' : 'no usage'));
      var num = document.createElement('span');
      num.className = 'claude-usage-wd-num';
      num.textContent = total ? claudeShort(total) : '';
      var track = document.createElement('span');
      track.className = 'claude-usage-wd-track';
      if (total) {
        var fill = document.createElement('span');
        fill.className = 'claude-usage-wd-fill';
        fill.style.height = Math.max(3, Math.round((total / max) * 100)) + '%';
        track.appendChild(fill);
      }
      var lab = document.createElement('span');
      lab.className = 'claude-usage-wd-label';
      lab.textContent = WEEKDAYS_SHORT[idx];
      var date = document.createElement('span');
      date.className = 'claude-usage-wd-date';
      date.textContent = String(w.date.getDate());
      btn.appendChild(num);
      btn.appendChild(track);
      btn.appendChild(lab);
      btn.appendChild(date);
      btn.addEventListener('click', function () {
        claudeWeekPick = w.key;
        renderClaudeUsageWeek(days);
      });
      bars.appendChild(btn);
    });

    if (detail) {
      var pick = week.filter(function (w) { return w.key === claudeWeekPick; })[0];
      var dd = (pick && days[pick.key]) || {};
      var t = claudeDayTotal(dd);
      var head = pick ? fmt(pick.date, { weekday: 'long', month: 'short', day: 'numeric' }) : '';
      if (!t) {
        detail.textContent = head + ' · no usage';
      } else {
        var top = Object.keys(dd.byProject || {}).sort(function (a, b) { return dd.byProject[b] - dd.byProject[a]; })[0] || '';
        var n = Number(dd.messages) || 0;
        var s = Number(dd.sessions) || 0;
        detail.textContent = head + ' · ' + claudeShort(t) + ' tokens · ' +
          n + (n === 1 ? ' reply' : ' replies') + ' · ' + s + (s === 1 ? ' session' : ' sessions') +
          (top ? ' · mostly ' + top : '');
      }
    }

    var step = function (btn, delta) {
      if (!btn || btn.dataset.bound) return;
      btn.dataset.bound = '1';
      btn.addEventListener('click', function () {
        claudeWeekBack = Math.max(0, claudeWeekBack + delta);
        var raw = claudeUsageRaw && claudeUsageRaw.days ? claudeUsageRaw.days : {};
        renderClaudeUsageWeek(raw);
      });
    };
    step(prevBtn, 1);
    step(nextBtn, -1);
  }

  /** { 'YYYY': [12 monthly token totals] } from the uploaded days. */
  function claudeMonthsByYear(days) {
    var out = {};
    Object.keys(days).forEach(function (k) {
      var y = k.slice(0, 4);
      var mo = Number(k.slice(5, 7)) - 1;
      if (!/^\d{4}$/.test(y) || !(mo >= 0 && mo < 12)) return;
      if (!out[y]) out[y] = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
      out[y][mo] += claudeDayTotal(days[k]);
    });
    return out;
  }

  /** Monthly bars for the picked year, the year before faint behind them, totals + change. */
  function renderClaudeUsageYears(days) {
    var sel = document.getElementById('claude-usage-year');
    var bars = document.getElementById('claude-usage-months');
    var totalEl = document.getElementById('claude-usage-year-total');
    if (!sel || !bars) return;
    var byYear = claudeMonthsByYear(days);
    var years = Object.keys(byYear).sort().reverse();
    if (!years.length) return;
    if (years.indexOf(claudeUsageYear) < 0) claudeUsageYear = years[0];
    sel.replaceChildren();
    years.forEach(function (y) {
      var o = document.createElement('option');
      o.value = y;
      o.textContent = y;
      if (y === claudeUsageYear) o.selected = true;
      sel.appendChild(o);
    });
    if (!sel.dataset.bound) {
      sel.dataset.bound = '1';
      sel.addEventListener('change', function () {
        claudeUsageYear = sel.value;
        var d = claudeUsageRaw && claudeUsageRaw.days ? claudeUsageRaw.days : {};
        renderClaudeUsageYears(d);
      });
    }
    var now = byYear[claudeUsageYear];
    var prevKey = String(Number(claudeUsageYear) - 1);
    var prev = byYear[prevKey] || null;
    var max = 1;
    now.concat(prev || []).forEach(function (v) { if (v > max) max = v; });
    bars.replaceChildren();
    for (var m = 0; m < 12; m++) {
      var col = document.createElement('div');
      col.className = 'claude-usage-month';
      col.title = MONTHS_SHORT[m] + ' ' + claudeUsageYear + ': ' + claudeShort(now[m]) +
        (prev ? ' · ' + MONTHS_SHORT[m] + ' ' + prevKey + ': ' + claudeShort(prev[m]) : '');
      var track = document.createElement('div');
      track.className = 'claude-usage-month-track';
      if (prev && prev[m]) {
        var ghost = document.createElement('span');
        ghost.className = 'claude-usage-month-prev';
        ghost.style.height = Math.max(2, Math.round((prev[m] / max) * 100)) + '%';
        track.appendChild(ghost);
      }
      if (now[m]) {
        var fill = document.createElement('span');
        fill.className = 'claude-usage-month-now';
        fill.style.height = Math.max(2, Math.round((now[m] / max) * 100)) + '%';
        track.appendChild(fill);
      }
      var num = document.createElement('span');
      num.className = 'claude-usage-month-num';
      num.textContent = now[m] ? claudeShort(now[m]) : '';
      var lab = document.createElement('span');
      lab.className = 'claude-usage-month-label';
      lab.textContent = MONTHS_SHORT[m].charAt(0);
      lab.setAttribute('aria-hidden', 'true');
      col.appendChild(num);
      col.appendChild(track);
      col.appendChild(lab);
      bars.appendChild(col);
    }
    if (totalEl) {
      var sum = function (arr) { return arr.reduce(function (s, v) { return s + v; }, 0); };
      var text = claudeUsageYear + ': ' + claudeShort(sum(now)) + ' tokens';
      if (prev && sum(prev)) {
        var pct = Math.round(((sum(now) - sum(prev)) / sum(prev)) * 100);
        text += ' · ' + prevKey + ': ' + claudeShort(sum(prev)) + ' (' + (pct >= 0 ? '+' : '') + pct + '%)';
      } else {
        text += ' · no ' + prevKey + ' data yet';
      }
      totalEl.textContent = text;
    }
  }

  /**
   * Weekly plan left, from the Claude Code status line (scripts/claude-statusline.mjs),
   * uploaded with the daily counts. A snapshot: it's as fresh as the last upload.
   */
  function renderClaudeUsagePlan(limits) {
    var box = document.getElementById('claude-usage-plan');
    if (!box) return;
    var week = limits && limits.week;
    var used = week ? Number(week.usedPct) : NaN;
    box.hidden = !isFinite(used);
    if (box.hidden) return;
    var left = Math.max(0, Math.min(100, Math.round(100 - used)));
    var reset = Number(week.resetsAt) || 0;
    // A snapshot from before the last reset is stale: the window has started over.
    var expired = reset && reset < Date.now();
    box.classList.toggle('is-low', !expired && left <= 15);
    var leftEl = document.getElementById('claude-usage-plan-left');
    if (leftEl) leftEl.textContent = expired ? 'Reset' : left + '%';
    var fill = document.getElementById('claude-usage-plan-fill');
    if (fill) fill.style.width = (expired ? 100 : left) + '%';
    var bar = document.getElementById('claude-usage-plan-bar');
    if (bar) bar.setAttribute('aria-valuenow', String(expired ? 0 : Math.round(used)));
    var fmt = function (ms, opts) { return new Date(ms).toLocaleString('en-US', opts); };
    var bits = [];
    if (expired) bits.push('The week reset ' + fmt(reset, { weekday: 'short', month: 'short', day: 'numeric' }) + '; run the command again for a fresh number');
    else if (reset) bits.push('Resets ' + fmt(reset, { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }));
    if (limits.savedAt) bits.push('as of ' + fmt(limits.savedAt, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }));
    var meta = document.getElementById('claude-usage-plan-meta');
    if (meta) meta.textContent = bits.join(' · ');
  }

  function renderClaudeUsage(raw) {
    var root = document.getElementById('claude-usage');
    if (!root) return;
    claudeUsageRaw = raw || null;
    var days = (raw && raw.days && typeof raw.days === 'object') ? raw.days : {};
    var keys = Object.keys(days).sort();
    var empty = document.getElementById('claude-usage-empty');
    var body = document.getElementById('claude-usage-body');
    var updated = document.getElementById('claude-usage-updated');
    if (empty) empty.hidden = keys.length > 0;
    if (body) body.hidden = !keys.length;
    if (updated) {
      updated.textContent = raw && raw.updatedAt
        ? 'Updated ' + new Date(raw.updatedAt).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })
        : '';
    }
    if (!keys.length) return;
    renderClaudeUsagePlan(raw && raw.limits);

    function sumSince(offset) {
      var from = claudeDayKey(offset);
      var tokens = 0, replies = 0;
      keys.forEach(function (k) {
        if (k >= from) { tokens += claudeDayTotal(days[k]); replies += Number(days[k].messages) || 0; }
      });
      return { tokens: tokens, replies: replies };
    }
    var today = days[claudeDayKey(0)] || {};
    var w = sumSince(6);
    var m = sumSince(29);
    var set = function (id, text) { var n = document.getElementById(id); if (n) n.textContent = text; };
    set('claude-usage-today', claudeShort(claudeDayTotal(today)));
    var plural = function (n, one, many) { return n + ' ' + (n === 1 ? one : many); };
    set('claude-usage-today-sub', plural(Number(today.messages) || 0, 'reply', 'replies') + ' · ' + plural(Number(today.sessions) || 0, 'session', 'sessions'));
    set('claude-usage-week', claudeShort(w.tokens));
    set('claude-usage-week-sub', w.replies + ' replies');
    set('claude-usage-month', claudeShort(m.tokens));
    set('claude-usage-month-sub', m.replies + ' replies');

    renderClaudeUsageWeek(days);

    renderClaudeUsageYears(days);

    // Projects over the last 30 days.
    var proj = document.getElementById('claude-usage-projects');
    if (proj) {
      var from30 = claudeDayKey(29);
      var byP = {};
      keys.forEach(function (k) {
        if (k < from30) return;
        var bp = days[k].byProject || {};
        Object.keys(bp).forEach(function (p) { byP[p] = (byP[p] || 0) + (Number(bp[p]) || 0); });
      });
      var all = Object.keys(byP).reduce(function (s, p) { return s + byP[p]; }, 0) || 1;
      proj.replaceChildren();
      Object.keys(byP).sort(function (a, b) { return byP[b] - byP[a]; }).slice(0, 6).forEach(function (p) {
        var li = document.createElement('li');
        li.className = 'claude-usage-project';
        var n1 = document.createElement('span');
        n1.textContent = p;
        var n2 = document.createElement('span');
        n2.className = 'claude-usage-project-num';
        n2.textContent = claudeShort(byP[p]) + ' · ' + Math.round((byP[p] / all) * 100) + '%';
        li.appendChild(n1);
        li.appendChild(n2);
        proj.appendChild(li);
      });
    }
  }

  function openStudioCostEditor(id) {
    var row = agencyStudioCosts.find(function (x) {
      return x.id === id;
    });
    if (!row && id !== 'new') return;
    if (id === 'new') {
      row = {
        id: '',
        name: '',
        vendor: 'other',
        status: 'active',
        url: '',
        amount: 0,
        billingCycle: 'monthly',
        renewalDate: '',
        notes: ''
      };
    }
    var titleEl = document.getElementById('studio-cost-modal-title');
    if (titleEl) titleEl.textContent = row.id ? 'Edit studio cost' : 'Add studio cost';
    document.getElementById('studio-cost-edit-id').value = row.id || '';
    document.getElementById('studio-cost-name').value = row.name || '';
    document.getElementById('studio-cost-vendor').value = row.vendor || 'other';
    document.getElementById('studio-cost-status').value = row.status || 'active';
    document.getElementById('studio-cost-url').value = row.url || '';
    document.getElementById('studio-cost-amount').value = row.amount ? String(row.amount) : '';
    document.getElementById('studio-cost-cycle').value = row.billingCycle || 'monthly';
    document.getElementById('studio-cost-renewal').value = row.renewalDate || '';
    document.getElementById('studio-cost-notes').value = row.notes || '';
    openModal('studio-cost-editor-modal');
  }

  async function saveStudioCost() {
    if (!rtdbReady()) return;
    var id = document.getElementById('studio-cost-edit-id').value.trim();
    var name = document.getElementById('studio-cost-name').value.trim();
    if (!name) {
      window.CwrUI.toast('Name is required.', { tone: 'error' });
      return;
    }
    var existing = id
      ? agencyStudioCosts.find(function (x) {
          return x.id === id;
        })
      : null;
    var payload = {
      name: name,
      vendor: normalizeStudioCostVendor(document.getElementById('studio-cost-vendor').value),
      status: normalizeStudioCostStatus(document.getElementById('studio-cost-status').value),
      url: normalizeHubExternalUrl(document.getElementById('studio-cost-url').value),
      amount: Math.max(0, Number(document.getElementById('studio-cost-amount').value) || 0),
      billingCycle: normalizeStudioCostCycle(document.getElementById('studio-cost-cycle').value),
      currency: 'USD',
      renewalDate: document.getElementById('studio-cost-renewal').value || '',
      notes: document.getElementById('studio-cost-notes').value.trim(),
      order: existing ? existing.order || 0 : agencyStudioCosts.length * 10 + 10,
      externalRef: existing ? existing.externalRef || '' : '',
      // rtdbSet replaces the whole node, so the paid stamp has to be carried
      // forward here or editing a cost would silently erase it.
      lastPaidAt: existing ? existing.lastPaidAt || '' : '',
      updatedAt: ts()
    };
    if (id) {
      if (existing && existing.createdAt) payload.createdAt = existing.createdAt;
      await window.rtdbSet(window.rtdbRef(window.rtdb, PATHS.studioCosts + '/' + id), payload);
    } else {
      payload.createdAt = ts();
      var ref = window.rtdbPush(window.rtdbRef(window.rtdb, PATHS.studioCosts));
      await window.rtdbSet(ref, payload);
    }
    closeModal('studio-cost-editor-modal');
  }

  // Long-form date for the modal preview. Built from the parts rather than
  // new Date('2026-08-11'), which JS reads as UTC and renders a day early here.
  function formatStudioCostDateLong(dateStr) {
    var parts = String(dateStr || '').split('-');
    if (parts.length !== 3) return '';
    var m = Number(parts[1]);
    var d = Number(parts[2]);
    if (!m || !d || m < 1 || m > 12) return '';
    return STUDIO_COST_MONTHS[m - 1] + ' ' + d + ', ' + parts[0];
  }

  function openStudioCostPaidModal(id) {
    var row = agencyStudioCosts.find(function (x) {
      return x.id === id;
    });
    if (!row) {
      console.error('[studio costs] No cost found for id', id);
      return;
    }
    var idEl = document.getElementById('studio-cost-paid-id');
    var dateEl = document.getElementById('studio-cost-paid-date');
    var summaryEl = document.getElementById('studio-cost-paid-summary');
    // A missing modal means the page HTML is older than this script — usually a
    // cached admin/index.html. Say so instead of returning silently, which just
    // looks like a dead button.
    if (!idEl || !dateEl) {
      console.error(
        '[studio costs] #studio-cost-paid-modal is missing from the page. ' +
          'Hard-refresh the admin page (Cmd+Shift+R) to pick up the current HTML.'
      );
      window.CwrUI.toast('Mark paid needs a page refresh to load. Press Cmd+Shift+R and try again.', { tone: 'error' });
      return;
    }

    idEl.value = row.id;
    // Default to today, but any date is allowed — bills get paid late and get
    // reconciled after the fact.
    dateEl.value = studioCostToISODate(studioCostToday());
    if (summaryEl) {
      summaryEl.textContent =
        (row.name || 'Untitled') +
        ' · ' +
        formatStudioCostMoney(row.amount) +
        studioCostCycleLabel(row.billingCycle) +
        (row.lastPaidAt ? ' · last paid ' + formatStudioCostDateLong(row.lastPaidAt) : '');
    }
    renderStudioCostPaidPreview();
    openModal('studio-cost-paid-modal');
  }

  function renderStudioCostPaidPreview() {
    var previewEl = document.getElementById('studio-cost-paid-preview');
    var idEl = document.getElementById('studio-cost-paid-id');
    var dateEl = document.getElementById('studio-cost-paid-date');
    if (!previewEl || !idEl || !dateEl) return;
    var row = agencyStudioCosts.find(function (x) {
      return x.id === idEl.value;
    });
    if (!row) {
      previewEl.textContent = '';
      return;
    }
    if (!dateEl.value) {
      previewEl.textContent = 'Pick a payment date.';
      return;
    }
    if (row.billingCycle === 'once') {
      previewEl.textContent = 'One-time cost — no renewal will be scheduled.';
      return;
    }
    var next = studioCostNextRenewal(row.renewalDate, row.billingCycle, dateEl.value);
    previewEl.textContent =
      'Renewal moves ' +
      (row.renewalDate ? formatStudioCostDateLong(row.renewalDate) + ' → ' : 'to ') +
      formatStudioCostDateLong(next) +
      '.';
  }

  // Writes the payment. Deliberately does NOT touch status — a paid subscription
  // is still an active cost, and studioCostMonthlyAmount() drops anything that
  // isn't 'active' out of the monthly burn total.
  async function confirmStudioCostPaid() {
    if (!rtdbReady()) return;
    var idEl = document.getElementById('studio-cost-paid-id');
    var dateEl = document.getElementById('studio-cost-paid-date');
    if (!idEl || !dateEl) return;
    var id = idEl.value;
    var row = agencyStudioCosts.find(function (x) {
      return x.id === id;
    });
    if (!row) return;
    var paidOn = dateEl.value;
    if (!studioCostParseDate(paidOn)) {
      window.CwrUI.toast('Pick a valid payment date.', { tone: 'error' });
      return;
    }

    await window.rtdbUpdate(window.rtdbRef(window.rtdb, PATHS.studioCosts + '/' + id), {
      lastPaidAt: paidOn,
      renewalDate: studioCostNextRenewal(row.renewalDate, row.billingCycle, paidOn),
      updatedAt: ts()
    });
    closeModal('studio-cost-paid-modal');
  }

  async function deleteStudioCost(id) {
    if (!id || !rtdbReady()) return;
    var row = agencyStudioCosts.find(function (x) {
      return x.id === id;
    });
    var label = row ? row.name || 'this service' : 'this service';
    if (!(await window.CwrUI.confirm({ title: 'Delete studio cost?', message: 'Delete studio cost “' + label + '”? This cannot be undone.', confirmLabel: 'Delete', tone: 'danger' }))) return;
    await window.rtdbRemove(window.rtdbRef(window.rtdb, PATHS.studioCosts + '/' + id));
  }

  function initStudioCosts() {
    var add = document.getElementById('studio-cost-add-btn');
    if (add && !add.dataset.bound) {
      add.dataset.bound = '1';
      add.addEventListener('click', function () {
        openStudioCostEditor('new');
      });
    }
    bindModalClose('studio-cost-editor-modal', '.agency-modal-overlay', '.agency-modal-close');
    var save = document.getElementById('studio-cost-save-btn');
    if (save && !save.dataset.bound) {
      save.dataset.bound = '1';
      save.addEventListener('click', function () {
        saveStudioCost().catch(console.error);
      });
    }

    bindModalClose('studio-cost-paid-modal', '.agency-modal-overlay', '.agency-modal-close');
    var paidDate = document.getElementById('studio-cost-paid-date');
    if (paidDate && !paidDate.dataset.bound) {
      paidDate.dataset.bound = '1';
      paidDate.addEventListener('change', renderStudioCostPaidPreview);
      paidDate.addEventListener('input', renderStudioCostPaidPreview);
    }
    var paidToday = document.getElementById('studio-cost-paid-today-btn');
    if (paidToday && !paidToday.dataset.bound) {
      paidToday.dataset.bound = '1';
      paidToday.addEventListener('click', function () {
        var el = document.getElementById('studio-cost-paid-date');
        if (!el) return;
        el.value = studioCostToISODate(studioCostToday());
        renderStudioCostPaidPreview();
      });
    }
    var paidConfirm = document.getElementById('studio-cost-paid-confirm-btn');
    if (paidConfirm && !paidConfirm.dataset.bound) {
      paidConfirm.dataset.bound = '1';
      paidConfirm.addEventListener('click', function () {
        confirmStudioCostPaid().catch(console.error);
      });
    }
  }

  // ——— Studio Docs ———
  // Reference markdown that ships with the site (the cwr-*.md files in
  // /assets/docs) read inside admin instead of in an editor. Hosting has no
  // directory listing, so the list is the paths saved here — not a folder scan.
  var MAX_STUDIO_DOCS = 24;
  var opsDocState = { selectedIndex: -1, lastOpener: null };

  function normalizeStudioDocPath(input) {
    var s = String(input || '').trim();
    if (!s) return '';
    if (/^https?:\/\//i.test(s)) return s.slice(0, 500);
    s = s.replace(/^\.?\//, '');
    // A bare filename is the common case — these all live in the docs root.
    if (s.indexOf('/') === -1) s = 'assets/docs/' + s;
    if (!/^assets\//i.test(s)) return '';
    return ('/' + s).slice(0, 500);
  }

  function studioDocFilename(doc) {
    var url = String((doc && doc.url) || '').split('?')[0];
    return url.split('/').filter(Boolean).pop() || url;
  }

  function normalizeStudioDoc(id, row) {
    row = row || {};
    var url = normalizeStudioDocPath(row.url);
    return {
      id: id,
      title: String(row.title || '').trim().slice(0, 120) || studioDocFilename({ url: url }) || 'Document',
      url: url,
      order: Number(row.order) || 0,
      updatedAt: row.updatedAt || null,
      createdAt: row.createdAt || null
    };
  }

  function applyStudioDocsFromVal(val) {
    agencyStudioDocs = [];
    if (val && typeof val === 'object') {
      Object.keys(val).forEach(function (id) {
        var doc = normalizeStudioDoc(id, val[id]);
        if (doc.url) agencyStudioDocs.push(doc);
      });
    }
    agencyStudioDocs.sort(function (a, b) {
      if (a.order !== b.order) return a.order - b.order;
      return a.title.localeCompare(b.title);
    });
    renderStudioDocsList();
    // A doc can disappear from under an open sheet on another device.
    if (opsDocState.selectedIndex >= agencyStudioDocs.length) closeOpsDocSheet();
  }

  function studioDocIcon(doc) {
    return /\.pdf(\?|$)/i.test((doc && doc.url) || '') ? 'document-outline' : 'document-text-outline';
  }

  function renderStudioDocsList() {
    var list = document.getElementById('ops-docs-list');
    if (!list) return;

    if (!agencyLoaded.studioDocs) {
      list.innerHTML = skeletonListHtml(2);
      return;
    }
    if (!agencyStudioDocs.length) {
      list.innerHTML = window.CwrUI.emptyHtml({
        icon: 'book-outline',
        title: 'No docs yet',
        textHtml: 'Add one with the filename of a Markdown file in <code>/assets/docs/</code>, for example <code>cwr-agency-overview.md</code>.',
        compact: true
      });
      return;
    }

    list.innerHTML = agencyStudioDocs
      .map(function (doc, i) {
        return (
          '<div class="ops-doc-card">' +
          '<button type="button" class="ops-doc-card-open" data-ops-doc-open="' +
          String(i) +
          '" aria-label="Open ' +
          esc(doc.title) +
          '">' +
          '<span class="ops-doc-card-head">' +
          '<ion-icon name="' +
          studioDocIcon(doc) +
          '" aria-hidden="true"></ion-icon>' +
          '<span class="ops-doc-card-title">' +
          esc(doc.title) +
          '</span>' +
          '</span>' +
          '<span class="ops-doc-card-file">' +
          esc(studioDocFilename(doc)) +
          '</span>' +
          '</button>' +
          '<div class="ops-doc-card-actions">' +
          '<button type="button" class="ops-doc-card-action" data-ops-doc-edit="' +
          esc(doc.id) +
          '" aria-label="Edit ' +
          esc(doc.title) +
          '"><ion-icon name="create-outline" aria-hidden="true"></ion-icon></button>' +
          '<button type="button" class="ops-doc-card-action ops-doc-card-action--delete" data-ops-doc-delete="' +
          esc(doc.id) +
          '" aria-label="Remove ' +
          esc(doc.title) +
          '"><ion-icon name="trash-outline" aria-hidden="true"></ion-icon></button>' +
          '</div></div>'
        );
      })
      .join('');

    list.querySelectorAll('[data-ops-doc-open]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        openOpsDocSheet(Number(btn.getAttribute('data-ops-doc-open')), btn);
      });
    });
    list.querySelectorAll('[data-ops-doc-edit]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        openStudioDocEditor(btn.getAttribute('data-ops-doc-edit'));
      });
    });
    list.querySelectorAll('[data-ops-doc-delete]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        deleteStudioDoc(btn.getAttribute('data-ops-doc-delete')).catch(console.error);
      });
    });
  }

  function openStudioDocEditor(id) {
    var row = agencyStudioDocs.find(function (x) {
      return x.id === id;
    });
    if (!row && id !== 'new') return;
    if (id === 'new') row = { id: '', title: '', url: '' };
    var titleEl = document.getElementById('ops-doc-modal-title');
    if (titleEl) titleEl.textContent = row.id ? 'Edit doc' : 'Add doc';
    document.getElementById('ops-doc-edit-id').value = row.id || '';
    document.getElementById('ops-doc-title').value = row.title || '';
    document.getElementById('ops-doc-path').value = row.url || '';
    openModal('ops-doc-editor-modal');
  }

  async function saveStudioDoc() {
    if (!rtdbReady()) return;
    var id = document.getElementById('ops-doc-edit-id').value.trim();
    var pathInput = document.getElementById('ops-doc-path').value;
    var url = normalizeStudioDocPath(pathInput);
    if (!url) {
      window.CwrUI.toast('Enter a filename in /assets/docs/ (for example cwr-agency-overview.md) or a full /assets/… path.', { tone: 'error' });
      return;
    }
    if (!/\.(md|markdown|pdf)(\?|$)/i.test(url)) {
      window.CwrUI.toast('Only Markdown (.md) and PDF files can be read here.', { tone: 'error' });
      return;
    }
    if (!id && agencyStudioDocs.length >= MAX_STUDIO_DOCS) {
      window.CwrUI.toast('That is the maximum of ' + MAX_STUDIO_DOCS + ' docs.', { tone: 'error' });
      return;
    }
    var title =
      document.getElementById('ops-doc-title').value.trim().slice(0, 120) ||
      studioDocFilename({ url: url });
    var payload = { title: title, url: url, updatedAt: ts() };
    if (id) {
      await window.rtdbUpdate(window.rtdbRef(window.rtdb, PATHS.studioDocs + '/' + id), payload);
    } else {
      payload.order = agencyStudioDocs.length;
      payload.createdAt = ts();
      await window.rtdbSet(window.rtdbPush(window.rtdbRef(window.rtdb, PATHS.studioDocs)), payload);
    }
    closeModal('ops-doc-editor-modal');
  }

  async function deleteStudioDoc(id) {
    if (!id || !rtdbReady()) return;
    var row = agencyStudioDocs.find(function (x) {
      return x.id === id;
    });
    var label = row ? row.title || 'this doc' : 'this doc';
    if (!(await window.CwrUI.confirm({ title: 'Remove from the docs list?', message: 'Remove “' + label + '” from the docs list? The file itself is not deleted.', confirmLabel: 'Remove', tone: 'danger' }))) return;
    await window.rtdbRemove(window.rtdbRef(window.rtdb, PATHS.studioDocs + '/' + id));
  }

  function opsDocSheetRoot() {
    return document.getElementById('ops-doc-sheet-root');
  }

  function renderOpsDocPickerHtml() {
    return agencyStudioDocs
      .map(function (doc, i) {
        return (
          '<button type="button" class="ops-doc-picker-item" data-ops-doc-index="' +
          String(i) +
          '">' +
          '<span class="ops-doc-picker-item-copy">' +
          '<span class="ops-doc-picker-item-title">' +
          esc(doc.title) +
          '</span>' +
          '<span class="ops-doc-picker-item-file">' +
          esc(studioDocFilename(doc)) +
          '</span>' +
          '</span>' +
          '<ion-icon name="chevron-forward-outline" aria-hidden="true"></ion-icon>' +
          '</button>'
        );
      })
      .join('');
  }

  function showOpsDocReader(index) {
    var root = opsDocSheetRoot();
    var reader = document.getElementById('ops-doc-sheet-reader');
    var doc = agencyStudioDocs[index];
    if (!root || !reader || !doc || !window.PortfolioDetailShared) return;

    opsDocState.selectedIndex = index;
    reader.innerHTML =
      '<section class="project-detail-canvas-doc" data-portfolio-canvas-doc data-canvas-doc-url="' +
      esc(doc.url) +
      '" data-canvas-doc-title="' +
      esc(doc.title) +
      '">' +
      '<div class="project-detail-canvas-body" data-portfolio-canvas-body>' +
      '<p class="project-detail-canvas-loading">Loading document…</p>' +
      '</div></section>';
    window.PortfolioDetailShared.initCanvasDoc(reader, {
      canvasDocUrl: doc.url,
      canvasDocTitle: doc.title
    });

    var titleEl = document.getElementById('ops-doc-sheet-title');
    if (titleEl) titleEl.textContent = doc.title;
    var backBtn = document.getElementById('ops-doc-sheet-back');
    if (backBtn) backBtn.hidden = agencyStudioDocs.length < 2;
    var actions = document.getElementById('ops-doc-sheet-actions');
    if (actions) actions.hidden = false;
    root.classList.add('is-reading');
    reader.scrollTop = 0;
  }

  function showOpsDocPicker() {
    var root = opsDocSheetRoot();
    if (!root) return;
    opsDocState.selectedIndex = -1;
    root.classList.remove('is-reading');
    var titleEl = document.getElementById('ops-doc-sheet-title');
    if (titleEl) titleEl.textContent = 'Studio docs';
    var backBtn = document.getElementById('ops-doc-sheet-back');
    if (backBtn) backBtn.hidden = true;
    var actions = document.getElementById('ops-doc-sheet-actions');
    if (actions) actions.hidden = true;
  }

  /**
   * The cards in the panel already are the doc list, so the sheet opens
   * straight into reading. Its list pane is only what the back arrow returns
   * to, for switching docs without closing.
   */
  function openOpsDocSheet(index, opener) {
    var doc = agencyStudioDocs[index];
    var root = opsDocSheetRoot();
    if (!root || !doc) return;
    opsDocState.lastOpener = opener || null;

    var listPane = document.getElementById('ops-doc-sheet-list');
    if (listPane) {
      listPane.innerHTML = renderOpsDocPickerHtml();
      listPane.querySelectorAll('[data-ops-doc-index]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          showOpsDocReader(Number(btn.getAttribute('data-ops-doc-index')));
        });
      });
    }

    root.setAttribute('aria-hidden', 'false');
    root.classList.add('is-open');
    document.body.classList.add('ops-doc-sheet-open');

    showOpsDocReader(index);
  }

  function closeOpsDocSheet() {
    var root = opsDocSheetRoot();
    if (!root || !root.classList.contains('is-open')) return;
    root.classList.remove('is-open', 'is-reading');
    root.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('ops-doc-sheet-open');
    opsDocState.selectedIndex = -1;
    var reader = document.getElementById('ops-doc-sheet-reader');
    if (reader) reader.innerHTML = '';
    if (opsDocState.lastOpener && typeof opsDocState.lastOpener.focus === 'function') {
      opsDocState.lastOpener.focus();
    }
    opsDocState.lastOpener = null;
  }

  function currentOpsDoc() {
    return agencyStudioDocs[opsDocState.selectedIndex] || null;
  }

  function downloadCurrentOpsDoc() {
    var doc = currentOpsDoc();
    if (!doc) return;
    var href = window.PortfolioDetailShared
      ? window.PortfolioDetailShared.displayCanvasDocSrc(doc.url)
      : doc.url;
    fetch(href)
      .then(function (res) {
        if (!res.ok) throw new Error('download failed');
        return res.blob();
      })
      .then(function (blob) {
        var a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = studioDocFilename(doc);
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(function () {
          URL.revokeObjectURL(a.href);
        }, 1000);
      })
      .catch(function () {
        window.open(href, '_blank', 'noopener,noreferrer');
      });
  }

  /**
   * Prints the rendered document rather than the raw file, so "save as PDF"
   * produces the formatted page. A PDF already prints itself, so that just
   * opens in a tab.
   */
  function printCurrentOpsDoc() {
    var doc = currentOpsDoc();
    if (!doc) return;
    var href = window.PortfolioDetailShared
      ? window.PortfolioDetailShared.displayCanvasDocSrc(doc.url)
      : doc.url;
    if (/\.pdf(\?|$)/i.test(doc.url)) {
      window.open(href, '_blank', 'noopener,noreferrer');
      return;
    }
    var body = document.querySelector('#ops-doc-sheet-reader [data-portfolio-canvas-body]');
    if (!body) return;
    var win = window.open('', '_blank');
    if (!win) return;
    win.document.write(
      '<!DOCTYPE html><html><head><meta charset="utf-8"><title>' +
        esc(doc.title) +
        '</title>' +
        '<link rel="stylesheet" href="/assets/css/portfolio-markdown.css">' +
        '<style>body{margin:0;padding:32px;background:#fff;color:#111;' +
        'font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;}' +
        '.portfolio-markdown{max-width:44rem;margin:0 auto;}' +
        'a{color:#0645ad;}img{max-width:100%;}</style></head><body>' +
        body.innerHTML +
        '</body></html>'
    );
    win.document.close();
    // Images and the stylesheet need to land before the print dialog measures.
    win.addEventListener('load', function () {
      win.focus();
      win.print();
    });
  }

  function initStudioDocs() {
    var add = document.getElementById('ops-doc-add-btn');
    if (add && !add.dataset.bound) {
      add.dataset.bound = '1';
      add.addEventListener('click', function () {
        openStudioDocEditor('new');
      });
    }
    bindModalClose('ops-doc-editor-modal', '.agency-modal-overlay', '.agency-modal-close');
    var save = document.getElementById('ops-doc-save-btn');
    if (save && !save.dataset.bound) {
      save.dataset.bound = '1';
      save.addEventListener('click', function () {
        saveStudioDoc().catch(console.error);
      });
    }

    var root = opsDocSheetRoot();
    if (root && !root.dataset.bound) {
      root.dataset.bound = '1';
      var backdrop = document.getElementById('ops-doc-sheet-backdrop');
      if (backdrop) backdrop.addEventListener('click', closeOpsDocSheet);
      var closeBtn = document.getElementById('ops-doc-sheet-close');
      if (closeBtn) closeBtn.addEventListener('click', closeOpsDocSheet);
      var backBtn = document.getElementById('ops-doc-sheet-back');
      if (backBtn) backBtn.addEventListener('click', showOpsDocPicker);
      var downloadBtn = document.getElementById('ops-doc-download');
      if (downloadBtn) downloadBtn.addEventListener('click', downloadCurrentOpsDoc);
      var printBtn = document.getElementById('ops-doc-print');
      if (printBtn) printBtn.addEventListener('click', printCurrentOpsDoc);
      document.addEventListener('keydown', function (e) {
        if (e.key !== 'Escape') return;
        if (!root.classList.contains('is-open')) return;
        // Esc backs out one level, matching the portal guide sheet.
        if (root.classList.contains('is-reading') && agencyStudioDocs.length > 1) showOpsDocPicker();
        else closeOpsDocSheet();
      });
    }

    renderStudioDocsList();
  }

  // ——— Firebase Health ———
  var HEALTH_CHECK_KEYS = ['rulesOk', 'authOk', 'functionsOk', 'rtdbOk', 'hostingOk'];

  function normalizeHealthRecord(raw) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
    var checks = raw.checks && typeof raw.checks === 'object' ? raw.checks : raw;
    function flag(obj, keys) {
      for (var i = 0; i < keys.length; i++) {
        var v = obj[keys[i]];
        if (v === true || v === 1 || v === 'true' || v === '1' || v === 'yes') return true;
      }
      return false;
    }
    return {
      rulesOk: flag(checks, ['rulesOk', 'rulesDeployed', 'rules_deployed', 'rules']),
      authOk: flag(checks, ['authOk', 'authConfigured', 'auth_configured', 'auth']),
      functionsOk: flag(checks, ['functionsOk', 'functionsHealthy', 'functions_healthy', 'functions']),
      rtdbOk: flag(checks, ['rtdbOk', 'rtdbWithinLimits', 'rtdb_within_limits', 'rtdb']),
      hostingOk: flag(checks, ['hostingOk', 'hostingLive', 'hosting_live', 'hosting']),
      notes: String(raw.notes || raw.note || checks.notes || '').trim(),
      updatedAt: raw.updatedAt != null ? raw.updatedAt : raw.updated_at || checks.updatedAt
    };
  }

  function mergeHealthSnapshot(val) {
    agencyHealthByProject = {};
    if (!val || typeof val !== 'object' || Array.isArray(val)) return;
    Object.keys(val).forEach(function (id) {
      var normalized = normalizeHealthRecord(val[id]);
      if (normalized) agencyHealthByProject[id] = normalized;
    });
  }

  function healthProjectLabel(projectId) {
    var p = agencyProjects.find(function (x) { return x.id === projectId; });
    if (p) return p.clientName || p.title || projectId;
    return 'Project ' + projectId;
  }

  function pickAutoHealthProjectId() {
    var savedIds = Object.keys(agencyHealthByProject);
    if (!savedIds.length) return '';
    if (healthSelectedProjectId && agencyHealthByProject[healthSelectedProjectId]) {
      return healthSelectedProjectId;
    }
    var i;
    for (i = 0; i < savedIds.length; i++) {
      if (agencyProjects.some(function (p) { return p.id === savedIds[i]; })) {
        return savedIds[i];
      }
    }
    return savedIds[0];
  }

  function updateHealthLoadBanner() {
    var meta = document.getElementById('health-status-meta');
    if (!meta) return;
    var count = Object.keys(agencyHealthByProject).length;
    if (!count) {
      if (!isAdmin() || !rtdbReady()) {
        meta.hidden = false;
        meta.textContent = 'Sign in and wait for Realtime Database to load saved checks.';
        meta.classList.add('is-empty');
      }
      return;
    }
    if (!document.getElementById('health-project-select') || !document.getElementById('health-project-select').value) {
      meta.hidden = false;
      meta.classList.remove('is-empty');
      meta.textContent =
        count +
        ' saved health record' +
        (count === 1 ? '' : 's') +
        ' in Firebase — select a project hub or use a saved record below.';
    }
  }

  function renderHealthSavedRecordsList() {
    var wrap = document.getElementById('health-saved-records');
    var list = document.getElementById('health-saved-records-list');
    if (!wrap || !list) return;
    var ids = Object.keys(agencyHealthByProject);
    if (!ids.length) {
      wrap.hidden = true;
      list.innerHTML = '';
      return;
    }
    wrap.hidden = false;
    list.innerHTML = ids
      .map(function (id) {
        var h = agencyHealthByProject[id];
        var done = healthCheckedCount(h);
        var when = healthTimestampLabel(h && h.updatedAt);
        var inHub = agencyProjects.some(function (p) { return p.id === id; });
        return (
          '<li><button type="button" class="health-saved-record-btn" data-health-project-id="' +
          esc(id) +
          '">' +
          '<span class="health-saved-record-label">' +
          esc(healthProjectLabel(id)) +
          (inHub ? '' : ' <span class="health-saved-record-tag">legacy id</span>') +
          '</span>' +
          '<span class="health-saved-record-meta">' +
          esc(done + '/' + HEALTH_CHECK_KEYS.length + ' checks' + (when ? ' · ' + when : '')) +
          '</span></button></li>'
        );
      })
      .join('');
    if (!list.dataset.bound) {
      list.dataset.bound = '1';
      list.addEventListener('click', function (e) {
        var btn = e.target.closest('[data-health-project-id]');
        if (!btn) return;
        var pid = btn.getAttribute('data-health-project-id');
        var sel = document.getElementById('health-project-select');
        if (sel) {
          ensureHealthSelectOption(pid);
          setHealthSelectValue(sel, pid);
        }
        loadHealthForProject(pid);
      });
    }
  }

  function refreshHealthUiAfterData(autoSelect) {
    renderHealthSavedRecordsList();
    updateHealthLoadBanner();
    var sel = document.getElementById('health-project-select');
    if (!sel) return;
    if (autoSelect !== false) {
      var autoId = pickAutoHealthProjectId();
      if (autoId) {
        ensureHealthSelectOption(autoId);
        setHealthSelectValue(sel, autoId);
        healthSelectedProjectId = autoId;
      }
    }
    if (sel.value) {
      setHealthFormEnabled(true);
      applyHealthToForm(agencyHealthByProject[sel.value] || null);
    }
    if (clientProjectsSelectedId) renderClientProjectsWorkspace();
    refreshClientProjectsPicker();
  }

  function fetchFirebaseHealthOnce() {
    if (!rtdbReady()) return Promise.resolve();
    return window
      .rtdbGet(window.rtdbRef(window.rtdb, PATHS.firebaseHealth))
      .then(function (snap) {
        mergeHealthSnapshot(snap.val());
        refreshHealthUiAfterData(true);
      })
      .catch(function (err) {
        console.error('Firebase Health: could not load agencyFirebaseHealth', err);
        setHealthSaveFeedback(
          (err && err.message) ? err.message : 'Could not load health records from Firebase.',
          true
        );
      });
  }

  function healthTimestampLabel(value) {
    if (value == null || value === '') return '';
    var ms;
    if (typeof value === 'number') ms = value;
    else if (value && typeof value.toDate === 'function') ms = value.toDate().getTime();
    else if (value && typeof value === 'object' && value.seconds != null) {
      ms = value.seconds * 1000;
    } else {
      ms = new Date(value).getTime();
    }
    if (!ms || isNaN(ms)) return '';
    try {
      return new Date(ms).toLocaleString(undefined, {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit'
      });
    } catch (e) {
      return '';
    }
  }

  function healthCheckedCount(h) {
    if (!h) return 0;
    return HEALTH_CHECK_KEYS.filter(function (key) { return h[key]; }).length;
  }

  function setHealthFormEnabled(enabled) {
    var card = document.getElementById('health-checklist-card');
    var notes = document.getElementById('health-notes');
    var save = document.getElementById('health-save-btn');
    if (card) card.disabled = !enabled;
    if (notes) notes.disabled = !enabled;
    if (save) save.disabled = !enabled;
  }

  function clearHealthForm(disableForm) {
    HEALTH_CHECK_KEYS.forEach(function (key) {
      var el = document.getElementById('health-' + key);
      if (el) el.checked = false;
    });
    var notes = document.getElementById('health-notes');
    if (notes) notes.value = '';
    var meta = document.getElementById('health-status-meta');
    if (meta) {
      meta.hidden = true;
      meta.textContent = '';
      meta.classList.remove('is-empty');
    }
    var feedback = document.getElementById('health-save-feedback');
    if (feedback) {
      feedback.textContent = '';
      feedback.classList.remove('is-success', 'is-error');
    }
    if (disableForm) setHealthFormEnabled(false);
  }

  function applyHealthToForm(h) {
    var normalized = h ? normalizeHealthRecord(h) : null;
    HEALTH_CHECK_KEYS.forEach(function (key) {
      var el = document.getElementById('health-' + key);
      if (el) el.checked = normalized ? !!normalized[key] : false;
    });
    var notes = document.getElementById('health-notes');
    if (notes) notes.value = normalized ? normalized.notes : '';

    var meta = document.getElementById('health-status-meta');
    if (meta) {
      if (!normalized) {
        meta.hidden = false;
        meta.textContent = 'No saved health check for this project yet.';
        meta.classList.add('is-empty');
      } else {
        var when = healthTimestampLabel(normalized.updatedAt);
        var done = healthCheckedCount(normalized);
        meta.hidden = false;
        meta.classList.remove('is-empty');
        meta.textContent =
          (when ? 'Last saved ' + when + '. ' : 'Saved. ') +
          done +
          ' of ' +
          HEALTH_CHECK_KEYS.length +
          ' checks complete.';
      }
    }
  }

  function setHealthSelectValue(sel, value) {
    if (!sel) return;
    if (typeof window.setBusinessDocSelectValue === 'function' && sel.closest('.business-doc-select')) {
      window.setBusinessDocSelectValue(sel, value || '', true);
    } else {
      sel.value = value || '';
    }
  }

  function healthSelectHasOption(sel, projectId) {
    if (!sel || !projectId) return false;
    var wrap = sel.closest('.business-doc-select');
    if (wrap) {
      var found = false;
      wrap.querySelectorAll('.business-doc-select-option').forEach(function (opt) {
        if (opt.getAttribute('data-value') === projectId) found = true;
      });
      return found;
    }
    var i;
    for (i = 0; i < sel.options.length; i++) {
      if (sel.options[i].value === projectId) return true;
    }
    return false;
  }

  function ensureHealthSelectOption(projectId) {
    var sel = document.getElementById('health-project-select');
    if (!sel || !projectId || healthSelectHasOption(sel, projectId)) return;
    var wrap = sel.closest('.business-doc-select');
    if (wrap && typeof window.setBusinessDocSelectOptions === 'function') {
      var menu = wrap.querySelector('.business-doc-select-menu');
      var existing = [];
      if (menu) {
        menu.querySelectorAll('.business-doc-select-option').forEach(function (opt) {
          var v = opt.getAttribute('data-value') || '';
          if (!v) return;
          existing.push({ value: v, label: opt.textContent || v });
        });
      }
      existing.push({
        value: projectId,
        label: healthProjectLabel(projectId) + ' (saved in Firebase)'
      });
      window.setBusinessDocSelectOptions(sel, existing, {
        placeholder: 'Select project hub…',
        value: sel.value || '',
        keepValue: true
      });
      return;
    }
    var opt = document.createElement('option');
    opt.value = projectId;
    opt.textContent = healthProjectLabel(projectId) + ' (saved in Firebase)';
    sel.appendChild(opt);
  }

  function renderFirebaseHealthProjectSelect() {
    var sel = document.getElementById('health-project-select');
    if (!sel) return;
    var previous = healthSelectedProjectId || sel.value || '';
    var options = agencyProjects.map(function (p) {
      return { value: p.id, label: p.clientName || p.title || p.id };
    });
    if (typeof window.setBusinessDocSelectOptions === 'function') {
      var next =
        previous && agencyProjects.some(function (p) { return p.id === previous; })
          ? previous
          : '';
      window.setBusinessDocSelectOptions(sel, options, {
        placeholder: 'Select project hub…',
        value: next,
        keepValue: false
      });
      healthSelectedProjectId = next;
      return;
    }
    sel.innerHTML =
      '<option value="">Select project hub…</option>' +
      agencyProjects
        .map(function (p) {
          return (
            '<option value="' +
            esc(p.id) +
            '">' +
            esc(p.clientName || p.title || p.id) +
            '</option>'
          );
        })
        .join('');
    if (previous && agencyProjects.some(function (p) { return p.id === previous; })) {
      sel.value = previous;
      healthSelectedProjectId = previous;
    } else {
      sel.value = '';
      healthSelectedProjectId = '';
    }
  }

  async function loadHealthForProject(projectId) {
    healthSelectedProjectId = projectId || '';
    if (!projectId) {
      clearHealthForm(true);
      updateHealthLoadBanner();
      return;
    }
    setHealthFormEnabled(true);
    ensureHealthSelectOption(projectId);

    if (agencyHealthByProject[projectId]) {
      applyHealthToForm(agencyHealthByProject[projectId]);
      setHealthSaveFeedback('', false);
      return;
    }

    if (!rtdbReady()) {
      applyHealthToForm(null);
      setHealthSaveFeedback('Realtime Database is not ready.', true);
      return;
    }

    try {
      var snap = await window.rtdbGet(
        window.rtdbRef(window.rtdb, PATHS.firebaseHealth + '/' + projectId)
      );
      var raw = snap.val();
      if (raw && typeof raw === 'object') {
        var normalized = normalizeHealthRecord(raw);
        if (normalized) agencyHealthByProject[projectId] = normalized;
      }
      applyHealthToForm(agencyHealthByProject[projectId] || null);
      renderHealthSavedRecordsList();
      setHealthSaveFeedback('', false);
    } catch (err) {
      console.error('Firebase Health: could not load', err);
      applyHealthToForm(null);
      setHealthSaveFeedback(
        (err && err.message) ? err.message : 'Could not load health check.',
        true
      );
    }
  }

  function setHealthSaveFeedback(message, isError) {
    var el = document.getElementById('health-save-feedback');
    if (!el) return;
    el.textContent = message || '';
    el.classList.toggle('is-success', !!message && !isError);
    el.classList.toggle('is-error', !!message && !!isError);
  }

  async function saveHealth() {
    var sel = document.getElementById('health-project-select');
    var projectId = sel ? sel.value : '';
    if (!projectId || !rtdbReady()) {
      setHealthSaveFeedback('Select a project hub first.', true);
      return;
    }
    var payload = {
      rulesOk: !!document.getElementById('health-rulesOk').checked,
      authOk: !!document.getElementById('health-authOk').checked,
      functionsOk: !!document.getElementById('health-functionsOk').checked,
      rtdbOk: !!document.getElementById('health-rtdbOk').checked,
      hostingOk: !!document.getElementById('health-hostingOk').checked,
      notes: document.getElementById('health-notes').value.trim(),
      updatedAt: ts()
    };
    try {
      await window.rtdbSet(
        window.rtdbRef(window.rtdb, PATHS.firebaseHealth + '/' + projectId),
        payload
      );
      agencyHealthByProject[projectId] = normalizeHealthRecord(payload);
      applyHealthToForm(agencyHealthByProject[projectId]);
      renderHealthSavedRecordsList();
      updateHealthLoadBanner();
      setHealthSaveFeedback('Health check saved.', false);
      if (typeof window.renderAdminOverview === 'function') window.renderAdminOverview();
    } catch (err) {
      console.error('Firebase Health: save failed', err);
      setHealthSaveFeedback((err && err.message) ? err.message : 'Save failed.', true);
    }
  }

  function refreshFirebaseHealthPanel() {
    renderFirebaseHealthProjectSelect();
    fetchFirebaseHealthOnce().then(function () {
      var sel = document.getElementById('health-project-select');
      if (sel && sel.value) {
        return loadHealthForProject(sel.value);
      }
      if (!Object.keys(agencyHealthByProject).length) {
        clearHealthForm(true);
      }
    });
  }

  function initFirebaseHealth() {
    var sel = document.getElementById('health-project-select');
    if (sel && !sel.dataset.healthBound) {
      sel.dataset.healthBound = '1';
      sel.addEventListener('change', function () {
        loadHealthForProject(sel.value);
      });
    }
    var save = document.getElementById('health-save-btn');
    if (save && !save.dataset.healthBound) {
      save.dataset.healthBound = '1';
      save.addEventListener('click', function () {
        saveHealth().catch(console.error);
      });
    }
    updateHealthLoadBanner();
  }

  // ——— Clients Projects (unified workspace) ———
  var clientProjectsSelectedId = '';
  var clientProjectsSearchQuery = '';
  var clientProjectsBound = false;
  var clientProjectsPickerBound = false;
  var clientProjectsSortBound = false;
  var clientProjectsDndBound = false;
  var cpDeliveryDragProjectId = null;
  var cpDeliveryDragMoved = false;
  var CP_DELIVERY_STAGES = ['demo', 'converting', 'client'];
  var CP_CLIENT_SORT_KEY = 'cp-client-projects-sort';
  var CP_CLIENT_SORT_OPTIONS = ['name', 'attention', 'milestones', 'maintenance', 'added'];
  var CP_SPARSE_SIDE_MAX = 3;
  var clientProjectsSort = (function () {
    try {
      var saved = localStorage.getItem(CP_CLIENT_SORT_KEY);
      if (CP_CLIENT_SORT_OPTIONS.indexOf(saved) >= 0) return saved;
    } catch (e) { /* ignore */ }
    return 'name';
  })();
  var cpSectionCollapseByHub = {};

  function cpMoney(amount) {
    if (typeof window.formatPipelineMoney === 'function') return window.formatPipelineMoney(amount);
    var n = Number(amount);
    if (isNaN(n) || n < 0) return '$0';
    return '$' + Math.round(n).toLocaleString();
  }

  function cpStageLabel(stage) {
    if (typeof window.pipelineStageLabel === 'function') return window.pipelineStageLabel(stage);
    return stage || '';
  }

  function findMaintenanceForHub(hub) {
    if (!hub) return null;
    var byProject = agencyMaintenance.find(function (m) {
      return m.projectId === hub.id;
    });
    if (byProject) return byProject;
    var cn = (hub.clientName || '').toLowerCase().trim();
    if (!cn) return null;
    return (
      agencyMaintenance.find(function (m) {
        return (m.clientName || '').toLowerCase().trim() === cn;
      }) || null
    );
  }

  function findBusinessDocsForHub(hub) {
    if (!hub || typeof window.getBusinessDocsSnapshot !== 'function') return [];
    var docs = window.getBusinessDocsSnapshot();
    var bid = hub.businessDocId || '';
    var cn = (hub.clientName || '').toLowerCase().trim();
    return docs.filter(function (d) {
      if (bid && d.id === bid) return true;
      if (cn && (d.clientName || '').toLowerCase().trim() === cn) return true;
      return false;
    });
  }

  function findPortfolioForHub(hub) {
    if (!hub) return null;
    var list = getPortfolioList();
    if (hub.portfolioProjectId) {
      var linked = list.find(function (p) {
        return p.id === hub.portfolioProjectId;
      });
      if (linked) return linked;
    }
    var title = (hub.title || hub.clientName || '').toLowerCase().trim();
    if (!title) return null;
    return (
      list.find(function (p) {
        var pt = (p.title || '').toLowerCase();
        return pt.indexOf(title) >= 0 || title.indexOf(pt) >= 0;
      }) || null
    );
  }

  function getHubById(id) {
    return agencyProjects.find(function (p) {
      return p.id === id;
    });
  }

  function clientPickerInitials(name) {
    var parts = String(name || '')
      .trim()
      .split(/\s+/)
      .filter(Boolean);
    if (!parts.length) return '?';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
  }

  function hubHasPortalGuide(hub) {
    return normalizePortalGuides(hub).length > 0;
  }

  function getClientPickerMeta(hub) {
    if (!hub) {
      return {
        milestones: '0/0',
        milestonesPct: 0,
        healthLabel: 'Health —',
        healthClass: '',
        maintPending: false,
        maintAwaitingPayment: false,
        hasGuide: false
      };
    }
    var done = (hub.milestones || []).filter(function (m) {
      return m.done;
    }).length;
    var total = hub.milestones ? hub.milestones.length : 0;
    var health = agencyHealthByProject[hub.id];
    var healthDone = health ? healthCheckedCount(health) : 0;
    var healthClass =
      healthDone >= HEALTH_CHECK_KEYS.length
        ? 'is-good'
        : healthDone > 0
          ? 'is-warn'
          : 'is-bad';
    var healthLabel = health
      ? 'Health ' + healthDone + '/' + HEALTH_CHECK_KEYS.length
      : 'Health —';
    var maint = findMaintenanceForHub(hub);
    var maintPending = !!(maint && maint.effectivePlanStatus === 'pending');
    var maintAwaitingPayment = !!(
      maint &&
      maint.effectivePlanStatus === 'active' &&
      maint.paymentStatus === 'awaiting'
    );
    return {
      milestones: done + '/' + (total || 0),
      milestonesPct: total ? Math.round((done / total) * 100) : 0,
      milestonesDone: done,
      milestonesTotal: total,
      healthLabel: healthLabel,
      healthClass: healthClass,
      healthMissing: !health,
      maintPending: maintPending,
      maintAwaitingPayment: maintAwaitingPayment,
      maintTier: maint && maint.planTier ? maint.planTier : '',
      hasGuide: hubHasPortalGuide(hub)
    };
  }

  function hubMatchesClientSearch(hub, query) {
    if (!query) return true;
    var hay = ((hub.clientName || '') + ' ' + (hub.title || '')).toLowerCase();
    return hay.indexOf(query) >= 0;
  }

  function leadMatchesClientSearch(lead, query) {
    if (!query) return true;
    var hay = ((lead.name || '') + ' ' + (lead.company || '')).toLowerCase();
    return hay.indexOf(query) >= 0;
  }

  function getDepositLeadsWithoutHub() {
    if (typeof window.getPipelineLeadsSnapshot !== 'function') return [];
    return window.getPipelineLeadsSnapshot().filter(function (lead) {
      if (lead.stage !== 'deposit') return false;
      return !agencyProjects.some(function (p) {
        return p.leadId === lead.id;
      });
    });
  }

  function renderCpDepositLeadCard(lead) {
    var title = (lead.name || lead.company || 'Untitled lead').trim();
    var sub = lead.company && lead.name && lead.company !== lead.name ? lead.company : cpStageLabel('deposit');
    var initials = clientPickerInitials(title);
    return (
      '<button type="button" class="cp-client-picker-card cp-client-picker-card--deposit cp-client-picker-row cp-onboard-card" ' +
      'data-cp-lead-id="' +
      esc(lead.id) +
      '">' +
      '<span class="cp-client-picker-avatar" aria-hidden="true">' +
      esc(initials) +
      '</span>' +
      '<span class="cp-client-picker-row-main">' +
      '<span class="cp-client-picker-row-head">' +
      '<span class="cp-client-picker-card-title">' +
      esc(title) +
      '</span>' +
      '<span class="cp-client-picker-row-badges">' +
      '<span class="cp-client-picker-badge is-deposit">Deposit paid</span>' +
      '<span class="cp-client-picker-badge">' +
      esc(cpMoney(lead.value)) +
      '</span>' +
      '</span></span>' +
      '<span class="cp-client-picker-card-sub">' +
      esc(sub) +
      ' · Ready to onboard</span>' +
      '</span>' +
      '<ion-icon name="add-circle-outline" class="cp-client-picker-chevron" aria-hidden="true"></ion-icon>' +
      '</button>'
    );
  }

  function renderCpHubDeliveryCard(p) {
    var title = (p.clientName || p.title || 'Untitled').trim();
    var meta = getClientPickerMeta(p);
    var selected = clientProjectsSelectedId === p.id;
    var initials = clientPickerInitials(title);
    var maintBadge = meta.maintPending
      ? '<span class="cp-client-picker-badge is-pending">Plan pending</span>'
      : meta.maintAwaitingPayment
        ? '<span class="cp-client-picker-badge is-pending">Awaiting payment</span>'
        : '';
    var guideCount = normalizePortalGuides(p).length;
    var guideBadge = meta.hasGuide
      ? '<span class="cp-client-picker-badge is-guide">' +
        (guideCount > 1 ? guideCount + ' guides' : 'Guide') +
        '</span>'
      : '';
    var previewBadge = p.expoUrl
      ? '<span class="cp-client-picker-badge is-preview">Preview</span>'
      : '';
    return (
      '<article class="cp-delivery-card' +
      (selected ? ' is-selected' : '') +
      '" draggable="true" tabindex="0" role="button" ' +
      'data-project-id="' +
      esc(p.id) +
      '" data-cp-client-id="' +
      esc(p.id) +
      '" aria-pressed="' +
      (selected ? 'true' : 'false') +
      '">' +
      '<div class="cp-delivery-card-top">' +
      '<span class="cp-client-picker-avatar" aria-hidden="true">' +
      esc(initials) +
      '</span>' +
      '<span class="cp-delivery-card-title" title="' +
      esc(title) +
      '">' +
      esc(title) +
      '</span>' +
      '</div>' +
      '<div class="cp-delivery-card-badges">' +
      previewBadge +
      maintBadge +
      guideBadge +
      '<span class="cp-client-picker-badge ' +
      esc(meta.healthClass) +
      '">' +
      esc(meta.healthLabel) +
      '</span>' +
      '</div>' +
      (meta.milestonesTotal
        ? '<div class="cp-client-picker-progress" aria-label="' +
          esc(meta.milestones + ' milestones complete') +
          '">' +
          '<span class="cp-client-picker-progress-track">' +
          '<span class="cp-client-picker-progress-fill" style="width:' +
          esc(String(meta.milestonesPct)) +
          '%"></span></span>' +
          '<span class="cp-client-picker-progress-label">' +
          esc(meta.milestones) +
          ' milestones</span></div>'
        : '<span class="cp-client-picker-progress-label cp-client-picker-progress-label--empty">No milestones</span>') +
      '</article>'
    );
  }

  /** @deprecated Prefer renderCpHubDeliveryCard — kept for any leftover callers. */
  function renderCpHubPickerCard(p) {
    return renderCpHubDeliveryCard(p);
  }

  function clientHubSortName(hub) {
    return String(hub.clientName || hub.title || '').trim();
  }

  function clientHubCreatedMs(hub) {
    var value = hub && hub.createdAt;
    if (value == null || value === '') return 0;
    if (typeof value === 'number' && isFinite(value)) return value;
    if (typeof value === 'string') {
      var asNum = Number(value);
      if (isFinite(asNum) && asNum > 0) return asNum;
      var parsed = Date.parse(value);
      return isNaN(parsed) ? 0 : parsed;
    }
    if (typeof value === 'object') {
      if (typeof value.toMillis === 'function') return value.toMillis();
      if (typeof value.seconds === 'number') return value.seconds * 1000;
    }
    return 0;
  }

  function clientHubAttentionScore(hub) {
    var meta = getClientPickerMeta(hub);
    var score = 0;
    if (meta.maintPending || meta.maintAwaitingPayment) score += 100;
    if (meta.healthMissing || meta.healthClass === 'is-bad') score += 40;
    else if (meta.healthClass === 'is-warn') score += 20;
    if (!meta.milestonesTotal) score += 10;
    else score += Math.max(0, 10 - Math.round(meta.milestonesPct / 10));
    return score;
  }

  function sortClientHubs(hubs, sortMode) {
    var mode = CP_CLIENT_SORT_OPTIONS.indexOf(sortMode) >= 0 ? sortMode : 'name';
    return hubs.slice().sort(function (a, b) {
      if (mode === 'attention') {
        var sa = clientHubAttentionScore(a);
        var sb = clientHubAttentionScore(b);
        if (sa !== sb) return sb - sa;
      } else if (mode === 'milestones') {
        var ma = getClientPickerMeta(a);
        var mb = getClientPickerMeta(b);
        var pa = ma.milestonesTotal ? ma.milestonesPct : -1;
        var pb = mb.milestonesTotal ? mb.milestonesPct : -1;
        if (pa !== pb) return pa - pb;
      } else if (mode === 'maintenance') {
        var hasA = findMaintenanceForHub(a) ? 0 : 1;
        var hasB = findMaintenanceForHub(b) ? 0 : 1;
        if (hasA !== hasB) return hasA - hasB;
        var metaA = getClientPickerMeta(a);
        var metaB = getClientPickerMeta(b);
        var pendingA = metaA.maintPending || metaA.maintAwaitingPayment ? 0 : 1;
        var pendingB = metaB.maintPending || metaB.maintAwaitingPayment ? 0 : 1;
        if (pendingA !== pendingB) return pendingA - pendingB;
      } else if (mode === 'added') {
        var ca = clientHubCreatedMs(a);
        var cb = clientHubCreatedMs(b);
        if (ca !== cb) return cb - ca;
      }
      return clientHubSortName(a).localeCompare(clientHubSortName(b), undefined, { sensitivity: 'base' });
    });
  }

  function syncClientProjectsSortChips() {
    var root = document.getElementById('client-projects-sort');
    if (!root) return;
    root.querySelectorAll('[data-cp-sort]').forEach(function (btn) {
      var active = btn.getAttribute('data-cp-sort') === clientProjectsSort;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
  }

  function setClientProjectsSort(sortMode) {
    if (CP_CLIENT_SORT_OPTIONS.indexOf(sortMode) < 0) return;
    clientProjectsSort = sortMode;
    try {
      localStorage.setItem(CP_CLIENT_SORT_KEY, sortMode);
    } catch (e) { /* ignore */ }
    syncClientProjectsSortChips();
    renderClientProjectsPickerList();
  }

  /** Auto stack: Converting+Client stack when sparse; Demo wraps when busy. */
  function applyDeliveryBoardLayoutClasses(bucketCounts) {
    var board = document.getElementById('cp-delivery-board');
    if (!board) return;
    var counts = bucketCounts || {};
    var convertingCount = Number(counts.converting) || 0;
    var clientCount = Number(counts.client) || 0;
    var sideCount = convertingCount + clientCount;
    var demoCount = Number(counts.demo) || 0;

    board.classList.remove(
      'is-layout-asymmetric',
      'is-layout-demo-wrap',
      'is-layout-sparse',
      'is-layout-sparse-stacked',
      'is-demo-cards-wrap'
    );

    board.classList.add('is-layout-sparse');
    if (sideCount <= CP_SPARSE_SIDE_MAX) {
      board.classList.add('is-layout-sparse-stacked');
      board.classList.add('is-demo-cards-wrap');
    } else if (demoCount >= 4) {
      board.classList.add('is-demo-cards-wrap');
    }
  }

  var CP_DRAWER_TRANSITION_MS = 380;

  /*
   * Live clients (deliveryStage 'client') open as a full page inside the
   * Clients panel instead of the drawer. It is the same element and the same
   * renderer, so every id, action and save function is shared; page mode only
   * moves the drawer into #cp-client-page-host and changes its chrome.
   * Decided when a client is opened, not on every render.
   */
  var cpPageMode = false;
  var CP_OPEN_CLIENT_KEY = 'cpOpenClient';
  var cpPageRestoreDone = false;

  function isCpPageModeHub(hub) {
    return !!hub && deliveryStageOf(hub) === 'client';
  }

  function mountCpClientDrawerToBody() {
    var drawer = document.getElementById('cp-client-drawer');
    var overlay = document.getElementById('cp-client-drawer-overlay');
    if (overlay && overlay.parentElement !== document.body) {
      document.body.appendChild(overlay);
    }
    if (drawer && drawer.parentElement !== document.body) {
      document.body.appendChild(drawer);
    }
    if (drawer) {
      drawer.classList.remove('cp-client-drawer--page');
      drawer.setAttribute('data-layer', 'drawer');
    }
    var host = document.getElementById('cp-client-page-host');
    if (host) host.hidden = true;
    document.body.classList.remove('cp-client-page-open');
  }

  function isCpClientDrawerOpen() {
    var drawer = document.getElementById('cp-client-drawer');
    return !!(drawer && !drawer.hidden);
  }

  /** The sticky tab strip sits under the sticky header, whatever height it wraps to. */
  function syncCpPageHeadHeight() {
    var drawer = document.getElementById('cp-client-drawer');
    var head = drawer && drawer.querySelector('.cp-client-drawer-header');
    if (!head) return;
    drawer.style.setProperty('--cp-page-head-h', Math.round(head.getBoundingClientRect().height) + 'px');
  }

  var cpPageHeadObserved = false;

  function openCpClientPage() {
    var drawer = document.getElementById('cp-client-drawer');
    var overlay = document.getElementById('cp-client-drawer-overlay');
    var host = document.getElementById('cp-client-page-host');
    if (!drawer || !host) return;
    if (drawer.parentElement !== host) host.appendChild(drawer);
    drawer.classList.add('cp-client-drawer--page', 'is-open');
    // Not an overlay here: on a layer it would hide the floating timer and sit
    // on the drawer z-index above the admin nav.
    drawer.removeAttribute('data-layer');
    drawer.hidden = false;
    drawer.setAttribute('aria-hidden', 'false');
    if (overlay) {
      overlay.classList.remove('is-open');
      overlay.hidden = true;
      overlay.setAttribute('aria-hidden', 'true');
    }
    resetCpSheetHeight();
    host.hidden = false;
    document.body.classList.remove('cp-client-drawer-open');
    document.body.classList.add('cp-client-page-open');

    syncCpPageHeadHeight();
    if (!cpPageHeadObserved && typeof ResizeObserver === 'function') {
      cpPageHeadObserved = true;
      new ResizeObserver(syncCpPageHeadHeight).observe(drawer.querySelector('.cp-client-drawer-header'));
    }

    try {
      sessionStorage.setItem(CP_OPEN_CLIENT_KEY, clientProjectsSelectedId);
    } catch (e) {}
    // Browser Back returns to the list. The SPA's own page key is kept so its
    // popstate handler stays on admin.
    var st = history.state || {};
    if (st.cpClient !== clientProjectsSelectedId) {
      history.pushState(Object.assign({}, st, { cpClient: clientProjectsSelectedId }), '');
    }
    if (drawer.getBoundingClientRect().top < 0) drawer.scrollIntoView({ block: 'start' });
  }

  /** Leaves the page at once (no slide-out) and, unless Back did it, drops its history entry. */
  function closeCpClientPage(fromPopstate) {
    var drawer = document.getElementById('cp-client-drawer');
    cpPageMode = false;
    mountCpClientDrawerToBody();
    if (drawer) {
      drawer.classList.remove('is-open');
      drawer.hidden = true;
      drawer.setAttribute('aria-hidden', 'true');
    }
    try {
      sessionStorage.removeItem(CP_OPEN_CLIENT_KEY);
    } catch (e) {}
    clearCpClientSelection();
    // cpPageMode is already off, so the popstate this fires is ignored.
    if (!fromPopstate && history.state && history.state.cpClient) history.back();
  }

  function clearCpClientSelection() {
    clientProjectsSelectedId = '';
    var workspace = document.getElementById('client-projects-workspace');
    if (workspace) workspace.innerHTML = '';
    var headbar = document.getElementById('cp-client-page-headbar');
    if (headbar) headbar.innerHTML = '';
    var shell = document.querySelector('.client-projects-shell');
    if (shell) shell.classList.remove('has-client-selected');
    renderClientProjectsPickerList();
  }

  function onCpClientPagePopstate(e) {
    if (!cpPageMode || !isCpClientDrawerOpen()) return;
    var st = e.state || {};
    if (st.cpClient && st.cpClient === clientProjectsSelectedId) return;
    closeCpClientPage(true);
  }

  /** After a reload, reopen the live client that was open. */
  function maybeRestoreCpClientPage() {
    if (cpPageRestoreDone || !agencyLoaded.projects) return;
    var panel = document.getElementById('admin-panel-client-projects');
    if (!panel || panel.hidden) return;
    cpPageRestoreDone = true;
    var id = '';
    try {
      id = sessionStorage.getItem(CP_OPEN_CLIENT_KEY) || '';
    } catch (e) {}
    if (!id || clientProjectsSelectedId) return;
    if (!isCpPageModeHub(getHubById(id))) {
      try {
        sessionStorage.removeItem(CP_OPEN_CLIENT_KEY);
      } catch (e) {}
      return;
    }
    selectClientProject(id);
  }

  function openCpClientDrawer() {
    if (cpPageMode) {
      openCpClientPage();
      return;
    }
    mountCpClientDrawerToBody();
    var drawer = document.getElementById('cp-client-drawer');
    var overlay = document.getElementById('cp-client-drawer-overlay');
    if (!drawer || !overlay) return;

    drawer.hidden = false;
    drawer.setAttribute('aria-hidden', 'false');
    overlay.hidden = false;
    overlay.setAttribute('aria-hidden', 'false');
    document.body.classList.add('cp-client-drawer-open');
    initCpSheetDrag();
    if (isCpSheetViewport()) applyCpSheetSnap(cpSheetSnapIndex);
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        drawer.classList.add('is-open');
        overlay.classList.add('is-open');
      });
    });
  }

  function closeCpClientDrawer() {
    var portfolioModal = document.getElementById('portfolio-project-modal');
    if (portfolioModal && portfolioModal.classList.contains('active')) {
      if (typeof window.closePortfolioProjectModal === 'function') {
        window.closePortfolioProjectModal();
      } else if (typeof closePortfolioProjectModal === 'function') {
        closePortfolioProjectModal();
      }
      return;
    }
    var unsavedModal = document.getElementById('portfolio-unsaved-confirm-modal');
    if (unsavedModal && unsavedModal.classList.contains('active')) {
      return;
    }
    if (cpPageMode) {
      closeCpClientPage(false);
      return;
    }
    var drawer = document.getElementById('cp-client-drawer');
    var overlay = document.getElementById('cp-client-drawer-overlay');
    if (drawer) drawer.classList.remove('is-open');
    if (overlay) overlay.classList.remove('is-open');
    document.body.classList.remove('cp-client-drawer-open');
    // Clear the inline height so the next open starts at the default snap
    // rather than wherever the sheet was last dragged.
    resetCpSheetHeight();

    function finishClose() {
      if (drawer) {
        drawer.hidden = true;
        drawer.setAttribute('aria-hidden', 'true');
      }
      if (overlay) {
        overlay.hidden = true;
        overlay.setAttribute('aria-hidden', 'true');
      }
      clearCpClientSelection();
    }

    if (!drawer || drawer.hidden) {
      finishClose();
      return;
    }
    window.setTimeout(finishClose, CP_DRAWER_TRANSITION_MS);
  }

  function selectClientProject(hubId) {
    if (!hubId) {
      closeCpClientDrawer();
      return;
    }
    var page = isCpPageModeHub(getHubById(hubId));
    if (clientProjectsSelectedId === hubId && isCpClientDrawerOpen()) {
      // The page has no list behind it to toggle from; asking again keeps it open.
      if (page && cpPageMode) return;
      closeCpClientDrawer();
      return;
    }
    if (cpPageMode && !page && isCpClientDrawerOpen()) closeCpClientPage(false);
    cpPageMode = page;
    clientProjectsSelectedId = hubId;
    // Opening a different client starts on the first tab: carrying the previous
    // client's tab over lands you on a panel you did not ask for.
    cpActiveMobileTab = page ? CP_PAGE_TAB_ORDER[0] : (CP_PRIMARY_TABS && CP_PRIMARY_TABS[0]) || 'hub';
    delete cpSectionCollapseByHub[hubId];
    var shell = document.querySelector('.client-projects-shell');
    if (shell) shell.classList.add('has-client-selected');
    renderClientProjectsPickerList();
    renderClientProjectsWorkspace();
    openCpClientDrawer();
    if (page) return;
    var card = document.querySelector('.cp-delivery-card.is-selected, .cp-client-picker-card.is-selected');
    if (card && typeof card.scrollIntoView === 'function') {
      card.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
  }

  function setCpFeedback(section, message, isError) {
    var root = document.getElementById('client-projects-workspace');
    if (!root) return;
    var el = root.querySelector('[data-cp-feedback="' + section + '"]');
    if (!el) return;
    el.textContent = message || '';
    el.classList.toggle('is-success', !!message && !isError);
    el.classList.toggle('is-error', !!message && !!isError);
  }

  function renderMilestonesStatusPillHtml(milestones) {
    var total = Array.isArray(milestones) ? milestones.length : 0;
    if (!total) return '<span class="cp-section-status-pill is-empty">No milestones</span>';
    var done = milestones.filter(function (m) { return m && m.done; }).length;
    return '<span class="cp-section-status-pill is-set">' + done + '/' + total + ' done</span>';
  }

  function renderCpMilestoneRowHtml(milestone) {
    milestone = milestone || { label: '', done: false };
    return (
      '<li class="hub-milestone cp-hub-milestone" data-cp-milestone-row>' +
      '<label class="custom-switch-label">' +
      '<input type="checkbox" class="custom-switch-input"' + (milestone.done ? ' checked' : '') + '>' +
      '<span class="custom-switch" aria-hidden="true"></span>' +
      '</label>' +
      '<input type="text" class="form-input hub-milestone-label" value="' + esc(milestone.label || '') + '" placeholder="Milestone label">' +
      '<button type="button" class="btn btn-secondary btn-sm" data-cp-action="remove-milestone">Remove</button>' +
      '</li>'
    );
  }

  function renderCpMilestonesHtml(milestones) {
    return (Array.isArray(milestones) ? milestones : []).map(renderCpMilestoneRowHtml).join('');
  }

  function addCpMilestoneRow() {
    var list = document.getElementById('cp-hub-milestones');
    if (!list) return;
    list.insertAdjacentHTML('beforeend', renderCpMilestoneRowHtml({ label: '', done: false }));
    var rows = list.querySelectorAll('[data-cp-milestone-row]');
    var last = rows[rows.length - 1];
    var lastInput = last ? last.querySelector('.hub-milestone-label') : null;
    if (lastInput) lastInput.focus();
  }

  function removeCpMilestoneRow(btn) {
    var row = btn && btn.closest ? btn.closest('[data-cp-milestone-row]') : null;
    if (row) row.remove();
  }

  function snapshotCpSectionCollapse(hubId) {
    var workspace = document.getElementById('client-projects-workspace');
    if (!workspace || clientProjectsSelectedId !== hubId) return;
    var state = {};
    workspace.querySelectorAll('.cp-section--collapsible[data-cp-section]').forEach(function (sec) {
      state[sec.getAttribute('data-cp-section')] = sec.classList.contains('is-expanded');
    });
    if (Object.keys(state).length) cpSectionCollapseByHub[hubId] = state;
  }

  function isCpSectionExpanded(hubId, sectionId) {
    var hubState = cpSectionCollapseByHub[hubId];
    if (!hubState || hubState[sectionId] === undefined) {
      return sectionId === 'hub';
    }
    return !!hubState[sectionId];
  }

  function saveCpSectionCollapse(hubId, sectionId, expanded) {
    if (!cpSectionCollapseByHub[hubId]) cpSectionCollapseByHub[hubId] = {};
    cpSectionCollapseByHub[hubId][sectionId] = expanded;
  }

  function toggleCpSection(sectionEl) {
    if (!sectionEl) return;
    var sectionId = sectionEl.getAttribute('data-cp-section');
    var next = !sectionEl.classList.contains('is-expanded');
    sectionEl.classList.toggle('is-expanded', next);
    var btn = sectionEl.querySelector('.cp-section-toggle');
    if (btn) btn.setAttribute('aria-expanded', next ? 'true' : 'false');
    if (clientProjectsSelectedId) saveCpSectionCollapse(clientProjectsSelectedId, sectionId, next);
    if (next && typeof sectionEl.scrollIntoView === 'function') {
      window.requestAnimationFrame(function () {
        sectionEl.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      });
    }
  }

  function cpSectionSummary(id, ctx) {
    var hub = ctx.hub;
    var maint = ctx.maint;
    var health = ctx.health;
    var lead = ctx.lead;
    var docs = ctx.docs;
    var portfolio = ctx.portfolio;
    if (id === 'hub') {
      var hubBits = [];
      if (hub.title || hub.clientName) hubBits.push(hub.title || hub.clientName);
      hubBits.push(deliveryStageLabel(hub));
      if (hub.demoBranch) hubBits.push(hub.demoBranch);
      else if (hub.expoUrl) hubBits.push('Preview set');
      return hubBits.join(' · ');
    }
    if (id === 'milestones') {
      var mDone = (hub.milestones || []).filter(function (m) {
        return m.done;
      }).length;
      var mTotal = hub.milestones ? hub.milestones.length : 0;
      if (!mTotal) return 'No milestones yet';
      return mDone + '/' + mTotal + ' complete';
    }
    if (id === 'portal') {
      var token = hub.portalToken;
      var expires = hub.portalExpiresAt;
      if (!token || (expires && expires < Date.now())) return 'No active link';
      var expiry = formatPortalExpiry(expires);
      return expiry ? 'Active · expires ' + expiry : 'Active';
    }
    if (id === 'maintenance') {
      if (hub.showMaintenanceInPortal === false) return 'Hidden from portal';
      if (!maint) return 'No record';
      if (maint.effectivePlanStatus === 'pending') {
        return 'Pending · ' + (maint.planTier || 'standard');
      }
      return maint.hoursUsed + '/' + maint.hoursIncluded + ' hrs';
    }
    if (id === 'health') {
      var hDone = health ? healthCheckedCount(health) : 0;
      return 'Health ' + hDone + '/' + HEALTH_CHECK_KEYS.length;
    }
    if (id === 'pipeline') {
      if (!lead) return 'No lead linked';
      return cpStageLabel(lead.stage) + ' · ' + cpMoney(lead.value);
    }
    if (id === 'docs') {
      if (!docs.length) return 'No documents';
      return docs.length + (docs.length === 1 ? ' document' : ' documents');
    }
    if (id === 'guide') {
      var guides = normalizePortalGuides(hub);
      if (!guides.length) return 'No guide files';
      if (guides.length === 1) {
        var oneFile = String(guides[0].url || '').split('/').filter(Boolean).pop() || guides[0].url;
        return '1 guide · ' + oneFile;
      }
      return guides.length + ' guides added';
    }
    if (id === 'portfolio') {
      if (!hub.portfolioProjectId && !portfolio) return 'Not linked';
      if (portfolio && hub.portfolioProjectId === portfolio.id) return portfolio.title || 'Linked';
      return 'Save link for portal';
    }
    if (id === 'delivery') {
      var stage = deliveryStageOf(hub);
      var bits = [deliveryStageLabel(stage)];
      if (hub.demoBranch) bits.push(hub.demoBranch);
      else if (hub.expoUrl) bits.push('Preview set');
      else bits.push('No preview');
      return bits.join(' · ');
    }
    return '';
  }

  function renderCpGuideRowHtml(guide, index) {
    guide = guide || { url: '', title: 'Project guide' };
    return (
      '<div class="cp-guide-row" data-cp-guide-row>' +
      '<div class="cp-guide-row-head">' +
      '<strong>Guide ' +
      (index + 1) +
      '</strong>' +
      '<button type="button" class="btn btn-secondary btn-sm" data-cp-action="remove-guide-row">Remove</button>' +
      '</div>' +
      '<div class="form-group"><label>Guide file (private)</label>' +
      '<input class="form-input" type="text" data-cp-guide-url value="' +
      esc(guide.url || '') +
      '" placeholder="/assets/docs/projects/lawncare/admin-guide.md">' +
      '<p class="form-hint">Path to a <code>.md</code> or <code>.pdf</code> under <code>/assets/docs/projects/</code>.</p></div>' +
      '<div class="form-group"><label>Guide section title</label>' +
      '<input class="form-input" type="text" maxlength="120" data-cp-guide-title value="' +
      esc(guide.title || 'Project guide') +
      '" placeholder="Admin guide"></div></div>'
    );
  }

  function renderCpGuidesListHtml(guides) {
    var list = Array.isArray(guides) && guides.length ? guides : [{ url: '', title: 'Project guide' }];
    return (
      '<div class="cp-guides-list" id="cp-guides-list">' +
      list
        .map(function (g, i) {
          return renderCpGuideRowHtml(g, i);
        })
        .join('') +
      '</div>'
    );
  }

  function collectPortalGuidesFromWorkspace() {
    var root = document.getElementById('client-projects-workspace');
    if (!root) return [];
    var out = [];
    root.querySelectorAll('[data-cp-guide-row]').forEach(function (row) {
      var urlInput = row.querySelector('[data-cp-guide-url]');
      var titleInput = row.querySelector('[data-cp-guide-title]');
      var url = normalizePortalCanvasDocUrl(urlInput ? urlInput.value : '');
      if (!url) return;
      out.push({
        url: url,
        title: String((titleInput && titleInput.value) || 'Project guide').trim().slice(0, 120) || 'Project guide'
      });
    });
    return out.slice(0, MAX_PORTAL_GUIDES);
  }

  function renumberCpGuideRows(listEl) {
    if (!listEl) return;
    listEl.querySelectorAll('[data-cp-guide-row]').forEach(function (row, i) {
      var label = row.querySelector('.cp-guide-row-head strong');
      if (label) label.textContent = 'Guide ' + (i + 1);
    });
  }

  function addCpGuideRow() {
    var list = document.getElementById('cp-guides-list');
    if (!list) return;
    if (list.querySelectorAll('[data-cp-guide-row]').length >= MAX_PORTAL_GUIDES) {
      setCpFeedback('guide', 'Maximum ' + MAX_PORTAL_GUIDES + ' guides per client.', true);
      return;
    }
    list.insertAdjacentHTML(
      'beforeend',
      renderCpGuideRowHtml({ url: '', title: 'Project guide' }, list.children.length)
    );
    renumberCpGuideRows(list);
  }

  function removeCpGuideRow(btn) {
    var row = btn && btn.closest ? btn.closest('[data-cp-guide-row]') : null;
    var list = document.getElementById('cp-guides-list');
    if (!row || !list) return;
    if (list.querySelectorAll('[data-cp-guide-row]').length <= 1) {
      var urlInput = row.querySelector('[data-cp-guide-url]');
      var titleInput = row.querySelector('[data-cp-guide-title]');
      if (urlInput) urlInput.value = '';
      if (titleInput) titleInput.value = 'Project guide';
      return;
    }
    row.remove();
    renumberCpGuideRows(list);
  }

  function renderCpShowMaintPortalHtml(hub) {
    return (
      '<div class="form-group form-group-checkbox-row">' +
      '<label class="custom-switch-label">' +
      '<input type="checkbox" id="cp-hub-show-maint-portal" class="custom-switch-input"' +
      (hub.showMaintenanceInPortal !== false ? ' checked' : '') +
      '>' +
      '<span class="custom-switch" aria-hidden="true"></span>' +
      '<span>Show maintenance &amp; support in client portal</span></label>' +
      '<p class="form-hint">Uncheck when this client is not on maintenance billing — hides the plan upsell from their portal.</p></div>' +
      '<div class="form-group"><label for="cp-hub-yearly-discount">Yearly discount for this client (%)</label>' +
      '<input id="cp-hub-yearly-discount" class="form-input" type="number" min="0" max="90" step="1" placeholder="' +
      esc(String(window.CarePricing ? window.CarePricing.config.yearlyDiscountPct : 45)) +
      '% (site rate)" value="' +
      esc(hub.yearlyDiscountPct != null ? String(hub.yearlyDiscountPct) : '') +
      '">' +
      '<p class="form-hint">Leave blank to follow the site rate. Set it to keep a client on their original yearly price (first clients stay at 45%).</p></div>'
    );
  }

  function readCpYearlyDiscount(existing) {
    var el = document.getElementById('cp-hub-yearly-discount');
    if (!el) return existing ? clientYearlyPct(existing.yearlyDiscountPct) : null;
    return clientYearlyPct(String(el.value || '').trim());
  }

  function readCpShowMaintPortalChecked(existing) {
    var el = document.getElementById('cp-hub-show-maint-portal');
    if (el) return !!el.checked;
    return existing ? existing.showMaintenanceInPortal !== false : true;
  }

  function renderCpHubPortalHtml(hub) {
    var token = hub && hub.portalToken;
    var expires = hub && hub.portalExpiresAt;
    if (!token || (expires && expires < Date.now())) {
      return (
        '<div class="cp-hub-portal-empty">' +
        '<p class="form-hint">No active client portal link.</p>' +
        '<button type="button" class="btn btn-secondary btn-sm" data-cp-action="generate-portal">Generate client link</button></div>'
      );
    }
    var url = clientPortalUrl(token);
    var expiryLabel = formatPortalExpiry(expires);
    return (
      '<div class="hub-portal-link-box cp-hub-portal">' +
      '<span class="hub-portal-link-label">Client link' + (expiryLabel ? ' · expires ' + esc(expiryLabel) : ' (90 days)') + '</span>' +
      '<a class="hub-portal-link-url" href="' + esc(url) + '" target="_blank" rel="noopener">' + esc(url) + '</a>' +
      '<div class="cp-hub-portal-actions">' +
      '<button type="button" class="btn btn-secondary btn-sm" data-cp-action="copy-portal">Copy link</button>' +
      '<button type="button" class="btn btn-primary btn-sm" data-cp-action="email-portal">Email portal link</button>' +
      '<button type="button" class="btn btn-secondary btn-sm" data-cp-action="generate-portal">Regenerate link</button>' +
      '</div></div>'
    );
  }

  /**
   * Mobile tab shell for the client drawer.
   *
   * The drawer carries ten form-bearing sections. Stacked in a bottom sheet
   * that is a long scroll inside a short scroll, and the on-screen keyboard
   * shrinks the viewport around whichever field has focus. On mobile the
   * drawer goes full-page and the sections become tab panels instead.
   *
   * Four primary tabs plus More; the rest live behind the More menu.
   * Desktop is untouched - sections stay collapsible accordions there.
   */
  var CP_PRIMARY_TABS = ['hub', 'milestones', 'portal', 'maintenance'];

  var CP_SECTION_LABELS = {
    hub: 'Hub',
    milestones: 'Milestones',
    portal: 'Portal',
    guide: 'Guides',
    maintenance: 'Maintenance',
    health: 'Health',
    pipeline: 'Pipeline',
    docs: 'Documents',
    portfolio: 'Portfolio',
    email: 'Email'
  };

  var CP_SECTION_ORDER = [
    'hub', 'milestones', 'portal', 'guide', 'maintenance',
    'health', 'pipeline', 'docs', 'portfolio', 'email'
  ];

  // The live-client page leads with Tickets, then the sections a care-plan
  // client needs most. Every one is a tab; phones fold the rest into More.
  var CP_PAGE_TAB_ORDER = [
    'tickets', 'maintenance', 'milestones', 'portal', 'hub',
    'guide', 'docs', 'health', 'pipeline', 'portfolio', 'email'
  ];
  var CP_PAGE_PRIMARY_TABS = ['tickets', 'maintenance', 'milestones', 'portal'];
  CP_SECTION_LABELS.tickets = 'Tickets';


  /* --------------------------------------------------------------------
     Bottom sheet drag
     Same pattern as the project detail sheet in script.js: snap ratios, a
     pointer-captured grab handle, and nearest-snap on release. Dragging below
     the smallest snap dismisses rather than clamping, which is what a sheet is
     expected to do.
     -------------------------------------------------------------------- */
  var CP_SHEET_SNAPS = [0.55, 0.82, 0.96];
  var CP_SHEET_DISMISS_RATIO = 0.42;
  var cpSheetSnapIndex = 1;
  var cpSheetDragBound = false;

  function isCpSheetViewport() {
    return window.matchMedia('(max-width: 767px)').matches;
  }

  function applyCpSheetSnap(index) {
    var drawer = document.getElementById('cp-client-drawer');
    if (!drawer || !isCpSheetViewport()) return;
    cpSheetSnapIndex = Math.max(0, Math.min(CP_SHEET_SNAPS.length - 1, index));
    drawer.style.setProperty(
      '--cp-sheet-height',
      (CP_SHEET_SNAPS[cpSheetSnapIndex] * 100).toFixed(1) + 'dvh'
    );
    drawer.dataset.sheetSnap = String(cpSheetSnapIndex);
  }

  function resetCpSheetHeight() {
    var drawer = document.getElementById('cp-client-drawer');
    if (!drawer) return;
    drawer.style.removeProperty('--cp-sheet-height');
    drawer.classList.remove('is-sheet-dragging');
    delete drawer.dataset.sheetSnap;
    cpSheetSnapIndex = 1;
  }

  function initCpSheetDrag() {
    var drawer = document.getElementById('cp-client-drawer');
    var grab = document.getElementById('cp-client-drawer-grab');
    if (!drawer || !grab || cpSheetDragBound) return;
    cpSheetDragBound = true;

    var dragging = false;
    var startY = 0;
    var startHeightPx = 0;

    function pointerStart(clientY) {
      if (!isCpSheetViewport()) return;
      dragging = true;
      startY = clientY;
      startHeightPx = drawer.getBoundingClientRect().height;
      drawer.classList.add('is-sheet-dragging');
    }

    function pointerMove(clientY) {
      if (!dragging) return;
      var delta = startY - clientY;
      // No lower clamp: dragging past the smallest snap is how a sheet is
      // dismissed, so the height has to be allowed to fall below it.
      var maxH = window.innerHeight * CP_SHEET_SNAPS[CP_SHEET_SNAPS.length - 1];
      var next = Math.min(maxH, startHeightPx + delta);
      drawer.style.setProperty('--cp-sheet-height', Math.max(0, Math.round(next)) + 'px');
    }

    function pointerEnd() {
      if (!dragging) return;
      dragging = false;
      drawer.classList.remove('is-sheet-dragging');
      var ratio = drawer.getBoundingClientRect().height / window.innerHeight;
      if (ratio < CP_SHEET_DISMISS_RATIO) {
        resetCpSheetHeight();
        closeCpClientDrawer();
        return;
      }
      var nearest = 0;
      var best = Infinity;
      CP_SHEET_SNAPS.forEach(function (snap, i) {
        var dist = Math.abs(ratio - snap);
        if (dist < best) {
          best = dist;
          nearest = i;
        }
      });
      applyCpSheetSnap(nearest);
    }

    grab.addEventListener('pointerdown', function (e) {
      if (!isCpSheetViewport()) return;
      grab.setPointerCapture(e.pointerId);
      pointerStart(e.clientY);
    });
    grab.addEventListener('pointermove', function (e) {
      if (dragging) pointerMove(e.clientY);
    });
    grab.addEventListener('pointerup', function (e) {
      try {
        grab.releasePointerCapture(e.pointerId);
      } catch (err) {
        /* no-op */
      }
      pointerEnd();
    });
    grab.addEventListener('pointercancel', pointerEnd);

    // A snap set in one orientation is meaningless in the other.
    window.addEventListener('resize', function () {
      if (!isCpSheetViewport()) resetCpSheetHeight();
    });
  }

  var cpActiveMobileTab = 'hub';

  // Phone tab bar on the live-client page: ← Back, these three, More (the rest).
  var CP_PAGE_BAR_TABS = ['tickets', 'maintenance', 'milestones'];
  var CP_BAR_ICONS = {
    tickets: 'receipt-outline', maintenance: 'construct-outline', milestones: 'flag-outline',
    portal: 'globe-outline', hub: 'grid-outline', guide: 'book-outline', docs: 'document-text-outline',
    health: 'pulse-outline', pipeline: 'trending-up-outline', portfolio: 'images-outline', email: 'mail-outline'
  };

  /** The admin phone layout (admin-mobile-nav.js) is on. */
  function isCpPhoneBar() {
    return cpPageMode && document.body.classList.contains('amn-on');
  }

  /**
   * Phones, live-client page: the tabs are a bottom bar in place of the admin
   * bars (style.css hides those while body.cp-client-page-open). More shows the
   * active section's name when that section lives in its menu.
   */
  var cpPhoneBarTickets = 0;

  function buildCpPhoneBarHtml(openTickets) {
    cpPhoneBarTickets = openTickets || 0;
    var overflow = CP_PAGE_TAB_ORDER.filter(function (id) { return CP_PAGE_BAR_TABS.indexOf(id) === -1; });
    var moreActive = overflow.indexOf(cpActiveMobileTab) !== -1;
    function btn(attrs, icon, label, active, badge) {
      return '<button type="button" class="cp-bar-btn' + (active ? ' is-active' : '') + '" ' + attrs + '>' +
        '<span class="cp-bar-icon"><ion-icon name="' + icon + '" aria-hidden="true"></ion-icon>' + (badge || '') + '</span>' +
        '<span class="cp-bar-label">' + esc(label) + '</span></button>';
    }
    return (
      '<div class="cp-mobile-tabs-wrap cp-phone-bar">' +
      '<nav class="cp-mobile-tabs" aria-label="Client sections">' +
      btn('data-cp-action="page-back" aria-label="Back to clients"', 'chevron-back', 'Back', false) +
      CP_PAGE_BAR_TABS.map(function (id) {
        var active = id === cpActiveMobileTab;
        return btn('data-cp-action="mobile-tab" data-cp-tab="' + esc(id) + '"' + (active ? ' aria-current="page"' : ''),
          CP_BAR_ICONS[id], CP_SECTION_LABELS[id] || id, active,
          id === 'tickets' && openTickets ? '<span class="cp-bar-badge">' + openTickets + '</span>' : '');
      }).join('') +
      btn('data-cp-action="mobile-tab-more" aria-haspopup="true" aria-expanded="false"' + (moreActive ? ' aria-current="page"' : ''),
        moreActive ? (CP_BAR_ICONS[cpActiveMobileTab] || 'ellipsis-horizontal') : 'ellipsis-horizontal',
        moreActive ? (CP_SECTION_LABELS[cpActiveMobileTab] || 'More') : 'More', moreActive) +
      '</nav>' +
      '<div class="cp-mobile-tab-menu" data-cp-tab-menu hidden>' +
      overflow.map(function (id) {
        return '<button type="button" class="cp-mobile-tab-menu-item' + (id === cpActiveMobileTab ? ' is-active' : '') +
          '" data-cp-action="mobile-tab" data-cp-tab="' + esc(id) + '">' +
          '<ion-icon name="' + (CP_BAR_ICONS[id] || 'ellipse-outline') + '" aria-hidden="true"></ion-icon>' +
          esc(CP_SECTION_LABELS[id] || id) + '</button>';
      }).join('') +
      '</div>' +
      '</div>'
    );
  }

  function buildCpMobileTabsHtml(openTickets) {
    if (isCpPhoneBar()) return buildCpPhoneBarHtml(openTickets);
    var order = cpPageMode ? CP_PAGE_TAB_ORDER : CP_SECTION_ORDER;
    var primary = cpPageMode ? CP_PAGE_PRIMARY_TABS : CP_PRIMARY_TABS;
    var overflow = order.filter(function (id) {
      return primary.indexOf(id) === -1;
    });
    var strip;
    if (cpPageMode) {
      // Every tab is rendered; CSS hides the --overflow ones behind More on
      // phones, except whichever is active.
      strip = order.slice();
    } else {
      // An overflow section that is currently active is promoted into the strip,
      // so the active tab is never hidden behind More.
      strip = primary.slice();
      if (strip.indexOf(cpActiveMobileTab) === -1 && order.indexOf(cpActiveMobileTab) !== -1) {
        strip.push(cpActiveMobileTab);
      }
    }
    return (
      // Menu is a SIBLING of the scrolling strip: .cp-mobile-tabs has
      // overflow-x:auto, and an absolutely positioned child of a scroll
      // container is clipped by it.
      '<div class="cp-mobile-tabs-wrap">' +
      '<div class="cp-mobile-tabs" role="tablist">' +
      strip
        .map(function (id) {
          var active = id === cpActiveMobileTab;
          var folded = cpPageMode && primary.indexOf(id) === -1;
          return (
            '<button type="button" class="cp-mobile-tab' + (active ? ' is-active' : '') +
            (folded ? ' cp-mobile-tab--overflow' : '') + '" ' +
            'role="tab" aria-selected="' + (active ? 'true' : 'false') + '" ' +
            'data-cp-action="mobile-tab" data-cp-tab="' + esc(id) + '">' +
            esc(CP_SECTION_LABELS[id] || id) +
            (id === 'tickets' && openTickets ? '<span class="cp-mobile-tab-count">' + openTickets + '</span>' : '') +
            '</button>'
          );
        })
        .join('') +
      '<button type="button" class="cp-mobile-tab cp-mobile-tab--more" ' +
      'data-cp-action="mobile-tab-more" aria-haspopup="true" aria-expanded="false">More' +
      '<span class="cp-mobile-tab-more-caret" aria-hidden="true"></span>' +
      '</button>' +
      '</div>' +
      '<div class="cp-mobile-tab-menu" data-cp-tab-menu hidden>' +
      overflow
        .map(function (id) {
          return (
            '<button type="button" class="cp-mobile-tab-menu-item' +
            (id === cpActiveMobileTab ? ' is-active' : '') +
            '" data-cp-action="mobile-tab" data-cp-tab="' + esc(id) + '">' +
            esc(CP_SECTION_LABELS[id] || id) +
            '</button>'
          );
        })
        .join('') +
      '</div>' +
      '</div>'
    );
  }

  /**
   * Shows one panel on mobile and on the live-client page; visually a no-op
   * in the desktop drawer. fromRender: a data refresh re-applying the tab,
   * which must not move the page under the user.
   */
  function applyCpMobileTab(id, fromRender) {
    var workspace = document.getElementById('client-projects-workspace');
    if (!workspace) return;
    if ((cpPageMode ? CP_PAGE_TAB_ORDER : CP_SECTION_ORDER).indexOf(id) !== -1) cpActiveMobileTab = id;
    workspace.querySelectorAll('.cp-section--collapsible').forEach(function (sec) {
      sec.classList.toggle(
        'is-mobile-active',
        sec.getAttribute('data-cp-section') === cpActiveMobileTab
      );
    });
    workspace.querySelectorAll('.cp-mobile-tab').forEach(function (btn) {
      var match = btn.getAttribute('data-cp-tab') === cpActiveMobileTab;
      btn.classList.toggle('is-active', match);
      if (btn.getAttribute('role') === 'tab') {
        btn.setAttribute('aria-selected', match ? 'true' : 'false');
      }
    });
    workspace.querySelectorAll('.cp-mobile-tab-menu-item').forEach(function (btn) {
      btn.classList.toggle('is-active', btn.getAttribute('data-cp-tab') === cpActiveMobileTab);
    });
    closeCpMobileTabMenu();
    var phoneBar = workspace.querySelector('.cp-phone-bar');
    if (phoneBar && isCpPhoneBar()) phoneBar.outerHTML = buildCpPhoneBarHtml(cpPhoneBarTickets);
    if (cpPageMode) {
      // The window scrolls the page; a new tab starts at the top of it.
      var drawer = document.getElementById('cp-client-drawer');
      if (!fromRender && drawer && drawer.getBoundingClientRect().top < 0) {
        drawer.scrollIntoView({ block: 'start' });
      }
      return;
    }
    var scroller = workspace.closest('.cp-client-drawer-body') || workspace.parentNode;
    if (scroller && typeof scroller.scrollTo === 'function') scroller.scrollTo({ top: 0 });
  }

  function closeCpMobileTabMenu() {
    var menu = document.querySelector('[data-cp-tab-menu]');
    var btn = document.querySelector('[data-cp-action="mobile-tab-more"]');
    if (menu) menu.hidden = true;
    if (btn) btn.setAttribute('aria-expanded', 'false');
  }


  function buildCpCollapsibleSection(sectionId, title, tabId, bodyHtml, summary, expanded, titleBadgeHtml) {
    var isOpen = expanded === true;
    var panelId = 'cp-section-panel-' + sectionId;
    var tabLink = tabId
      ? '<button type="button" class="cp-section-link" data-cp-action="open-tab" data-tab="' + esc(tabId) + '">Open full tab →</button>'
      : '';
    return (
      '<section class="cp-section cp-section--collapsible' + (isOpen ? ' is-expanded' : '') + '" data-cp-section="' + esc(sectionId) + '">' +
      '<div class="cp-section-header">' +
      '<button type="button" class="cp-section-toggle" data-cp-action="toggle-section" aria-expanded="' + (isOpen ? 'true' : 'false') + '" aria-controls="' + panelId + '">' +
      '<span class="cp-section-chevron" aria-hidden="true"></span>' +
      '<span class="cp-section-toggle-text">' +
      '<span class="cp-section-toggle-title">' +
      esc(title) +
      (titleBadgeHtml || '') +
      '</span>' +
      (summary ? '<span class="cp-section-toggle-summary">' + esc(summary) + '</span>' : '') +
      '</span></button>' +
      tabLink +
      '</div>' +
      '<div class="cp-section-collapse-wrap" id="' + panelId + '">' +
      '<div class="cp-section-collapse-inner"><div class="cp-section-body">' + bodyHtml + '</div></div></div></section>'
    );
  }

  function collectCpMilestonesFromWorkspace(root) {
    var rows = root.querySelectorAll('#cp-hub-milestones [data-cp-milestone-row]');
    var out = [];
    rows.forEach(function (row) {
      var label = row.querySelector('.hub-milestone-label');
      var text = label ? label.value.trim() : '';
      if (!text) return;
      var chk = row.querySelector('input[type="checkbox"]');
      out.push({
        id: 'm' + out.length,
        label: text,
        done: chk ? chk.checked : false
      });
    });
    return out;
  }

  function cpLogoPresets() {
    return (window.BusinessDocShared && window.BusinessDocShared.clientLogoPresets) || [];
  }

  function installPageUrlFor(hubId) {
    if (!hubId) return '';
    // Query form, matching clientPortalUrl(). /get/<id> has no rewrite in
    // cloudflare/_redirects, so it would 404. Portal links use /portal.html?token=…
    // too (/portal/<token> also works now, but older links use the query form).
    var base = String(window.PORTFOLIO_PUBLIC_ORIGIN || location.origin || '').replace(/\/$/, '');
    return base + '/get.html?id=' + encodeURIComponent(hubId);
  }

  function cpOpenTicketCounts(maint) {
    var rows = maint && window.CwrTickets ? window.CwrTickets.listRows(maint.tickets) : [];
    return {
      open: rows.filter(function (r) { return r.status !== 'resolved'; }).length,
      check: rows.filter(function (r) { return r.status === 'check'; }).length
    };
  }

  /** Open tickets across every client (phone tab bar badge on Clients). */
  function getOpenTicketCount() {
    return agencyMaintenance.reduce(function (sum, m) { return sum + cpOpenTicketCounts(m).open; }, 0);
  }

  function cpPortalLinkActive(hub) {
    return !!(hub.portalToken && !(hub.portalExpiresAt && hub.portalExpiresAt < Date.now()));
  }

  /** Five always-visible numbers at the top of the live-client page. Each opens its tab. */
  function buildCpSummaryStripHtml(ctx) {
    var hub = ctx.hub;
    var maint = ctx.maint;
    function card(tab, label, bodyHtml, tone) {
      return (
        '<button type="button" class="cp-summary-card' + (tone ? ' is-' + tone : '') + '" ' +
        'data-cp-action="mobile-tab" data-cp-tab="' + tab + '">' +
        '<span class="cp-summary-card-label">' + esc(label) + '</span>' +
        bodyHtml +
        '</button>'
      );
    }
    function sub(text) {
      return '<span class="cp-summary-card-sub">' + esc(text) + '</span>';
    }

    var hoursBody = sub('No care plan');
    var hoursTone = '';
    if (maint) {
      var hrs = maintHoursState(maint);
      hoursTone = hrs.tone === 'ok' ? '' : hrs.tone;
      hoursBody =
        '<span class="cp-summary-meter"><span style="width:' + hrs.pct.toFixed(1) + '%"></span></span>' +
        sub(hrs.used + ' / ' + hrs.inc + ' hrs');
    }

    var counts = cpOpenTicketCounts(maint);
    var ticketsBody = maint
      ? '<span class="cp-summary-card-big">' + counts.open + '</span>' +
        sub('open' + (counts.check ? ' · ' + counts.check + ' to check' : ''))
      : sub('No care plan');

    var milestones = hub.milestones || [];
    var nextMilestone = milestones.filter(function (m) { return !m.done; })[0];
    var doneCount = milestones.length - milestones.filter(function (m) { return !m.done; }).length;
    var milestonesBody = !milestones.length
      ? sub('No milestones')
      : '<span class="cp-summary-card-main">' + esc(nextMilestone ? nextMilestone.label : 'All done') + '</span>' +
        sub(doneCount + '/' + milestones.length + ' complete');

    var renewBody = sub('—');
    var renewTone = '';
    if (maint && maint.renewalDate) {
      var renewDate = new Date(maint.renewalDate + 'T00:00:00');
      var renewal = maintRenewalLabel(maint.renewalDate);
      renewTone = renewal.tone === 'bad' ? 'bad' : '';
      renewBody =
        '<span class="cp-summary-card-big">' +
        esc(isNaN(renewDate.getTime()) ? maint.renewalDate : renewDate.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })) +
        '</span>' +
        sub(maint.paymentStatus === 'awaiting' ? 'Awaiting payment' : renewal.tone === 'bad' ? renewal.text : 'Paid');
    }

    return (
      '<div class="cp-summary-strip">' +
      card('maintenance', 'Hours', hoursBody, hoursTone) +
      card('tickets', 'Tickets', ticketsBody) +
      card('milestones', 'Next milestone', milestonesBody) +
      card('portal', 'Portal', sub(cpSectionSummary('portal', ctx)), cpPortalLinkActive(hub) ? '' : 'muted') +
      card('maintenance', 'Renews', renewBody, renewTone) +
      '</div>'
    );
  }

  /** Plan and stage pills, Open portal and + New ticket, beside the name in the page header. */
  function renderCpClientPageHeadbar(hub, maint) {
    var bar = document.getElementById('cp-client-page-headbar');
    if (!bar) return;
    if (!cpPageMode || !hub) {
      bar.innerHTML = '';
      return;
    }
    bar.innerHTML =
      '<span class="cp-client-page-pills">' +
      '<span class="cp-client-page-pill' + (maint ? '' : ' is-muted') + '">' +
      esc(maint ? planTierLabel(maint.planTier) : 'No care plan') +
      '</span>' +
      '<span class="cp-client-page-pill is-muted">' + esc(deliveryStageLabel(deliveryStageOf(hub))) + '</span>' +
      '</span>' +
      '<span class="cp-client-page-actions">' +
      (cpPortalLinkActive(hub)
        ? '<a class="btn btn-secondary btn-sm cp-client-page-portal" href="' + esc(clientPortalUrl(hub.portalToken)) +
          '" target="_blank" rel="noopener">Open portal</a>'
        : '') +
      (maint ? '<button type="button" class="btn btn-primary btn-sm" data-cp-action="ticket-new">+ New ticket</button>' : '') +
      '</span>';
  }

  function renderClientProjectsWorkspace() {
    var workspace = document.getElementById('client-projects-workspace');
    var titleEl = document.getElementById('cp-client-drawer-title');
    if (!workspace) return;

    if (!clientProjectsSelectedId) {
      if (titleEl) titleEl.textContent = 'Client workspace';
      workspace.innerHTML = '';
      renderCpClientPageHeadbar(null, null);
      return;
    }

    var hub = getHubById(clientProjectsSelectedId);
    if (!hub) {
      closeCpClientDrawer();
      return;
    }

    if (titleEl) {
      titleEl.textContent = hub.clientName || hub.title || 'Client workspace';
    }

    snapshotCpSectionCollapse(hub.id);
    var sectionCtx = { hub: hub };

    var maint = findMaintenanceForHub(hub);
    var health = agencyHealthByProject[hub.id] || null;
    var lead = hub.leadId && typeof window.findPipelineLead === 'function' ? window.findPipelineLead(hub.leadId) : null;
    var docs = findBusinessDocsForHub(hub);
    var portfolio = findPortfolioForHub(hub);
    var portfolioList = getPortfolioList();
    var healthDone = health ? healthCheckedCount(health) : 0;

    var portfolioOptions =
      '<option value="">Link a portfolio project…</option>' +
      portfolioList
        .map(function (p) {
          var selected = !!(hub.portfolioProjectId && hub.portfolioProjectId === p.id);
          var privateLabel = isPortfolioEntryPublic(p) ? '' : ' (Private)';
          return '<option value="' + esc(p.id) + '" ' + (selected ? 'selected' : '') + '>' + esc(p.title || p.id) + esc(privateLabel) + '</option>';
        })
        .join('');

    var docsHtml = '';
    if (docs.length) {
      docsHtml =
        '<ul class="cp-docs-list">' +
        docs
          .map(function (d) {
            return (
              '<li>' +
              '<div><strong>' + esc(d.type || 'doc') + '</strong> · ' + esc(d.clientName || '') +
              '<div class="cp-docs-meta">' + esc(d.status || '') + ' · ' + cpMoney(d.total) + '</div></div>' +
              '<button type="button" class="btn btn-secondary btn-sm" data-cp-action="edit-doc" data-doc-id="' + esc(d.id) + '">Edit</button>' +
              '</li>'
            );
          })
          .join('') +
        '</ul>';
    } else {
      docsHtml =
        '<div class="cp-section-empty">' +
        '<p>No business documents linked yet.</p>' +
        '<button type="button" class="btn btn-secondary btn-sm" data-cp-action="add-doc">Add business document →</button>' +
        '</div>';
    }

    var portfolioHtml = '';
    var portfolioLinked = !!(hub.portfolioProjectId && portfolio && portfolio.id === hub.portfolioProjectId);
    var portfolioSuggested = !!(portfolio && !portfolioLinked);
    if (portfolio) {
      var imgUrl = '';
      if (Array.isArray(portfolio.imageUrls) && portfolio.imageUrls.length) imgUrl = portfolio.imageUrls[0];
      else if (portfolio.imageUrl) imgUrl = portfolio.imageUrl;
      portfolioHtml =
        '<div class="cp-portfolio-summary">' +
        (imgUrl ? '<img src="' + esc(imgUrl) + '" alt="" loading="lazy">' : '') +
        '<div><strong class="cp-portfolio-showcase-title">' +
        esc(portfolio.title || 'Portfolio project') +
        '</strong>' +
        (portfolio.category ? '<div class="cp-docs-meta">' + esc(portfolio.category) + '</div>' : '') +
        (!isPortfolioEntryPublic(portfolio) ? '<div class="cp-docs-meta">Private — shared via client portal only</div>' : '') +
        (portfolioLinked
          ? '<div class="cp-docs-meta">Linked to client portal</div>'
          : '<div class="cp-docs-meta cp-portfolio-link-warning">Not linked to portal yet — click Save link below</div>') +
        '</div>' +
        '<button type="button" class="btn btn-secondary btn-sm" data-cp-action="edit-portfolio" data-portfolio-id="' + esc(portfolio.id) + '">Edit showcase</button>' +
        '</div>';
    } else {
      portfolioHtml =
        '<div class="cp-section-empty">' +
        '<p>No client showcase linked yet. Private showcases stay off the public Portfolio tab — share them using the Client portal link.</p>' +
        '<button type="button" class="btn btn-secondary btn-sm" data-cp-action="create-showcase">Create client showcase</button>' +
        '</div>';
    }

    sectionCtx.maint = maint;
    sectionCtx.health = health;
    sectionCtx.lead = lead;
    sectionCtx.docs = docs;
    sectionCtx.portfolio = portfolio;

    var stage = deliveryStageOf(hub);
    var templates = getTemplatePortfolioList();
    var templateOptions =
      '<option value="">No template assigned…</option>' +
      templates
        .map(function (p) {
          var selected = !!(hub.portfolioProjectId && hub.portfolioProjectId === p.id);
          var best =
            Array.isArray(p.bestFor) && p.bestFor.length
              ? ' — ' + p.bestFor.slice(0, 2).join(', ')
              : '';
          return (
            '<option value="' +
            esc(p.id) +
            '" ' +
            (selected ? 'selected' : '') +
            '>' +
            esc(p.title || p.id) +
            esc(best) +
            '</option>'
          );
        })
        .join('');
    if (
      hub.portfolioProjectId &&
      !templates.some(function (p) {
        return p.id === hub.portfolioProjectId;
      })
    ) {
      templateOptions +=
        '<option value="' +
        esc(hub.portfolioProjectId) +
        '" selected>' +
        esc((portfolio && portfolio.title) || hub.portfolioProjectId) +
        ' (not marked template)</option>';
    }

    var repoLabel = stage === 'client' ? 'Working / template repo URL' : 'Template / working repo URL';
    var fbLabel = stage === 'client' ? 'Client Firebase project ID' : 'Demo Firebase project ID';
    var expoLabel = stage === 'client' ? 'Live / Expo URL' : 'EAS preview URL';

    var hubBody =
      '<div class="cp-form-grid cp-form-grid--can-split">' +
      '<div class="form-group"><label for="cp-hub-client">Client name</label><input id="cp-hub-client" class="form-input" type="text" value="' + esc(hub.clientName) + '"></div>' +
      '<div class="form-group"><label for="cp-hub-client-email">Client email</label><input id="cp-hub-client-email" class="form-input" type="email" value="' + esc(hub.clientEmail || '') + '" placeholder="name@company.com" autocomplete="email"></div>' +
      '<div class="form-group"><label for="cp-hub-title">Project title</label><input id="cp-hub-title" class="form-input" type="text" value="' + esc(hub.title) + '"></div>' +
      '<div class="form-group"><label for="cp-hub-lead">Pipeline lead ID</label><input id="cp-hub-lead" class="form-input" type="text" value="' + esc(hub.leadId) + '" placeholder="Link to pipelineLeads id"></div>' +
      '</div>' +
      '<fieldset class="hub-delivery-fieldset cp-delivery-block">' +
      '<legend class="hub-delivery-legend">Delivery (template → demo → client)</legend>' +
      '<div class="cp-form-grid cp-form-grid--can-split">' +
      '<div class="form-group"><label for="cp-hub-delivery-stage">Delivery stage</label>' +
      '<select id="cp-hub-delivery-stage" class="form-input">' +
      ['demo', 'converting', 'client']
        .map(function (st) {
          return (
            '<option value="' +
            st +
            '" ' +
            (stage === st ? 'selected' : '') +
            '>' +
            esc(deliveryStageLabel(st)) +
            '</option>'
          );
        })
        .join('') +
      '</select></div>' +
      '<div class="form-group"><label for="cp-hub-demo-branch">Demo branch</label>' +
      '<input id="cp-hub-demo-branch" class="form-input" type="text" maxlength="120" placeholder="demo/lead-slug" value="' +
      esc(hub.demoBranch || '') +
      '" autocomplete="off"></div>' +
      '<div class="form-group form-group--full"><label for="cp-hub-template">Assign starter template</label>' +
      '<select id="cp-hub-template" class="form-input">' +
      templateOptions +
      '</select>' +
      '<p class="form-hint">Templates only. Assigning prefills template repo + demo Firebase while stage is Demo.</p></div>' +
      '<div class="form-group"><label for="cp-hub-expo" id="cp-hub-expo-label">' +
      esc(expoLabel) +
      '</label><input id="cp-hub-expo" class="form-input" type="text" inputmode="url" autocomplete="off" placeholder="https://your-app.expo.app" value="' +
      esc(hub.expoUrl) +
      '"></div>' +
      '<div class="form-group"><label for="cp-hub-repo" id="cp-hub-repo-label">' +
      esc(repoLabel) +
      '</label><input id="cp-hub-repo" class="form-input" type="text" inputmode="url" autocomplete="off" placeholder="https://…" value="' +
      esc(hub.repoUrl) +
      '"></div>' +
      '<div class="form-group"><label for="cp-hub-client-repo">Client repo URL (after pay)</label>' +
      '<input id="cp-hub-client-repo" class="form-input" type="text" inputmode="url" autocomplete="off" placeholder="New codebase after they continue" value="' +
      esc(hub.clientRepoUrl || '') +
      '"></div>' +
      '<div class="form-group form-group--full"><label>Company logo</label>' +
      '<input type="hidden" id="cp-hub-client-logo" value="' + esc(hub.clientLogo || '') + '">' +
      '<div class="cp-logo-picker" id="cp-logo-picker">' +
      cpLogoPresets()
        .map(function (preset) {
          return (
            '<button type="button" class="cp-logo-thumb' +
            (hub.clientLogo === preset.src ? ' is-selected' : '') +
            '" data-cp-action="pick-logo" data-cp-logo="' +
            esc(preset.src) +
            '" title="' +
            esc(preset.label) +
            '" aria-pressed="' +
            (hub.clientLogo === preset.src ? 'true' : 'false') +
            '"><img src="' +
            esc(preset.src) +
            '" alt="' +
            esc(preset.label) +
            '" loading="lazy"></button>'
          );
        })
        .join('') +
      '</div>' +
      '<p class="form-hint">Shown in the client portal header. Same presets as the invoice logo.</p>' +
      '</div>' +
      '<div class="form-group"><label for="cp-hub-app-store">App Store URL</label>' +
      '<input id="cp-hub-app-store" class="form-input" type="text" inputmode="url" autocomplete="off" placeholder="https://apps.apple.com/app/id…" value="' +
      esc(hub.appStoreUrl || '') +
      '"></div>' +
      '<div class="form-group"><label for="cp-hub-play-store">Play Store URL</label>' +
      '<input id="cp-hub-play-store" class="form-input" type="text" inputmode="url" autocomplete="off" placeholder="https://play.google.com/store/apps/details?id=…" value="' +
      esc(hub.playStoreUrl || '') +
      '"></div>' +
      '<div class="form-group"><label for="cp-hub-firebase" id="cp-hub-firebase-label">' +
      esc(fbLabel) +
      '</label><input id="cp-hub-firebase" class="form-input" type="text" value="' +
      esc(hub.firebaseProjectId) +
      '"></div>' +
      '<div class="form-group"><label for="cp-hub-doc-id">Business doc ID</label><input id="cp-hub-doc-id" class="form-input" type="text" value="' + esc(hub.businessDocId) + '"></div>' +
      '<div class="form-group"><label for="cp-hub-build-estimate">Build hours estimate</label><input id="cp-hub-build-estimate" class="form-input" type="number" min="0" step="0.5" inputmode="decimal" value="' +
      esc(String(hub.buildHoursEstimate || 0)) +
      '"></div>' +
      '<div class="form-group"><label for="cp-hub-build-spent">Build hours spent</label><input id="cp-hub-build-spent" class="form-input" type="number" min="0" step="0.5" inputmode="decimal" value="' +
      esc(String(hub.buildHoursSpent || 0)) +
      '"></div>' +
      '</div></fieldset>' +
      '<div class="cp-form-grid">' +
      '<div class="form-group form-group--full"><label for="cp-hub-notes">Notes</label><textarea id="cp-hub-notes" class="form-input has-scrollbar" rows="3">' + esc(hub.notes) + '</textarea></div>' +
      '</div>' +
      '<div class="cp-install-link-row">' +
      '<label for="cp-install-link">Worker install link</label>' +
      '<div class="cp-install-link-controls">' +
      '<input id="cp-install-link" class="form-input" type="text" readonly value="' +
      esc(installPageUrlFor(hub.id)) +
      '">' +
      '<button type="button" class="btn btn-secondary btn-sm" data-cp-action="copy-install-link">Copy</button>' +
      '</div>' +
      '<p class="form-hint">Public page with the App Store / Play Store buttons. Safe to send to crew — it shows no billing or project detail.</p>' +
      '</div>' +
      '<div class="cp-section-actions">' +
      '<button type="button" class="btn btn-primary btn-sm" data-cp-action="save-hub">Save hub</button>' +
      // Already a client — graduating again is a no-op that only invites mistakes.
      (stage === 'client'
        ? ''
        : '<button type="button" class="btn btn-secondary btn-sm" data-cp-action="graduate-client">Graduate to client</button>') +
      '<button type="button" class="btn btn-danger btn-sm" data-cp-action="delete-hub">Delete client</button>' +
      '<p class="cp-section-feedback" data-cp-feedback="hub" role="status"></p></div>';

    var deliveryTitleBadge =
      '<span class="cp-section-status-pill hub-delivery-badge--' +
      esc(stage) +
      '">' +
      esc(deliveryStageLabel(stage)) +
      (hub.expoUrl ? ' · preview' : '') +
      '</span>';

    var milestonesBody =
      '<div class="form-group"><ul class="cp-milestones-list" id="cp-hub-milestones">' + renderCpMilestonesHtml(hub.milestones) + '</ul>' +
      '<button type="button" class="btn btn-secondary btn-sm" data-cp-action="add-milestone">Add milestone</button></div>' +
      '<div class="cp-section-actions">' +
      '<button type="button" class="btn btn-primary btn-sm" data-cp-action="save-milestones">Save milestones</button>' +
      '<p class="cp-section-feedback" data-cp-feedback="milestones" role="status"></p></div>';
    var milestonesTitleBadge = renderMilestonesStatusPillHtml(hub.milestones);

    var portalBody =
      '<p class="form-hint">Share a private link so this client can view project status, docs, and showcase.</p>' +
      renderCpHubPortalHtml(hub) +
      '<div class="cp-section-actions">' +
      '<p class="cp-section-feedback" data-cp-feedback="portal" role="status"></p></div>';

    var hubGuides = normalizePortalGuides(hub);
    var guideLinkToken = hub.portalToken && !(hub.portalExpiresAt && hub.portalExpiresAt < Date.now()) ? hub.portalToken : '';
    var guideStatus = hubGuides.length
      ? '<div class="cp-guide-status is-set" role="status">' +
        '<ion-icon name="checkmark-circle" aria-hidden="true"></ion-icon>' +
        '<div><strong>' +
        hubGuides.length +
        (hubGuides.length === 1 ? ' guide linked' : ' guides linked') +
        '</strong>' +
        '<ul class="cp-guide-status-list">' +
        hubGuides
          .map(function (g) {
            return (
              '<li><span class="cp-guide-status-title">' +
              esc(g.title || 'Project guide') +
              '</span> · <code>' +
              esc(g.url) +
              '</code>' +
              (guideLinkToken
                ? ' <button type="button" class="btn btn-secondary btn-sm cp-guide-copy-link" data-cp-action="copy-guide-link" data-guide-title="' +
                  esc(g.title || 'Project guide') + '" data-guide-link="' + esc(clientGuideUrl(guideLinkToken, g.url)) + '">Copy link</button>'
                : '') +
              '</li>'
            );
          })
          .join('') +
        '</ul>' +
        '<p class="form-hint">Each guide appears as its own section in the client portal. ' +
        (guideLinkToken
          ? 'Copy link opens the client’s portal straight on that guide.'
          : 'Generate the client link (Client portal section) to copy a link that opens each guide.') +
        '</p></div></div>'
      : '<div class="cp-guide-status is-empty" role="status">' +
        '<ion-icon name="document-outline" aria-hidden="true"></ion-icon>' +
        '<div><strong>No guide files yet</strong>' +
        '<p class="form-hint">Add one or more paths below and click Save docs &amp; guides. There is no upload — each <code>.md</code> must already live in the repo.</p></div></div>';
    var guideBody =
      guideStatus +
      '<p class="form-hint">Private client-only docs under <code>/assets/docs/projects/</code>. Not shown on the public site. No portfolio link required.</p>' +
      renderCpGuidesListHtml(hubGuides) +
      '<div class="cp-section-actions">' +
      '<button type="button" class="btn btn-secondary btn-sm" data-cp-action="add-guide-row">Add another guide</button>' +
      '<button type="button" class="btn btn-primary btn-sm" data-cp-action="save-guide">Save docs &amp; guides</button>' +
      '<p class="cp-section-feedback" data-cp-feedback="guide" role="status"></p></div>';
    var guideTitleBadge = hubGuides.length
      ? '<span class="cp-section-status-pill is-set">' + hubGuides.length + ' added</span>'
      : '<span class="cp-section-status-pill is-empty">Missing</span>';

    var maintPlanSummary = maint
      ? esc((maint.planTier || 'standard').charAt(0).toUpperCase() + (maint.planTier || 'standard').slice(1)) +
        ' · ' +
        esc(maint.billingPreference === 'annual' ? 'Annual billing' : 'Monthly billing')
      : '';

    // Legacy records only — clients now activate their own plan and land in the
    // awaiting-payment state below instead of waiting on an approval.
    var maintPendingBlock =
      maint && maint.effectivePlanStatus === 'pending'
        ? '<div class="cp-maint-pending-alert" role="status">' +
          '<p><strong>Plan request pending</strong> — ' +
          maintPlanSummary +
          '</p>' +
          '<div class="cp-section-actions">' +
          '<button type="button" class="btn btn-primary btn-sm" data-cp-action="approve-maint-plan">Approve plan</button>' +
          '<button type="button" class="btn btn-secondary btn-sm" data-cp-action="decline-maint-plan">Decline</button>' +
          '</div></div>'
        : '';

    var maintAwaitingBlock =
      maint && maint.effectivePlanStatus === 'active' && maint.paymentStatus === 'awaiting'
        ? '<div class="cp-maint-pending-alert" role="status">' +
          '<p><strong>Awaiting first payment</strong> — ' +
          maintPlanSummary +
          (maint.planRequestedAt
            ? ' · Started ' + esc(formatMaintTimestamp(maint.planRequestedAt))
            : '') +
          '</p>' +
          '<p class="form-hint">The client picked this plan themselves and has payment instructions in their portal. Confirm once the money lands — a paid invoice is created for their billing section.</p>' +
          '<div class="cp-section-actions">' +
          '<button type="button" class="btn btn-primary btn-sm" data-cp-action="mark-maint-paid">Mark payment received</button>' +
          '<button type="button" class="btn btn-secondary btn-sm" data-cp-action="decline-maint-plan">Cancel plan</button>' +
          '</div></div>'
        : '';

    var maintBody = maint
      ? '<input type="hidden" id="cp-maint-id" value="' + esc(maint.id) + '">' +
        maintPendingBlock +
        maintAwaitingBlock +
        renderCpShowMaintPortalHtml(hub) +
        maintStatusStripHtml(maint) +
        '<div class="cp-form-grid cp-form-grid--can-split">' +
        '<div class="form-group"><span class="form-label-static">Plan tier</span>' +
        cpSelectHtml(
          'cp-maint-tier',
          MAINT_TIER_ORDER.map(function (t) {
            return { value: t, label: planTierLabel(t) };
          }),
          String(maint.planTier || 'standard').toLowerCase(),
          'Plan tier'
        ) + '</div>' +
        '<div class="form-group"><span class="form-label-static">Payment</span>' +
        cpSelectHtml(
          'cp-maint-payment',
          [
            { value: 'paid', label: 'Paid' },
            { value: 'awaiting', label: 'Awaiting payment' }
          ],
          String(maint.paymentStatus || 'paid').toLowerCase(),
          'Payment status'
        ) + '</div>' +
        '<div class="form-group"><span class="form-label-static">Billing</span>' +
        cpSelectHtml(
          'cp-maint-billing',
          [
            { value: 'monthly', label: 'Monthly' },
            { value: 'annual', label: 'Annual' }
          ],
          String(maint.billingPreference || 'monthly').toLowerCase(),
          'Billing preference'
        ) + '</div>' +
        '<div class="form-group"><label for="cp-maint-hours-included">Hours included</label><input id="cp-maint-hours-included" class="form-input" type="number" min="0" value="' + esc(String(maint.hoursIncluded)) + '"></div>' +
        // Read-out, not an input: syncLoggedTotalsFromEntries() recomputes this
        // from planner time entries and writes it back, so anything typed here
        // would be silently overwritten on the next log.
        '<div class="form-group"><span class="form-label-static">Hours used</span>' +
        '<p class="cp-maint-readout">' + roundHours(Number(maint.hoursUsed) || 0) + ' hrs' +
        '<span class="cp-maint-readout-hint">from planner time logs</span></p></div>' +
        '<div class="form-group"><label for="cp-maint-renewal">Renewal date</label><input id="cp-maint-renewal" class="form-input" type="date" value="' + esc(maint.renewalDate) + '"></div>' +
        '<div class="form-group"><label for="cp-maint-sla">Response time (hours)</label><input id="cp-maint-sla" class="form-input" type="number" min="1" value="' + esc(String(maint.slaHours)) + '">' +
        '<span class="cp-maint-field-hint" id="cp-maint-sla-hint">' + esc(maintSlaWords(maint.slaHours)) + '</span></div>' +
        '<div class="form-group form-group--full"><label for="cp-maint-notes">Notes</label><textarea id="cp-maint-notes" class="form-input has-scrollbar" rows="2">' + esc(maint.notes) + '</textarea></div>' +
        '</div>' +
        // The page gives tickets their own tab.
        (cpPageMode ? '' : maintTicketsHtml(maint)) +
        '<div class="cp-section-actions">' +
        '<button type="button" class="btn btn-primary btn-sm" data-cp-action="save-maint">Save maintenance</button>' +
        '<button type="button" class="btn btn-danger btn-sm" data-cp-action="delete-maint">Delete maintenance</button>' +
        '<p class="cp-section-feedback" data-cp-feedback="maint" role="status"></p></div>'
      : renderCpShowMaintPortalHtml(hub) +
        '<div class="cp-section-actions">' +
        '<button type="button" class="btn btn-primary btn-sm" data-cp-action="save-maint-portal">Save portal settings</button>' +
        '<p class="cp-section-feedback" data-cp-feedback="maint" role="status"></p></div>' +
        '<div class="cp-section-empty"><p>No maintenance record for this client yet.</p>' +
        '<button type="button" class="btn btn-secondary btn-sm" data-cp-action="add-maint">Add maintenance →</button></div>';

    var healthWhen = health ? healthTimestampLabel(health.updatedAt) : '';
    var healthBody =
      '<fieldset class="health-checklist-card cp-health-block">' +
      '<legend class="health-checklist-legend">Pre-renewal checklist</legend>' +
      '<p class="cp-health-meta health-status-meta">' + (healthWhen ? 'Last saved ' + esc(healthWhen) : 'Not saved yet') + '</p>' +
      '<p class="cp-health-status">' + healthDone + ' of ' + HEALTH_CHECK_KEYS.length + ' checks complete</p>' +
      '<ul class="health-checklist">' +
      HEALTH_CHECK_KEYS.map(function (key) {
        var labels = {
          rulesOk: 'Rules deployed',
          authOk: 'Auth configured',
          functionsOk: 'Functions healthy',
          rtdbOk: 'RTDB within limits',
          hostingOk: 'Hosting live'
        };
        return (
          '<li class="health-check-row">' +
          '<label class="custom-switch-label">' +
          '<input type="checkbox" id="cp-health-' + key + '" name="cp-health-' + key + '" class="custom-switch-input" ' + (health && health[key] ? 'checked' : '') + '>' +
          '<span class="custom-switch" aria-hidden="true"></span>' +
          '<span>' + esc(labels[key] || key) + '</span></label></li>'
        );
      }).join('') +
      '</ul></fieldset>' +
      '<div class="form-group"><label for="cp-health-notes">Notes</label><textarea id="cp-health-notes" class="form-input has-scrollbar" rows="3">' + esc(health ? health.notes : '') + '</textarea></div>' +
      '<div class="cp-section-actions">' +
      '<button type="button" class="btn btn-primary btn-sm" data-cp-action="save-health">Save health check</button>' +
      '<p class="cp-section-feedback" data-cp-feedback="health" role="status"></p></div>';

    var pipelineBody = lead
      ? '<p class="form-hint">' + esc(lead.name || lead.company || 'Lead') + ' · ' + cpStageLabel(lead.stage) + ' · ' + cpMoney(lead.value) + '</p>' +
        '<div class="cp-form-grid cp-form-grid--can-split">' +
        '<div class="form-group"><label for="cp-pipeline-stage">Stage</label><select id="cp-pipeline-stage" class="form-input">' +
        ['lead', 'demo', 'proposal', 'deposit'].map(function (st) {
          return '<option value="' + st + '" ' + (lead.stage === st ? 'selected' : '') + '>' + esc(cpStageLabel(st)) + '</option>';
        }).join('') +
        '</select></div>' +
        '<div class="form-group"><label for="cp-pipeline-value">Deal value</label><input id="cp-pipeline-value" class="form-input" type="number" min="0" value="' + esc(String(lead.value || 0)) + '"></div>' +
        '<div class="form-group form-group--full"><label for="cp-pipeline-notes">Notes</label><textarea id="cp-pipeline-notes" class="form-input has-scrollbar" rows="2">' + esc(lead.notes) + '</textarea></div>' +
        '</div>' +
        '<div class="cp-section-actions">' +
        '<button type="button" class="btn btn-primary btn-sm" data-cp-action="save-pipeline">Save pipeline</button>' +
        '<button type="button" class="btn btn-secondary btn-sm" data-cp-action="edit-lead">Edit full lead →</button>' +
        '<p class="cp-section-feedback" data-cp-feedback="pipeline" role="status"></p></div>'
      : '<div class="cp-section-empty"><p>No pipeline lead linked. Add a Pipeline lead ID in Project Hub above, then save.</p>' +
        '<button type="button" class="btn btn-secondary btn-sm" data-cp-action="open-tab" data-tab="pipeline">Open Leads Pipeline →</button></div>';

    var portfolioBody =
      portfolioHtml +
      '<div class="form-group"><label for="cp-portfolio-select">Link portfolio showcase (optional)</label>' +
      '<select id="cp-portfolio-select" class="form-input">' + portfolioOptions + '</select>' +
      (portfolioSuggested
        ? '<p class="form-hint cp-portfolio-link-warning">A showcase is selected but not saved on this client. Click <strong>Save showcase link</strong> so it appears on the client portal.</p>'
        : '<p class="form-hint">Optional slideshow + project detail page. For a guide only, use <strong>Docs &amp; guide</strong> above — no showcase link needed.</p>') +
      '</div>' +
      '<div class="cp-section-actions cp-section-actions--split">' +
      (portfolioLinked || hub.portfolioProjectId
        ? '<button type="button" class="btn btn-secondary btn-sm" data-cp-action="unlink-portfolio">Unlink showcase</button>'
        : '') +
      '<button type="button" class="btn btn-primary btn-sm" data-cp-action="link-portfolio">Save showcase link</button>' +
      '<p class="cp-section-feedback" data-cp-feedback="portfolio" role="status"></p></div>';

    var emailClientName = hub.clientName || '';
    var emailClientEmail = hub.clientEmail || '';
    var emailPortalLink = hub.portalToken ? clientPortalUrl(hub.portalToken) : '';
    var emailBody =
      '<div class="cp-email-prefill">' +
      '<div class="cp-email-prefill-row"><span class="cp-email-prefill-label">To</span>' +
      '<span class="cp-email-prefill-value">' +
      (emailClientName ? esc(emailClientName) + (emailClientEmail ? ' &lt;' + esc(emailClientEmail) + '&gt;' : '') : '<em class="cp-email-prefill-missing">No client name or email saved in Project Hub</em>') +
      '</span></div>' +
      '<div class="cp-email-prefill-row"><span class="cp-email-prefill-label">Portal link</span>' +
      '<span class="cp-email-prefill-value">' +
      (emailPortalLink
        ? '<a href="' + esc(emailPortalLink) + '" target="_blank" rel="noopener" class="cp-email-prefill-link">' + esc(emailPortalLink) + '</a>'
        : '<em class="cp-email-prefill-missing">No portal link yet — generate one in Client portal</em>') +
      '</span></div>' +
      '<p class="form-hint">Client name, email, and portal link will be pre-filled. You only need to choose a template and write the subject &amp; message.</p>' +
      '</div>' +
      '<div class="cp-section-actions">' +
      '<button type="button" class="btn btn-primary btn-sm" data-cp-action="open-email">Compose email →</button>' +
      '<button type="button" class="btn btn-secondary btn-sm" data-cp-action="invite-schedule">Invite to schedule →</button>' +
      (hub.appStoreUrl || hub.playStoreUrl
        ? '<button type="button" class="btn btn-secondary btn-sm" data-cp-action="email-app-live">Email: app is live →</button>'
        : '') +
      '<button type="button" class="btn btn-secondary btn-sm" data-cp-action="email-maint-setup">Email: set up maintenance →</button>' +
      '<button type="button" class="btn btn-secondary btn-sm" data-cp-action="email-maint-invoice">Email: invoice ready →</button>' +
      '</div>';

    var ticketsSection = '';
    if (cpPageMode) {
      var ticketsBody = maint
        ? maintTicketsHtml(maint)
        : '<div class="cp-section-empty"><p>No care plan for this client, so there are no tickets yet.</p>' +
          '<button type="button" class="btn btn-secondary btn-sm" data-cp-action="mobile-tab" data-cp-tab="maintenance">Set up a plan in Maintenance →</button></div>';
      ticketsSection = buildCpCollapsibleSection('tickets', 'Tickets', null, ticketsBody, '', true);
    }

    renderCpClientPageHeadbar(hub, maint);
    workspace.innerHTML =
      (cpPageMode ? buildCpSummaryStripHtml(sectionCtx) : '') +
      buildCpMobileTabsHtml(cpPageMode ? cpOpenTicketCounts(maint).open : 0) +
      ticketsSection +
      buildCpCollapsibleSection('hub', 'Project Hub', null, hubBody, cpSectionSummary('hub', sectionCtx), isCpSectionExpanded(hub.id, 'hub'), deliveryTitleBadge) +
      buildCpCollapsibleSection('milestones', 'Milestones', null, milestonesBody, cpSectionSummary('milestones', sectionCtx), isCpSectionExpanded(hub.id, 'milestones'), milestonesTitleBadge) +
      buildCpCollapsibleSection('portal', 'Client portal', null, portalBody, cpSectionSummary('portal', sectionCtx), isCpSectionExpanded(hub.id, 'portal')) +
      buildCpCollapsibleSection('guide', 'Docs & guides', null, guideBody, cpSectionSummary('guide', sectionCtx), isCpSectionExpanded(hub.id, 'guide'), guideTitleBadge) +
      buildCpCollapsibleSection('maintenance', 'Maintenance & SLA', null, maintBody, cpSectionSummary('maintenance', sectionCtx), isCpSectionExpanded(hub.id, 'maintenance')) +
      buildCpCollapsibleSection('health', 'Firebase Health', null, healthBody, cpSectionSummary('health', sectionCtx), isCpSectionExpanded(hub.id, 'health')) +
      buildCpCollapsibleSection('pipeline', 'Pipeline & deal', 'pipeline', pipelineBody, cpSectionSummary('pipeline', sectionCtx), isCpSectionExpanded(hub.id, 'pipeline')) +
      buildCpCollapsibleSection('docs', 'Business documents', 'docs', docsHtml, cpSectionSummary('docs', sectionCtx), isCpSectionExpanded(hub.id, 'docs')) +
      buildCpCollapsibleSection('portfolio', 'Portfolio project', 'portfolio', portfolioBody, cpSectionSummary('portfolio', sectionCtx), isCpSectionExpanded(hub.id, 'portfolio')) +
      buildCpCollapsibleSection('email', 'Send email', null, emailBody, cpSectionSummary('email', sectionCtx), isCpSectionExpanded(hub.id, 'email'));

    // Wire the custom dropdowns this markup just injected. Safe to call
    // repeatedly - already-wired wraps are skipped and only re-synced.
    if (typeof window.initBusinessDocCustomSelects === 'function') {
      window.initBusinessDocCustomSelects();
    }
    applyCpMobileTab(cpActiveMobileTab, true);
  }

  function renderClientProjectsPickerList() {
    var onboard = document.getElementById('cp-client-onboard');
    var emptyEl = document.getElementById('cp-client-empty');
    var board = document.getElementById('cp-delivery-board');
    if (!board) return;
    syncClientProjectsSortChips();
    var query = clientProjectsSearchQuery.toLowerCase().trim();
    var depositLeads = getDepositLeadsWithoutHub().filter(function (lead) {
      return leadMatchesClientSearch(lead, query);
    });
    var filtered = sortClientHubs(
      agencyProjects.filter(function (p) {
        return hubMatchesClientSearch(p, query);
      }),
      clientProjectsSort
    );
    var buckets = { demo: [], converting: [], client: [] };
    filtered.forEach(function (p) {
      var stage = deliveryStageOf(p);
      if (!buckets[stage]) buckets[stage] = [];
      buckets[stage].push(p);
    });

    var hasAnySource = agencyProjects.length > 0 || getDepositLeadsWithoutHub().length > 0;
    var hasVisible = filtered.length > 0 || depositLeads.length > 0;

    if (emptyEl) {
      if (!hasVisible) {
        emptyEl.hidden = false;
        if (!agencyLoaded.projects) {
          // Client list is built from project hubs — wait for that subscription
          // before claiming there are no clients.
          emptyEl.innerHTML = skeletonListHtml(3);
        } else if (!hasAnySource) {
          emptyEl.innerHTML =
            '<p class="cp-client-picker-empty">No clients yet. ' +
            '<button type="button" class="btn btn-secondary btn-sm" data-cp-action="new-client">Add your first client</button></p>';
        } else {
          emptyEl.innerHTML = '<p class="cp-client-picker-empty">No clients match your search.</p>';
        }
      } else {
        emptyEl.hidden = true;
        emptyEl.innerHTML = '';
      }
    }

    if (onboard) {
      if (depositLeads.length) {
        onboard.hidden = false;
        onboard.innerHTML =
          '<div class="cp-client-onboard-head">Deposit paid — ready to onboard (' +
          depositLeads.length +
          ')</div>' +
          '<div class="cp-client-onboard-list">' +
          depositLeads.map(renderCpDepositLeadCard).join('') +
          '</div>';
      } else {
        onboard.hidden = true;
        onboard.innerHTML = '';
      }
    }

    board.hidden = !hasVisible;

    CP_DELIVERY_STAGES.forEach(function (stage) {
      var zone = document.getElementById('cp-delivery-cards-' + stage);
      var countEl = document.getElementById('cp-delivery-count-' + stage);
      var rows = buckets[stage] || [];
      if (countEl) countEl.textContent = String(rows.length);
      if (!zone) return;
      if (!rows.length) {
        zone.innerHTML =
          '<p class="cp-delivery-empty">No ' +
          esc(deliveryStageLabel(stage).toLowerCase()) +
          ' projects.</p>';
      } else {
        zone.innerHTML = rows.map(renderCpHubDeliveryCard).join('');
      }
    });

    applyDeliveryBoardLayoutClasses({
      demo: (buckets.demo || []).length,
      converting: (buckets.converting || []).length,
      client: (buckets.client || []).length
    });
  }

  async function moveHubDeliveryStage(projectId, stage) {
    if (!projectId) return;
    stage = deliveryStageOf({ deliveryStage: stage });
    if (CP_DELIVERY_STAGES.indexOf(stage) < 0) return;
    var hub = getHubById(projectId);
    if (!hub) return;
    if (deliveryStageOf(hub) === stage) return;
    if (!rtdbReady()) {
      window.CwrUI.toast('Unable to update stage right now.', { tone: 'error' });
      return;
    }
    var prev = deliveryStageOf(hub);
    hub.deliveryStage = stage;
    renderClientProjectsPickerList();
    try {
      await window.rtdbUpdate(window.rtdbRef(window.rtdb, PATHS.projects + '/' + projectId), {
        deliveryStage: stage,
        updatedAt: ts()
      });
      if (clientProjectsSelectedId === projectId) {
        renderClientProjectsWorkspace();
      }
    } catch (err) {
      console.error('moveHubDeliveryStage', err);
      hub.deliveryStage = prev;
      renderClientProjectsPickerList();
      window.CwrUI.toast('Could not update delivery stage.', { tone: 'error' });
    }
  }

  function initClientProjectsDeliveryDnd() {
    var board = document.getElementById('cp-delivery-board');
    if (!board || clientProjectsDndBound) return;
    clientProjectsDndBound = true;

    board.addEventListener('dragstart', function (e) {
      var card = e.target.closest('.cp-delivery-card');
      if (!card) return;
      cpDeliveryDragProjectId = card.getAttribute('data-project-id');
      cpDeliveryDragMoved = true;
      card.classList.add('is-dragging');
      if (e.dataTransfer) {
        e.dataTransfer.setData('text/plain', cpDeliveryDragProjectId || '');
        e.dataTransfer.effectAllowed = 'move';
      }
    });

    board.addEventListener('dragend', function (e) {
      var card = e.target.closest('.cp-delivery-card');
      if (card) card.classList.remove('is-dragging');
      cpDeliveryDragProjectId = null;
      board.querySelectorAll('.cp-delivery-cards.drag-over').forEach(function (el) {
        el.classList.remove('drag-over');
      });
      // Suppress the click that browsers fire after a drag.
      window.setTimeout(function () {
        cpDeliveryDragMoved = false;
      }, 0);
    });

    board.addEventListener('dragover', function (e) {
      var zone = e.target.closest('.cp-delivery-cards');
      if (!zone) return;
      e.preventDefault();
      if (e.dataTransfer) e.dataTransfer.dropEffect = 'move';
      board.querySelectorAll('.cp-delivery-cards.drag-over').forEach(function (el) {
        el.classList.remove('drag-over');
      });
      zone.classList.add('drag-over');
    });

    board.addEventListener('dragleave', function (e) {
      var zone = e.target.closest('.cp-delivery-cards');
      if (zone && !zone.contains(e.relatedTarget)) zone.classList.remove('drag-over');
    });

    board.addEventListener('drop', function (e) {
      var zone = e.target.closest('.cp-delivery-cards');
      if (!zone) return;
      e.preventDefault();
      zone.classList.remove('drag-over');
      var col = zone.closest('.cp-delivery-col');
      if (!col) return;
      var stage = col.getAttribute('data-delivery-stage') || zone.getAttribute('data-delivery-stage');
      var projectId =
        cpDeliveryDragProjectId || (e.dataTransfer && e.dataTransfer.getData('text/plain'));
      if (!projectId || !stage) return;
      moveHubDeliveryStage(projectId, stage);
    });
  }

  function refreshClientProjectsPicker() {
    var prev = clientProjectsSelectedId;
    if (prev && !agencyProjects.some(function (p) { return p.id === prev; })) {
      clientProjectsSelectedId = '';
    }
    renderClientProjectsPickerList();
  }

  function refreshClientProjectsWorkspace() {
    refreshClientProjectsPicker();
    renderClientProjectsWorkspace();
    renderClientProjectsPickerList();
    maybeRestoreCpClientPage();
  }

  async function saveHubFromClientWorkspace(feedbackSection) {
    feedbackSection = feedbackSection || 'hub';
    var hubId = clientProjectsSelectedId;
    if (!hubId || !rtdbReady()) return;
    var existing = getHubById(hubId);
    if (!existing) return;
    var root = document.getElementById('client-projects-workspace');
    var stageVal = (document.getElementById('cp-hub-delivery-stage') || {}).value || existing.deliveryStage || 'demo';
    var templateId = (document.getElementById('cp-hub-template') || {}).value;
    if (templateId == null || templateId === undefined) {
      templateId = existing.portfolioProjectId || '';
    } else {
      templateId = String(templateId).trim();
    }
    var payload = buildHubWritePayload(existing, {
      leadId: cpFieldValue('cp-hub-lead'),
      clientName: cpFieldValue('cp-hub-client'),
      clientEmail: cpFieldValue('cp-hub-client-email'),
      title: cpFieldValue('cp-hub-title'),
      repoUrl: normalizeHubExternalUrl(cpFieldValue('cp-hub-repo')),
      expoUrl: normalizeHubExternalUrl(cpFieldValue('cp-hub-expo')),
      clientLogo: cpFieldValue('cp-hub-client-logo'),
      appStoreUrl: normalizeHubExternalUrl(cpFieldValue('cp-hub-app-store')),
      playStoreUrl: normalizeHubExternalUrl(cpFieldValue('cp-hub-play-store')),
      firebaseProjectId: cpFieldValue('cp-hub-firebase'),
      businessDocId: cpFieldValue('cp-hub-doc-id'),
      portfolioProjectId: templateId,
      demoBranch: cpFieldValue('cp-hub-demo-branch'),
      deliveryStage: stageVal,
      clientRepoUrl: normalizeHubExternalUrl(cpFieldValue('cp-hub-client-repo')),
      graduatedAt:
        deliveryStageOf({ deliveryStage: stageVal }) === 'client'
          ? existing.graduatedAt || ts()
          : existing.graduatedAt || null,
      notes: cpFieldValue('cp-hub-notes'),
      milestones: root ? collectCpMilestonesFromWorkspace(root) : existing.milestones,
      enabledModules: Array.isArray(existing.enabledModules) ? existing.enabledModules.slice() : [],
      showMaintenanceInPortal: readCpShowMaintPortalChecked(existing),
      yearlyDiscountPct: readCpYearlyDiscount(existing),
      buildHoursEstimate: Math.max(0, Number((document.getElementById('cp-hub-build-estimate') || {}).value) || 0),
      buildHoursSpent: Math.max(0, Number((document.getElementById('cp-hub-build-spent') || {}).value) || 0)
    });
    try {
      await saveProjectHubRecord(hubId, payload, false);
      // Re-render FIRST. renderClientProjectsWorkspace() rebuilds the workspace
      // markup, which destroys the feedback element — setting the message before
      // it meant "Hub saved." was written to a node that was then thrown away,
      // so the confirmation never appeared.
      renderClientProjectsWorkspace();
      setCpFeedback(feedbackSection, feedbackSection === 'milestones' ? 'Milestones saved.' : 'Hub saved.', false);
      renderTimeCapacityPanel();
      if (typeof window.renderAdminOverview === 'function') window.renderAdminOverview();
    } catch (err) {
      console.error(err);
      setCpFeedback(feedbackSection, (err && err.message) || 'Save failed.', true);
    }
  }

  async function graduateHubFromClientWorkspace() {
    var hubId = clientProjectsSelectedId;
    if (!hubId || !rtdbReady()) return;
    var existing = getHubById(hubId);
    if (!existing) return;
    var clientRepoEl = document.getElementById('cp-hub-client-repo');
    var fbEl = document.getElementById('cp-hub-firebase');
    openGraduateClientModal('workspace', {
      repo: clientRepoEl ? clientRepoEl.value : existing.clientRepoUrl || '',
      firebase: fbEl ? fbEl.value : existing.firebaseProjectId || ''
    });
  }

  async function saveGuideFromClientWorkspace() {
    var hubId = clientProjectsSelectedId;
    if (!hubId || !rtdbReady()) return;
    var existing = getHubById(hubId);
    if (!existing) return;
    var guideFields = portalGuideFieldsFromList(collectPortalGuidesFromWorkspace());
    var payload = buildHubWritePayload(existing, {
      portalGuides: guideFields.portalGuides,
      portalCanvasDocUrl: guideFields.portalCanvasDocUrl,
      portalCanvasDocTitle: guideFields.portalCanvasDocTitle
    });
    try {
      await saveProjectHubRecord(hubId, payload, false);
      var n = guideFields.portalGuides.length;
      setCpFeedback(
        'guide',
        (n === 0
          ? 'Docs & guides cleared'
          : n === 1
            ? '1 guide saved'
            : n + ' guides saved') + ' — refresh the client portal to see changes.',
        false
      );
      renderClientProjectsWorkspace();
    } catch (err) {
      console.error(err);
      setCpFeedback('guide', (err && err.message) || 'Save failed.', true);
    }
  }

  async function updateHubShowMaintenanceInPortal() {
    var hubId = clientProjectsSelectedId;
    if (!hubId || !rtdbReady()) return;
    var existing = getHubById(hubId);
    if (!existing || !document.getElementById('cp-hub-show-maint-portal')) return;
    var payload = buildHubWritePayload(existing, {
      showMaintenanceInPortal: readCpShowMaintPortalChecked(existing),
      yearlyDiscountPct: readCpYearlyDiscount(existing)
    });
    await saveProjectHubRecord(hubId, payload, false);
  }

  async function saveMaintPortalVisibilityFromClientWorkspace() {
    try {
      await updateHubShowMaintenanceInPortal();
      renderClientProjectsWorkspace();
      setCpFeedback('maint', 'Portal settings saved.', false);
      if (typeof window.renderAdminOverview === 'function') window.renderAdminOverview();
    } catch (err) {
      console.error(err);
      setCpFeedback('maint', (err && err.message) || 'Save failed.', true);
    }
  }

  async function saveMaintFromClientWorkspace() {
    if (!rtdbReady()) return;
    var maintId = (document.getElementById('cp-maint-id') || {}).value.trim();
    if (!maintId) return;
    var hub = getHubById(clientProjectsSelectedId);
    var existing = agencyMaintenance.find(function (x) { return x.id === maintId; });
    var payload = {
      clientName: hub ? hub.clientName : '',
      leadId: hub ? hub.leadId : '',
      projectId: clientProjectsSelectedId,
      hoursIncluded: Number((document.getElementById('cp-maint-hours-included') || {}).value) || 6,
      // Never read from the form: this is derived from planner time entries.
      hoursUsed: existing ? Number(existing.hoursUsed) || 0 : 0,
      renewalDate: (document.getElementById('cp-maint-renewal') || {}).value || '',
      slaHours: Number((document.getElementById('cp-maint-sla') || {}).value) || 72,
      notes: (document.getElementById('cp-maint-notes') || {}).value.trim(),
      updatedAt: ts()
    };
    if (existing) {
      payload.planStatus = existing.planStatus || existing.effectivePlanStatus || 'active';
      payload.planRequestedAt = existing.planRequestedAt || null;
      payload.tickets = existing.tickets || [];
      if (existing.promoMonthsLeft > 0) {
        payload.promoPct = existing.promoPct;
        payload.promoMonthsLeft = existing.promoMonthsLeft;
      }
    }
    var tierEl = document.getElementById('cp-maint-tier');
    var payEl = document.getElementById('cp-maint-payment');
    var billEl = document.getElementById('cp-maint-billing');
    payload.planTier = tierEl ? tierEl.value : existing ? existing.planTier : 'standard';
    payload.paymentStatus = payEl ? payEl.value : existing ? existing.paymentStatus || 'paid' : 'paid';
    payload.billingPreference = billEl
      ? billEl.value
      : existing
        ? existing.billingPreference || 'monthly'
        : 'monthly';
    try {
      await window.rtdbSet(window.rtdbRef(window.rtdb, PATHS.maintenance + '/' + maintId), payload);
      await updateHubShowMaintenanceInPortal();
      renderClientProjectsWorkspace();
      setCpFeedback('maint', 'Maintenance saved.', false);
      renderTimeCapacityPanel();
      if (typeof window.renderAdminOverview === 'function') window.renderAdminOverview();
    } catch (err) {
      console.error(err);
      setCpFeedback('maint', (err && err.message) || 'Save failed.', true);
    }
  }

  async function approveMaintenancePlan(maintId) {
    if (!maintId || !rtdbReady()) return;
    var m = agencyMaintenance.find(function (x) { return x.id === maintId; });
    if (!m) return;
    var defs = maintenanceTierDefaults(m.planTier);
    var snap = await window.rtdbGet(window.rtdbRef(window.rtdb, PATHS.maintenance + '/' + maintId));
    var row = snap.val() || {};
    var payload = Object.assign({}, row, defs, {
      planStatus: 'active',
      planTier: defs.planTier,
      updatedAt: ts()
    });
    await window.rtdbSet(window.rtdbRef(window.rtdb, PATHS.maintenance + '/' + maintId), payload);
  }

  async function markMaintenancePaid(maintId) {
    if (!maintId || !rtdbReady()) return null;
    var snap = await window.rtdbGet(window.rtdbRef(window.rtdb, PATHS.maintenance + '/' + maintId));
    var row = snap.val() || {};
    var planId = String(row.planTier || 'standard').toLowerCase();
    var billing = String(row.billingPreference || 'monthly').toLowerCase() === 'annual' ? 'annual' : 'monthly';
    var clientName = String(row.clientName || '').trim();
    var clientEmail = '';
    var projectId = String(row.projectId || '').trim();
    if (projectId) {
      var hub = agencyProjects.find(function (p) {
        return p.id === projectId;
      });
      if (hub) {
        clientEmail = String(hub.clientEmail || '').trim();
        if (!clientName) clientName = String(hub.clientName || hub.title || '').trim();
      }
    }
    if (!clientEmail && clientName) {
      var byName = agencyProjects.find(function (p) {
        return (p.clientName || '').toLowerCase().trim() === clientName.toLowerCase();
      });
      if (byName) clientEmail = String(byName.clientEmail || '').trim();
    }

    var hubForPrice = projectId
      ? agencyProjects.find(function (p) { return p.id === projectId; })
      : null;
    var promoLeft = Math.max(0, Number(row.promoMonthsLeft) || 0);
    var promoPct = Number(row.promoPct) || 0;
    var usePromo = billing === 'monthly' && promoLeft > 0 && promoPct > 0;
    var chargeAmount = 0;
    if (window.CarePricing) {
      var q = window.CarePricing.quote(planId, hubForPrice ? hubForPrice.yearlyDiscountPct : null);
      chargeAmount = billing === 'annual'
        ? q.annual
        : usePromo
          ? Math.ceil((q.monthly * (1000 - promoPct * 10)) / 1000 - 1e-9)
          : q.monthly;
    }

    var invoiceResult = null;
    if (typeof window.createPaidMaintenanceInvoiceFromPlan === 'function' && clientName) {
      try {
        invoiceResult = await window.createPaidMaintenanceInvoiceFromPlan({
          clientName: clientName,
          clientEmail: clientEmail,
          planId: planId,
          billing: billing,
          maintenanceId: maintId,
          amount: chargeAmount,
          invoiceKind: 'setup',
          // Set when the client picked the plan in the portal; that invoice gets marked paid.
          invoiceId: row.pendingInvoiceId || ''
        });
      } catch (invErr) {
        console.warn('Could not create maintenance invoice', invErr);
      }
    }

    var payload = Object.assign({}, row, {
      planStatus: 'active',
      paymentStatus: 'paid',
      paymentConfirmedAt: ts(),
      pendingInvoiceId: null,
      updatedAt: ts()
    });
    if (usePromo) {
      payload.promoMonthsLeft = promoLeft - 1 > 0 ? promoLeft - 1 : null;
      if (!payload.promoMonthsLeft) payload.promoPct = null;
    }
    if (invoiceResult && invoiceResult.doc && invoiceResult.doc.id) {
      payload.paymentInvoiceId = invoiceResult.doc.id;
      if (invoiceResult.doc.invoiceNumber) {
        payload.paymentInvoiceNumber = String(invoiceResult.doc.invoiceNumber);
      }
      if (invoiceResult.doc.maintenancePaymentKey) {
        payload.lastPaymentKey = String(invoiceResult.doc.maintenancePaymentKey);
      }
    }
    await window.rtdbSet(window.rtdbRef(window.rtdb, PATHS.maintenance + '/' + maintId), payload);
    return invoiceResult;
  }

  async function declineMaintenancePlan(maintId) {
    if (!maintId || !rtdbReady()) return;
    var snap = await window.rtdbGet(window.rtdbRef(window.rtdb, PATHS.maintenance + '/' + maintId));
    var row = snap.val() || {};
    var note = String(row.notes || '').trim();
    var declineNote = 'Plan request declined ' + new Date().toLocaleDateString() + '.';
    if (row.pendingInvoiceId && typeof window.removeUnpaidMaintenanceInvoice === 'function') {
      await window.removeUnpaidMaintenanceInvoice(row.pendingInvoiceId);
    }
    var payload = Object.assign({}, row, {
      planStatus: 'none',
      paymentStatus: null,
      planRequestedAt: null,
      pendingInvoiceId: null,
      notes: note ? note + '\n' + declineNote : declineNote,
      updatedAt: ts()
    });
    await window.rtdbSet(window.rtdbRef(window.rtdb, PATHS.maintenance + '/' + maintId), payload);
  }

  async function createMaintenanceForHub(hub) {
    if (!hub || !rtdbReady()) return;
    var payload = {
      clientName: hub.clientName || hub.title || '',
      leadId: hub.leadId || '',
      projectId: hub.id,
      planTier: 'standard',
      planStatus: 'active',
      billingPreference: 'monthly',
      hoursIncluded: 6,
      hoursUsed: 0,
      renewalDate: '',
      slaHours: 48,
      notes: '',
      tickets: [],
      createdAt: ts(),
      updatedAt: ts()
    };
    try {
      var ref = window.rtdbPush(window.rtdbRef(window.rtdb, PATHS.maintenance));
      await window.rtdbSet(ref, payload);
    } catch (err) {
      console.error(err);
      window.CwrUI.toast('Could not create maintenance record.', { tone: 'error' });
    }
  }

  async function saveHealthFromClientWorkspace() {
    var hubId = clientProjectsSelectedId;
    if (!hubId || !rtdbReady()) return;
    var payload = {
      rulesOk: !!(document.getElementById('cp-health-rulesOk') && document.getElementById('cp-health-rulesOk').checked),
      authOk: !!(document.getElementById('cp-health-authOk') && document.getElementById('cp-health-authOk').checked),
      functionsOk: !!(document.getElementById('cp-health-functionsOk') && document.getElementById('cp-health-functionsOk').checked),
      rtdbOk: !!(document.getElementById('cp-health-rtdbOk') && document.getElementById('cp-health-rtdbOk').checked),
      hostingOk: !!(document.getElementById('cp-health-hostingOk') && document.getElementById('cp-health-hostingOk').checked),
      notes: (document.getElementById('cp-health-notes') || {}).value.trim(),
      updatedAt: ts()
    };
    try {
      await window.rtdbSet(window.rtdbRef(window.rtdb, PATHS.firebaseHealth + '/' + hubId), payload);
      agencyHealthByProject[hubId] = normalizeHealthRecord(payload);
      renderClientProjectsWorkspace();
      setCpFeedback('health', 'Health check saved.', false);
      if (typeof window.renderAdminOverview === 'function') window.renderAdminOverview();
    } catch (err) {
      console.error(err);
      setCpFeedback('health', (err && err.message) || 'Save failed.', true);
    }
  }

  async function savePipelineFromClientWorkspace() {
    var hub = getHubById(clientProjectsSelectedId);
    if (!hub || !hub.leadId || typeof window.savePipelineLeadPartial !== 'function') return;
    try {
      await window.savePipelineLeadPartial(hub.leadId, {
        stage: (document.getElementById('cp-pipeline-stage') || {}).value,
        value: (document.getElementById('cp-pipeline-value') || {}).value,
        notes: (document.getElementById('cp-pipeline-notes') || {}).value
      });
      renderClientProjectsWorkspace();
      setCpFeedback('pipeline', 'Pipeline saved.', false);
      if (typeof window.renderAdminOverview === 'function') window.renderAdminOverview();
    } catch (err) {
      console.error(err);
      setCpFeedback('pipeline', (err && err.message) || 'Save failed.', true);
    }
  }

  async function linkHubToPortfolio(hubId, portfolioId) {
    if (!hubId || !portfolioId || !rtdbReady()) return;
    var existing = getHubById(hubId);
    if (!existing) return;
    var payload = buildHubWritePayload(existing, { portfolioProjectId: portfolioId });
    await saveProjectHubRecord(hubId, payload, false);
    if (clientProjectsSelectedId === hubId) {
      renderClientProjectsWorkspace();
      setCpFeedback('portfolio', 'Client showcase created and linked.', false);
    }
  }

  async function linkPortfolioFromClientWorkspace() {
    var hubId = clientProjectsSelectedId;
    if (!hubId || !rtdbReady()) return;
    var existing = getHubById(hubId);
    if (!existing) return;
    var portfolioId = (document.getElementById('cp-portfolio-select') || {}).value.trim();
    if (!portfolioId) {
      setCpFeedback('portfolio', 'Select a portfolio project first, or use Unlink showcase.', true);
      return;
    }
    var payload = buildHubWritePayload(existing, { portfolioProjectId: portfolioId });
    try {
      await saveProjectHubRecord(hubId, payload, false);
      renderClientProjectsWorkspace();
      setCpFeedback('portfolio', 'Showcase link saved — refresh the client portal to see changes.', false);
    } catch (err) {
      console.error(err);
      setCpFeedback('portfolio', (err && err.message) || 'Save failed.', true);
    }
  }

  async function unlinkPortfolioFromClientWorkspace() {
    var hubId = clientProjectsSelectedId;
    if (!hubId || !rtdbReady()) return;
    var existing = getHubById(hubId);
    if (!existing || !existing.portfolioProjectId) {
      setCpFeedback('portfolio', 'No showcase is linked to this client.', true);
      return;
    }
    var portfolio = findPortfolioForHub(existing);
    var label = (portfolio && portfolio.title) || existing.portfolioProjectId;
    if (
      !(await window.CwrUI.confirm({
        title: 'Unlink from this client portal?',
        message: 'Unlink “' + label + '” from this client portal? The portfolio project is not deleted — only the client link is removed.',
        confirmLabel: 'Unlink',
        tone: 'danger'
      }))
    ) {
      return;
    }
    var payload = buildHubWritePayload(existing, { portfolioProjectId: '' });
    try {
      await saveProjectHubRecord(hubId, payload, false);
      renderClientProjectsWorkspace();
      setCpFeedback('portfolio', 'Showcase unlinked — refresh the client portal to see changes.', false);
    } catch (err) {
      console.error(err);
      setCpFeedback('portfolio', (err && err.message) || 'Unlink failed.', true);
    }
  }

  function handleClientProjectsAction(action, el) {
    var hub = getHubById(clientProjectsSelectedId);
    if (action === 'new-client') {
      openNewClientModal();
      return;
    }
    if (action === 'toggle-section') {
      toggleCpSection(el.closest('.cp-section--collapsible'));
      return;
    }
    if (action === 'open-tab') {
      var tab = el.getAttribute('data-tab');
      closeCpClientDrawer();
      if (tab && typeof window.adminActivateTab === 'function') window.adminActivateTab(tab);
      return;
    }
    if (action === 'open-email') {
      if (!hub) return;
      var emailName = String((document.getElementById('cp-hub-client') || {}).value || hub.clientName || '').trim();
      var emailAddr = String((document.getElementById('cp-hub-client-email') || {}).value || hub.clientEmail || '').trim();
      var emailLink = hub.portalToken ? clientPortalUrl(hub.portalToken) : '';
      closeCpClientDrawer();
      window.requestAnimationFrame(function () {
        if (typeof window.openAdminClientEmailCompose === 'function') {
          // A plain email to an existing client, not whatever template was used last.
          window.openAdminClientEmailCompose({
            name: emailName,
            email: emailAddr,
            link: emailLink,
            templateId: 'outreach-script',
            portalButton: !!emailLink
          });
        }
      });
      return;
    }
    if (action === 'email-app-live') {
      if (!hub) return;
      var liveName = String(
        (document.getElementById('cp-hub-client') || {}).value || hub.clientName || ''
      ).trim();
      var liveAddr = String(
        (document.getElementById('cp-hub-client-email') || {}).value || hub.clientEmail || ''
      ).trim();
      var liveLink = hub.portalToken ? clientPortalUrl(hub.portalToken) : '';
      closeCpClientDrawer();
      window.requestAnimationFrame(function () {
        if (typeof window.openAdminClientEmailCompose === 'function') {
          window.openAdminClientEmailCompose({
            name: liveName,
            email: liveAddr,
            link: liveLink,
            templateId: 'app-live',
            nextStep: 'Download the app and share the team link with your crew'
          });
        }
      });
      return;
    }
    if (action === 'email-maint-setup' || action === 'email-maint-invoice') {
      if (!hub) return;
      var maintEmailName = String(
        (document.getElementById('cp-hub-client') || {}).value || hub.clientName || ''
      ).trim();
      var maintEmailAddr = String(
        (document.getElementById('cp-hub-client-email') || {}).value || hub.clientEmail || ''
      ).trim();
      var maintEmailLink = hub.portalToken ? clientPortalUrl(hub.portalToken) : '';
      var maintTemplateId =
        action === 'email-maint-invoice' ? 'maintenance-invoice' : 'maintenance-setup';
      var maintNext =
        action === 'email-maint-invoice'
          ? 'Open the portal and review your invoice'
          : 'Pick a plan in your portal';
      closeCpClientDrawer();
      window.requestAnimationFrame(function () {
        if (typeof window.openAdminClientEmailCompose === 'function') {
          window.openAdminClientEmailCompose({
            name: maintEmailName,
            email: maintEmailAddr,
            link: maintEmailLink,
            templateId: maintTemplateId,
            nextStep: maintNext
          });
        }
      });
      return;
    }
    if (action === 'invite-schedule') {
      if (!hub) return;
      var schedName = String((document.getElementById('cp-hub-client') || {}).value || hub.clientName || '').trim();
      var schedEmail = String((document.getElementById('cp-hub-client-email') || {}).value || hub.clientEmail || '').trim();
      var schedHubId = String(hub.id || clientProjectsSelectedId || '').trim();
      var openInvite = function (callTypeId) {
        var schedLink =
          typeof window.buildScheduleInviteUrl === 'function'
            ? window.buildScheduleInviteUrl({
                name: schedName,
                email: schedEmail,
                hubId: schedHubId,
                type: callTypeId || ''
              })
            : String(window.PORTFOLIO_PUBLIC_ORIGIN || location.origin || '').replace(/\/$/, '') + '/schedule';
        closeCpClientDrawer();
        window.requestAnimationFrame(function () {
          if (typeof window.openAdminClientEmailCompose === 'function') {
            window.openAdminClientEmailCompose({
              name: schedName,
              email: schedEmail,
              link: schedLink,
              templateId: 'schedule-call',
              nextStep: 'Book a slot that works for you',
              hubId: schedHubId,
              callTypeId: callTypeId || ''
            });
          }
        });
      };
      if (typeof window.getDefaultScheduleCallType === 'function') {
        window.getDefaultScheduleCallType().then(function (ct) {
          openInvite(ct && ct.id ? ct.id : '');
        }).catch(function () {
          openInvite('');
        });
      } else {
        openInvite('');
      }
      return;
    }
    if (action === 'generate-portal') {
      if (!clientProjectsSelectedId) return;
      generateClientPortalLink(clientProjectsSelectedId)
        .then(function () {
          renderClientProjectsWorkspace();
        })
        .catch(console.error);
      return;
    }
    if (action === 'copy-guide-link') {
      var guideLink = el && el.getAttribute('data-guide-link');
      if (!guideLink) return;
      var guideTitle = el.getAttribute('data-guide-title') || 'guide';
      var copiedGuide = function () {
        setCpFeedback('guide', 'Link to “' + guideTitle + '” copied. It opens the client’s portal on that guide.', false);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(guideLink).then(copiedGuide).catch(function () {
          setCpFeedback('guide', guideLink, false);
        });
      } else {
        setCpFeedback('guide', guideLink, false);
      }
      return;
    }
    if (action === 'copy-portal') {
      if (!hub || !hub.portalToken) return;
      navigator.clipboard.writeText(clientPortalUrl(hub.portalToken)).catch(function () {});
      setCpFeedback('portal', 'Portal link copied.', false);
      return;
    }
    if (action === 'email-portal') {
      if (!hub) return;
      var emailHub = {
        portalToken: hub.portalToken,
        portalExpiresAt: hub.portalExpiresAt,
        clientEmail: String((document.getElementById('cp-hub-client-email') || {}).value || hub.clientEmail || '').trim(),
        clientName: String((document.getElementById('cp-hub-client') || {}).value || hub.clientName || '').trim(),
        title: String((document.getElementById('cp-hub-title') || {}).value || hub.title || '').trim()
      };
      emailPortalLinkToClient(emailHub)
        .then(function () {
          setCpFeedback('portal', 'Portal link emailed to ' + emailHub.clientEmail + '.', false);
        })
        .catch(function (err) {
          setCpFeedback('portal', (err && err.message) || 'Could not send portal email.', true);
        });
      return;
    }
    if (action === 'delete-hub') {
      if (clientProjectsSelectedId) confirmDeleteProjectHub(clientProjectsSelectedId);
      return;
    }
    if (action === 'delete-maint') {
      var maintId = (document.getElementById('cp-maint-id') || {}).value.trim();
      if (maintId) confirmDeleteMaintenance(maintId);
      return;
    }
    if (action === 'pick-logo') {
      // NOTE: this dispatcher receives (action, el) — there is no actionBtn here.
      var logoVal = (el && el.getAttribute('data-cp-logo')) || '';
      var hidden = document.getElementById('cp-hub-client-logo');
      var picker = document.getElementById('cp-logo-picker');
      if (!hidden || !picker) return;
      // Click the selected one again to clear it.
      var next = hidden.value === logoVal ? '' : logoVal;
      hidden.value = next;
      picker.querySelectorAll('[data-cp-logo]').forEach(function (btn) {
        var on = btn.getAttribute('data-cp-logo') === next && next !== '';
        btn.classList.toggle('is-selected', on);
        btn.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      return;
    }

    if (action === 'copy-install-link') {
      var linkEl = document.getElementById('cp-install-link');
      if (!linkEl) return;
      var value = linkEl.value;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard
          .writeText(value)
          .then(function () {
            setCpFeedback('hub', 'Install link copied.', false);
          })
          .catch(function () {
            linkEl.select();
            setCpFeedback('hub', 'Press Cmd+C to copy.', true);
          });
      } else {
        linkEl.select();
        setCpFeedback('hub', 'Press Cmd+C to copy.', true);
      }
      return;
    }

    if (action === 'save-hub') {
      saveHubFromClientWorkspace('hub').catch(console.error);
      return;
    }
    if (action === 'graduate-client') {
      graduateHubFromClientWorkspace().catch(console.error);
      return;
    }
    if (action === 'save-milestones') {
      saveHubFromClientWorkspace('milestones').catch(console.error);
      return;
    }
    if (action === 'save-guide') {
      saveGuideFromClientWorkspace().catch(console.error);
      return;
    }
    if (action === 'add-guide-row') {
      addCpGuideRow();
      return;
    }
    if (action === 'remove-guide-row') {
      removeCpGuideRow(el);
      return;
    }
    if (action === 'add-milestone') {
      addCpMilestoneRow();
      return;
    }
    if (action === 'remove-milestone') {
      removeCpMilestoneRow(el);
      return;
    }
    if (action === 'save-maint') {
      saveMaintFromClientWorkspace().catch(console.error);
      return;
    }
    if (action === 'mobile-tab') {
      applyCpMobileTab(el.getAttribute('data-cp-tab'));
      return;
    }
    if (action === 'page-back') {
      var pageBack = document.getElementById('cp-client-page-back');
      if (pageBack) pageBack.click();
      return;
    }
    if (action === 'mobile-tab-more') {
      var menu = document.querySelector('[data-cp-tab-menu]');
      if (menu) {
        var opening = menu.hidden;
        menu.hidden = !opening;
        el.setAttribute('aria-expanded', opening ? 'true' : 'false');
      }
      return;
    }
    if (action === 'ticket-new' || action === 'ticket-open' || action === 'ticket-status' || action === 'ticket-delete') {
      var ticketMaintId = ((document.getElementById('cp-maint-id') || {}).value || '').trim();
      var ticketRef = el.getAttribute('data-ticket-ref') || '';
      var ticketFail = function (err) {
        console.error(err);
        window.CwrUI.toast((err && err.message) || 'Could not update that ticket.', { tone: 'error' });
      };
      if (action === 'ticket-new') openTicketWizard(ticketMaintId);
      if (action === 'ticket-open') openTicketDetail(ticketMaintId, ticketRef).catch(ticketFail);
      if (action === 'ticket-status') setTicketStatus(ticketMaintId, ticketRef, el.getAttribute('data-ticket-next') || 'open').catch(ticketFail);
      if (action === 'ticket-delete') deleteTicket(ticketMaintId, ticketRef, Number(el.getAttribute('data-ticket-index'))).catch(ticketFail);
      return;
    }
    if (action === 'save-maint-portal') {
      saveMaintPortalVisibilityFromClientWorkspace().catch(console.error);
      return;
    }
    if (action === 'add-maint') {
      if (hub) createMaintenanceForHub(hub).catch(console.error);
      return;
    }
    if (action === 'approve-maint-plan') {
      var approveId = (document.getElementById('cp-maint-id') || {}).value.trim();
      if (!approveId) return;
      approveMaintenancePlan(approveId)
        .then(function () {
          renderClientProjectsWorkspace();
          setCpFeedback('maint', 'Plan approved and activated.', false);
          if (typeof window.renderAdminOverview === 'function') window.renderAdminOverview();
        })
        .catch(function (err) {
          console.error(err);
          setCpFeedback('maint', (err && err.message) || 'Approve failed.', true);
        });
      return;
    }
    if (action === 'mark-maint-paid') {
      var paidId = (document.getElementById('cp-maint-id') || {}).value.trim();
      if (!paidId) return;
      markMaintenancePaid(paidId)
        .then(function (invoiceResult) {
          renderClientProjectsWorkspace();
          var msg = 'Payment confirmed. Plan is fully active.';
          if (invoiceResult && invoiceResult.doc) {
            var invNo = invoiceResult.doc.invoiceNumber || 'Invoice';
            msg = invoiceResult.created
              ? 'Payment confirmed. ' + invNo + ' created and visible in the client portal.'
              : 'Payment confirmed. Linked to existing ' + invNo + ' in the client portal.';
          } else if (typeof window.createPaidMaintenanceInvoiceFromPlan !== 'function') {
            msg = 'Payment confirmed. Plan is fully active (invoice helper unavailable — create Docs invoice manually).';
          }
          setCpFeedback('maint', msg, false);
          if (typeof window.renderAdminOverview === 'function') window.renderAdminOverview();
        })
        .catch(function (err) {
          console.error(err);
          setCpFeedback('maint', (err && err.message) || 'Could not confirm payment.', true);
        });
      return;
    }
    if (action === 'decline-maint-plan') {
      var declineId = (document.getElementById('cp-maint-id') || {}).value.trim();
      if (!declineId) return;
      declineMaintenancePlan(declineId)
        .then(function () {
          renderClientProjectsWorkspace();
          setCpFeedback('maint', 'Plan request declined.', false);
        })
        .catch(function (err) {
          console.error(err);
          setCpFeedback('maint', (err && err.message) || 'Decline failed.', true);
        });
      return;
    }
    if (action === 'save-health') {
      saveHealthFromClientWorkspace().catch(console.error);
      return;
    }
    if (action === 'save-pipeline') {
      savePipelineFromClientWorkspace().catch(console.error);
      return;
    }
    if (action === 'edit-lead' && hub && hub.leadId && typeof window.openLeadEditor === 'function') {
      window.openLeadEditor(hub.leadId);
      return;
    }
    if (action === 'edit-doc') {
      var docId = el.getAttribute('data-doc-id');
      if (docId && typeof window.openBusinessDocEditor === 'function') window.openBusinessDocEditor(docId);
      return;
    }
    if (action === 'add-doc') {
      if (typeof window.openNewBusinessDocForClient === 'function') {
        window.openNewBusinessDocForClient(hub ? hub.clientName : '');
      }
      return;
    }
    if (action === 'edit-portfolio') {
      var pid = el.getAttribute('data-portfolio-id');
      if (pid && typeof window.openPortfolioProjectEditor === 'function') window.openPortfolioProjectEditor(pid);
      return;
    }
    if (action === 'create-showcase') {
      if (!hub) return;
      if (typeof window.openPortfolioProjectModalForClientShowcase === 'function') {
        window.openPortfolioProjectModalForClientShowcase(hub.id, {
          title: hub.title || hub.clientName || '',
          projectUrl: hub.expoUrl || '',
          description: hub.notes || ''
        });
      }
      return;
    }
    if (action === 'link-portfolio') {
      linkPortfolioFromClientWorkspace().catch(console.error);
      return;
    }
    if (action === 'unlink-portfolio') {
      unlinkPortfolioFromClientWorkspace().catch(console.error);
    }
  }

  function setupCpClientDrawer() {
    mountCpClientDrawerToBody();
    var closeBtn = document.getElementById('cp-client-drawer-close');
    var deleteBtn = document.getElementById('cp-client-drawer-delete');
    var overlay = document.getElementById('cp-client-drawer-overlay');
    if (closeBtn && !closeBtn.dataset.cpBound) {
      closeBtn.dataset.cpBound = '1';
      closeBtn.addEventListener('click', closeCpClientDrawer);
    }
    if (deleteBtn && !deleteBtn.dataset.cpBound) {
      deleteBtn.dataset.cpBound = '1';
      deleteBtn.addEventListener('click', function () {
        if (clientProjectsSelectedId) confirmDeleteProjectHub(clientProjectsSelectedId);
      });
    }
    if (overlay && !overlay.dataset.cpBound) {
      overlay.dataset.cpBound = '1';
      overlay.addEventListener('click', closeCpClientDrawer);
    }
    var backBtn = document.getElementById('cp-client-page-back');
    if (backBtn && !backBtn.dataset.cpBound) {
      backBtn.dataset.cpBound = '1';
      backBtn.addEventListener('click', closeCpClientDrawer);
      window.addEventListener('popstate', onCpClientPagePopstate);
    }
    // The page header carries + New ticket, outside the workspace's delegation.
    var headbar = document.getElementById('cp-client-page-headbar');
    if (headbar && !headbar.dataset.cpBound) {
      headbar.dataset.cpBound = '1';
      headbar.addEventListener('click', function (e) {
        var btn = e.target.closest('[data-cp-action]');
        if (!btn) return;
        e.preventDefault();
        handleClientProjectsAction(btn.getAttribute('data-cp-action'), btn);
      });
    }
  }

  function initClientProjects() {
    initNewClientModal();
    initGraduateClientModal();
    setupCpClientDrawer();

    var search = document.getElementById('client-projects-search');
    if (search && !search.dataset.cpBound) {
      search.dataset.cpBound = '1';
      search.addEventListener('input', function () {
        clientProjectsSearchQuery = search.value || '';
        renderClientProjectsPickerList();
      });
    }

    var sortRoot = document.getElementById('client-projects-sort');
    if (sortRoot && !clientProjectsSortBound) {
      clientProjectsSortBound = true;
      sortRoot.addEventListener('click', function (e) {
        var btn = e.target.closest('[data-cp-sort]');
        if (!btn || !sortRoot.contains(btn)) return;
        e.preventDefault();
        setClientProjectsSort(btn.getAttribute('data-cp-sort'));
      });
    }
    syncClientProjectsSortChips();

    var addBtn = document.getElementById('client-projects-add-btn');
    if (addBtn && !addBtn.dataset.cpBound) {
      addBtn.dataset.cpBound = '1';
      addBtn.addEventListener('click', function () {
        openNewClientModal();
      });
    }

    var picker = document.getElementById('cp-client-picker');
    if (picker && !clientProjectsPickerBound) {
      clientProjectsPickerBound = true;
      picker.addEventListener('click', function (e) {
        var actionBtn = e.target.closest('[data-cp-action]');
        if (actionBtn) {
          e.preventDefault();
          handleClientProjectsAction(actionBtn.getAttribute('data-cp-action'), actionBtn);
          return;
        }
        var leadCard = e.target.closest('[data-cp-lead-id]');
        if (leadCard) {
          e.preventDefault();
          var leadId = leadCard.getAttribute('data-cp-lead-id');
          if (leadId && typeof window.AgencyTools !== 'undefined' && typeof window.AgencyTools.openProjectHub === 'function') {
            window.AgencyTools.openProjectHub(leadId);
          }
          return;
        }
        var card = e.target.closest('[data-cp-client-id]');
        if (!card) return;
        if (cpDeliveryDragMoved) {
          e.preventDefault();
          return;
        }
        e.preventDefault();
        selectClientProject(card.getAttribute('data-cp-client-id'));
      });
      picker.addEventListener('keydown', function (e) {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        var card = e.target.closest('.cp-delivery-card[data-cp-client-id]');
        if (!card || !picker.contains(card)) return;
        e.preventDefault();
        selectClientProject(card.getAttribute('data-cp-client-id'));
      });
    }

    initClientProjectsDeliveryDnd();

    var workspace = document.getElementById('client-projects-workspace');
    if (workspace && !clientProjectsBound) {
      clientProjectsBound = true;
      workspace.addEventListener('click', function (e) {
        var btn = e.target.closest('[data-cp-action]');
        if (!btn) return;
        e.preventDefault();
        handleClientProjectsAction(btn.getAttribute('data-cp-action'), btn);
      });
        // role="button" elements (the ticket stub) get no free keyboard
        // activation the way a real <button> does.
        workspace.addEventListener('keydown', function (e) {
          if (e.key !== 'Enter' && e.key !== ' ' && e.key !== 'Spacebar') return;
          var el = e.target.closest('[data-cp-action][role="button"]');
          if (!el) return;
          e.preventDefault();
          handleClientProjectsAction(el.getAttribute('data-cp-action'), el);
        });
        document.addEventListener('keydown', function (e) {
          if (e.key !== 'Escape') return;
          var wizard = document.getElementById('cp-ticket-wizard');
          if (wizard && wizard.classList.contains('is-open')) {
            closeTicketWizard(false).catch(console.error);
            return;
          }
          var viewer = document.getElementById('cp-ticket-viewer');
          if (viewer && viewer.classList.contains('is-open')) {
            closeTicketDetail(false).catch(console.error);
            return;
          }
          closeCpMobileTabMenu();
        });
        // The More menu is a popover: any tap outside it should dismiss it.
        // Bound on document because the menu re-renders with the workspace.
        document.addEventListener('click', function (e) {
          if (e.target.closest('[data-cp-tab-menu]')) return;
          if (e.target.closest('[data-cp-action="mobile-tab-more"]')) return;
          closeCpMobileTabMenu();
        });
      workspace.addEventListener('change', function (e) {
        var t = e.target;
        if (!t || !t.id) return;
        // Picking a tier fills the SLA and included hours from the plan
        // definitions, so those numbers never have to be remembered.
        if (t.id === 'cp-maint-tier') {
          var d = maintenanceTierDefaults(t.value);
          var slaEl = document.getElementById('cp-maint-sla');
          var incEl = document.getElementById('cp-maint-hours-included');
          if (slaEl) slaEl.value = d.slaHours;
          if (incEl) incEl.value = d.hoursIncluded;
          var hintEl = document.getElementById('cp-maint-sla-hint');
          if (hintEl) hintEl.textContent = maintSlaWords(d.slaHours);
          return;
        }
        if (t.id === 'cp-maint-sla') {
          var h = document.getElementById('cp-maint-sla-hint');
          if (h) h.textContent = maintSlaWords(t.value);
          return;
        }
        if (t.id === 'cp-hub-template') {
          applyTemplatePrefillFromSelect(t, {
            force: true,
            stageEl: document.getElementById('cp-hub-delivery-stage'),
            repoEl: document.getElementById('cp-hub-repo'),
            fbEl: document.getElementById('cp-hub-firebase')
          });
          return;
        }
        if (t.id === 'cp-hub-delivery-stage') {
          var stage = deliveryStageOf({ deliveryStage: t.value });
          var repoLabel = document.getElementById('cp-hub-repo-label');
          var fbLabel = document.getElementById('cp-hub-firebase-label');
          var expoLabel = document.getElementById('cp-hub-expo-label');
          if (repoLabel) {
            repoLabel.textContent =
              stage === 'client' ? 'Working / template repo URL' : 'Template / working repo URL';
          }
          if (fbLabel) {
            fbLabel.textContent =
              stage === 'client' ? 'Client Firebase project ID' : 'Demo Firebase project ID';
          }
          if (expoLabel) {
            expoLabel.textContent = stage === 'client' ? 'Live / Expo URL' : 'EAS preview URL';
          }
        }
      });
    }

    refreshClientProjectsPicker();
  }

  function openClientProjectWorkspace(hubId) {
    if (!hubId) return;
    if (typeof window.adminActivateTab === 'function') window.adminActivateTab('client-projects');
    selectClientProject(hubId);
  }

  // ——— Pipeline hook: open hub from lead ———
  function createHubFromLead(lead) {
    if (!lead) return;
    if (typeof window.adminActivateTab === 'function') {
      window.adminActivateTab('client-projects');
    }
    var clientName = (lead.name || lead.company || '').trim();
    var titleBase = (lead.company || lead.name || '').trim();
    openNewClientModal({
      leadId: lead.id || '',
      clientName: clientName,
      title: titleBase ? titleBase + ' project' : ''
    });
  }

  /* ── Time Capacity tab ─────────────────────────────────────────── */

  var BUILD_WEEKLY_HORIZON = 4;
  var TC_TIMER_STORAGE_KEY = 'agencyTcFocusTimer';
  var timeCapacityBound = false;
  var tcCalMonth = null;
  var tcSelectedDay = null;
  var tcSyncingTotals = false;
  var tcPlannerSyncing = false;
  var tcTimerState = {
    status: 'idle',
    target: '',
    clientName: '',
    segmentAccumulatedMs: 0,
    segmentStartedAt: null,
    segments: []
  };
  var tcTimerTickId = null;
  var tcTimerStopping = false;
  var tcTimerAwaitingClientLog = false;
  var tcTimerReviewSegments = null;
  var tcChipOpen = false;

  function weeksUntilDate(dateStr) {
    if (!dateStr) return BUILD_WEEKLY_HORIZON;
    var end = new Date(String(dateStr) + 'T12:00:00');
    if (isNaN(end.getTime())) return BUILD_WEEKLY_HORIZON;
    var now = new Date();
    var ms = end.getTime() - now.getTime();
    if (ms <= 0) return 1;
    return Math.max(1, ms / (7 * 86400000));
  }

  function roundHours(n) {
    return Math.round(Math.max(0, Number(n) || 0) * 10) / 10;
  }

  function formatHours(n) {
    var v = roundHours(n);
    return (Math.abs(v - Math.round(v)) < 0.05 ? String(Math.round(v)) : v.toFixed(1)) + 'h';
  }

  function planTierLabel(tier) {
    var t = String(tier || 'standard').toLowerCase();
    if (t === 'priority') return 'Priority';
    if (t === 'essential') return 'Essential';
    return 'Standard';
  }

  /**
   * Markup for the shared custom dropdown (.business-doc-select), the same
   * component the document form and pipeline cards use.
   *
   * Note the control is a hidden input, not a <select> - the component reads
   * and writes that, and dispatches a bubbling 'change' on it, so existing
   * id-based change delegation keeps working unchanged.
   */
  function cpSelectHtml(id, options, value, ariaLabel) {
    var current = String(value == null ? '' : value);
    var label = '';
    options.forEach(function (o) {
      if (String(o.value) === current) label = o.label;
    });
    if (!label && options.length) label = options[0].label;
    return (
      '<div class="business-doc-select business-doc-select--compact">' +
      '<input type="hidden" id="' + esc(id) + '" value="' + esc(current) + '">' +
      '<button type="button" class="business-doc-select-trigger" aria-haspopup="listbox" ' +
      'aria-expanded="false" aria-label="' + esc(ariaLabel || '') + '">' +
      '<span class="business-doc-select-trigger-label">' + esc(label) + '</span>' +
      '<ion-icon name="chevron-down-outline" class="business-doc-select-trigger-icon"></ion-icon>' +
      '</button>' +
      '<div class="business-doc-select-menu has-scrollbar" role="listbox" aria-hidden="true">' +
      options
        .map(function (o) {
          var active = String(o.value) === current;
          return (
            '<button type="button" class="business-doc-select-option' +
            (active ? ' is-active' : '') +
            '" role="option" aria-selected="' + (active ? 'true' : 'false') +
            '" data-value="' + esc(o.value) + '">' + esc(o.label) + '</button>'
          );
        })
        .join('') +
      '</div></div>'
    );
  }

  /** SLA hours in the same words the client sees in the portal. */
  function maintSlaWords(hours) {
    var h = Number(hours) || 0;
    if (!h) return 'No response time set';
    if (h < 24) return 'Reply within ' + h + (h === 1 ? ' business hour' : ' business hours');
    if (h === 24) return 'Reply within 24 hours';
    if (h % 24 === 0) return 'Reply within ' + h / 24 + ' business days';
    return 'Reply within ' + h + ' hours';
  }

  /** Whole days from today to a yyyy-mm-dd date; null when unparseable. */
  function maintDaysUntil(dateStr) {
    if (!dateStr) return null;
    var d = new Date(String(dateStr) + 'T00:00:00');
    if (isNaN(d.getTime())) return null;
    var today = new Date();
    today.setHours(0, 0, 0, 0);
    return Math.round((d.getTime() - today.getTime()) / 86400000);
  }

  function maintRenewalLabel(dateStr) {
    var n = maintDaysUntil(dateStr);
    if (n === null) return { text: 'No renewal date set', tone: 'muted' };
    if (n < 0) {
      var od = Math.abs(n);
      return { text: 'Overdue by ' + od + ' day' + (od === 1 ? '' : 's'), tone: 'bad' };
    }
    if (n === 0) return { text: 'Renews today', tone: 'warn' };
    if (n === 1) return { text: 'Renews tomorrow', tone: 'warn' };
    return {
      text: 'Renews in ' + n + ' days',
      tone: n <= 14 ? 'warn' : 'ok'
    };
  }

  var MAINT_TIER_ORDER = ['essential', 'standard', 'priority'];

  function maintNextTier(tier) {
    var i = MAINT_TIER_ORDER.indexOf(String(tier || 'standard').toLowerCase());
    return i >= 0 && i < MAINT_TIER_ORDER.length - 1 ? MAINT_TIER_ORDER[i + 1] : '';
  }

  /**
   * The read-at-a-glance strip above the maintenance form: hours meter, renewal
   * countdown, SLA in words, and an over-cap prompt that names the next action.
   * hoursUsed is computed by syncLoggedTotalsFromEntries() from planner entries,
   * so this is a read-out of logged time, never a hand-typed figure.
   */
  /** Hours used against the plan cap, for the meter here and the page's summary strip. */
  function maintHoursState(m) {
    var used = roundHours(Number(m.hoursUsed) || 0);
    var inc = Number(m.hoursIncluded) || 0;
    var over = inc > 0 && used > inc;
    var near = !over && inc > 0 && used >= inc * 0.8;
    return {
      used: used,
      inc: inc,
      pct: inc > 0 ? Math.min(100, (used / inc) * 100) : 0,
      over: over,
      tone: over ? 'bad' : near ? 'warn' : 'ok'
    };
  }

  function maintStatusStripHtml(m) {
    var hrs = maintHoursState(m);
    var used = hrs.used;
    var inc = hrs.inc;
    var pct = hrs.pct;
    var over = hrs.over;
    var tone = hrs.tone;
    var renew = maintRenewalLabel(m.renewalDate);
    var remaining = roundHours(Math.max(0, inc - used));

    var overBlock = '';
    if (over) {
      var nxt = maintNextTier(m.planTier);
      overBlock =
        '<p class="cp-maint-alert">' +
        roundHours(used - inc) +
        ' hrs over the ' +
        inc +
        ' hr cap — bill the overage' +
        (nxt ? ' or move them to ' + esc(planTierLabel(nxt)) : '') +
        '.</p>';
    }

    return (
      '<div class="cp-maint-strip">' +
      '<div class="cp-maint-meter cp-maint-meter--' + tone + '">' +
      '<div class="cp-maint-meter-head">' +
      '<span class="cp-maint-meter-label">Hours this period</span>' +
      '<span class="cp-maint-meter-value">' + used + ' / ' + inc + ' hrs</span>' +
      '</div>' +
      '<div class="cp-maint-meter-track"><span style="width:' + pct.toFixed(1) + '%"></span></div>' +
      '<p class="cp-maint-meter-foot">' +
      (over ? 'Over cap' : remaining + ' hrs remaining') +
      '</p>' +
      '</div>' +
      '<ul class="cp-maint-facts">' +
      '<li class="is-' + renew.tone + '">' + esc(renew.text) + '</li>' +
      '<li>' + esc(maintSlaWords(m.slaHours)) + '</li>' +
      '<li>' + esc(planTierLabel(m.planTier)) + ' · ' +
      esc(String(m.billingPreference || 'monthly')) + ' · ' +
      esc(String(m.paymentStatus || 'paid')) + '</li>' +
      '</ul>' +
      overBlock +
      '</div>'
    );
  }

  /* ---------------------------------------------------------------------------
     Client tickets
     Tickets live in agencyMaintenance/{id}/tickets[], shared with the portal:
     it reads them through portalApi's allow-list and numbers its own in a
     server transaction. Debug notes and screenshots live in admin-only
     agencyTicketNotes/{id}/{ref} and Storage ticketFiles/, which portalApi
     never reads. Status, labels, refs and order come from window.CwrTickets
     (ticket-shared.js), so the drawer and the portal can't drift apart.

     Writes address a ticket by ref, re-read the array first, and set only that
     ticket's slot: slots shift when one is deleted, and a whole-array write
     would drop a ticket the client raised since this drawer rendered.
  --------------------------------------------------------------------------- */

  function ticketMaint(maintId) {
    return agencyMaintenance.find(function (x) { return x.id === maintId; }) || null;
  }

  function ticketsPath(maintId) {
    return PATHS.maintenance + '/' + maintId + '/tickets';
  }

  function ticketNotesPath(maintId, ticketRef) {
    return PATHS.ticketNotes + '/' + maintId + '/' + ticketRef;
  }

  async function readTickets(maintId) {
    var snap = await window.rtdbGet(window.rtdbRef(window.rtdb, ticketsPath(maintId)));
    var val = snap.val();
    return Array.isArray(val) ? val : [];
  }

  function isPermissionError(err) {
    return /permission/i.test(String((err && (err.code || err.message)) || ''));
  }

  async function touchMaint(maintId) {
    await window.rtdbSet(window.rtdbRef(window.rtdb, PATHS.maintenance + '/' + maintId + '/updatedAt'), ts());
  }

  /** Merges patch into one ticket, found by ref. Returns the stored ticket. */
  async function writeTicketSlot(maintId, ticketRef, patch) {
    var list = await readTickets(maintId);
    var i = window.CwrTickets.findTicketIndex(list, ticketRef);
    if (i < 0) throw new Error('That ticket was deleted.');
    var next = Object.assign({}, list[i], patch, { updatedAt: ts() });
    await window.rtdbSet(window.rtdbRef(window.rtdb, ticketsPath(maintId) + '/' + i), next);
    await touchMaint(maintId);
    return next;
  }

  /** A ticket CWR opens: next number in the client's own sequence, appended after a fresh read. */
  async function createTicket(maintId, fields) {
    var T = window.CwrTickets;
    var list = await readTickets(maintId);
    var now = new Date().toISOString();
    var ticket = {
      ref: T.makeRef(ticketMaint(maintId) || { id: maintId }, list),
      title: String(fields.title || '').trim().slice(0, T.LIMITS.title),
      area: String(fields.area || '').slice(0, T.LIMITS.area),
      details: String(fields.details || '').trim().slice(0, T.LIMITS.details),
      status: 'open',
      source: T.sourceKey(fields.source),
      kind: T.kindKey(fields.kind),
      down: fields.down === true,
      createdAt: fields.createdAt || now,
      loggedAt: now,
      shareWriteup: true
    };
    await window.rtdbSet(window.rtdbRef(window.rtdb, ticketsPath(maintId) + '/' + list.length), ticket);
    await touchMaint(maintId);
    return ticket;
  }

  async function setTicketStatus(maintId, ticketRef, status) {
    await writeTicketSlot(maintId, ticketRef, {
      status: status,
      resolvedAt: status === 'resolved' ? new Date().toISOString() : null
    });
    renderClientProjectsWorkspace();
  }

  /**
   * Removes the ticket, then its private notes, screenshots and time links.
   * The leftovers are admin-only, so a failure there is logged, not shown.
   * A ticket from before refs existed is addressed by its slot instead.
   */
  async function deleteTicket(maintId, ticketRef, index) {
    if (!(await window.CwrUI.confirm({
      title: 'Delete this ticket?',
      message: 'Its write-up, debug notes and screenshots go too. Linked planner hours stay in the planner.',
      confirmLabel: 'Delete',
      tone: 'danger'
    }))) return;
    var list = (await readTickets(maintId)).slice();
    var i = ticketRef ? window.CwrTickets.findTicketIndex(list, ticketRef) : index;
    if (isNaN(i) || i < 0 || i >= list.length) return;
    if (!ticketRef && list[i] && list[i].ref) return; // the list moved since this rendered
    list.splice(i, 1);
    await window.rtdbSet(window.rtdbRef(window.rtdb, ticketsPath(maintId)), list);
    await touchMaint(maintId);
    renderClientProjectsWorkspace();
    if (!ticketRef) return;

    try {
      var notesRef = window.rtdbRef(window.rtdb, ticketNotesPath(maintId, ticketRef));
      var files = ((await window.rtdbGet(notesRef)).val() || {}).files || {};
      await Promise.all(Object.keys(files).map(function (k) {
        return window.deleteObject(window.storageRef(window.firebaseStorage, files[k].path)).catch(function () {});
      }));
      await window.rtdbRemove(notesRef);
    } catch (err) {
      console.warn('Ticket notes not removed', err);
    }
    await Promise.all(agencyTimeEntries
      .filter(function (e) { return e.maintenanceId === maintId && e.ticketRef === ticketRef; })
      .map(function (e) {
        return window.rtdbUpdate(window.rtdbRef(window.rtdb, PATHS.timeEntries + '/' + e.id), { ticketRef: null })
          .catch(function (err) { console.warn('Time link not cleared', err); });
      }));
  }

  function safeFileName(name) {
    return String(name || '').replace(/[^A-Za-z0-9._-]+/g, '-').slice(-80) || 'screenshot';
  }

  var TICKET_FILE_MAX = 12 * 1024 * 1024;

  /** Images under 12 MB, the same limit storage.rules enforces. */
  function ticketImageFiles(fileList) {
    var ok = [];
    var skipped = 0;
    Array.prototype.forEach.call(fileList || [], function (f) {
      if (/^image\//.test(f.type || '') && f.size < TICKET_FILE_MAX) ok.push(f);
      else skipped++;
    });
    if (skipped) {
      window.CwrUI.toast(skipped + (skipped === 1 ? ' file was' : ' files were') + ' skipped: screenshots must be images under 12 MB.', { tone: 'error' });
    }
    return ok;
  }

  /** Uploads screenshots and lists them on the ticket's private notes. Returns how many failed. */
  async function uploadTicketFiles(maintId, ticketRef, files) {
    var failed = 0;
    for (var k = 0; k < files.length; k++) {
      var f = files[k];
      try {
        var path = 'ticketFiles/' + maintId + '/' + ticketRef + '/' + Date.now() + '-' + safeFileName(f.name);
        var fileRef = window.storageRef(window.firebaseStorage, path);
        await window.uploadBytes(fileRef, f, { contentType: f.type || 'image/png' });
        var url = await window.getDownloadURL(fileRef);
        await window.rtdbPush(window.rtdbRef(window.rtdb, ticketNotesPath(maintId, ticketRef) + '/files'), {
          path: path,
          url: url,
          name: String(f.name || '').slice(0, 120),
          contentType: f.type || '',
          size: f.size || 0,
          addedAt: new Date().toISOString()
        });
      } catch (err) {
        console.error(err);
        failed++;
      }
    }
    return failed;
  }

  var TICKET_RULES_HINT = 'deploy the rules first (firebase deploy --only database,storage)';

  /**
   * The paper stub, the same one the client prints in the portal, so a
   * reference they quote matches what is on screen here line for line.
   * opts.full adds kind, time and the printed write-up (never the debug
   * notes); opts.print leaves out status, like the portal's printed copy.
   */
  function ticketStubHtml(t, m, opts) {
    var T = window.CwrTickets;
    opts = opts || {};
    var meta = [['Area', t.area || '—']];
    if (opts.full && t.kind) meta.push(['Kind', T.kindLabel(t.kind)]);
    meta.push(['Opened', String(t.createdAt || '').slice(0, 10) || '—']);
    if (t.source !== 'portal') meta.push(['Via', T.sourceLabel(t.source)]);
    meta.push(['Response', T.responseWords(t, m, 'No response time set')]);
    if (opts.full) meta.push(['Time', roundHours(opts.hours) + ' hrs']);

    var body = '';
    if (opts.full) {
      T.writeupSections(t, { includeReport: true }).forEach(function (s) {
        body += '<p class="cp-ticket-sec-h" data-tk-sec="' + (TICKET_SECTION_KEYS[s.label] || '') + '">' + esc(s.label) +
          '</p><p class="cp-ticket-sec">' + esc(s.text) + '</p>';
      });
    } else if (t.details && !opts.print) {
      body = '<p class="cp-ticket-details">' + esc(t.details) + '</p>';
    }

    return (
      '<div class="cp-ticket-receipt' + (opts.full ? ' cp-ticket-receipt--full' : '') + '"' + (opts.attrs || '') + '>' +
      // The full stub's content sits in a page frame; layoutTicketPages() turns
      // it into pages when the write-up is taller than the window.
      (opts.full ? '<div class="cp-ticket-page-clip"><div class="cp-ticket-flow">' : '') +
      '<p class="cp-ticket-brand">CodeWithRuben</p>' +
      '<p class="cp-ticket-rule" aria-hidden="true"></p>' +
      '<p class="cp-ticket-ref">' + esc(t.ref || '—') + '</p>' +
      '<p class="cp-ticket-subject">' + esc(t.title) + '</p>' +
      '<dl class="cp-ticket-meta">' +
      meta.map(function (r) { return '<div><dt>' + esc(r[0]) + '</dt><dd>' + esc(r[1]) + '</dd></div>'; }).join('') +
      (opts.print
        ? ''
        : '<div><dt>Status</dt><dd class="cp-ticket-status cp-ticket-status--' + t.status + '">' +
          esc(T.statusLabel(t.status)) + '</dd></div>') +
      '</dl>' +
      (body ? '<p class="cp-ticket-rule" aria-hidden="true"></p>' + body : '') +
      '<p class="cp-ticket-rule" aria-hidden="true"></p>' +
      '<p class="cp-ticket-foot">Keep this reference for your records</p>' +
      (opts.full ? '</div></div>' : '') +
      '</div>' +
      '<div class="cp-ticket-tear" aria-hidden="true"></div>'
    );
  }

  // Write-up headings as page keys. "You told us" stays on the Ticket page;
  // the other three each start a page and get a tab.
  var TICKET_SECTION_KEYS = {
    'You told us': 'report',
    'What we found': 'found',
    'What we fixed': 'fixed',
    'How to check it': 'check'
  };
  var TICKET_PAGE_TABS = [
    { key: 'found', label: 'Found' },
    { key: 'fixed', label: 'Fixed' },
    { key: 'check', label: 'Check' }
  ];
  var TICKET_PAGE_GAP = 48;

  /** Tickets in the client drawer: still-to-do first, newest first. */
  function maintTicketsHtml(m) {
    var T = window.CwrTickets;
    if (!T) return '';
    var newBtn =
      '<button type="button" class="btn btn-secondary btn-sm cp-maint-ticket-new" data-cp-action="ticket-new">+ New ticket</button>';
    var rows = T.listRows(m.tickets);
    if (!rows.length) {
      return (
        '<div class="cp-maint-tickets">' +
        '<p class="cp-maint-tickets-head">Tickets' + newBtn + '</p>' +
        '<p class="cp-maint-tickets-empty">No tickets yet.</p>' +
        '</div>'
      );
    }
    var openCount = rows.filter(function (r) { return r.status !== 'resolved'; }).length;

    return (
      '<div class="cp-maint-tickets">' +
      '<p class="cp-maint-tickets-head">Tickets' +
      '<span>' + openCount + ' open</span>' +
      '<span class="cp-maint-tickets-total">' + rows.length + ' total</span>' +
      newBtn +
      '</p>' +
      '<ul class="cp-maint-ticket-list">' +
      rows
        .map(function (r) {
          var next = T.nextStatus(r.status);
          // role=button rather than a real <button>: the stub contains a
          // <dl>, which is flow content and invalid inside a button.
          var attrs = r.ref
            ? ' data-cp-action="ticket-open" data-ticket-ref="' + esc(r.ref) + '" role="button" tabindex="0"' +
              ' aria-label="Open ticket ' + esc(r.ref) + '"'
            : '';
          return (
            '<li class="cp-maint-ticket is-' + r.status + '">' +
            ticketStubHtml(r, m, { attrs: attrs }) +
            '<div class="cp-maint-ticket-actions">' +
            (r.ref
              ? '<button type="button" class="btn btn-secondary btn-sm" data-cp-action="ticket-status" ' +
                'data-ticket-ref="' + esc(r.ref) + '" data-ticket-next="' + next.key + '">' + esc(next.label) + '</button>'
              : '') +
            '<button type="button" class="cp-maint-ticket-remove" data-cp-action="ticket-delete" ' +
            (r.ref ? 'data-ticket-ref="' + esc(r.ref) + '"' : 'data-ticket-index="' + r.i + '"') +
            ' aria-label="Delete ticket">Delete</button>' +
            '</div>' +
            '</li>'
          );
        })
        .join('') +
      '</ul></div>'
    );
  }

  /* ---- the full ticket: enlarged stub + work panel ---- */

  var ticketDetail = null;

  function ticketViewerRoot() {
    var root = document.getElementById('cp-ticket-viewer');
    if (root) return root;
    root = document.createElement('div');
    root.id = 'cp-ticket-viewer';
    root.className = 'cp-ticket-viewer';
    root.setAttribute('data-layer', 'modal');
    root.setAttribute('aria-hidden', 'true');
    document.body.appendChild(root);

    root.addEventListener('click', function (e) {
      if (e.target.closest('[data-ticket-viewer-close]') || e.target === root) {
        closeTicketDetail(false);
        return;
      }
      var flip = e.target.closest('[data-tk-page]');
      if (flip && ticketDetail) {
        goTicketPage((ticketDetail.page || 0) + (flip.getAttribute('data-tk-page') === 'next' ? 1 : -1));
        return;
      }
      var pageTab = e.target.closest('[data-tk-page-tab]');
      if (pageTab) {
        goTicketPage(pageTab.getAttribute('data-tk-page-tab'));
        return;
      }
      var chip = e.target.closest('[data-tk-status]');
      if (chip && ticketDetail) {
        ticketDetail.status = chip.getAttribute('data-tk-status');
        ticketDetail.dirty = true;
        root.querySelectorAll('[data-tk-status]').forEach(function (b) {
          var on = b === chip;
          b.classList.toggle('is-on', on);
          b.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
        refreshTicketStub();
        return;
      }
      if (e.target.closest('[data-tk-time-toggle]') && ticketDetail) {
        ticketDetail.showTime = !ticketDetail.showTime;
        var list = root.querySelector('[data-tk-time-list]');
        if (list) list.hidden = !ticketDetail.showTime;
        e.target.closest('[data-tk-time-toggle]').setAttribute('aria-expanded', ticketDetail.showTime ? 'true' : 'false');
        return;
      }
      var rm = e.target.closest('[data-tk-file-remove]');
      if (rm) {
        removeTicketFile(rm.getAttribute('data-tk-file-remove')).catch(console.error);
        return;
      }
      if (e.target.closest('[data-tk-save]')) saveTicketDetail().catch(console.error);
    });

    root.addEventListener('input', function (e) {
      if (!ticketDetail || !e.target.closest('.cp-ticket-work')) return;
      ticketDetail.dirty = true;
      refreshTicketStub();
    });

    root.addEventListener('change', function (e) {
      if (!ticketDetail) return;
      var entry = e.target.closest('[data-tk-entry]');
      if (entry) {
        var id = entry.getAttribute('data-tk-entry');
        if (entry.checked) ticketDetail.linked[id] = true;
        else delete ticketDetail.linked[id];
        ticketDetail.dirty = true;
        refreshTicketStub();
        return;
      }
      if (e.target.id === 'cp-tk-share') {
        ticketDetail.dirty = true;
        return;
      }
      if (e.target.id === 'cp-tk-files') {
        var files = ticketImageFiles(e.target.files);
        e.target.value = '';
        if (files.length) addTicketFiles(files).catch(console.error);
      }
    });

    // Swipe the page sideways on touch screens.
    var swipe = null;
    root.addEventListener('pointerdown', function (e) {
      swipe = e.pointerType === 'touch' && e.target.closest('.cp-ticket-receipt.is-paged') ? { x: e.clientX, y: e.clientY } : null;
    });
    root.addEventListener('pointerup', function (e) {
      if (!swipe || !ticketDetail) return;
      var dx = e.clientX - swipe.x;
      var dy = e.clientY - swipe.y;
      swipe = null;
      if (Math.abs(dx) < 40 || Math.abs(dx) < Math.abs(dy)) return;
      goTicketPage((ticketDetail.page || 0) + (dx < 0 ? 1 : -1));
    });

    // ← → flip pages, but never while typing, and never under a dialog on top.
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      if (!ticketDetail || !ticketDetail.pages || !root.classList.contains('is-open')) return;
      var t = e.target;
      if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
      if (t && t !== document.body && !root.contains(t)) return;
      e.preventDefault();
      goTicketPage(ticketDetail.page + (e.key === 'ArrowRight' ? 1 : -1));
    });

    var resizeQueued = false;
    window.addEventListener('resize', function () {
      if (resizeQueued || !ticketDetail) return;
      resizeQueued = true;
      window.requestAnimationFrame(function () {
        resizeQueued = false;
        layoutTicketPages();
      });
    });
    return root;
  }

  function ticketDetailField(id) {
    var el = document.getElementById(id);
    return el ? String(el.value || '') : '';
  }

  /** The ticket as it reads with the panel's unsaved edits, for the live stub. */
  function ticketDetailDraft() {
    var st = ticketDetail;
    var share = document.getElementById('cp-tk-share');
    return Object.assign({}, st.ticket, {
      found: ticketDetailField('cp-tk-found'),
      fixed: ticketDetailField('cp-tk-fixed'),
      howToCheck: ticketDetailField('cp-tk-check'),
      status: st.status,
      shareWriteup: share ? share.checked : st.ticket.shareWriteup
    });
  }

  function ticketLinkedEntries() {
    var st = ticketDetail;
    return agencyTimeEntries.filter(function (e) { return !!st.linked[e.id]; });
  }

  function refreshTicketStub() {
    var st = ticketDetail;
    var root = document.getElementById('cp-ticket-viewer');
    if (!st || !root) return;
    var linked = ticketLinkedEntries();
    var hours = window.CwrTickets.ticketHours(
      linked.map(function (e) { return Object.assign({}, e, { ticketRef: st.ref }); }),
      st.maintId,
      st.ref
    );
    var stub = root.querySelector('[data-tk-stub]');
    if (stub) {
      stub.innerHTML =
        '<nav class="cp-ticket-pager" aria-label="Ticket pages" hidden></nav>' +
        ticketStubHtml(ticketDetailDraft(), ticketMaint(st.maintId), { full: true, hours: hours });
      layoutTicketPages();
    }
    var readout = root.querySelector('[data-tk-hours]');
    if (readout) {
      readout.textContent = hours + ' hrs' + (linked.length ? ' from ' + linked.length + (linked.length === 1 ? ' planner log' : ' planner logs') : '');
    }
  }

  /*
   * A write-up taller than the window reads as pages instead of a scroll. The
   * receipt keeps one page's height and its text flows into CSS columns, one
   * column per page, which goTicketPage() slides sideways. Found, Fixed and
   * Check each start a page (break-before in CSS). Runs again on every redraw
   * of the stub and on resize; a ticket that fits stays a single receipt.
   */
  function layoutTicketPages() {
    var st = ticketDetail;
    var root = document.getElementById('cp-ticket-viewer');
    var stub = root && root.querySelector('[data-tk-stub]');
    if (!st || !stub || !root.classList.contains('is-open')) return;
    var receipt = stub.querySelector('.cp-ticket-receipt');
    var clip = stub.querySelector('.cp-ticket-page-clip');
    var flow = stub.querySelector('.cp-ticket-flow');
    var nav = stub.querySelector('.cp-ticket-pager');
    var tear = stub.querySelector('.cp-ticket-tear');
    if (!receipt || !clip || !flow || !nav) return;

    // Measure it as one long receipt first, with no slide animating the reset.
    receipt.classList.add('is-laying-out');
    receipt.classList.remove('is-paged');
    clip.style.height = '';
    flow.style.columnWidth = '';
    flow.style.columnGap = '';
    flow.style.transform = '';
    // The bar is built before it is measured: empty, it has no height, and the
    // page would come out one bar too tall. Tab targets are filled in below.
    var tabs = [{ label: 'Ticket', head: null }];
    TICKET_PAGE_TABS.forEach(function (tab) {
      var head = flow.querySelector('[data-tk-sec="' + tab.key + '"]');
      if (head) tabs.push({ label: tab.label, head: head });
    });
    nav.innerHTML =
      '<button type="button" class="cp-ticket-pager-arrow" data-tk-page="prev" aria-label="Previous page">&lsaquo;</button>' +
      '<div class="cp-ticket-pager-tabs" role="tablist">' +
      tabs
        .map(function (tab) {
          return '<button type="button" class="cp-ticket-pager-tab" role="tab" data-tk-page-tab="0">' + esc(tab.label) + '</button>';
        })
        .join('') +
      '</div>' +
      '<button type="button" class="cp-ticket-pager-arrow" data-tk-page="next" aria-label="Next page">&rsaquo;</button>' +
      '<span class="cp-ticket-pager-count" aria-live="polite"></span>';
    nav.hidden = false;
    var rootCs = window.getComputedStyle(root);
    var paperCs = window.getComputedStyle(receipt);
    var navCs = window.getComputedStyle(nav);
    var avail = root.clientHeight - parseFloat(rootCs.paddingTop) - parseFloat(rootCs.paddingBottom);
    var chrome =
      parseFloat(paperCs.paddingTop) + parseFloat(paperCs.paddingBottom) +
      nav.offsetHeight + parseFloat(navCs.marginBottom) + (tear ? tear.offsetHeight : 0);
    var pageH = Math.max(280, Math.floor(avail - chrome));

    if (flow.scrollHeight <= pageH) {
      nav.hidden = true;
      nav.innerHTML = '';
      st.pages = null;
      st.page = 0;
      receipt.classList.remove('is-laying-out');
      return;
    }

    var width = clip.clientWidth;
    var step = width + TICKET_PAGE_GAP;
    receipt.classList.add('is-paged');
    clip.style.height = pageH + 'px';
    flow.style.columnWidth = width + 'px';
    flow.style.columnGap = TICKET_PAGE_GAP + 'px';
    // offsetLeft, not getBoundingClientRect: the viewer's entrance animation
    // scales the panel, and layout offsets ignore transforms.
    function pageOf(el) {
      return el ? Math.max(0, Math.round(el.offsetLeft / step)) : 0;
    }
    var tabButtons = nav.querySelectorAll('[data-tk-page-tab]');
    tabs.forEach(function (tab, i) {
      tab.page = pageOf(tab.head);
      if (tabButtons[i]) tabButtons[i].setAttribute('data-tk-page-tab', String(tab.page));
    });
    var count = pageOf(flow.querySelector('.cp-ticket-foot')) + 1;
    st.pages = { count: count, step: step, tabs: tabs };
    goTicketPage(st.page || 0);
    void flow.offsetWidth;
    receipt.classList.remove('is-laying-out');
  }

  function goTicketPage(n) {
    var st = ticketDetail;
    var root = document.getElementById('cp-ticket-viewer');
    if (!st || !st.pages || !root) return;
    var p = st.pages;
    st.page = Math.max(0, Math.min(p.count - 1, Number(n) || 0));
    var flow = root.querySelector('[data-tk-stub] .cp-ticket-flow');
    if (flow) flow.style.transform = 'translateX(' + -st.page * p.step + 'px)';
    // The current tab is the last section that starts on or before this page.
    var current = 0;
    p.tabs.forEach(function (tab, i) {
      if (tab.page <= st.page) current = i;
    });
    root.querySelectorAll('[data-tk-page-tab]').forEach(function (btn, i) {
      btn.setAttribute('aria-selected', i === current ? 'true' : 'false');
      btn.classList.toggle('is-on', i === current);
    });
    var prev = root.querySelector('[data-tk-page="prev"]');
    var next = root.querySelector('[data-tk-page="next"]');
    if (prev) prev.disabled = st.page === 0;
    if (next) next.disabled = st.page === p.count - 1;
    var count = root.querySelector('.cp-ticket-pager-count');
    if (count) count.textContent = st.page + 1 + ' / ' + p.count;
  }

  function tcDayKeyDaysAgo(days) {
    var d = new Date();
    d.setDate(d.getDate() - days);
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  /** This plan's planner days from the last 90 days, plus anything older already linked here. */
  function ticketTimeListHtml() {
    var st = ticketDetail;
    var cutoff = tcDayKeyDaysAgo(90);
    var rows = agencyTimeEntries.filter(function (e) {
      return e.kind === 'maint' && e.maintenanceId === st.maintId && (e.date >= cutoff || st.linked[e.id]);
    });
    if (!rows.length) {
      return '<p class="cp-ticket-work-hint">No planner time logged on this plan in the last 90 days.</p>';
    }
    return rows
      .map(function (e) {
        var elsewhere = e.ticketRef && e.ticketRef !== st.ref;
        return (
          '<label class="cp-ticket-time-row">' +
          '<input type="checkbox" data-tk-entry="' + esc(e.id) + '"' + (st.linked[e.id] ? ' checked' : '') + '>' +
          '<span class="cp-ticket-time-date">' + esc(e.date) + '</span>' +
          '<span class="cp-ticket-time-hrs">' + roundHours(e.loggedHours) + ' hrs</span>' +
          '<span class="cp-ticket-time-note">' + esc(e.notes) + '</span>' +
          (elsewhere ? '<span class="cp-ticket-time-other">on ' + esc(e.ticketRef) + '</span>' : '') +
          '</label>'
        );
      })
      .join('');
  }

  function ticketFilesHtml() {
    var st = ticketDetail;
    var files = (st.notes && st.notes.files) || {};
    var keys = Object.keys(files);
    return keys.length
      ? '<ul class="cp-ticket-files">' +
          keys
            .map(function (k) {
              var f = files[k] || {};
              return (
                '<li><a href="' + esc(f.url) + '" target="_blank" rel="noopener">' +
                '<img src="' + esc(f.url) + '" alt="' + esc(f.name || 'Screenshot') + '" loading="lazy"></a>' +
                '<button type="button" class="cp-ticket-file-remove" data-tk-file-remove="' + esc(k) + '" aria-label="Remove ' +
                esc(f.name || 'screenshot') + '">&times;</button></li>'
              );
            })
            .join('') +
          '</ul>'
      : '';
  }

  function ticketWorkFieldHtml(id, label, hint, value, opts) {
    opts = opts || {};
    return (
      '<div class="cp-ticket-work-field">' +
      '<label for="' + id + '">' + esc(label) + (hint ? ' <em>· ' + esc(hint) + '</em>' : '') + '</label>' +
      '<textarea id="' + id + '" class="cp-ticket-work-input' + (opts.private ? ' cp-ticket-work-input--private' : '') + '" rows="' +
      (opts.rows || 3) + '" maxlength="' + (opts.max || 2000) + '"' + (opts.disabled ? ' disabled' : '') +
      (opts.placeholder ? ' placeholder="' + esc(opts.placeholder) + '"' : '') + '>' + esc(value) + '</textarea>' +
      (opts.note ? '<p class="cp-ticket-work-hint">' + esc(opts.note) + '</p>' : '') +
      '</div>'
    );
  }

  function ticketDetailHtml() {
    var T = window.CwrTickets;
    var st = ticketDetail;
    var t = st.ticket;
    var m = ticketMaint(st.maintId) || {};
    var reply = t.clientReply;
    var notesBlocked = st.notesError === 'rules';

    return (
      // Close is a SIBLING of the animated inner, not a child: the entrance
      // animation transforms .cp-ticket-viewer-inner, and a transformed
      // ancestor becomes the containing block for position:fixed children.
      '<button type="button" class="cp-ticket-viewer-close" data-ticket-viewer-close aria-label="Close">&times;</button>' +
      '<div class="cp-ticket-viewer-inner cp-ticket-detail" role="dialog" aria-modal="true" aria-label="Ticket ' + esc(t.ref) + '">' +
      '<div class="cp-ticket-detail-stub" data-tk-stub></div>' +
      '<div class="cp-ticket-work">' +
      '<p class="cp-ticket-work-head">' + esc(t.ref) + '<span>' + esc(m.clientName || 'Client') + '</span></p>' +
      (reply
        ? '<div class="cp-ticket-reply cp-ticket-reply--' + (reply.verdict === 'ok' ? 'ok' : 'not') + '">' +
          '<p class="cp-ticket-reply-head">' + (reply.verdict === 'ok' ? 'They said: Looks good' : 'They said: Still not working') +
          '<span>' + esc(String(reply.at || '').slice(0, 10)) + '</span></p>' +
          (reply.note ? '<p class="cp-ticket-reply-note">' + esc(reply.note) + '</p>' : '') +
          '</div>'
        : '') +
      ticketWorkFieldHtml('cp-tk-found', 'What we found', 'the cause', t.found) +
      ticketWorkFieldHtml('cp-tk-fixed', 'What we fixed', '', t.fixed) +
      ticketWorkFieldHtml('cp-tk-check', 'How to check it', 'where they should look', t.howToCheck, { rows: 2 }) +
      ticketWorkFieldHtml('cp-tk-debug', 'Debug notes', 'only you see these', (st.notes && st.notes.debugNotes) || '', {
        private: true,
        rows: 4,
        max: 4000,
        disabled: notesBlocked,
        placeholder: 'Stack trace, commands you ran, commit and deploy links, what you tried.',
        note: notesBlocked ? 'Debug notes and screenshots need the rules deployed: firebase deploy --only database,storage' : ''
      }) +
      '<div class="cp-ticket-work-field">' +
      '<span class="cp-ticket-work-label">Screenshots</span>' +
      '<div data-tk-files>' + ticketFilesHtml() + '</div>' +
      (notesBlocked
        ? ''
        : '<label class="btn btn-secondary btn-sm cp-ticket-file-add">+ Add screenshots' +
          '<input type="file" id="cp-tk-files" accept="image/*" multiple hidden></label>') +
      '</div>' +
      '<div class="cp-ticket-work-field">' +
      '<span class="cp-ticket-work-label">Status</span>' +
      '<div class="cp-ticket-chips" role="group" aria-label="Status">' +
      T.STATUSES.map(function (s) {
        var on = s === st.status;
        return '<button type="button" class="cp-ticket-chip' + (on ? ' is-on' : '') + '" data-tk-status="' + s + '" aria-pressed="' +
          (on ? 'true' : 'false') + '">' + esc(T.statusLabel(s)) + '</button>';
      }).join('') +
      '</div>' +
      '</div>' +
      '<div class="cp-ticket-work-field">' +
      '<div class="cp-ticket-time-head"><span>Time spent: <b data-tk-hours></b></span>' +
      '<button type="button" class="cp-ticket-time-toggle" data-tk-time-toggle aria-expanded="false">Link planner time</button></div>' +
      '<div class="cp-ticket-time-list" data-tk-time-list hidden>' + ticketTimeListHtml() + '</div>' +
      '</div>' +
      '<label class="cp-ticket-share">' +
      '<span><span class="cp-ticket-share-title">Print the write-up on their copy</span>' +
      '<span class="cp-ticket-work-hint">Off: they still see the ticket and their own words, not what you found, fixed or how to check.</span></span>' +
      '<input type="checkbox" id="cp-tk-share"' + (t.shareWriteup ? ' checked' : '') + '>' +
      '<span class="cp-ticket-switch" aria-hidden="true"></span>' +
      '</label>' +
      '<div class="cp-ticket-work-actions">' +
      '<button type="button" class="btn btn-primary btn-sm" data-tk-save>Save</button>' +
      '<button type="button" class="btn btn-secondary btn-sm" data-ticket-viewer-close>Close</button>' +
      '<p class="cp-ticket-work-feedback" data-tk-feedback role="status"></p>' +
      '</div>' +
      '</div>' +
      '</div>'
    );
  }

  async function openTicketDetail(maintId, ticketRef) {
    var T = window.CwrTickets;
    if (!T || !maintId || !ticketRef || !rtdbReady()) return;
    var list = await readTickets(maintId);
    var i = T.findTicketIndex(list, ticketRef);
    if (i < 0) {
      window.CwrUI.toast('That ticket was deleted.', { tone: 'error' });
      return;
    }
    var notes = {};
    var notesError = '';
    try {
      notes = (await window.rtdbGet(window.rtdbRef(window.rtdb, ticketNotesPath(maintId, ticketRef)))).val() || {};
    } catch (err) {
      notesError = isPermissionError(err) ? 'rules' : 'other';
      console.warn('Ticket notes not loaded', err);
    }
    var linked = {};
    agencyTimeEntries.forEach(function (e) {
      if (e.kind === 'maint' && e.maintenanceId === maintId && e.ticketRef === ticketRef) linked[e.id] = true;
    });
    var ticket = T.normalizeTicket(list[i]);
    ticketDetail = {
      maintId: maintId,
      ref: ticketRef,
      ticket: ticket,
      notes: notes,
      notesError: notesError,
      status: ticket.status,
      linked: linked,
      showTime: false,
      dirty: false,
      page: 0,
      pages: null
    };

    var root = ticketViewerRoot();
    root.innerHTML = ticketDetailHtml();
    refreshTicketStub();
    root.classList.add('is-open');
    root.setAttribute('aria-hidden', 'false');
    document.body.classList.add('cp-ticket-viewer-open');
    // The overlay element is reused, and a display:none element keeps its old
    // offset: without this a ticket opens wherever the last one was scrolled to.
    root.scrollTop = 0;
    // Paging needs the viewer laid out; it was hidden when the stub was drawn.
    layoutTicketPages();
    // An empty write-up is opened to be written, so the cursor goes there. A
    // filled one is opened to be read: focusing a field would scroll a phone
    // past the ticket (and raise the keyboard), so focus stays on the dialog.
    var writing = !T.writeupSections(ticket).length;
    var first = writing ? document.getElementById('cp-tk-found') : root.querySelector('[data-ticket-viewer-close]');
    if (first) first.focus({ preventScroll: !writing });
  }

  async function closeTicketDetail(force) {
    var root = document.getElementById('cp-ticket-viewer');
    if (!root || !root.classList.contains('is-open')) return;
    if (!force && ticketDetail && ticketDetail.dirty) {
      var discard = await window.CwrUI.confirm({
        title: 'Discard your changes?',
        message: 'This ticket has edits you haven\'t saved.',
        confirmLabel: 'Discard',
        tone: 'danger'
      });
      if (!discard) return;
    }
    ticketDetail = null;
    root.classList.remove('is-open');
    root.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('cp-ticket-viewer-open');
  }

  async function saveTicketDetail() {
    var st = ticketDetail;
    var root = document.getElementById('cp-ticket-viewer');
    if (!st || !root) return;
    var btn = root.querySelector('[data-tk-save]');
    var feedback = root.querySelector('[data-tk-feedback]');
    var d = ticketDetailDraft();
    var problems = [];
    if (btn) btn.disabled = true;
    if (feedback) feedback.textContent = 'Saving…';
    try {
      var patch = {
        found: d.found.trim(),
        fixed: d.fixed.trim(),
        howToCheck: d.howToCheck.trim(),
        shareWriteup: d.shareWriteup,
        status: d.status,
        resolvedAt: d.status === 'resolved' ? st.ticket.resolvedAt || new Date().toISOString() : null
      };
      st.ticket = window.CwrTickets.normalizeTicket(await writeTicketSlot(st.maintId, st.ref, patch));

      if (!st.notesError) {
        var debug = ticketDetailField('cp-tk-debug').slice(0, 4000);
        if (debug !== String(st.notes.debugNotes || '')) {
          try {
            await window.rtdbUpdate(window.rtdbRef(window.rtdb, ticketNotesPath(st.maintId, st.ref)), {
              debugNotes: debug,
              updatedAt: ts()
            });
            st.notes.debugNotes = debug;
          } catch (err) {
            console.error(err);
            problems.push(isPermissionError(err) ? 'rules' : 'notes');
          }
        }
      }

      // Link or unlink planner days. Checking a day linked to another ticket moves it here.
      var writes = [];
      agencyTimeEntries.forEach(function (e) {
        if (e.kind !== 'maint' || e.maintenanceId !== st.maintId) return;
        var want = !!st.linked[e.id];
        if (want === (e.ticketRef === st.ref)) return;
        writes.push(window.rtdbUpdate(window.rtdbRef(window.rtdb, PATHS.timeEntries + '/' + e.id), {
          ticketRef: want ? st.ref : null,
          updatedAt: ts()
        }));
      });
      try {
        await Promise.all(writes);
      } catch (err) {
        console.error(err);
        problems.push('time');
      }

      st.dirty = false;
      if (feedback) feedback.textContent = '';
      renderClientProjectsWorkspace();
      if (problems.indexOf('rules') >= 0) {
        window.CwrUI.toast('Ticket saved. Debug notes need the database rules deployed (firebase deploy --only database).', { tone: 'error' });
      } else if (problems.length) {
        window.CwrUI.toast('Ticket saved, but ' + (problems.indexOf('time') >= 0 ? 'the planner links' : 'the debug notes') + ' didn\'t. Try Save again.', { tone: 'error' });
      } else {
        window.CwrUI.toast('Ticket ' + st.ref + ' saved.', { tone: 'success' });
      }
    } catch (err) {
      console.error(err);
      if (feedback) feedback.textContent = (err && err.message) || 'Could not save this ticket.';
    } finally {
      if (btn) btn.disabled = false;
    }
  }

  async function refreshTicketFiles() {
    var st = ticketDetail;
    if (!st) return;
    st.notes = (await window.rtdbGet(window.rtdbRef(window.rtdb, ticketNotesPath(st.maintId, st.ref)))).val() || {};
    var box = document.querySelector('#cp-ticket-viewer [data-tk-files]');
    if (box) box.innerHTML = ticketFilesHtml();
  }

  async function addTicketFiles(files) {
    var st = ticketDetail;
    if (!st) return;
    var feedback = document.querySelector('#cp-ticket-viewer [data-tk-feedback]');
    if (feedback) feedback.textContent = 'Uploading ' + files.length + (files.length === 1 ? ' screenshot…' : ' screenshots…');
    var failed = await uploadTicketFiles(st.maintId, st.ref, files);
    if (feedback) feedback.textContent = '';
    if (failed) window.CwrUI.toast(failed + ' screenshot' + (failed === 1 ? '' : 's') + ' didn\'t upload: ' + TICKET_RULES_HINT + '.', { tone: 'error' });
    await refreshTicketFiles().catch(console.error);
  }

  async function removeTicketFile(key) {
    var st = ticketDetail;
    var f = st && st.notes && st.notes.files && st.notes.files[key];
    if (!f) return;
    if (!(await window.CwrUI.confirm({ title: 'Remove this screenshot?', confirmLabel: 'Remove', tone: 'danger' }))) return;
    await window.deleteObject(window.storageRef(window.firebaseStorage, f.path)).catch(function (err) {
      console.warn('Screenshot file not removed', err);
    });
    await window.rtdbRemove(window.rtdbRef(window.rtdb, ticketNotesPath(st.maintId, st.ref) + '/files/' + key));
    await refreshTicketFiles();
  }

  /* ---- new ticket: one question per screen, then the printer ---- */

  var TICKET_WIZARD_STEPS = 6;
  var ticketWizard = null;

  function localDateTimeValue(d) {
    var p = function (n) { return String(n).padStart(2, '0'); };
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + 'T' + p(d.getHours()) + ':' + p(d.getMinutes());
  }

  function ticketWizardDirty() {
    var w = ticketWizard;
    return !!(w && w.step < TICKET_WIZARD_STEPS && (w.details.trim() || w.title.trim() || w.files.length));
  }

  function ticketWizardChips(field, items, current) {
    return (
      '<div class="cp-ticket-chips" role="radiogroup">' +
      items
        .map(function (it) {
          var on = it.key === current;
          return '<button type="button" class="cp-ticket-chip' + (on ? ' is-on' : '') + '" role="radio" aria-checked="' + (on ? 'true' : 'false') +
            '" data-tw-pick="' + field + '" data-value="' + esc(it.key) + '">' + esc(it.label) + '</button>';
        })
        .join('') +
      '</div>'
    );
  }

  function ticketWizardStepHtml() {
    var T = window.CwrTickets;
    var w = ticketWizard;
    var m = ticketMaint(w.maintId) || {};
    var q = function (text) { return '<p class="cp-tw-q" id="cp-tw-q">' + esc(text) + '</p>'; };
    var hint = function (text) { return '<p class="cp-tw-hint">' + esc(text) + '</p>'; };

    if (w.step === 0) {
      return q('How did it come in?') + ticketWizardChips('source', T.SOURCES, w.source);
    }
    if (w.step === 1) {
      return q('When did they send it?') +
        '<input type="datetime-local" id="cp-tw-when" class="cp-ticket-work-input" value="' + esc(w.when) + '" aria-labelledby="cp-tw-q">' +
        hint('Defaults to now. Change it when you log something late.');
    }
    if (w.step === 2) {
      return q('What did they say?') +
        '<textarea id="cp-tw-details" class="cp-ticket-work-input" rows="5" maxlength="' + T.LIMITS.details + '" aria-labelledby="cp-tw-q" ' +
        'placeholder="Paste their text or email here, word for word">' + esc(w.details) + '</textarea>' +
        (w.files.length
          ? '<ul class="cp-tw-files">' +
            w.files.map(function (f, i) {
              return '<li><span>' + esc(f.name) + '</span><button type="button" data-tw-file-remove="' + i + '" aria-label="Remove ' +
                esc(f.name) + '">&times;</button></li>';
            }).join('') +
            '</ul>'
          : '') +
        '<label class="btn btn-secondary btn-sm cp-ticket-file-add">+ Add their screenshots' +
        '<input type="file" id="cp-tw-files" accept="image/*" multiple hidden></label>';
    }
    if (w.step === 3) {
      return q('Give it a short title') +
        '<input type="text" id="cp-tw-title" class="cp-ticket-work-input" maxlength="' + T.LIMITS.title + '" aria-labelledby="cp-tw-q" ' +
        'placeholder="Booking confirmation not arriving" value="' + esc(w.title) + '">' +
        hint('Prints on the stub and shows in their portal list.');
    }
    if (w.step === 4) {
      return q('What kind, and where?') +
        ticketWizardChips('kind', T.KINDS, w.kind) +
        ticketWizardChips('area', T.AREAS.map(function (a) { return { key: a, label: a }; }), w.area);
    }
    return q('Is something down right now?') +
      ticketWizardChips('down', [
        { key: 'yes', label: 'Yes, it\'s broken for customers' },
        { key: 'no', label: 'No, regular issue' }
      ], w.down ? 'yes' : 'no') +
      hint('Their stub will say: ' + T.responseWords({ down: w.down }, m, 'No response time set') + '.');
  }

  function ticketPrinterHtml() {
    var w = ticketWizard;
    var t = window.CwrTickets.normalizeTicket(w.ticket);
    return (
      '<div class="cp-printer" data-tw-printer>' +
      '<div class="cp-printer-body" aria-hidden="true">' +
      '<div class="cp-printer-lights"><span class="cp-printer-led"></span>' +
      '<span class="cp-printer-vent"></span><span class="cp-printer-vent"></span><span class="cp-printer-vent"></span></div>' +
      '<div class="cp-printer-slot"></div>' +
      '</div>' +
      '<div class="cp-printer-paper" role="status" aria-live="polite">' +
      ticketStubHtml(t, ticketMaint(w.maintId), { print: true }) +
      '</div>' +
      '<div class="cp-printer-done">' +
      '<p class="cp-printer-done-note">Saved to their tickets.</p>' +
      '<div class="cp-tw-actions">' +
      '<button type="button" class="btn btn-primary btn-sm" data-tw-open>Open ticket</button>' +
      '<button type="button" class="btn btn-secondary btn-sm" data-tw-close>Done</button>' +
      '</div></div>' +
      '</div>'
    );
  }

  function renderTicketWizard() {
    var w = ticketWizard;
    var root = document.getElementById('cp-ticket-wizard');
    if (!w || !root) return;
    var m = ticketMaint(w.maintId) || {};
    var printed = w.step >= TICKET_WIZARD_STEPS;
    var dots = '';
    for (var i = 0; i < TICKET_WIZARD_STEPS; i++) dots += '<i' + (i <= w.step ? ' class="is-on"' : '') + '></i>';
    var last = w.step === TICKET_WIZARD_STEPS - 1;
    var canNext = !w.busy && (w.step !== 3 || !!w.title.trim());

    root.innerHTML =
      '<div class="cp-tw-backdrop" data-tw-close></div>' +
      '<div class="cp-tw-sheet" role="dialog" aria-modal="true" aria-labelledby="' + (printed ? 'cp-tw-title-done' : 'cp-tw-q') + '">' +
      '<div class="cp-tw-head">' +
      (printed ? '<span id="cp-tw-title-done">Ticket printed</span>' : '<span>New ticket</span>') +
      '<span class="cp-tw-pill">' + esc(m.clientName || 'Client') + '</span>' +
      (printed ? '' : '<span class="cp-tw-dots" aria-label="Step ' + (w.step + 1) + ' of ' + TICKET_WIZARD_STEPS + '">' + dots + '</span>') +
      '<button type="button" class="cp-tw-x" data-tw-close aria-label="Close">&times;</button>' +
      '</div>' +
      (printed
        ? ticketPrinterHtml()
        : '<div class="cp-tw-body">' + ticketWizardStepHtml() + '</div>' +
          '<div class="cp-tw-actions">' +
          (w.step > 0 ? '<button type="button" class="cp-tw-back" data-tw-back>← Back</button>' : '') +
          '<button type="button" class="btn btn-primary btn-sm" data-tw-next' + (canNext ? '' : ' disabled') + '>' +
          (w.busy ? 'Printing…' : last ? 'Print ticket' : 'Next') + '</button>' +
          (w.step !== 2 && !last ? '<span class="cp-tw-enter" aria-hidden="true">Enter ↵</span>' : '') +
          '<p class="cp-tw-feedback" data-tw-feedback role="status">' + esc(w.error || '') + '</p>' +
          '</div>') +
      '</div>';

    // Choice steps focus Next, so Enter moves on with the highlighted choice.
    var focusEl = root.querySelector('#cp-tw-when, #cp-tw-details, #cp-tw-title') ||
      root.querySelector('[data-tw-open], [data-tw-next]');
    if (focusEl) focusEl.focus();
  }

  /** Same phases and timings as the portal's printTicketReceipt (client-portal.js). */
  function runTicketPrinter(printer) {
    if (!printer) return;
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      printer.classList.add('is-armed', 'is-fed', 'is-torn', 'is-done');
      return;
    }
    [[0, 'is-armed'], [420, 'is-warming'], [1200, 'is-fed'], [3050, 'is-torn'], [3350, 'is-done']].forEach(function (p) {
      window.setTimeout(function () { printer.classList.add(p[1]); }, p[0]);
    });
  }

  async function printTicketFromWizard() {
    var w = ticketWizard;
    if (!w || w.busy) return;
    w.busy = true;
    w.error = '';
    renderTicketWizard();
    try {
      var when = new Date(w.when);
      w.ticket = await createTicket(w.maintId, {
        title: w.title,
        area: w.area,
        details: w.details,
        source: w.source,
        kind: w.kind,
        down: w.down,
        createdAt: isNaN(when.getTime()) ? '' : when.toISOString()
      });
    } catch (err) {
      console.error(err);
      w.busy = false;
      w.error = (err && err.message) || 'Could not save this ticket.';
      renderTicketWizard();
      return;
    }
    var files = w.files;
    w.busy = false;
    w.step = TICKET_WIZARD_STEPS;
    renderTicketWizard();
    runTicketPrinter(document.querySelector('#cp-ticket-wizard [data-tw-printer]'));
    renderClientProjectsWorkspace();
    if (files.length) {
      var failed = await uploadTicketFiles(w.maintId, w.ticket.ref, files);
      if (failed) {
        window.CwrUI.toast('Ticket saved, but ' + failed + ' screenshot' + (failed === 1 ? '' : 's') + ' didn\'t upload: ' + TICKET_RULES_HINT + ', then add them from the ticket.', { tone: 'error' });
      }
    }
  }

  function ticketWizardNext() {
    var w = ticketWizard;
    if (!w || w.busy) return;
    if (w.step === 3 && !w.title.trim()) return;
    if (w.step === TICKET_WIZARD_STEPS - 1) {
      printTicketFromWizard().catch(console.error);
      return;
    }
    w.step++;
    renderTicketWizard();
  }

  function ticketWizardRoot() {
    var root = document.getElementById('cp-ticket-wizard');
    if (root) return root;
    root = document.createElement('div');
    root.id = 'cp-ticket-wizard';
    root.className = 'cp-ticket-wizard';
    root.setAttribute('data-layer', 'modal');
    root.setAttribute('aria-hidden', 'true');
    document.body.appendChild(root);

    root.addEventListener('click', function (e) {
      var w = ticketWizard;
      if (!w) return;
      if (e.target.closest('[data-tw-close]')) {
        closeTicketWizard(false).catch(console.error);
        return;
      }
      if (e.target.closest('[data-tw-open]')) {
        var maintId = w.maintId;
        var ref = w.ticket && w.ticket.ref;
        closeTicketWizard(true).catch(console.error);
        if (ref) openTicketDetail(maintId, ref).catch(console.error);
        return;
      }
      if (e.target.closest('[data-tw-back]')) {
        w.step = Math.max(0, w.step - 1);
        renderTicketWizard();
        return;
      }
      if (e.target.closest('[data-tw-next]')) {
        ticketWizardNext();
        return;
      }
      var pick = e.target.closest('[data-tw-pick]');
      if (pick) {
        var field = pick.getAttribute('data-tw-pick');
        var value = pick.getAttribute('data-value');
        if (field === 'down') w.down = value === 'yes';
        else w[field] = value;
        renderTicketWizard();
        return;
      }
      var rm = e.target.closest('[data-tw-file-remove]');
      if (rm) {
        w.files.splice(Number(rm.getAttribute('data-tw-file-remove')), 1);
        renderTicketWizard();
      }
    });

    root.addEventListener('input', function (e) {
      var w = ticketWizard;
      if (!w) return;
      if (e.target.id === 'cp-tw-when') w.when = e.target.value;
      if (e.target.id === 'cp-tw-details') w.details = e.target.value;
      if (e.target.id === 'cp-tw-title') {
        w.title = e.target.value;
        // Toggle in place: re-rendering would drop the caret mid-word.
        var next = root.querySelector('[data-tw-next]');
        if (next) next.disabled = !w.title.trim();
      }
    });

    root.addEventListener('change', function (e) {
      if (!ticketWizard || e.target.id !== 'cp-tw-files') return;
      ticketWizard.files = ticketWizard.files.concat(ticketImageFiles(e.target.files));
      renderTicketWizard();
    });

    // Enter moves forward, except in the message box, where it starts a new line.
    root.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter' || !ticketWizard || ticketWizard.step >= TICKET_WIZARD_STEPS) return;
      if (e.target.tagName === 'TEXTAREA' || e.target.tagName === 'BUTTON' || e.target.closest('label')) return;
      e.preventDefault();
      ticketWizardNext();
    });
    return root;
  }

  function openTicketWizard(maintId) {
    if (!maintId || !window.CwrTickets || !ticketMaint(maintId)) return;
    ticketWizard = {
      maintId: maintId,
      step: 0,
      source: 'text',
      when: localDateTimeValue(new Date()),
      details: '',
      files: [],
      title: '',
      kind: 'bug',
      area: '',
      down: false,
      busy: false,
      error: '',
      ticket: null
    };
    var root = ticketWizardRoot();
    root.classList.add('is-open');
    root.setAttribute('aria-hidden', 'false');
    document.body.classList.add('cp-ticket-viewer-open');
    renderTicketWizard();
  }

  async function closeTicketWizard(force) {
    var root = document.getElementById('cp-ticket-wizard');
    if (!root || !root.classList.contains('is-open') || (ticketWizard && ticketWizard.busy)) return;
    if (!force && ticketWizardDirty()) {
      var discard = await window.CwrUI.confirm({
        title: 'Discard this ticket?',
        message: 'Nothing has been saved yet.',
        confirmLabel: 'Discard',
        tone: 'danger'
      });
      if (!discard) return;
    }
    ticketWizard = null;
    root.classList.remove('is-open');
    root.setAttribute('aria-hidden', 'true');
    root.innerHTML = '';
    document.body.classList.remove('cp-ticket-viewer-open');
  }

  function normalizeTimeEntry(id, row) {
    row = row || {};
    var rawKind = String(row.kind || 'build').toLowerCase();
    var kind = rawKind === 'maint' ? 'maint' : rawKind === 'custom' ? 'custom' : 'build';
    return {
      id: id,
      date: String(row.date || '').slice(0, 10),
      projectId: String(row.projectId || ''),
      maintenanceId: String(row.maintenanceId || ''),
      customKey: String(row.customKey || '').slice(0, 40),
      clientName: String(row.clientName || '').slice(0, 120),
      kind: kind,
      plannedHours: Math.max(0, Number(row.plannedHours) || 0),
      loggedHours: Math.max(0, Number(row.loggedHours) || 0),
      notes: String(row.notes || '').slice(0, 500),
      // Maint days only: the ticket this day's hours went to (CWR-PRC-004).
      ticketRef: String(row.ticketRef || '').slice(0, 40),
      updatedAt: row.updatedAt || null,
      createdAt: row.createdAt || null
    };
  }

  function applyTimeEntriesFromVal(val) {
    agencyTimeEntries = [];
    if (val && typeof val === 'object') {
      Object.keys(val).forEach(function (id) {
        agencyTimeEntries.push(normalizeTimeEntry(id, val[id]));
      });
    }
    agencyTimeEntries.sort(function (a, b) {
      if (a.date !== b.date) return a.date < b.date ? 1 : -1;
      return String(a.clientName).localeCompare(String(b.clientName), undefined, { sensitivity: 'base' });
    });
    renderTimeCapacityPanel();
  }

  function todayTcDayKey() {
    var d = new Date();
    return (
      d.getFullYear() +
      '-' +
      String(d.getMonth() + 1).padStart(2, '0') +
      '-' +
      String(d.getDate()).padStart(2, '0')
    );
  }

  function ensureTcCalState() {
    if (!tcCalMonth || isNaN(tcCalMonth.getTime())) {
      var now = new Date();
      tcCalMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    }
    if (!tcSelectedDay) tcSelectedDay = todayTcDayKey();
  }

  function tcWeekBoundsForDate(dateObj) {
    var start = new Date(dateObj.getFullYear(), dateObj.getMonth(), dateObj.getDate());
    start.setDate(start.getDate() - start.getDay());
    var end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 6);
    function key(d) {
      return (
        d.getFullYear() +
        '-' +
        String(d.getMonth() + 1).padStart(2, '0') +
        '-' +
        String(d.getDate()).padStart(2, '0')
      );
    }
    return { startKey: key(start), endKey: key(end) };
  }

  function computeMaintCapacityRow(m) {
    var included = Math.max(0, Number(m.hoursIncluded) || 0);
    var used = Math.max(0, Number(m.hoursUsed) || 0);
    var remaining = Math.max(0, included - used);
    var overBy = Math.max(0, used - included);
    var weeks = weeksUntilDate(m.renewalDate);
    var weekly = remaining / weeks;
    var status = overBy > 0 ? 'over' : remaining <= 1 && included > 0 ? 'low' : 'ok';
    return {
      kind: 'maint',
      id: m.id,
      projectId: m.projectId || '',
      clientName: m.clientName || 'Client',
      planTier: m.planTier || 'standard',
      included: included,
      used: used,
      remaining: remaining,
      overBy: overBy,
      weekly: weekly,
      weeks: weeks,
      renewalDate: m.renewalDate || '',
      status: status
    };
  }

  function computeBuildCapacityRow(p) {
    var estimate = Math.max(0, Number(p.buildHoursEstimate) || 0);
    var spent = Math.max(0, Number(p.buildHoursSpent) || 0);
    var remaining = Math.max(0, estimate - spent);
    var overBy = Math.max(0, spent - estimate);
    var stage = deliveryStageOf(p);
    var weekly = remaining / BUILD_WEEKLY_HORIZON;
    var status =
      !estimate ? 'unset' : overBy > 0 ? 'over' : remaining <= 1 && estimate > 0 ? 'low' : 'ok';
    return {
      kind: 'build',
      id: p.id,
      projectId: p.id,
      clientName: p.clientName || p.title || 'Untitled',
      stage: stage,
      estimate: estimate,
      spent: spent,
      remaining: remaining,
      overBy: overBy,
      weekly: weekly,
      status: status
    };
  }

  function shouldShowBuildCapacity(p) {
    return deliveryStageOf(p) === 'client';
  }

  function getActiveMaintForCapacity() {
    return agencyMaintenance.filter(function (m) {
      return m.effectivePlanStatus === 'active' || m.effectivePlanStatus === 'pending';
    });
  }

  function getTimeCapacitySnapshot() {
    var maintRows = getActiveMaintForCapacity()
      .map(computeMaintCapacityRow)
      .sort(function (a, b) {
        if (a.status === 'over' && b.status !== 'over') return -1;
        if (b.status === 'over' && a.status !== 'over') return 1;
        if (a.status === 'low' && b.status !== 'low') return -1;
        if (b.status === 'low' && a.status !== 'low') return 1;
        return String(a.clientName).localeCompare(String(b.clientName), undefined, { sensitivity: 'base' });
      });

    var buildRows = agencyProjects
      .filter(shouldShowBuildCapacity)
      .map(computeBuildCapacityRow)
      .sort(function (a, b) {
        if (a.status === 'over' && b.status !== 'over') return -1;
        if (b.status === 'over' && a.status !== 'over') return 1;
        if (a.status === 'unset' && b.status !== 'unset') return 1;
        if (b.status === 'unset' && a.status !== 'unset') return -1;
        return String(a.clientName).localeCompare(String(b.clientName), undefined, { sensitivity: 'base' });
      });

    var suggestedWeek = 0;
    var maintRemaining = 0;
    var buildRemaining = 0;
    maintRows.forEach(function (r) {
      suggestedWeek += r.weekly;
      maintRemaining += r.remaining;
    });
    buildRows.forEach(function (r) {
      suggestedWeek += r.weekly;
      buildRemaining += r.remaining;
    });

    var week = tcWeekBoundsForDate(new Date());
    var weekPlanned = 0;
    var weekLogged = 0;
    agencyTimeEntries.forEach(function (e) {
      if (!e.date || e.date < week.startKey || e.date > week.endKey) return;
      weekPlanned += e.plannedHours;
      weekLogged += e.loggedHours;
    });

    return {
      maintRows: maintRows,
      buildRows: buildRows,
      suggestedWeek: suggestedWeek,
      maintRemaining: maintRemaining,
      buildRemaining: buildRemaining,
      weekPlanned: weekPlanned,
      weekLogged: weekLogged
    };
  }

  function getTcEntriesForDay(dayKey) {
    return agencyTimeEntries.filter(function (e) {
      return e.date === dayKey;
    });
  }

  function sumLoggedForProject(projectId, excludeId) {
    var total = 0;
    agencyTimeEntries.forEach(function (e) {
      if (excludeId && e.id === excludeId) return;
      if (e.kind === 'build' && e.projectId === projectId) total += e.loggedHours;
    });
    return roundHours(total);
  }

  function sumLoggedForMaint(maintenanceId, excludeId) {
    var total = 0;
    agencyTimeEntries.forEach(function (e) {
      if (excludeId && e.id === excludeId) return;
      if (e.kind === 'maint' && e.maintenanceId === maintenanceId) total += e.loggedHours;
    });
    return roundHours(total);
  }

  async function syncLoggedTotalsFromEntries(opts) {
    if (!rtdbReady() || tcSyncingTotals) return;
    opts = opts || {};
    tcSyncingTotals = true;
    try {
      if (opts.projectId) {
        var hub = getHubById(opts.projectId);
        if (hub) {
          var spent = sumLoggedForProject(opts.projectId);
          if (roundHours(hub.buildHoursSpent) !== spent) {
            await saveProjectHubRecord(
              opts.projectId,
              buildHubWritePayload(hub, { buildHoursSpent: spent }),
              false
            );
          }
        }
      }
      if (opts.maintenanceId) {
        var existing = agencyMaintenance.find(function (x) {
          return x.id === opts.maintenanceId;
        });
        if (existing) {
          var used = sumLoggedForMaint(opts.maintenanceId);
          if (roundHours(existing.hoursUsed) !== used) {
            var snap = await window.rtdbGet(
              window.rtdbRef(window.rtdb, PATHS.maintenance + '/' + opts.maintenanceId)
            );
            var row = snap.val() || {};
            await window.rtdbSet(
              window.rtdbRef(window.rtdb, PATHS.maintenance + '/' + opts.maintenanceId),
              Object.assign({}, row, { hoursUsed: used, updatedAt: ts() })
            );
          }
        }
      }
    } finally {
      tcSyncingTotals = false;
    }
  }

  /**
   * Non-client time buckets, pinned to the top of every client dropdown.
   *
   * These carry no projectId or maintenanceId, so they roll up to no client —
   * syncLoggedTotalsFromEntries() is a no-op for them. They still count toward
   * the day's logged hours, because they are real hours worked.
   */
  var TC_CUSTOM_TARGETS = [
    { key: 'cwr', label: 'CodeWithRuben · Internal' },
    { key: 'multi', label: 'Multiple clients / projects' },
    { key: 'admin', label: 'Admin' },
    { key: 'sales', label: 'Sales' },
    { key: 'learning', label: 'Learning' }
  ];

  function getTcCustomTarget(key) {
    return (
      TC_CUSTOM_TARGETS.find(function (t) {
        return t.key === key;
      }) || null
    );
  }

  function getTcAddTargetOptions() {
    var list = [];
    agencyProjects.filter(shouldShowBuildCapacity).forEach(function (p) {
      list.push({
        value: 'build:' + p.id,
        label: (p.clientName || p.title || 'Untitled') + ' · Build'
      });
    });
    getActiveMaintForCapacity().forEach(function (m) {
      list.push({
        value: 'maint:' + m.id,
        label: (m.clientName || 'Client') + ' · Maintenance'
      });
    });
    // Buckets first — non-client time is the common case for a quick log.
    return TC_CUSTOM_TARGETS.map(function (t) {
      return { value: 'custom:' + t.key, label: t.label };
    }).concat(list);
  }

  function syncTcAddTargetSelect(keepValue) {
    var hidden = document.getElementById('tc-add-target');
    if (!hidden) return;
    if (typeof window.setBusinessDocSelectOptions === 'function') {
      window.setBusinessDocSelectOptions(hidden, getTcAddTargetOptions(), {
        placeholder: 'Choose client…',
        keepValue: keepValue !== false
      });
      return;
    }
    if (typeof window.initBusinessDocCustomSelects === 'function') {
      window.initBusinessDocCustomSelects();
    }
  }

  function syncTcTimerTargetSelect(keepValue) {
    var hidden = document.getElementById('tc-timer-target');
    if (!hidden) return;
    var preferred = keepValue === false ? '' : String(hidden.value || '');
    if (typeof window.setBusinessDocSelectOptions === 'function') {
      window.setBusinessDocSelectOptions(hidden, getTcAddTargetOptions(), {
        placeholder: 'No client — just focus',
        keepValue: keepValue !== false,
        value: keepValue === false ? '' : undefined
      });
      if (keepValue !== false && preferred && typeof window.setBusinessDocSelectValue === 'function') {
        window.setBusinessDocSelectValue('tc-timer-target', preferred, true);
      }
      return;
    }
    if (typeof window.initBusinessDocCustomSelects === 'function') {
      window.initBusinessDocCustomSelects();
    }
  }

  function syncTcChipTargetSelect(keepValue) {
    var hidden = document.getElementById('tc-chip-target');
    if (!hidden) return;
    var preferred = keepValue === false ? '' : String(hidden.value || tcTimerState.target || '');
    if (typeof window.setBusinessDocSelectOptions === 'function') {
      window.setBusinessDocSelectOptions(hidden, getTcAddTargetOptions(), {
        placeholder: 'No client — just focus',
        keepValue: keepValue !== false,
        value: keepValue === false ? '' : undefined
      });
      if (keepValue !== false && preferred && typeof window.setBusinessDocSelectValue === 'function') {
        window.setBusinessDocSelectValue('tc-chip-target', preferred, true);
      }
      return;
    }
    if (typeof window.initBusinessDocCustomSelects === 'function') {
      window.initBusinessDocCustomSelects();
    }
  }

  function formatTcDurationHm(ms) {
    var total = Math.floor(Math.max(0, Number(ms) || 0) / 1000);
    var h = Math.floor(total / 3600);
    var m = Math.floor((total % 3600) / 60);
    return h + 'h ' + m + 'm';
  }

  function formatTcDurationHms(ms) {
    var total = Math.floor(Math.max(0, Number(ms) || 0) / 1000);
    var h = Math.floor(total / 3600);
    var m = Math.floor((total % 3600) / 60);
    var s = Math.floor(total % 60);
    return h + 'h ' + m + 'm ' + s + 's';
  }

  function formatTcTimer(ms) {
    var total = Math.floor(Math.max(0, Number(ms) || 0) / 1000);
    var h = Math.floor(total / 3600);
    var m = Math.floor((total % 3600) / 60);
    var s = Math.floor(total % 60);
    return (
      String(h).padStart(2, '0') +
      ':' +
      String(m).padStart(2, '0') +
      ':' +
      String(s).padStart(2, '0')
    );
  }

  function getCurrentSegmentElapsedMs() {
    var elapsed = Math.max(0, Number(tcTimerState.segmentAccumulatedMs) || 0);
    if (tcTimerState.status === 'running' && tcTimerState.segmentStartedAt) {
      elapsed += Math.max(0, Date.now() - tcTimerState.segmentStartedAt);
    }
    return elapsed;
  }

  function getTcTimerElapsedMs() {
    var total = 0;
    (tcTimerState.segments || []).forEach(function (seg) {
      total += Math.max(0, Number(seg.ms) || 0);
    });
    if (tcTimerState.status === 'running' || tcTimerState.status === 'paused') {
      total += getCurrentSegmentElapsedMs();
    }
    return total;
  }

  function msToLoggedHours(ms) {
    if (ms < 60000) return 0;
    return Math.max(0.1, roundHours(ms / 3600000));
  }

  function cloneTcSegments(list) {
    return (list || []).map(function (seg) {
      return {
        target: String(seg.target || ''),
        clientName: String(seg.clientName || ''),
        ms: Math.max(0, Number(seg.ms) || 0)
      };
    });
  }

  function persistTcTimerState() {
    try {
      sessionStorage.setItem(
        TC_TIMER_STORAGE_KEY,
        JSON.stringify({
          status: tcTimerState.status,
          target: tcTimerState.target,
          clientName: tcTimerState.clientName,
          segmentAccumulatedMs: tcTimerState.segmentAccumulatedMs,
          segmentStartedAt: tcTimerState.segmentStartedAt,
          segments: cloneTcSegments(tcTimerState.segments)
        })
      );
    } catch (err) {
      /* ignore */
    }
  }

  function clearPersistedTcTimer() {
    try {
      sessionStorage.removeItem(TC_TIMER_STORAGE_KEY);
    } catch (err) {
      /* ignore */
    }
  }

  function loadPersistedTcTimer() {
    try {
      var raw = sessionStorage.getItem(TC_TIMER_STORAGE_KEY);
      if (!raw) return;
      var parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return;
      var status = parsed.status === 'running' || parsed.status === 'paused' ? parsed.status : 'idle';
      if (status === 'idle') return;
      var segments = Array.isArray(parsed.segments) ? cloneTcSegments(parsed.segments) : [];
      // Migrate older single-clock sessions.
      if (!segments.length && parsed.accumulatedMs && !parsed.segmentAccumulatedMs) {
        /* keep elapsed in current segment via accumulatedMs below */
      }
      var segmentAccumulatedMs = Math.max(
        0,
        Number(parsed.segmentAccumulatedMs != null ? parsed.segmentAccumulatedMs : parsed.accumulatedMs) || 0
      );
      tcTimerState = {
        status: status,
        target: String(parsed.target || ''),
        clientName: String(parsed.clientName || ''),
        segmentAccumulatedMs: segmentAccumulatedMs,
        segmentStartedAt:
          status === 'running' && parsed.segmentStartedAt
            ? Number(parsed.segmentStartedAt)
            : null,
        segments: segments
      };
    } catch (err) {
      /* ignore */
    }
  }

  function ensureTcTimerBarMounted() {
    var bar = document.getElementById('tc-timer-bar');
    if (!bar || !document.body) return;
    if (bar.parentElement !== document.body) {
      document.body.appendChild(bar);
    }
    var peek = document.getElementById('tc-timer-peek');
    if (peek && peek.parentElement !== document.body) {
      document.body.appendChild(peek);
    }
    bindTcTimerCollapse();
  }

  // ——— Hide / show the floating timer (slides off to the right edge) ———
  var TC_BAR_COLLAPSED_KEY = 'tcTimerBarCollapsed';
  var tcBarCollapseBound = false;

  /** Saved choice on this device; phones start hidden until you choose. */
  function tcBarCollapsedPref() {
    try {
      var saved = localStorage.getItem(TC_BAR_COLLAPSED_KEY);
      if (saved === '1') return true;
      if (saved === '0') return false;
    } catch (e) { /* private mode */ }
    return window.matchMedia ? window.matchMedia('(max-width: 767px)').matches : false;
  }

  function setTcBarCollapsed(collapsed, persist) {
    document.body.classList.toggle('tc-timer-bar-collapsed', !!collapsed);
    var hideBtn = document.getElementById('tc-timer-hide');
    var peek = document.getElementById('tc-timer-peek');
    var bar = document.getElementById('tc-timer-bar');
    if (hideBtn) hideBtn.setAttribute('aria-expanded', collapsed ? 'false' : 'true');
    if (peek) peek.setAttribute('aria-expanded', collapsed ? 'false' : 'true');
    // Off-screen controls must not be reachable by Tab.
    if (bar) bar.inert = !!collapsed;
    if (persist) {
      try { localStorage.setItem(TC_BAR_COLLAPSED_KEY, collapsed ? '1' : '0'); } catch (e) { /* private mode */ }
    }
  }

  function bindTcTimerCollapse() {
    if (tcBarCollapseBound) return;
    var hideBtn = document.getElementById('tc-timer-hide');
    var peek = document.getElementById('tc-timer-peek');
    if (!hideBtn || !peek) return;
    tcBarCollapseBound = true;
    setTcBarCollapsed(tcBarCollapsedPref(), false);
    hideBtn.addEventListener('click', function () {
      setTcBarCollapsed(true, true);
      peek.focus();
    });
    peek.addEventListener('click', function () {
      setTcBarCollapsed(false, true);
      if (hideBtn) hideBtn.focus();
    });
  }

  function ensureTcTimerChipMounted() {
    var chip = document.getElementById('tc-timer-chip');
    if (!chip || !document.body) return;
    // Keep on body so desktop fixed viewport top-right stays outside the admin card.
    if (chip.parentElement !== document.body) {
      document.body.appendChild(chip);
    }
  }

  function openTcTimerPanel() {
    ensureTcTimerChipMounted();
    syncTcChipTargetSelect(true);
    setTcChipExpanded(true);
    updateTcTimerUi();
  }

  function closeTcTimerPanel() {
    setTcChipExpanded(false);
  }

  function setTcTimerFeedback(msg, isError) {
    var el = document.getElementById('tc-timer-feedback');
    if (!el) return;
    el.textContent = msg || '';
    el.classList.toggle('is-error', !!isError && !!msg);
  }

  function isTcTimerActive() {
    return tcTimerState.status === 'running' || tcTimerState.status === 'paused';
  }

  function isTcTimerReviewOpen() {
    return Array.isArray(tcTimerReviewSegments);
  }

  function setTcChipExpanded(open) {
    ensureTcTimerChipMounted();
    var wasOpen = tcChipOpen;
    tcChipOpen = !!open;
    var chip = document.getElementById('tc-timer-chip');
    var btn = document.getElementById('tc-timer-chip-btn');
    var panel = document.getElementById('tc-timer-chip-panel');
    // Opening adds .is-open now; collapsing keeps it until the morph ends.
    if (chip && tcChipOpen) chip.classList.add('is-open');
    if (btn) btn.setAttribute('aria-expanded', tcChipOpen ? 'true' : 'false');
    if (!panel) {
      if (chip && !tcChipOpen) chip.classList.remove('is-open');
      return;
    }
    if (tcChipOpen && !wasOpen) {
      // A button elsewhere on the page can open the panel; that same click is
      // still bubbling to the outside-click handler, so ignore it this tick.
      tcChipJustOpened = true;
      setTimeout(function () { tcChipJustOpened = false; }, 0);
    }
    if (tcChipOpen === wasOpen && panel.hidden === !tcChipOpen) return;
    morphTcChipPanel(panel, btn, tcChipOpen);
  }

  var tcChipJustOpened = false;

  /**
   * The banner itself grows into the full timer card: the chip's own box
   * animates from its banner size to its expanded size, pinned to the
   * top-right corner (so it widens leftward and drops down together), then
   * the controls fade in. Collapsing plays it back into the banner.
   */
  var TC_CHIP_OPEN_MS = 425;
  var TC_CHIP_CLOSE_MS = 320;
  var TC_CHIP_EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';

  function morphTcChipPanel(panel, btn, opening) {
    var chip = document.getElementById('tc-timer-chip');
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var canAnimate = !!chip && typeof chip.animate === 'function' && !reduce;
    if (chip && chip.getAnimations) {
      chip.getAnimations({ subtree: true }).forEach(function (a) { a.cancel(); });
    }
    if (chip) chip.style.overflow = '';
    if (!canAnimate) {
      panel.hidden = !opening;
      if (chip && !opening) chip.classList.remove('is-open');
      return;
    }

    // Measure both sizes synchronously (no paint in between).
    panel.hidden = true;
    chip.classList.remove('is-open');
    var small = chip.getBoundingClientRect();
    panel.hidden = false;
    chip.classList.add('is-open');
    var big = chip.getBoundingClientRect();

    var from = opening ? small : big;
    var to = opening ? big : small;
    // Clip only while resizing — the card holds a dropdown that must overflow.
    chip.style.overflow = 'hidden';
    var sizeAnim = chip.animate(
      [
        { width: from.width + 'px', height: from.height + 'px' },
        { width: to.width + 'px', height: to.height + 'px' }
      ],
      {
        duration: opening ? TC_CHIP_OPEN_MS : TC_CHIP_CLOSE_MS,
        delay: opening ? 0 : 80,
        easing: opening ? TC_CHIP_EASE : 'cubic-bezier(0.4, 0, 0.6, 1)',
        fill: opening ? 'none' : 'both'
      }
    );

    var rows = Array.prototype.slice.call(panel.children).filter(function (el) {
      return !el.hidden && el.offsetParent !== null;
    });

    if (opening) {
      sizeAnim.onfinish = function () { chip.style.overflow = ''; };
      rows.forEach(function (el, i) {
        el.animate(
          [{ opacity: 0, transform: 'translateY(-6px)' }, { opacity: 1, transform: 'none' }],
          { duration: 260, delay: 150 + i * 40, easing: 'ease-out', fill: 'backwards' }
        );
      });
      return;
    }

    rows.forEach(function (el) {
      el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 120, easing: 'ease-in', fill: 'forwards' });
    });
    sizeAnim.onfinish = function () {
      // Reopened mid-collapse? Leave it open.
      chip.style.overflow = '';
      if (tcChipOpen) return;
      panel.hidden = true;
      chip.classList.remove('is-open');
      chip.getAnimations({ subtree: true }).forEach(function (a) { a.cancel(); });
    };
  }

  function renderTcChipSegmentsStrip() {
    var wrap = document.getElementById('tc-timer-chip-segments');
    if (!wrap) return;
    var segs = tcTimerState.segments || [];
    if (!segs.length || isTcTimerReviewOpen()) {
      wrap.hidden = true;
      wrap.innerHTML = '';
      return;
    }
    wrap.hidden = false;
    wrap.innerHTML = segs
      .map(function (seg) {
        return (
          '<div class="tc-timer-chip-segment">' +
          '<span class="tc-timer-chip-segment-name">' +
          esc(seg.clientName || 'No client') +
          '</span>' +
          '<span class="tc-timer-chip-segment-time">' +
          esc(formatTcDurationHm(seg.ms)) +
          '</span></div>'
        );
      })
      .join('');
  }

  function renderTcChipReviewList() {
    var list = document.getElementById('tc-timer-chip-review-list');
    if (!list) return;
    var segs = tcTimerReviewSegments || [];
    if (!segs.length) {
      list.innerHTML = '<li class="tc-timer-chip-review-empty">No segments to log.</li>';
      return;
    }
    // Every loggable row gets a picker: "No client" time is assigned here, at
    // stop, and a row started on the wrong client can be corrected.
    var options = [{ value: '', label: 'Choose client or bucket…' }].concat(getTcAddTargetOptions());
    var scrollTop = list.scrollTop;
    list.innerHTML = segs
      .map(function (seg, idx) {
        var row = tcReviewRowState(seg);
        return (
          '<li class="tc-timer-chip-review-item' + row.cls + '" data-review-idx="' + idx + '">' +
          '<div class="tc-timer-chip-review-main">' +
          '<span class="tc-timer-chip-review-name">' + esc(row.name) + '</span>' +
          '<span class="tc-timer-chip-review-time">' + esc(formatTcDurationHm(seg.ms)) + '</span></div>' +
          (row.skip
            ? ''
            : '<div class="tc-timer-chip-review-pick">' +
              cpSelectHtml('tc-review-target-' + idx, options, row.resolved ? seg.target : '', 'Client or bucket for this segment') +
              '</div>') +
          '<p class="tc-timer-chip-review-meta">' + esc(row.meta) + '</p></li>'
        );
      })
      .join('');
    list.scrollTop = scrollTop;
    if (typeof window.initBusinessDocCustomSelects === 'function') window.initBusinessDocCustomSelects();
  }

  /** Name, status line and row class for one review segment. */
  function tcReviewRowState(seg) {
    var hours = msToLoggedHours(seg.ms);
    var skip = hours <= 0;
    // A target whose client has since been removed counts as unassigned.
    var resolved = !skip && seg.target ? resolveTcTimerTarget(seg.target) : null;
    var needsPick = !skip && !resolved;
    return {
      skip: skip,
      resolved: resolved,
      name: (resolved && resolved.clientName) || seg.clientName || 'No client',
      cls: skip ? ' is-skip' : needsPick ? ' is-needs-pick' : '',
      meta: skip
        ? 'Under 1 minute — will not log'
        : needsPick
          ? 'Pick a client or bucket to log this'
          : 'Logs ' + formatHours(hours) + ' today'
    };
  }

  /** A review row's picker changed: retarget that segment and refresh the row in place. */
  function onTcReviewTargetChange(e) {
    var input = e.target;
    var li = input && input.closest ? input.closest('[data-review-idx]') : null;
    if (!li || !isTcTimerReviewOpen()) return;
    var seg = tcTimerReviewSegments[Number(li.getAttribute('data-review-idx'))];
    if (!seg) return;
    var resolved = input.value ? resolveTcTimerTarget(input.value) : null;
    seg.target = resolved ? input.value : '';
    seg.clientName = resolved ? resolved.clientName : '';
    // In place, not a re-render: the open picker keeps its wiring and focus.
    var row = tcReviewRowState(seg);
    li.className = 'tc-timer-chip-review-item' + row.cls;
    var nameEl = li.querySelector('.tc-timer-chip-review-name');
    var metaEl = li.querySelector('.tc-timer-chip-review-meta');
    if (nameEl) nameEl.textContent = row.name;
    if (metaEl) metaEl.textContent = row.meta;
  }

  function updateTcTimerUi() {
    ensureTcTimerBarMounted();
    ensureTcTimerChipMounted();
    var bar = document.getElementById('tc-timer-bar');
    var display = document.getElementById('tc-timer-display');
    var clientEl = document.getElementById('tc-timer-bar-client');
    var pauseBtn = document.getElementById('tc-timer-pause');
    var resumeBtn = document.getElementById('tc-timer-resume');
    var stopBtn = document.getElementById('tc-timer-stop');
    var openBtn = document.getElementById('tc-open-timer-drawer');
    var status = tcTimerState.status;
    var active = isTcTimerActive();
    var reviewing = isTcTimerReviewOpen();
    var elapsed = reviewing
      ? (tcTimerReviewSegments || []).reduce(function (sum, seg) {
          return sum + (Number(seg.ms) || 0);
        }, 0)
      : getTcTimerElapsedMs();

    if (display) display.textContent = formatTcTimer(elapsed);
    if (clientEl) {
      clientEl.textContent = reviewing
        ? 'Review segments'
        : tcTimerState.clientName
          ? tcTimerState.clientName
          : 'Focus session';
      // Very long names still truncate; hover shows the whole thing.
      clientEl.title = clientEl.textContent;
    }
    if (bar) {
      bar.hidden = !(active || reviewing);
      bar.classList.toggle('is-running', status === 'running');
      bar.classList.toggle('is-paused', status === 'paused' || reviewing);
      bar.setAttribute('aria-hidden', active || reviewing ? 'false' : 'true');
    }
    document.body.classList.toggle('tc-timer-bar-active', active || reviewing);
    var peekBtn = document.getElementById('tc-timer-peek');
    if (peekBtn) peekBtn.hidden = !(active || reviewing);
    if (pauseBtn) pauseBtn.hidden = status !== 'running';
    if (resumeBtn) resumeBtn.hidden = status !== 'paused' || reviewing;
    if (stopBtn) stopBtn.hidden = !active;
    if (openBtn) {
      openBtn.disabled = active || reviewing;
      openBtn.setAttribute('aria-pressed', active || reviewing ? 'true' : 'false');
      openBtn.title = active || reviewing ? 'Focus session running' : 'Start a focus session';
    }

    var chip = document.getElementById('tc-timer-chip');
    var chipTime = document.getElementById('tc-timer-chip-time');
    var chipLabel = document.getElementById('tc-timer-chip-label');
    var chipClock = document.getElementById('tc-timer-chip-panel-clock');
    var chipClient = document.getElementById('tc-timer-chip-panel-client');
    var chipSub = document.getElementById('tc-timer-chip-panel-sub');
    var chipStart = document.getElementById('tc-chip-start');
    var chipSwitch = document.getElementById('tc-chip-switch');
    var chipPause = document.getElementById('tc-chip-pause');
    var chipResume = document.getElementById('tc-chip-resume');
    var chipStop = document.getElementById('tc-chip-stop');
    var chipActions = document.getElementById('tc-timer-chip-panel-actions');
    var chipSelectWrap = document.getElementById('tc-timer-chip-panel-select-wrap');
    var chipReview = document.getElementById('tc-timer-chip-review');

    if (chip) {
      chip.classList.toggle('is-active', active || reviewing);
      chip.classList.toggle('is-paused', status === 'paused' || reviewing);
      chip.hidden = false;
    }
    if (chipTime) {
      // Only surface a duration once there is real time on the clock. Timer state
      // is restored from storage and isTcTimerActive() counts 'paused', so a
      // stale or paused-at-zero session left the chip reading "Timer 0h 0m"
      // when nothing was actually running.
      var showChipTime = (active || reviewing) && elapsed > 0;
      chipTime.hidden = !showChipTime;
      if (showChipTime) chipTime.textContent = formatTcDurationHm(elapsed);
    }
    if (chipLabel) {
      chipLabel.textContent = reviewing ? 'Review' : active ? 'Focus' : 'Timer';
    }
    if (chipClock) chipClock.textContent = formatTcDurationHms(elapsed);
    if (chipClient) {
      chipClient.textContent = reviewing
        ? (tcTimerReviewSegments || []).length + ' segment' + ((tcTimerReviewSegments || []).length === 1 ? '' : 's')
        : tcTimerState.clientName
          ? tcTimerState.clientName
          : 'No client';
    }
    if (chipSub) {
      chipSub.textContent = reviewing
        ? 'Check each segment, then log to today.'
        : active
          ? 'One clock — switch focus anytime, split on stop.'
          : 'Start a session or switch focus anytime.';
    }
    if (chipActions) chipActions.hidden = reviewing;
    if (chipSelectWrap) chipSelectWrap.hidden = reviewing;
    if (chipReview) {
      chipReview.hidden = !reviewing;
      if (reviewing) renderTcChipReviewList();
    }
    if (chipStart) chipStart.hidden = active || reviewing;
    if (chipSwitch) chipSwitch.hidden = !active || reviewing;
    if (chipPause) chipPause.hidden = status !== 'running';
    if (chipResume) chipResume.hidden = status !== 'paused' || reviewing;
    if (chipStop) chipStop.hidden = !active;
    renderTcChipSegmentsStrip();
  }

  function stopTcTimerTick() {
    if (tcTimerTickId) {
      clearInterval(tcTimerTickId);
      tcTimerTickId = null;
    }
  }

  function startTcTimerTick() {
    stopTcTimerTick();
    tcTimerTickId = setInterval(function () {
      updateTcTimerUi();
    }, 250);
  }

  function resolveTcTimerTarget(target) {
    var parts = String(target || '').split(':');
    var kind = parts[0] === 'maint' ? 'maint' : parts[0] === 'custom' ? 'custom' : 'build';
    var refId = parts.slice(1).join(':');
    if (!refId) return null;
    if (kind === 'custom') {
      var bucket = getTcCustomTarget(refId);
      if (!bucket) return null;
      return {
        kind: 'custom',
        projectId: '',
        maintenanceId: '',
        customKey: bucket.key,
        clientName: bucket.label
      };
    }
    if (kind === 'build') {
      var hub = getHubById(refId);
      if (!hub || !shouldShowBuildCapacity(hub)) return null;
      return {
        kind: 'build',
        projectId: hub.id,
        maintenanceId: '',
        clientName: hub.clientName || hub.title || 'Untitled'
      };
    }
    var m = agencyMaintenance.find(function (x) {
      return x.id === refId;
    });
    if (!m) return null;
    return {
      kind: 'maint',
      projectId: m.projectId || '',
      maintenanceId: m.id,
      clientName: m.clientName || 'Client'
    };
  }

  async function addLoggedHoursForToday(opts) {
    if (!rtdbReady()) throw new Error('Not connected.');
    var hours = roundHours(opts.hours);
    if (hours <= 0) throw new Error('Nothing to log.');
    var date = todayTcDayKey();
    var kind = opts.kind === 'maint' ? 'maint' : opts.kind === 'custom' ? 'custom' : 'build';
    var projectId = opts.projectId || '';
    var maintenanceId = opts.maintenanceId || '';
    var customKey = opts.customKey || '';
    var clientName = opts.clientName || 'Client';
    var notes = String(opts.notes || '').slice(0, 500);

    var dup = agencyTimeEntries.find(function (e) {
      return (
        e.date === date &&
        e.kind === kind &&
        ((kind === 'build' && e.projectId === projectId) ||
          (kind === 'maint' && e.maintenanceId === maintenanceId) ||
          (kind === 'custom' && e.customKey === customKey))
      );
    });

    if (dup) {
      var snap = await window.rtdbGet(window.rtdbRef(window.rtdb, PATHS.timeEntries + '/' + dup.id));
      var row = snap.val() || {};
      var nextLogged = roundHours((Number(row.loggedHours) || 0) + hours);
      var nextNotes = [String(row.notes || '').trim(), notes.trim()]
        .filter(Boolean)
        .join(' / ')
        .slice(0, 500);
      await window.rtdbSet(
        window.rtdbRef(window.rtdb, PATHS.timeEntries + '/' + dup.id),
        Object.assign({}, row, {
          loggedHours: nextLogged,
          clientName: clientName,
          notes: nextNotes,
          updatedAt: ts()
        })
      );
      dup.loggedHours = nextLogged;
      dup.clientName = clientName;
      dup.notes = nextNotes;
      dup.date = date;
    } else {
      var payload = {
        date: date,
        projectId: projectId,
        maintenanceId: maintenanceId,
        customKey: customKey,
        clientName: clientName,
        kind: kind,
        plannedHours: 0,
        loggedHours: hours,
        notes: notes,
        createdAt: ts(),
        updatedAt: ts()
      };
      var ref = window.rtdbPush(window.rtdbRef(window.rtdb, PATHS.timeEntries));
      await window.rtdbSet(ref, payload);
      addTimeEntryToCache(ref.key, payload);
    }

    try {
      await syncLoggedTotalsFromEntries({
        projectId: projectId,
        maintenanceId: maintenanceId
      });
    } catch (syncErr) {
      console.error(syncErr);
    }
    return hours;
  }

  function jumpTcCalendarToToday() {
    var now = new Date();
    tcCalMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    tcSelectedDay = todayTcDayKey();
  }

  /**
   * Two delegated listeners reach this — one here on the planner panel, one in
   * script.js on the bookings section — so a single click arrives twice. That is
   * invisible for open/save/delete but fatal for a toggle, which opened and then
   * immediately closed again. Stamping the event makes the second call a no-op.
   */
  function handlePlannerAction(actionBtn, evt) {
    if (!actionBtn) return;
    if (evt) {
      if (evt.__tcPlannerHandled) return;
      evt.__tcPlannerHandled = true;
    }
    var action = actionBtn.getAttribute('data-tc-action');
    if (!action) return;

    if (action === 'open-timer') {
      openTcTimerDrawer();
      return;
    }

    if (action === 'open-add') {
      openTcAddDrawer();
      return;
    }

    if (action === 'open-client') {
      var projectId = actionBtn.getAttribute('data-tc-project');
      var maintId = actionBtn.getAttribute('data-tc-maint');
      if (projectId) openClientProjectWorkspace(projectId);
      else if (maintId) {
        var m = agencyMaintenance.find(function (x) {
          return x.id === maintId;
        });
        if (m && m.projectId) openClientProjectWorkspace(m.projectId);
      }
      return;
    }

    if (action === 'toggle-entry') {
      var toggleCard = actionBtn.closest('[data-tc-entry-id]');
      if (!toggleCard) return;
      var willOpen = !toggleCard.classList.contains('is-open');
      // Accordion: only one entry is ever open, so the day list stays short.
      var list = toggleCard.parentNode;
      if (list) {
        list.querySelectorAll('.tc-entry-card.is-open').forEach(function (card) {
          card.classList.remove('is-open');
          var btn = card.querySelector('[data-tc-action="toggle-entry"]');
          if (btn) {
            btn.setAttribute('aria-expanded', 'false');
            btn.textContent = 'Edit';
          }
        });
      }
      if (willOpen) {
        toggleCard.classList.add('is-open');
        actionBtn.setAttribute('aria-expanded', 'true');
        actionBtn.textContent = 'Close';
        var firstField = toggleCard.querySelector('[data-tc-field="loggedHours"]');
        if (firstField && typeof firstField.focus === 'function') {
          firstField.focus({ preventScroll: true });
        }
      }
      return;
    }

    if (action === 'save-entry') {
      var card = actionBtn.closest('[data-tc-entry-id]');
      actionBtn.disabled = true;
      saveTimeEntryFromCard(card)
        .then(function () {
          renderTimeCapacityPanel();
        })
        .catch(function (err) {
          console.error(err);
        })
        .then(function () {
          actionBtn.disabled = false;
        });
      return;
    }

    if (action === 'delete-entry') {
      var delCard = actionBtn.closest('[data-tc-entry-id]');
      var delId = delCard && delCard.getAttribute('data-tc-entry-id');
      if (!delId) return;
      confirmDeleteTimeEntry(delId);
    }
  }

  function bindTcTimerChipControls() {
    var chipBtn = document.getElementById('tc-timer-chip-btn');
    var chipClose = document.getElementById('tc-timer-chip-panel-close');
    var chipStart = document.getElementById('tc-chip-start');
    var chipSwitch = document.getElementById('tc-chip-switch');
    var chipPause = document.getElementById('tc-chip-pause');
    var chipResume = document.getElementById('tc-chip-resume');
    var chipStop = document.getElementById('tc-chip-stop');
    var reviewDiscard = document.getElementById('tc-chip-review-discard');
    var reviewLog = document.getElementById('tc-chip-review-log');
    if (chipBtn && !chipBtn.dataset.tcBound) {
      chipBtn.dataset.tcBound = '1';
      chipBtn.addEventListener('click', function () {
        setTcChipExpanded(!tcChipOpen);
        if (tcChipOpen) syncTcChipTargetSelect(true);
      });
    }
    if (chipBtn && !document.body.dataset.tcChipOutsideBound) {
      document.body.dataset.tcChipOutsideBound = '1';
      document.addEventListener('click', function (e) {
        if (!tcChipOpen || tcChipJustOpened || isTcTimerReviewOpen()) return;
        // Ignore clicks on nodes a re-render already removed from the page.
        if (!e.target || !document.contains(e.target)) return;
        var chipEl = document.getElementById('tc-timer-chip');
        if (chipEl && chipEl.contains(e.target)) return;
        setTcChipExpanded(false);
      });
    }
    if (chipClose && !chipClose.dataset.tcBound) {
      chipClose.dataset.tcBound = '1';
      chipClose.addEventListener('click', function () {
        setTcChipExpanded(false);
      });
    }
    if (chipStart && !chipStart.dataset.tcBound) {
      chipStart.dataset.tcBound = '1';
      chipStart.addEventListener('click', startTcTimerFromChip);
    }
    if (chipSwitch && !chipSwitch.dataset.tcBound) {
      chipSwitch.dataset.tcBound = '1';
      chipSwitch.addEventListener('click', switchTcFocusFromChip);
    }
    if (chipPause && !chipPause.dataset.tcBound) {
      chipPause.dataset.tcBound = '1';
      chipPause.addEventListener('click', pauseTcFocusSession);
    }
    if (chipResume && !chipResume.dataset.tcBound) {
      chipResume.dataset.tcBound = '1';
      chipResume.addEventListener('click', resumeTcFocusSession);
    }
    if (chipStop && !chipStop.dataset.tcBound) {
      chipStop.dataset.tcBound = '1';
      chipStop.addEventListener('click', stopTcFocusSession);
    }
    if (reviewDiscard && !reviewDiscard.dataset.tcBound) {
      reviewDiscard.dataset.tcBound = '1';
      reviewDiscard.addEventListener('click', discardTcTimerReview);
    }
    if (reviewLog && !reviewLog.dataset.tcBound) {
      reviewLog.dataset.tcBound = '1';
      reviewLog.addEventListener('click', function () {
        logTcTimerReviewSegments();
      });
    }
    var reviewList = document.getElementById('tc-timer-chip-review-list');
    if (reviewList && !reviewList.dataset.tcBound) {
      reviewList.dataset.tcBound = '1';
      // The row pickers write a hidden input and fire a bubbling change.
      reviewList.addEventListener('change', onTcReviewTargetChange);
    }
  }

  function initTimeCapacity() {
    if (timeCapacityBound) return;
    var panel =
      document.getElementById('admin-panel-planner') ||
      document.getElementById('admin-panel-time-capacity');
    if (!panel) return;
    timeCapacityBound = true;
    ensureTcCalState();
    loadPersistedTcTimer();
    syncTcAddTargetSelect(false);
    syncTcChipTargetSelect(false);
    bindTcTimerChipControls();
    ensureTcTimerChipMounted();
    updateTcTimerUi();
    if (tcTimerState.status === 'running') startTcTimerTick();
    else if (tcTimerState.status === 'paused') updateTcTimerUi();

    var openTimerBtn = document.getElementById('tc-open-timer-drawer');
    var timerStart = document.getElementById('tc-timer-start');
    var timerPause = document.getElementById('tc-timer-pause');
    var timerResume = document.getElementById('tc-timer-resume');
    var timerStop = document.getElementById('tc-timer-stop');
    var timerOverlay = document.getElementById('tc-timer-drawer-overlay');
    var timerClose = document.getElementById('tc-timer-drawer-close');
    var timerCancel = document.getElementById('tc-timer-drawer-cancel');
    if (openTimerBtn) openTimerBtn.addEventListener('click', openTcTimerDrawer);
    if (timerStart) timerStart.addEventListener('click', finishPendingTcFocusLog);
    if (timerPause) timerPause.addEventListener('click', pauseTcFocusSession);
    if (timerResume) timerResume.addEventListener('click', resumeTcFocusSession);
    if (timerStop) timerStop.addEventListener('click', function () {
      stopTcFocusSession();
    });
    if (timerOverlay) timerOverlay.addEventListener('click', closeTcTimerDrawer);
    if (timerClose) timerClose.addEventListener('click', closeTcTimerDrawer);
    if (timerCancel) timerCancel.addEventListener('click', closeTcTimerDrawer);

    var prevBtn = document.getElementById('tc-cal-prev');
    var nextBtn = document.getElementById('tc-cal-next');
    var todayBtn = document.getElementById('tc-cal-today');
    if (prevBtn) {
      prevBtn.addEventListener('click', function () {
        ensureTcCalState();
        tcCalMonth = new Date(tcCalMonth.getFullYear(), tcCalMonth.getMonth() - 1, 1);
        renderTimeCapacityPanel();
      });
    }
    if (nextBtn) {
      nextBtn.addEventListener('click', function () {
        ensureTcCalState();
        tcCalMonth = new Date(tcCalMonth.getFullYear(), tcCalMonth.getMonth() + 1, 1);
        renderTimeCapacityPanel();
      });
    }
    if (todayBtn) {
      todayBtn.addEventListener('click', function () {
        jumpTcCalendarToToday();
        renderTimeCapacityPanel();
        var dayPanel = panel.querySelector('.admin-bookings-day-panel');
        if (dayPanel && window.matchMedia('(max-width: 979px)').matches) {
          dayPanel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
      });
    }

    var addOverlay = document.getElementById('tc-add-drawer-overlay');
    var addClose = document.getElementById('tc-add-drawer-close');
    var addCancel = document.getElementById('tc-add-drawer-cancel');
    if (addOverlay) addOverlay.addEventListener('click', closeTcAddDrawer);
    if (addClose) addClose.addEventListener('click', closeTcAddDrawer);
    if (addCancel) addCancel.addEventListener('click', closeTcAddDrawer);

    var addDrawer = document.getElementById('tc-add-drawer');
    if (addDrawer) {
      addDrawer.addEventListener('click', function (e) {
        var actionBtn = e.target.closest('[data-tc-action="add-entry"]');
        if (!actionBtn || !addDrawer.contains(actionBtn)) return;
        e.preventDefault();
        var feedback = document.getElementById('tc-add-feedback');
        actionBtn.disabled = true;
        if (feedback) {
          feedback.textContent = '';
          feedback.classList.remove('is-error');
        }
        addTimeEntryFromForm()
          .then(function () {
            renderTimeCapacityPanel();
            if (feedback) feedback.textContent = 'Saved.';
            closeTcAddDrawer();
          })
          .catch(function (err) {
            console.error(err);
            if (feedback) {
              feedback.textContent = (err && err.message) || 'Could not save.';
              feedback.classList.add('is-error');
            }
          })
          .then(function () {
            actionBtn.disabled = false;
          });
      });
    }

    document.addEventListener(
      'keydown',
      function tcAddEsc(ev) {
        if (ev.key !== 'Escape') return;
        if (tcChipOpen && !isTcTimerReviewOpen()) {
          setTcChipExpanded(false);
          return;
        }
        if (isTcTimerDrawerOpen()) {
          ev.stopImmediatePropagation();
          closeTcTimerDrawer();
          return;
        }
        if (!isTcAddDrawerOpen()) return;
        ev.stopImmediatePropagation();
        closeTcAddDrawer();
      },
      true
    );

    panel.addEventListener('click', function (e) {
      var dayBtn = e.target.closest('[data-tc-day]');
      if (dayBtn && panel.contains(dayBtn)) {
        var nextDay = dayBtn.getAttribute('data-tc-day');
        if (nextDay === tcSelectedDay) {
          if (window.matchMedia('(max-width: 979px)').matches) {
            var p = panel.querySelector('.admin-bookings-day-panel');
            if (p) p.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
          }
          return;
        }
        tcSelectedDay = nextDay;
        renderTimeCapacityPanel();
        if (window.matchMedia('(max-width: 979px)').matches) {
          var panelEl = panel.querySelector('.admin-bookings-day-panel');
          if (panelEl) panelEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
        return;
      }

      var actionBtn = e.target.closest('[data-tc-action]');
      if (!actionBtn || !panel.contains(actionBtn)) return;
      handlePlannerAction(actionBtn, e);
    });
  }

  function showTcTimerToast(message, isError, action) {
    // Shared slide-in notice (assets/js/admin-ui.js); the block below is only a fallback.
    if (window.CwrUI) {
      window.CwrUI.toast(message, { tone: isError ? 'error' : 'info', action: action });
      return;
    }
    var existing = document.getElementById('tc-timer-toast');
    if (existing) existing.remove();
    var toast = document.createElement('div');
    toast.id = 'tc-timer-toast';
    toast.className = 'tc-timer-toast' + (isError ? ' is-error' : '');
    toast.setAttribute('role', 'status');
    var msg = document.createElement('span');
    msg.className = 'tc-timer-toast-msg';
    msg.textContent = message || '';
    toast.appendChild(msg);

    function dismiss() {
      toast.classList.remove('is-visible');
      window.setTimeout(function () {
        if (toast.parentNode) toast.parentNode.removeChild(toast);
      }, 280);
    }

    if (action && action.label && typeof action.onClick === 'function') {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'tc-timer-toast-action';
      btn.textContent = action.label;
      btn.addEventListener('click', function () {
        dismiss();
        action.onClick();
      });
      toast.appendChild(btn);
    }

    document.body.appendChild(toast);
    window.setTimeout(function () {
      toast.classList.add('is-visible');
    }, 10);
    window.setTimeout(dismiss, action ? 6000 : 3200);
  }

  function resetTcTimerState() {
    stopTcTimerTick();
    tcTimerReviewSegments = null;
    tcTimerState = {
      status: 'idle',
      target: '',
      clientName: '',
      segmentAccumulatedMs: 0,
      segmentStartedAt: null,
      segments: []
    };
    clearPersistedTcTimer();
    updateTcTimerUi();
  }

  function pushCurrentSegment() {
    var ms = getCurrentSegmentElapsedMs();
    if (ms <= 0) {
      tcTimerState.segmentAccumulatedMs = 0;
      tcTimerState.segmentStartedAt = null;
      return;
    }
    if (!tcTimerState.segments) tcTimerState.segments = [];
    tcTimerState.segments.push({
      target: tcTimerState.target || '',
      clientName: tcTimerState.clientName || '',
      ms: ms
    });
    tcTimerState.segmentAccumulatedMs = 0;
    tcTimerState.segmentStartedAt = null;
  }

  function quickStartTcTimer(target, clientName) {
    if (tcTimerState.status !== 'idle' || isTcTimerReviewOpen()) return;
    var resolved = target ? resolveTcTimerTarget(target) : null;
    tcTimerState = {
      status: 'running',
      target: target || '',
      clientName: resolved ? resolved.clientName : clientName || '',
      segmentAccumulatedMs: 0,
      segmentStartedAt: Date.now(),
      segments: []
    };
    persistTcTimerState();
    startTcTimerTick();
    syncTcChipTargetSelect(true);
    updateTcTimerUi();
    showTcTimerToast(
      tcTimerState.clientName
        ? 'Timer started for ' + tcTimerState.clientName + '.'
        : 'Timer started.'
    );
  }

  function switchTcFocusFromChip() {
    if (!isTcTimerActive() || isTcTimerReviewOpen()) return;
    var targetEl = document.getElementById('tc-chip-target');
    var nextTarget = targetEl ? String(targetEl.value || '') : '';
    if (nextTarget === String(tcTimerState.target || '')) {
      showTcTimerToast('Pick a different client to switch focus.', true);
      return;
    }
    var resolved = nextTarget ? resolveTcTimerTarget(nextTarget) : null;
    if (nextTarget && !resolved) {
      showTcTimerToast('Choose a valid client.', true);
      return;
    }
    pushCurrentSegment();
    tcTimerState.target = nextTarget;
    tcTimerState.clientName = resolved ? resolved.clientName : '';
    if (tcTimerState.status === 'running') {
      tcTimerState.segmentStartedAt = Date.now();
    } else {
      tcTimerState.segmentAccumulatedMs = 0;
    }
    persistTcTimerState();
    updateTcTimerUi();
    showTcTimerToast(
      tcTimerState.clientName
        ? 'Switched focus to ' + tcTimerState.clientName + '.'
        : 'Switched to no client.'
    );
  }

  async function commitTcFocusLog(resolved, hours, notes) {
    await addLoggedHoursForToday({
      kind: resolved.kind,
      projectId: resolved.projectId,
      maintenanceId: resolved.maintenanceId,
      // Without it every bucket shares customKey '' and same-day logs merge.
      customKey: resolved.customKey,
      clientName: resolved.clientName,
      hours: hours,
      notes: notes
    });
    var target = tcTimerState.target;
    tcTimerAwaitingClientLog = false;
    resetTcTimerState();
    closeTcTimerDrawer();
    jumpTcCalendarToToday();
    renderTimeCapacityPanel();
    showTcTimerToast(
      'Logged ' + formatHours(hours) + ' for ' + (resolved.clientName || 'client') + ' today.',
      false,
      {
        label: 'Start another',
        onClick: function () {
          quickStartTcTimer(target, resolved.clientName);
        }
      }
    );
  }

  function openTcTimerDrawerForLog(hours) {
    tcTimerAwaitingClientLog = true;
    if (tcTimerState.status === 'running') {
      tcTimerState.segmentAccumulatedMs = getCurrentSegmentElapsedMs();
      tcTimerState.segmentStartedAt = null;
      tcTimerState.status = 'paused';
      persistTcTimerState();
      stopTcTimerTick();
      updateTcTimerUi();
    }
    var modal = document.getElementById('tc-timer-drawer');
    if (!modal) {
      showTcTimerToast('Choose a client, then stop again to log ' + formatHours(hours) + '.', true);
      return;
    }
    var hoursInput = document.getElementById('tc-timer-log-hours');
    var notesInput = document.getElementById('tc-timer-log-notes');
    if (hoursInput) hoursInput.value = String(hours);
    if (notesInput) notesInput.value = '';
    setTcTimerFeedback(tcTimerState.target ? '' : 'Client required to save this session.');
    syncTcTimerTargetSelect(true);
    modal.classList.add('active');
    modal.setAttribute('aria-hidden', 'false');
    document.body.classList.add('tc-timer-drawer-open');
    window.setTimeout(function () {
      var closeBtn = document.getElementById('tc-timer-drawer-close');
      if (closeBtn) {
        try {
          closeBtn.focus();
        } catch (fe) {}
      }
    }, 40);
  }

  function resetTcTimerDrawerChrome() {
    tcTimerAwaitingClientLog = false;
  }

  async function finishPendingTcFocusLog() {
    if (tcTimerStopping) return;
    var hoursInput = document.getElementById('tc-timer-log-hours');
    var notesInput = document.getElementById('tc-timer-log-notes');
    var fallbackHours = msToLoggedHours(getTcTimerElapsedMs());
    var hours =
      hoursInput && hoursInput.value !== '' ? roundHours(hoursInput.value) : fallbackHours;
    if (hours <= 0) {
      resetTcTimerDrawerChrome();
      resetTcTimerState();
      closeTcTimerDrawer();
      showTcTimerToast('Under 1 minute — nothing logged.');
      return;
    }
    var targetEl = document.getElementById('tc-timer-target');
    var target = targetEl ? String(targetEl.value || '') : '';
    var resolved = target ? resolveTcTimerTarget(target) : null;
    if (!resolved) {
      setTcTimerFeedback('Choose a client to log this time.', true);
      return;
    }
    var notes = notesInput ? notesInput.value : '';
    tcTimerStopping = true;
    var startBtn = document.getElementById('tc-timer-start');
    if (startBtn) startBtn.disabled = true;
    try {
      tcTimerState.target = target;
      tcTimerState.clientName = resolved.clientName;
      await commitTcFocusLog(resolved, hours, notes);
      resetTcTimerDrawerChrome();
    } catch (err) {
      console.error(err);
      setTcTimerFeedback((err && err.message) || 'Could not log time.', true);
      showTcTimerToast((err && err.message) || 'Could not log time.', true);
    } finally {
      tcTimerStopping = false;
      if (startBtn) startBtn.disabled = false;
    }
  }

  function pauseTcFocusSession() {
    if (tcTimerState.status !== 'running') return;
    tcTimerState.segmentAccumulatedMs = getCurrentSegmentElapsedMs();
    tcTimerState.segmentStartedAt = null;
    tcTimerState.status = 'paused';
    persistTcTimerState();
    stopTcTimerTick();
    updateTcTimerUi();
  }

  function resumeTcFocusSession() {
    if (tcTimerState.status !== 'paused') return;
    if (tcTimerAwaitingClientLog || isTcTimerReviewOpen()) return;
    tcTimerState.status = 'running';
    tcTimerState.segmentStartedAt = Date.now();
    persistTcTimerState();
    startTcTimerTick();
    updateTcTimerUi();
  }

  function openTcTimerReview() {
    pushCurrentSegment();
    var segs = cloneTcSegments(tcTimerState.segments);
    if (!segs.length) {
      resetTcTimerState();
      showTcTimerToast('Under 1 minute — nothing logged.');
      return;
    }
    stopTcTimerTick();
    tcTimerState.status = 'idle';
    tcTimerState.segmentAccumulatedMs = 0;
    tcTimerState.segmentStartedAt = null;
    tcTimerState.segments = [];
    clearPersistedTcTimer();
    tcTimerReviewSegments = segs;
    setTcChipExpanded(true);
    updateTcTimerUi();
  }

  function discardTcTimerReview() {
    tcTimerReviewSegments = null;
    resetTcTimerState();
    showTcTimerToast('Session discarded.');
  }

  async function logTcTimerReviewSegments() {
    if (tcTimerStopping || !isTcTimerReviewOpen()) return;
    var segs = tcTimerReviewSegments || [];
    var toLog = [];
    var unassigned = 0;
    segs.forEach(function (seg) {
      var hours = msToLoggedHours(seg.ms);
      if (hours <= 0) return;
      var resolved = seg.target ? resolveTcTimerTarget(seg.target) : null;
      if (!resolved) {
        unassigned++;
        return;
      }
      toLog.push({ seg: seg, resolved: resolved, hours: hours });
    });
    if (!toLog.length) {
      showTcTimerToast(
        unassigned ? 'Pick a client or bucket for each segment first.' : 'Nothing to log — every segment is under 1 minute.',
        true
      );
      return;
    }
    tcTimerStopping = true;
    var logBtn = document.getElementById('tc-chip-review-log');
    if (logBtn) logBtn.disabled = true;
    var logged = 0;
    var saved = [];
    var failure = null;
    try {
      for (var i = 0; i < toLog.length; i++) {
        var item = toLog[i];
        await addLoggedHoursForToday({
          kind: item.resolved.kind,
          projectId: item.resolved.projectId,
          maintenanceId: item.resolved.maintenanceId,
          customKey: item.resolved.customKey,
          clientName: item.resolved.clientName,
          hours: item.hours,
          notes: 'Focus · ' + formatTcDurationHm(item.seg.ms)
        });
        logged += item.hours;
        saved.push(item.seg);
      }
    } catch (err) {
      console.error(err);
      failure = err;
    } finally {
      tcTimerStopping = false;
      if (logBtn) logBtn.disabled = false;
    }

    // What was saved leaves the review, so pressing Log again can't count it
    // twice. Unassigned rows (and any that failed) stay for another go.
    var remaining = segs.filter(function (seg) {
      return msToLoggedHours(seg.ms) > 0 && saved.indexOf(seg) === -1;
    });
    if (remaining.length) {
      tcTimerReviewSegments = remaining;
      updateTcTimerUi();
    } else {
      tcTimerReviewSegments = null;
      resetTcTimerState();
    }
    if (saved.length) {
      jumpTcCalendarToToday();
      renderTimeCapacityPanel();
    }
    if (failure) {
      showTcTimerToast((failure && failure.message) || 'Could not log segments.', true);
      return;
    }
    var loggedMsg = 'Logged ' + formatHours(logged) + ' across ' + saved.length + ' segment' + (saved.length === 1 ? '' : 's');
    if (remaining.length) {
      showTcTimerToast(
        loggedMsg + '. ' + remaining.length + ' still need' + (remaining.length === 1 ? 's' : '') + ' a client or bucket.'
      );
      return;
    }
    showTcTimerToast(loggedMsg + '.', false, {
      label: 'Start another',
      onClick: function () {
        quickStartTcTimer('', '');
      }
    });
  }

  function stopTcFocusSession() {
    if (tcTimerStopping) return;
    if (!isTcTimerActive()) return;
    if (getTcTimerElapsedMs() < 60000) {
      resetTcTimerDrawerChrome();
      resetTcTimerState();
      showTcTimerToast('Under 1 minute — nothing logged.');
      return;
    }
    // Prefer chip review (keeps one continuous clock, splits on stop).
    if (document.getElementById('tc-timer-chip')) {
      openTcTimerReview();
      return;
    }
    openTcTimerDrawerForLog(msToLoggedHours(getTcTimerElapsedMs()));
  }

  function startTcTimerFromChip() {
    if (isTcTimerActive() || isTcTimerReviewOpen()) return;
    var targetEl = document.getElementById('tc-chip-target');
    var target = targetEl ? String(targetEl.value || '') : '';
    var resolved = target ? resolveTcTimerTarget(target) : null;
    if (target && !resolved) {
      showTcTimerToast('Choose a valid client.', true);
      return;
    }
    quickStartTcTimer(target, resolved ? resolved.clientName : '');
    // Close on start — the running session is already visible on the chip button
    // itself (Focus + elapsed), so holding the sheet open just covers the page.
    setTcChipExpanded(false);
  }

  function formatTcDayTitle(dayKey) {
    if (!dayKey) return 'Select a day';
    var parts = dayKey.split('-');
    if (parts.length !== 3) return dayKey;
    var d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
    if (isNaN(d.getTime())) return dayKey;
    return d.toLocaleDateString(undefined, {
      weekday: 'long',
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  }

  function getTcDayHoursMap() {
    var dayTotals = {};
    agencyTimeEntries.forEach(function (e) {
      if (!e.date) return;
      if (!dayTotals[e.date]) dayTotals[e.date] = { planned: 0, logged: 0 };
      dayTotals[e.date].planned += e.plannedHours;
      dayTotals[e.date].logged += e.loggedHours;
    });
    Object.keys(dayTotals).forEach(function (key) {
      var tot = dayTotals[key];
      tot.planned = roundHours(tot.planned);
      tot.logged = roundHours(tot.logged);
      tot.plannedLabel = formatHours(tot.planned);
      tot.loggedLabel = formatHours(tot.logged);
    });
    return dayTotals;
  }

  function renderTcDayListOnly() {
    ensureTcCalState();
    var dayCount = document.getElementById('tc-day-count');
    var dayList = document.getElementById('tc-day-list');
    var dayEntries = getTcEntriesForDay(tcSelectedDay);
    var dayPlanned = 0;
    var dayLogged = 0;
    dayEntries.forEach(function (e) {
      dayPlanned += e.plannedHours;
      dayLogged += e.loggedHours;
    });
    var dayTitle = document.getElementById('tc-day-title');
    if (dayTitle) dayTitle.textContent = formatTcDayTitle(tcSelectedDay);
    if (dayCount) {
      dayCount.textContent =
        formatHours(dayPlanned) + ' planned · ' + formatHours(dayLogged) + ' logged';
    }

    if (dayList) {
      if (!dayEntries.length) {
        dayList.innerHTML =
          '<p class="form-hint tc-day-empty">No planned or logged hours this day. Add a block below.</p>';
      } else {
        dayList.innerHTML = dayEntries
          .map(function (e) {
            return (
              '<article class="tc-entry-card" data-tc-entry-id="' +
              esc(e.id) +
              '">' +
              '<div class="tc-entry-head">' +
              '<button type="button" class="tc-entry-open" data-tc-action="open-client" data-tc-kind="' +
              esc(e.kind) +
              '" data-tc-project="' +
              esc(e.projectId || '') +
              '" data-tc-maint="' +
              esc(e.maintenanceId || '') +
              '">' +
              '<span class="tc-entry-name">' +
              esc(e.clientName || 'Client') +
              '</span>' +
              '<span class="tc-entry-meta">' +
              esc(
                (e.kind === 'maint' ? 'Maintenance' : e.kind === 'custom' ? 'Internal' : 'Build') +
                  ' · ' +
                  formatHours(e.plannedHours) +
                  ' planned · ' +
                  formatHours(e.loggedHours) +
                  ' logged'
              ) +
              '</span></button>' +
              '<button type="button" class="btn btn-secondary btn-sm tc-entry-toggle" ' +
              'data-tc-action="toggle-entry" aria-expanded="false">Edit</button>' +
              '</div>' +
              // Saved notes stay readable while collapsed — the textarea and Save
              // are what get tucked away, not the record of what was done.
              (e.notes
                ? '<p class="tc-entry-notes">' + esc(e.notes) + '</p>'
                : '') +
              '<div class="tc-entry-edit">' +
              '<label class="tc-field"><span>Planned</span>' +
              '<input type="number" class="form-input tc-input" data-tc-field="plannedHours" min="0" step="0.5" inputmode="decimal" value="' +
              esc(String(e.plannedHours)) +
              '"></label>' +
              '<label class="tc-field"><span>Logged</span>' +
              '<input type="number" class="form-input tc-input" data-tc-field="loggedHours" min="0" step="0.5" inputmode="decimal" value="' +
              esc(String(e.loggedHours)) +
              '"></label>' +
              '<label class="tc-field tc-field--grow"><span>What was done</span>' +
              '<textarea class="form-input tc-input" data-tc-field="notes" rows="2">' +
              esc(e.notes || '') +
              '</textarea></label>' +
              '<div class="tc-entry-actions">' +
              '<button type="button" class="btn btn-danger btn-sm" data-tc-action="delete-entry">Delete</button>' +
              '<button type="button" class="btn btn-secondary btn-sm" data-tc-action="save-entry">Save</button>' +
              '</div>' +
              '</div></article>'
            );
          })
          .join('');
      }
    }
  }

  function syncPlannerSelectedDay(dayKey, monthDate) {
    ensureTcCalState();
    if (dayKey) tcSelectedDay = String(dayKey).slice(0, 10);
    if (monthDate && !isNaN(monthDate.getTime())) {
      tcCalMonth = new Date(monthDate.getFullYear(), monthDate.getMonth(), 1);
    } else if (tcSelectedDay) {
      var parts = tcSelectedDay.split('-');
      if (parts.length === 3) {
        tcCalMonth = new Date(Number(parts[0]), Number(parts[1]) - 1, 1);
      }
    }
    if (tcPlannerSyncing) {
      renderTcDayListOnly();
      return;
    }
    tcPlannerSyncing = true;
    try {
      renderTcDayListOnly();
    } finally {
      tcPlannerSyncing = false;
    }
  }

  function refreshPlannerBookingsCalendar() {
    if (tcPlannerSyncing) return;
    if (typeof window.renderAdminBookingsPanel !== 'function') return;
    tcPlannerSyncing = true;
    try {
      window.renderAdminBookingsPanel();
    } finally {
      tcPlannerSyncing = false;
    }
  }

  function renderTimeCapacityPanel() {
    var summaryWeek = document.getElementById('tc-summary-week');
    if (!summaryWeek) return;
    ensureTcCalState();
    var snap = getTimeCapacitySnapshot();

    summaryWeek.textContent = formatHours(snap.suggestedWeek);
    var elMaint = document.getElementById('tc-summary-maint');
    var elBuild = document.getElementById('tc-summary-build');
    var elPlanned = document.getElementById('tc-summary-planned');
    var elLogged = document.getElementById('tc-summary-logged');
    if (elMaint) elMaint.textContent = formatHours(snap.maintRemaining);
    if (elBuild) elBuild.textContent = formatHours(snap.buildRemaining);
    if (elPlanned) elPlanned.textContent = formatHours(snap.weekPlanned);
    if (elLogged) elLogged.textContent = formatHours(snap.weekLogged);

    var monthLabel = document.getElementById('tc-cal-month-label');
    var grid = document.getElementById('tc-cal-grid');
    if (grid) {
      var year = tcCalMonth.getFullYear();
      var month = tcCalMonth.getMonth();
      if (monthLabel) {
        monthLabel.textContent = tcCalMonth.toLocaleString(undefined, { month: 'long', year: 'numeric' });
      }

      var dayTotals = getTcDayHoursMap();
      var firstWeekday = new Date(year, month, 1).getDay();
      var daysInMonth = new Date(year, month + 1, 0).getDate();
      var todayKey = todayTcDayKey();
      var html = '';
      var i;
      for (i = 0; i < firstWeekday; i++) {
        html += '<div class="admin-bookings-cal-cell is-empty" aria-hidden="true"></div>';
      }
      for (i = 1; i <= daysInMonth; i++) {
        var key =
          year + '-' + String(month + 1).padStart(2, '0') + '-' + String(i).padStart(2, '0');
        var tot = dayTotals[key] || { planned: 0, logged: 0 };
        var has = tot.planned > 0 || tot.logged > 0;
        var classes = 'admin-bookings-cal-cell';
        if (key === todayKey) classes += ' is-today';
        if (key === tcSelectedDay) classes += ' is-selected';
        if (has) classes += ' has-bookings tc-has-hours';
        var tipParts = [];
        if (tot.planned > 0) tipParts.push('P ' + formatHours(tot.planned));
        if (tot.logged > 0) tipParts.push('L ' + formatHours(tot.logged));
        var tip = tipParts.join(' · ');
        var badge =
          tot.planned > 0 || tot.logged > 0
            ? '<span class="admin-bookings-cal-day-count">' +
              esc(formatHours(tot.planned + tot.logged)) +
              '</span>'
            : '';
        html +=
          '<button type="button" class="' +
          classes +
          '" data-tc-day="' +
          key +
          '"' +
          (key === tcSelectedDay ? ' aria-current="date"' : '') +
          ' aria-pressed="' +
          (key === tcSelectedDay ? 'true' : 'false') +
          '"' +
          ' aria-label="' +
          esc(key) +
          (tip ? ', ' + tip : '') +
          '">' +
          '<span class="admin-bookings-cal-day-top">' +
          '<span class="admin-bookings-cal-day-num">' +
          i +
          '</span>' +
          badge +
          '</span>' +
          (tip
            ? '<span class="admin-bookings-cal-day-tip">' + esc(tip) + '</span>'
            : '') +
          '</button>';
      }
      grid.innerHTML = html;
    }

    renderTcDayListOnly();
    syncTcAddTargetSelect(true);
    syncTcChipTargetSelect(true);
    updateTcTimerUi();
    if (!grid && document.getElementById('admin-bookings-cal-grid')) {
      refreshPlannerBookingsCalendar();
    }
  }

  async function saveTimeEntryFromCard(card) {
    if (!card || !rtdbReady()) return;
    var id = card.getAttribute('data-tc-entry-id');
    if (!id) return;
    var existing = agencyTimeEntries.find(function (x) {
      return x.id === id;
    });
    if (!existing) return;
    var planned = Math.max(
      0,
      Number((card.querySelector('[data-tc-field="plannedHours"]') || {}).value) || 0
    );
    var logged = Math.max(
      0,
      Number((card.querySelector('[data-tc-field="loggedHours"]') || {}).value) || 0
    );
    var notes = String(
      (card.querySelector('[data-tc-field="notes"]') || {}).value || ''
    ).slice(0, 500);
    var snap = await window.rtdbGet(window.rtdbRef(window.rtdb, PATHS.timeEntries + '/' + id));
    var row = snap.val() || {};
    await window.rtdbSet(
      window.rtdbRef(window.rtdb, PATHS.timeEntries + '/' + id),
      Object.assign({}, row, {
        plannedHours: planned,
        loggedHours: logged,
        notes: notes,
        updatedAt: ts()
      })
    );
    var local = agencyTimeEntries.find(function (x) {
      return x.id === id;
    });
    if (local) {
      local.plannedHours = planned;
      local.loggedHours = logged;
      local.notes = notes;
    }
    await syncLoggedTotalsFromEntries({
      projectId: existing.projectId,
      maintenanceId: existing.maintenanceId
    });
  }

  async function deleteTimeEntry(id) {
    if (!id || !rtdbReady() || typeof window.rtdbRemove !== 'function') return;
    var existing = agencyTimeEntries.find(function (x) {
      return x.id === id;
    });
    await window.rtdbRemove(window.rtdbRef(window.rtdb, PATHS.timeEntries + '/' + id));
    agencyTimeEntries = agencyTimeEntries.filter(function (x) {
      return x.id !== id;
    });
    if (existing) {
      await syncLoggedTotalsFromEntries({
        projectId: existing.projectId,
        maintenanceId: existing.maintenanceId
      });
    }
  }

  /** Ask first with the shared dialog (CwrUI), then delete. */
  async function confirmDeleteTimeEntry(id) {
    if (!id) return;
    var entry = agencyTimeEntries.find(function (x) { return x.id === id; });
    var label = entry ? (entry.clientName || 'this client') : 'this entry';
    var hoursBit = entry
      ? ' (' + formatHours(entry.plannedHours) + ' planned, ' + formatHours(entry.loggedHours) + ' logged)'
      : '';
    var ok = await window.CwrUI.confirm({
      title: 'Delete time entry?',
      message: 'Permanently delete the time entry for “' + label + '”' + hoursBit + '? This cannot be undone.',
      confirmLabel: 'Delete',
      tone: 'danger'
    });
    if (!ok || !rtdbReady()) return;
    try {
      await deleteTimeEntry(id);
      renderTimeCapacityPanel();
      window.CwrUI.toast('Time entry deleted.', { tone: 'success' });
    } catch (err) {
      console.error(err);
      window.CwrUI.toast((err && err.message) || 'Could not delete time entry.', { tone: 'error' });
    }
  }

  /**
   * Seeds the local cache with a freshly written entry, but only if the
   * timeEntries subscription has not already delivered it. Without the id check
   * the panel double-renders the row until the next full snapshot.
   */
  function addTimeEntryToCache(id, payload) {
    if (!id) return;
    var exists = agencyTimeEntries.some(function (e) {
      return e.id === id;
    });
    if (exists) return;
    agencyTimeEntries.push(normalizeTimeEntry(id, payload));
  }

  // Serialises saves. A second trigger while one is in flight would run its
  // duplicate check against pre-write state and write a second row.
  var tcAddInFlight = false;

  async function addTimeEntryFromForm() {
    if (!rtdbReady()) return;
    if (tcAddInFlight) return;
    ensureTcCalState();
    var targetEl = document.getElementById('tc-add-target');
    var plannedEl = document.getElementById('tc-add-planned');
    var loggedEl = document.getElementById('tc-add-logged');
    var target = targetEl ? String(targetEl.value || '') : '';
    if (!target) throw new Error('Choose a client.');
    var parts = target.split(':');
    var kind = parts[0] === 'maint' ? 'maint' : parts[0] === 'custom' ? 'custom' : 'build';
    var refId = parts.slice(1).join(':');
    var planned = Math.max(0, Number(plannedEl && plannedEl.value) || 0);
    var logged = Math.max(0, Number(loggedEl && loggedEl.value) || 0);
    if (planned <= 0 && logged <= 0) throw new Error('Enter planned or logged hours.');

    var clientName = '';
    var projectId = '';
    var maintenanceId = '';
    var customKey = '';
    if (kind === 'custom') {
      var bucket = getTcCustomTarget(refId);
      if (!bucket) throw new Error('Pick a valid option.');
      clientName = bucket.label;
      customKey = bucket.key;
    } else if (kind === 'build') {
      var hub = getHubById(refId);
      if (!hub || !shouldShowBuildCapacity(hub)) throw new Error('Client project not found.');
      clientName = hub.clientName || hub.title || 'Untitled';
      projectId = hub.id;
    } else {
      var m = agencyMaintenance.find(function (x) {
        return x.id === refId;
      });
      if (!m) throw new Error('Maintenance client not found.');
      clientName = m.clientName || 'Client';
      maintenanceId = m.id;
      projectId = m.projectId || '';
    }

    function matchesTarget(e) {
      return (
        e.date === tcSelectedDay &&
        e.kind === kind &&
        ((kind === 'build' && e.projectId === projectId) ||
          (kind === 'maint' && e.maintenanceId === maintenanceId) ||
          (kind === 'custom' && e.customKey === customKey))
      );
    }

    tcAddInFlight = true;
    try {
      var dup = agencyTimeEntries.find(matchesTarget);

      if (dup) {
        var snap = await window.rtdbGet(
          window.rtdbRef(window.rtdb, PATHS.timeEntries + '/' + dup.id)
        );
        var row = snap.val() || {};
        await window.rtdbSet(
          window.rtdbRef(window.rtdb, PATHS.timeEntries + '/' + dup.id),
          Object.assign({}, row, {
            plannedHours: planned,
            loggedHours: logged,
            clientName: clientName,
            updatedAt: ts()
          })
        );
        var cached = agencyTimeEntries.find(matchesTarget);
        if (cached) {
          cached.plannedHours = planned;
          cached.loggedHours = logged;
          cached.clientName = clientName;
        }
        await syncLoggedTotalsFromEntries({ projectId: projectId, maintenanceId: maintenanceId });
      } else {
        var payload = {
          date: tcSelectedDay,
          projectId: projectId,
          maintenanceId: maintenanceId,
          customKey: customKey,
          clientName: clientName,
          kind: kind,
          plannedHours: planned,
          loggedHours: logged,
          notes: '',
          createdAt: ts(),
          updatedAt: ts()
        };
        var ref = window.rtdbPush(window.rtdbRef(window.rtdb, PATHS.timeEntries));
        await window.rtdbSet(ref, payload);
        // Only seed the cache if the timeEntries snapshot has not already
        // delivered this row. The await usually resolves AFTER onValue has
        // rebuilt agencyTimeEntries, so an unconditional push appends a second
        // copy of an entry that is already there — one save, two rows on screen,
        // correct again after a reload.
        addTimeEntryToCache(ref.key, payload);
        await syncLoggedTotalsFromEntries({ projectId: projectId, maintenanceId: maintenanceId });
      }
    } finally {
      tcAddInFlight = false;
    }

    if (plannedEl) plannedEl.value = '';
    if (loggedEl) loggedEl.value = '0';
    if (typeof window.setBusinessDocSelectValue === 'function') {
      window.setBusinessDocSelectValue('tc-add-target', '', true);
    } else if (targetEl) {
      targetEl.value = '';
    }
  }

  function isTcAddDrawerOpen() {
    var drawer = document.getElementById('tc-add-drawer');
    return !!(drawer && drawer.classList.contains('is-open'));
  }

  function openTcAddDrawer() {
    ensureTcCalState();
    closeTcTimerDrawer();
    var drawer = document.getElementById('tc-add-drawer');
    var overlay = document.getElementById('tc-add-drawer-overlay');
    if (!drawer || !overlay) return;
    var subtitle = document.getElementById('tc-add-drawer-subtitle');
    if (subtitle) subtitle.textContent = formatTcDayTitle(tcSelectedDay);
    var feedback = document.getElementById('tc-add-feedback');
    if (feedback) {
      feedback.textContent = '';
      feedback.classList.remove('is-error');
    }
    syncTcAddTargetSelect(false);
    drawer.hidden = false;
    overlay.hidden = false;
    drawer.setAttribute('aria-hidden', 'false');
    overlay.setAttribute('aria-hidden', 'false');
    requestAnimationFrame(function () {
      drawer.classList.add('is-open');
      overlay.classList.add('is-open');
    });
    document.body.classList.add('tc-add-drawer-open');
    window.setTimeout(function () {
      var trigger = drawer.querySelector('.business-doc-select-trigger');
      if (trigger) {
        try {
          trigger.focus();
        } catch (fe) {}
      }
    }, 40);
  }

  function closeTcAddDrawer() {
    var drawer = document.getElementById('tc-add-drawer');
    var overlay = document.getElementById('tc-add-drawer-overlay');
    if (!drawer || !overlay) return;
    drawer.classList.remove('is-open');
    overlay.classList.remove('is-open');
    if (!isTcTimerDrawerOpen()) {
      document.body.classList.remove('tc-add-drawer-open');
    }
    window.setTimeout(function () {
      if (drawer.classList.contains('is-open')) return;
      drawer.hidden = true;
      overlay.hidden = true;
      drawer.setAttribute('aria-hidden', 'true');
      overlay.setAttribute('aria-hidden', 'true');
    }, 360);
  }

  function isTcTimerDrawerOpen() {
    var drawer = document.getElementById('tc-timer-drawer');
    return !!(drawer && drawer.classList.contains('is-open'));
  }

  function openTcTimerDrawer() {
    // Pressing "Timer" starts a session immediately — the sticky bar is the
    // only UI for it. No client picker step: pick the client when you stop.
    if (isTcTimerActive()) return;
    quickStartTcTimer('', '');
  }

  function closeTcTimerDrawer() {
    var modal = document.getElementById('tc-timer-drawer');
    if (!modal) return;
    modal.classList.remove('active');
    modal.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('tc-timer-drawer-open');
    // Keep the paused session; user can Stop & log again to assign a client,
    // or Resume (now unblocked) to keep working.
    resetTcTimerDrawerChrome();
    updateTcTimerUi();
  }

  function getOverviewSnapshot() {
    var now = Date.now();
    var PORTAL_WARN_MS = 7 * 86400000;

    var attention = [];
    agencyProjects.forEach(function (p) {
      var meta = getClientPickerMeta(p);
      var reasons = [];
      var priority = 9;
      if (meta.maintPending) {
        reasons.push('Plan pending');
        priority = Math.min(priority, 0);
      }
      if (meta.maintAwaitingPayment) {
        reasons.push('Awaiting plan payment');
        priority = Math.min(priority, 0);
      }
      if (meta.healthClass !== 'is-good') {
        var health = agencyHealthByProject[p.id];
        var healthDone = health ? healthCheckedCount(health) : 0;
        reasons.push('Health ' + healthDone + '/' + HEALTH_CHECK_KEYS.length);
        priority = Math.min(priority, meta.healthClass === '' ? 1 : 2);
      }
      if (meta.milestonesTotal && meta.milestonesPct < 40) {
        reasons.push('At risk · ' + meta.milestones + ' milestones');
        priority = Math.min(priority, 3);
      }
      if (!reasons.length) return;
      attention.push({
        id: p.id,
        clientName: p.clientName || p.title || 'Untitled',
        meta: reasons.join(' · '),
        priority: priority
      });
    });
    attention.sort(function (a, b) {
      if (a.priority !== b.priority) return a.priority - b.priority;
      return String(a.clientName).localeCompare(String(b.clientName), undefined, { sensitivity: 'base' });
    });

    var depositLeads = getDepositLeadsWithoutHub().map(function (lead) {
      var parts = [];
      if (typeof window.formatPipelineMoney === 'function') {
        parts.push(window.formatPipelineMoney(lead.value));
      }
      if (lead.company && lead.name && lead.company !== lead.name) parts.push(lead.company);
      return {
        id: lead.id,
        label: lead.name || lead.company || 'Untitled lead',
        meta: parts.length ? parts.join(' · ') : 'Ready to onboard',
        value: lead.value || 0
      };
    });

    var portals = [];
    agencyProjects.forEach(function (p) {
      var hasToken = !!(p.portalToken);
      var expires = Number(p.portalExpiresAt) || 0;
      var expired = hasToken && expires > 0 && expires < now;
      var expiring = hasToken && expires > 0 && !expired && expires - now <= PORTAL_WARN_MS;
      var status = !hasToken ? 'missing' : expired ? 'expired' : expiring ? 'expiring' : 'active';
      if (status === 'active') return;
      var meta =
        status === 'missing'
          ? 'No portal link'
          : status === 'expired'
            ? 'Link expired'
            : 'Expires soon';
      portals.push({
        id: p.id,
        clientName: p.clientName || p.title || 'Untitled',
        status: status,
        meta: meta,
        priority: status === 'expired' ? 0 : status === 'missing' ? 1 : 2
      });
    });
    portals.sort(function (a, b) {
      if (a.priority !== b.priority) return a.priority - b.priority;
      return String(a.clientName).localeCompare(String(b.clientName), undefined, { sensitivity: 'base' });
    });

    return {
      projects: agencyProjects.map(function (p) {
        return {
          id: p.id,
          clientName: p.clientName,
          clientEmail: p.clientEmail || '',
          title: p.title,
          portalToken: p.portalToken || '',
          milestones: p.milestones || []
        };
      }),
      // Retainers = active, paid plans only. A portal plan request that hasn't been paid
      // (or a declined plan) isn't a retainer; it's flagged under attention instead.
      maintenance: agencyMaintenance.filter(function (m) {
        return m.effectivePlanStatus === 'active' && m.paymentStatus !== 'awaiting';
      }).map(function (m) {
        return {
          clientName: m.clientName,
          renewalDate: m.renewalDate,
          hoursIncluded: m.hoursIncluded,
          hoursUsed: m.hoursUsed
        };
      }),
      attention: attention,
      depositLeads: depositLeads,
      portals: portals,
      studioCosts: {
        monthly: getStudioCostsSummary().monthly,
        renewals: agencyStudioCosts
          .filter(function (row) {
            if (row.status !== 'active') return false;
            var days = studioCostDaysUntilRenewal(row.renewalDate);
            return days != null && days <= 30;
          })
          .map(function (row) {
            return {
              name: row.name,
              renewalDate: row.renewalDate,
              days: studioCostDaysUntilRenewal(row.renewalDate),
              amount: row.amount,
              billingCycle: row.billingCycle
            };
          })
      }
    };
  }

  window.AgencyTools = {
    subscribe: subscribeAgencyData,
    unsubscribe: unsubscribeAgencyData,
    refresh: fetchAgencyProjectsOnce,
    refreshFirebaseHealth: refreshFirebaseHealthPanel,
    refreshClientProjects: refreshClientProjectsWorkspace,
    refreshClientProjectsPicker: renderClientProjectsPickerList,
    openClientProject: openClientProjectWorkspace,
    closeClientDrawer: closeCpClientDrawer,
    isClientDrawerOpen: isCpClientDrawerOpen,
    getOverviewSnapshot: getOverviewSnapshot,
    getOpenTicketCount: getOpenTicketCount,
    refreshStudioCosts: renderStudioCostsTable,
    refreshTimeCapacity: renderTimeCapacityPanel,
    syncPlannerSelectedDay: syncPlannerSelectedDay,
    getDayHoursMap: getTcDayHoursMap,
    handlePlannerAction: handlePlannerAction,
    openTimerPanel: openTcTimerPanel,
    closeTimerPanel: closeTcTimerPanel,
    getHubByLeadId: function (leadId) {
      if (!leadId) return null;
      return agencyProjects.find(function (p) { return p.leadId === leadId; }) || null;
    },
    clientPortalUrl: clientPortalUrl,
    deliveryStageLabel: deliveryStageLabel,
    openProjectHub: function (leadId) {
      var existing = agencyProjects.find(function (p) { return p.leadId === leadId; });
      if (existing) openClientProjectWorkspace(existing.id);
      else if (typeof window.findPipelineLead === 'function') {
        var lead = window.findPipelineLead(leadId);
        if (lead) createHubFromLead(lead);
      }
    },
    openNewClient: openNewClientModal,
    createHubFromLead: createHubFromLead,
    linkHubToPortfolio: linkHubToPortfolio
  };

  function init() {
    initTemplateMatcher();
    initProjectHub();
    initCaseStudyGenerator();
    initMaintenance();
    initContentRepurposing();
    initReferrals();
    initStudioCosts();
    initStudioDocs();
    initFirebaseHealth();
    initClientProjects();
    initTimeCapacity();

    document.addEventListener('adminSessionReady', function (e) {
      if (e.detail && e.detail.isAdmin) subscribeAgencyData();
      else unsubscribeAgencyData();
    });

    // Auth may finish before this init runs; subscribe again if already signed in.
    if (isAdmin()) subscribeAgencyData();
    else if (window.currentUser && window.currentUser.role === 'admin') subscribeAgencyData();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
