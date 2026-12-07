/**
 * Call booking picker — Hire Me post-submit step + standalone /schedule page.
 * Lead identity: query params → on-page name/email → hireme_inquiry (Hire Me only).
 * Uses window.sendPortfolioEmailRequest for booking_confirmation emails.
 */
(function () {
  'use strict';

  var PATH_AVAILABILITY = 'agencyAvailability/config';
  var PATH_BOOKED_SLOTS = 'agencyBookedSlots';
  var PATH_BOOKINGS = 'agencyBookings';
  var BOOKING_STORAGE_KEY = 'hireme_booking';
  var DAY_IDS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
  var MAX_LOOKAHEAD_DAYS = 60;
  var MIN_LEAD_MINUTES = 60;
  // Start times are spaced at least this far apart, so a 15-min call
  // doesn't fill a day with 30+ buttons. Override with availability.slotStepMin.
  var MIN_SLOT_STEP_MIN = 30;
  var DEFAULT_BUSINESS_TZ = 'America/Los_Angeles';

  /** ms to add to a UTC instant to get wall-clock time in `tz` at that instant. */
  function tzOffsetMs(tz, utcMs) {
    var parts = {};
    new Intl.DateTimeFormat('en-US', {
      timeZone: tz, hourCycle: 'h23',
      year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', second: '2-digit'
    }).formatToParts(new Date(utcMs)).forEach(function (p) { parts[p.type] = p.value; });
    var asUtc = Date.UTC(+parts.year, +parts.month - 1, +parts.day,
      (+parts.hour) % 24, +parts.minute, +parts.second);
    return asUtc - utcMs;
  }

  /** The instant when the wall clock in `tz` reads y-mo-d h:mi. Falls back to the viewer's clock. */
  function zonedTime(tz, y, mo, d, h, mi) {
    try {
      var guess = Date.UTC(y, mo, d, h, mi);
      var off = tzOffsetMs(tz, guess);
      var t = guess - off;
      var off2 = tzOffsetMs(tz, t);
      if (off2 !== off) t = guess - off2;
      return new Date(t);
    } catch (e) {
      return new Date(y, mo, d, h, mi);
    }
  }

  function zonedParts(tz, date) {
    try {
      var parts = {};
      new Intl.DateTimeFormat('en-US', {
        timeZone: tz, hourCycle: 'h23',
        year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit'
      }).formatToParts(date).forEach(function (p) { parts[p.type] = p.value; });
      return { y: +parts.year, mo: +parts.month - 1, d: +parts.day, h: (+parts.hour) % 24, mi: +parts.minute };
    } catch (e) {
      return { y: date.getFullYear(), mo: date.getMonth(), d: date.getDate(), h: date.getHours(), mi: date.getMinutes() };
    }
  }

  /** Short name of the viewer's own time zone, e.g. "PST" or "GMT-5". */
  function viewerTzLabel() {
    try {
      var part = new Intl.DateTimeFormat(undefined, { timeZoneName: 'short' })
        .formatToParts(new Date()).filter(function (p) { return p.type === 'timeZoneName'; })[0];
      return part ? part.value : '';
    } catch (e) {
      return '';
    }
  }

  function rtdbReady() {
    return !!(window.rtdb && window.rtdbRef && window.rtdbGet && window.rtdbSet);
  }

  function pad2(n) {
    return n < 10 ? '0' + n : String(n);
  }

  function dayKeyFor(d) {
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }

  /** Keys are in the business time zone so every visitor writes the same key for a slot. */
  function slotKeyFor(d, tz) {
    var p = zonedParts(tz || DEFAULT_BUSINESS_TZ, d);
    return p.y + '-' + pad2(p.mo + 1) + '-' + pad2(p.d) + 'T' + pad2(p.h) + '-' + pad2(p.mi);
  }

  function formatSlotTime(d) {
    return d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
  }

  function formatSlotFull(d) {
    return d.toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' }) +
      ' at ' + formatSlotTime(d);
  }

  function today0() {
    var d = new Date();
    d.setHours(0, 0, 0, 0);
    return d;
  }

  function isWithinLookahead(date) {
    var diffDays = Math.round((date.getTime() - today0().getTime()) / 86400000);
    return diffDays >= 0 && diffDays <= MAX_LOOKAHEAD_DAYS;
  }

  function escapeHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function getHireMeInquiry() {
    try {
      var raw = localStorage.getItem('hireme_inquiry');
      if (!raw) return null;
      var parsed = JSON.parse(raw);
      if (!parsed || !parsed.name || !parsed.email) return null;
      return parsed;
    } catch (e) {
      return null;
    }
  }

  function saveBookingToStorage(data) {
    try {
      localStorage.setItem(BOOKING_STORAGE_KEY, JSON.stringify(data));
    } catch (e) {}
  }

  function getSavedBooking() {
    try {
      var raw = localStorage.getItem(BOOKING_STORAGE_KEY);
      if (!raw) return null;
      var parsed = JSON.parse(raw);
      if (!parsed || !parsed.callTypeLabel || !parsed.startISO) return null;
      return parsed;
    } catch (e) {
      return null;
    }
  }

  function readQueryLead() {
    try {
      var params = new URLSearchParams(window.location.search || '');
      return {
        name: String(params.get('name') || '').trim(),
        email: String(params.get('email') || '').trim(),
        hubId: String(params.get('hub') || '').trim(),
        type: String(params.get('type') || '').trim()
      };
    } catch (e) {
      return { name: '', email: '', hubId: '', type: '' };
    }
  }

  function publicOrigin() {
    return String(window.PORTFOLIO_PUBLIC_ORIGIN || window.location.origin || '')
      .replace(/\/$/, '');
  }

  /**
   * Build invite URL for Admin emails / hub actions.
   * @param {{ name?: string, email?: string, hubId?: string, type?: string }} [opts]
   */
  function buildScheduleInviteUrl(opts) {
    opts = opts || {};
    var url = publicOrigin() + '/schedule';
    var params = new URLSearchParams();
    if (opts.name) params.set('name', String(opts.name).trim());
    if (opts.email) params.set('email', String(opts.email).trim());
    if (opts.hubId) params.set('hub', String(opts.hubId).trim());
    if (opts.type) params.set('type', String(opts.type).trim());
    var qs = params.toString();
    return qs ? url + '?' + qs : url;
  }

  window.buildScheduleInviteUrl = buildScheduleInviteUrl;

  async function fetchAgencyCallTypes() {
    if (!rtdbReady()) return [];
    try {
      var snap = await window.rtdbGet(window.rtdbRef(window.rtdb, PATH_AVAILABILITY));
      var val = snap.val();
      return Array.isArray(val && val.callTypes) ? val.callTypes.filter(function (ct) {
        return ct && ct.id;
      }) : [];
    } catch (e) {
      console.warn('fetchAgencyCallTypes failed', e);
      return [];
    }
  }

  window.fetchAgencyCallTypes = fetchAgencyCallTypes;

  async function getDefaultScheduleCallType() {
    var types = await fetchAgencyCallTypes();
    return types.length ? types[0] : null;
  }

  window.getDefaultScheduleCallType = getDefaultScheduleCallType;

  /**
   * @param {object} cfg
   * @param {'hire_me'|'schedule'} cfg.source
   * @param {boolean} [cfg.allowHireMeInquiry]
   * @param {boolean} [cfg.autoOpen]
   * @param {boolean} [cfg.showSkip]
   * @param {HTMLElement|null} cfg.bookingStep
   * @param {HTMLElement|null} cfg.pickerWrap
   * @param {HTMLElement|null} cfg.confirmedWrap
   * @param {HTMLElement|null} cfg.confirmedText
   * @param {HTMLElement|null} cfg.typesContainer
   * @param {HTMLElement|null} cfg.selectedTypeWrap
   * @param {HTMLElement|null} cfg.selectedTypeLabelEl
   * @param {HTMLElement|null} cfg.changeTypeBtn
   * @param {HTMLElement|null} cfg.slotsWrap
   * @param {HTMLElement|null} cfg.calMonthEl
   * @param {HTMLElement|null} cfg.calPrevBtn
   * @param {HTMLElement|null} cfg.calNextBtn
   * @param {HTMLElement|null} cfg.calGridEl
   * @param {HTMLElement|null} cfg.slotGridEl
   * @param {HTMLElement|null} cfg.emptyMsgEl
   * @param {HTMLElement|null} cfg.confirmRowEl
   * @param {HTMLElement|null} cfg.selectedLabelEl
   * @param {HTMLElement|null} cfg.confirmBtn
   * @param {HTMLElement|null} [cfg.skipBtn]
   * @param {HTMLElement|null} [cfg.scheduleBtn]
   * @param {HTMLInputElement|null} [cfg.nameInput]
   * @param {HTMLInputElement|null} [cfg.emailInput]
   */
  // Public bookings (Hire Me, /schedule) don't choose a call type: they book a plain call
  // and Ruben decides what kind of meeting it is. Admin invite links (?type=…) still lock
  // to their type, and surfaces that pass cfg.pickType: true (client portal) keep the picker.
  var PUBLIC_CALL = { id: 'call', label: 'Call', durationMin: 30 };

  function callPhrase(label) {
    var l = String(label || '').trim();
    return (!l || l === PUBLIC_CALL.label) ? 'a call' : l;
  }

  function createBookingController(cfg) {
    if (!cfg || !cfg.bookingStep || !cfg.typesContainer || !cfg.confirmBtn) return null;
    var pickType = !!cfg.pickType;

    var state = {
      loaded: false,
      availability: null,
      bookedRanges: [],
      callTypeId: null,
      selectedCallType: null,
      durationMin: 30,
      calendarMonth: null,
      activeDate: null,
      selectedSlot: null,
      inviteLocked: false
    };

    function formatCallTypeShort(ct) {
      if (!ct) return 'Call';
      var label = String(ct.label || 'Call').trim() || 'Call';
      var mins = Number(ct.durationMin);
      if (!isNaN(mins) && mins > 0 && !/\d+\s*min/i.test(label)) {
        return label + ' · ' + mins + ' min';
      }
      return label;
    }

    function hasCompleteInviteParams() {
      if (cfg.source !== 'schedule') return false;
      var q = readQueryLead();
      return !!(q.name && q.email && q.type);
    }

    function setInviteLockedUi(locked, callType) {
      state.inviteLocked = !!locked;
      var identityWrap = cfg.identityWrap || document.getElementById('schedule-identity-fields');
      var summaryWrap = cfg.inviteSummaryEl || document.getElementById('schedule-invite-summary');
      var summaryText = cfg.inviteSummaryTextEl || document.getElementById('schedule-invite-summary-text');
      var leadEl = cfg.leadTextEl || document.getElementById('schedule-booking-lead');
      var titleEl = cfg.titleEl || document.getElementById('schedule-booking-title');

      if (identityWrap) identityWrap.hidden = !!locked;
      if (summaryWrap) summaryWrap.hidden = !locked;

      if (cfg.nameInput) {
        cfg.nameInput.readOnly = !!locked;
        cfg.nameInput.tabIndex = locked ? -1 : 0;
      }
      if (cfg.emailInput) {
        cfg.emailInput.readOnly = !!locked;
        cfg.emailInput.tabIndex = locked ? -1 : 0;
      }

      if (locked) {
        var q = readQueryLead();
        var name = (cfg.nameInput && cfg.nameInput.value.trim()) || q.name;
        var email = (cfg.emailInput && cfg.emailInput.value.trim()) || q.email;
        var typeLabel = formatCallTypeShort(callType);
        if (summaryText) {
          summaryText.textContent = name + ' · ' + email + ' · ' + typeLabel;
        }
        if (titleEl) titleEl.textContent = 'Pick a date & time';
        if (leadEl) leadEl.textContent = 'Your details are set from the invite — choose an open slot below.';
        if (cfg.typesContainer) cfg.typesContainer.hidden = true;
        if (cfg.selectedTypeWrap) cfg.selectedTypeWrap.hidden = true;
        if (cfg.changeTypeBtn) cfg.changeTypeBtn.hidden = true;
      } else {
        if (summaryText) summaryText.textContent = '';
        if (titleEl) titleEl.textContent = 'Pick a time to talk';
        if (leadEl) leadEl.textContent = pickType
          ? 'Choose a call type and slot below. Confirmation goes to the email you enter.'
          : 'Pick a day and time below. Confirmation goes to the email you enter.';
        if (cfg.changeTypeBtn) cfg.changeTypeBtn.hidden = !pickType;
      }
    }

    function getLeadIdentity() {
      var q = readQueryLead();
      var name = '';
      var email = '';
      if (cfg.nameInput) name = String(cfg.nameInput.value || '').trim();
      if (cfg.emailInput) email = String(cfg.emailInput.value || '').trim();
      if (!name && q.name) name = q.name;
      if (!email && q.email) email = q.email;
      var hubId = q.hubId || '';

      if (cfg.allowHireMeInquiry) {
        var inquiry = getHireMeInquiry();
        if (inquiry) {
          if (!name) name = String(inquiry.name || '').trim();
          if (!email) email = String(inquiry.email || '').trim();
          if (name && email) {
            return {
              name: name,
              email: email,
              project_type: inquiry.project_type || '',
              budget: inquiry.budget || '',
              hubId: hubId,
              source: cfg.source || 'hire_me'
            };
          }
        }
      }

      if (!name || !email) return null;
      return {
        name: name,
        email: email,
        project_type: '',
        budget: '',
        hubId: hubId,
        source: cfg.source || 'schedule'
      };
    }

    function applyQueryPrefill() {
      var q = readQueryLead();
      if (cfg.nameInput && q.name) cfg.nameInput.value = q.name;
      if (cfg.emailInput && q.email) cfg.emailInput.value = q.email;
    }

    async function loadAvailability() {
      var snap = await window.rtdbGet(window.rtdbRef(window.rtdb, PATH_AVAILABILITY));
      return snap.val();
    }

    async function loadBookedRanges() {
      var snap = await window.rtdbGet(window.rtdbRef(window.rtdb, PATH_BOOKED_SLOTS));
      var val = snap.val();
      if (!val || typeof val !== 'object') return [];
      return Object.keys(val).map(function (k) {
        var row = val[k] || {};
        return { start: new Date(row.startISO), end: new Date(row.endISO) };
      }).filter(function (r) {
        return !isNaN(r.start.getTime()) && !isNaN(r.end.getTime());
      });
    }

    function overlaps(startA, endA, startB, endB) {
      return startA < endB && startB < endA;
    }

    function hideConfirmRow() {
      if (!cfg.confirmRowEl) return;
      cfg.confirmRowEl.classList.remove('is-visible');
      cfg.confirmRowEl.hidden = true;
    }

    function showConfirmRow() {
      if (!cfg.confirmRowEl) return;
      cfg.confirmRowEl.hidden = false;
      cfg.confirmRowEl.classList.remove('is-visible');
      requestAnimationFrame(function () {
        requestAnimationFrame(function () {
          cfg.confirmRowEl.classList.add('is-visible');
        });
      });
    }

    function getDaySlots(date, durationMin) {
      var availability = state.availability;
      if (!availability) return [];
      var windows = Array.isArray(availability.weeklyWindows) ? availability.weeklyWindows : [];
      var blocked = Array.isArray(availability.blockedDates) ? availability.blockedDates : [];
      var dKey = dayKeyFor(date);
      if (blocked.indexOf(dKey) !== -1) return [];
      var dayId = DAY_IDS[date.getDay()];
      var dayWindows = windows.filter(function (w) { return w && w.day === dayId; });
      if (!dayWindows.length) return [];

      var now = new Date();
      var earliest = new Date(now.getTime() + MIN_LEAD_MINUTES * 60000);
      var tz = businessTz();
      var stepMin = Math.max(durationMin, Number(availability.slotStepMin) || MIN_SLOT_STEP_MIN);
      var slots = [];
      dayWindows.forEach(function (w) {
        var startParts = String(w.start || '').split(':');
        var endParts = String(w.end || '').split(':');
        if (startParts.length < 2 || endParts.length < 2) return;
        // Windows are set in the business time zone (admin Bookings tab), not the visitor's.
        var cursor = zonedTime(tz, date.getFullYear(), date.getMonth(), date.getDate(),
          parseInt(startParts[0], 10), parseInt(startParts[1], 10));
        var windowEnd = zonedTime(tz, date.getFullYear(), date.getMonth(), date.getDate(),
          parseInt(endParts[0], 10), parseInt(endParts[1], 10));
        while (cursor.getTime() + durationMin * 60000 <= windowEnd.getTime()) {
          var slotEnd = new Date(cursor.getTime() + durationMin * 60000);
          if (cursor >= earliest) {
            var conflict = state.bookedRanges.some(function (r) {
              return overlaps(cursor, slotEnd, r.start, r.end);
            });
            if (!conflict) slots.push({ start: new Date(cursor), end: new Date(slotEnd) });
          }
          cursor = new Date(cursor.getTime() + stepMin * 60000);
        }
      });
      slots.sort(function (a, b) { return a.start - b.start; });
      return slots;
    }

    function businessTz() {
      var tz = state.availability && state.availability.timezone;
      return (typeof tz === 'string' && tz.trim()) ? tz.trim() : DEFAULT_BUSINESS_TZ;
    }

    function findFirstAvailableDate(durationMin) {
      var today = today0();
      for (var i = 0; i <= MAX_LOOKAHEAD_DAYS; i++) {
        var d = new Date(today.getFullYear(), today.getMonth(), today.getDate() + i);
        if (getDaySlots(d, durationMin).length) return d;
      }
      return null;
    }

    function renderCallTypes(availability) {
      cfg.typesContainer.innerHTML = '';
      var types = Array.isArray(availability.callTypes) ? availability.callTypes : [];
      types.forEach(function (ct) {
        var card = document.createElement('button');
        card.type = 'button';
        card.className = 'hire-booking-type-card';
        card.setAttribute('role', 'radio');
        card.setAttribute('aria-checked', 'false');
        card.innerHTML =
          '<span class="hire-booking-type-label">' + escapeHtml(ct.label || 'Call') + '</span>' +
          '<span class="hire-booking-type-duration">' + (ct.durationMin || 30) + ' min</span>';
        card.addEventListener('click', function () {
          selectCallType(ct);
          cfg.typesContainer.querySelectorAll('.hire-booking-type-card').forEach(function (el) {
            el.classList.remove('is-selected');
            el.setAttribute('aria-checked', 'false');
          });
          card.classList.add('is-selected');
          card.setAttribute('aria-checked', 'true');
        });
        cfg.typesContainer.appendChild(card);
      });
    }

    function showTypeStep() {
      if (state.inviteLocked || !pickType) return;
      state.callTypeId = null;
      state.selectedCallType = null;
      state.selectedSlot = null;
      cfg.typesContainer.hidden = false;
      if (cfg.selectedTypeWrap) cfg.selectedTypeWrap.hidden = true;
      if (cfg.slotsWrap) cfg.slotsWrap.hidden = true;
      if (cfg.emptyMsgEl) cfg.emptyMsgEl.hidden = true;
      hideConfirmRow();
      cfg.typesContainer.querySelectorAll('.hire-booking-type-card').forEach(function (el) {
        el.classList.remove('is-selected');
        el.setAttribute('aria-checked', 'false');
      });
    }

    function selectCallType(ct, options) {
      options = options || {};
      state.callTypeId = ct.id;
      state.selectedCallType = ct;
      state.durationMin = Number(ct.durationMin) || 30;
      state.selectedSlot = null;
      hideConfirmRow();

      cfg.typesContainer.hidden = true;
      if (state.inviteLocked || options.lockInvite) {
        if (cfg.selectedTypeWrap) cfg.selectedTypeWrap.hidden = true;
        if (cfg.changeTypeBtn) cfg.changeTypeBtn.hidden = true;
        setInviteLockedUi(true, ct);
      } else if (!pickType) {
        if (cfg.selectedTypeWrap) cfg.selectedTypeWrap.hidden = true;
        if (cfg.changeTypeBtn) cfg.changeTypeBtn.hidden = true;
      } else {
        if (cfg.selectedTypeLabelEl) {
          cfg.selectedTypeLabelEl.textContent = ct.label + ' · ' + (Number(ct.durationMin) || 30) + ' min';
        }
        if (cfg.selectedTypeWrap) cfg.selectedTypeWrap.hidden = false;
        if (cfg.changeTypeBtn) cfg.changeTypeBtn.hidden = false;
      }

      var firstAvail = findFirstAvailableDate(state.durationMin);
      if (!firstAvail) {
        if (cfg.slotsWrap) cfg.slotsWrap.hidden = true;
        if (cfg.emptyMsgEl) {
          cfg.emptyMsgEl.hidden = false;
          cfg.emptyMsgEl.textContent = 'No open times in the next couple months — no worries, I’ll follow up by email.';
        }
        return;
      }
      if (cfg.emptyMsgEl) cfg.emptyMsgEl.hidden = true;
      if (cfg.slotsWrap) cfg.slotsWrap.hidden = false;
      state.calendarMonth = new Date(firstAvail.getFullYear(), firstAvail.getMonth(), 1);
      state.activeDate = firstAvail;
      renderCalendar();
      renderSlotGrid();
    }

    function selectDate(date) {
      state.activeDate = date;
      state.selectedSlot = null;
      hideConfirmRow();
      renderCalendar();
      renderSlotGrid();
    }

    function renderCalendar() {
      if (!cfg.calGridEl || !cfg.calMonthEl) return;
      var month = state.calendarMonth;
      var year = month.getFullYear();
      var mo = month.getMonth();
      cfg.calMonthEl.textContent = month.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
      cfg.calGridEl.innerHTML = '';

      var firstWeekday = new Date(year, mo, 1).getDay();
      var daysInMonth = new Date(year, mo + 1, 0).getDate();
      var today = today0();
      var todayKey = dayKeyFor(today);
      var activeKey = state.activeDate ? dayKeyFor(state.activeDate) : null;

      for (var i = 0; i < firstWeekday; i++) {
        var blank = document.createElement('span');
        blank.className = 'hire-booking-cal-cell hire-booking-cal-cell--empty';
        cfg.calGridEl.appendChild(blank);
      }

      for (var d = 1; d <= daysInMonth; d++) {
        var date = new Date(year, mo, d);
        var dKey = dayKeyFor(date);
        var inWindow = isWithinLookahead(date);
        var hasSlots = inWindow && getDaySlots(date, state.durationMin).length > 0;
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'hire-booking-cal-cell hire-booking-cal-day';
        if (hasSlots) btn.classList.add('has-slots');
        else btn.classList.add('is-disabled');
        if (dKey === activeKey) btn.classList.add('is-selected');
        if (dKey === todayKey) btn.classList.add('is-today');
        btn.textContent = String(d);
        btn.disabled = !hasSlots;
        btn.setAttribute('role', 'gridcell');
        if (hasSlots) {
          btn.addEventListener('click', (function (dt) {
            return function () { selectDate(dt); };
          })(date));
        }
        cfg.calGridEl.appendChild(btn);
      }

      var todayMonthStart = new Date(today.getFullYear(), today.getMonth(), 1);
      if (cfg.calPrevBtn) cfg.calPrevBtn.disabled = month.getTime() <= todayMonthStart.getTime();
      var nextMonthStart = new Date(year, mo + 1, 1);
      if (cfg.calNextBtn) cfg.calNextBtn.disabled = !isWithinLookahead(nextMonthStart);
    }

    function renderSlotGrid() {
      if (!cfg.slotGridEl) return;
      cfg.slotGridEl.innerHTML = '';
      if (!state.activeDate) return;
      var slots = getDaySlots(state.activeDate, state.durationMin);
      if (!slots.length) return;

      var tzLabel = viewerTzLabel();
      if (tzLabel) {
        var tzNote = document.createElement('p');
        tzNote.className = 'hire-booking-tz-note';
        tzNote.textContent = 'Times shown in your time zone (' + tzLabel + ')';
        cfg.slotGridEl.appendChild(tzNote);
      }

      // Group by the hour the visitor sees, so the list reads Morning / Afternoon / Evening.
      var groups = [
        { label: 'Morning', test: function (h) { return h < 12; } },
        { label: 'Afternoon', test: function (h) { return h >= 12 && h < 17; } },
        { label: 'Evening', test: function (h) { return h >= 17; } }
      ];
      groups.forEach(function (g) {
        var inGroup = slots.filter(function (s) { return g.test(s.start.getHours()); });
        if (!inGroup.length) return;
        var section = document.createElement('div');
        section.className = 'hire-booking-slot-group';
        var heading = document.createElement('p');
        heading.className = 'hire-booking-slot-group-label';
        heading.textContent = g.label;
        var row = document.createElement('div');
        row.className = 'hire-booking-slot-row';
        section.appendChild(heading);
        section.appendChild(row);
        cfg.slotGridEl.appendChild(section);
        inGroup.forEach(function (slot) { row.appendChild(buildSlotChip(slot)); });
      });
    }

    function buildSlotChip(slot) {
        var chip = document.createElement('button');
        chip.type = 'button';
        chip.className = 'hire-booking-slot';
        chip.textContent = formatSlotTime(slot.start);
        chip.addEventListener('click', function () {
          state.selectedSlot = slot;
          cfg.slotGridEl.querySelectorAll('.hire-booking-slot').forEach(function (el) {
            el.classList.remove('is-selected');
          });
          chip.classList.add('is-selected');
          if (cfg.selectedLabelEl) {
            cfg.selectedLabelEl.innerHTML = '<strong>' + escapeHtml(state.selectedCallType.label) + '</strong> · ' +
              escapeHtml(formatSlotFull(slot.start));
          }
          showConfirmRow();
        });
        return chip;
    }

    async function confirmBooking() {
      var lead = getLeadIdentity();
      if (!lead) {
        if (cfg.nameInput || cfg.emailInput) {
          alert('Please enter your name and email so I can send the confirmation.');
          if (cfg.nameInput && !cfg.nameInput.value.trim()) cfg.nameInput.focus();
          else if (cfg.emailInput) cfg.emailInput.focus();
        } else {
          alert('Something went wrong finding your inquiry details — please try again from the form.');
        }
        return;
      }
      var slot = state.selectedSlot;
      var ct = state.selectedCallType;
      if (!slot || !ct) return;

      cfg.confirmBtn.disabled = true;
      cfg.confirmBtn.innerHTML = '<ion-icon name="hourglass" aria-hidden="true"></ion-icon><span>Booking…</span>';

      var slotKey = slotKeyFor(slot.start, businessTz());
      var startISO = slot.start.toISOString();
      var endISO = slot.end.toISOString();

      try {
        await window.rtdbSet(window.rtdbRef(window.rtdb, PATH_BOOKED_SLOTS + '/' + slotKey), {
          startISO: startISO,
          endISO: endISO
        });
      } catch (e) {
        state.bookedRanges.push({ start: slot.start, end: slot.end });
        selectCallType(ct);
        cfg.confirmBtn.disabled = false;
        cfg.confirmBtn.innerHTML = '<ion-icon name="checkmark-outline" aria-hidden="true"></ion-icon><span>Confirm booking</span>';
        alert('That time was just taken — pick another one.');
        return;
      }

      var bookingId = 'bkg_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 8);
      var bookingPayload = {
        name: lead.name,
        email: lead.email,
        callTypeId: String(ct.id || ct.label || 'call'),
        callTypeLabel: ct.label || 'Call',
        durationMin: Number(ct.durationMin) || 30,
        startISO: startISO,
        endISO: endISO,
        leadProjectType: lead.project_type || '',
        leadBudget: lead.budget || '',
        createdAt: new Date().toISOString(),
        slotKey: slotKey,
        source: lead.source || cfg.source || 'hire_me'
      };
      if (lead.hubId) bookingPayload.hubId = lead.hubId;

      try {
        await window.rtdbSet(window.rtdbRef(window.rtdb, PATH_BOOKINGS + '/' + bookingId), bookingPayload);
      } catch (e) {
        console.warn('Failed to save booking record', e);
        alert('Your time is reserved, but saving the booking details failed. Please email me so I can confirm manually.');
      }

      var emailFailed = false;
      try {
        if (typeof window.sendPortfolioEmailRequest === 'function') {
          await window.sendPortfolioEmailRequest({
            type: 'booking_confirmation',
            // The server reads name, email, and time from agencyBookings/<id>.
            payload: {
              booking_id: bookingId,
              start_display: formatSlotFull(slot.start),
              timezone_label: (state.availability && state.availability.timezone) || ''
            }
          });
        }
      } catch (e) {
        console.warn('Booking confirmation email failed', e);
        emailFailed = true;
      }

      if (cfg.pickerWrap) cfg.pickerWrap.hidden = true;
      if (cfg.confirmedWrap) cfg.confirmedWrap.hidden = false;
      if (cfg.confirmedText) {
        cfg.confirmedText.textContent = 'You’re set for ' + callPhrase(ct.label) + ' on ' + formatSlotFull(slot.start) + '.' +
          (emailFailed
            ? ' I couldn’t send a confirmation email just now, but you’re on the calendar — I’ll follow up directly.'
            : ' A confirmation is on its way to ' + lead.email + '.');
      }
      state.loaded = true;
      saveBookingToStorage({
        callTypeLabel: ct.label,
        startISO: startISO,
        email: lead.email,
        source: bookingPayload.source
      });
    }

    function restoreConfirmedFromStorage() {
      var saved = getSavedBooking();
      if (!saved) return false;
      if (cfg.source === 'hire_me' && saved.source && saved.source !== 'hire_me') return false;
      if (cfg.source === 'schedule' && saved.source !== 'schedule') return false;
      cfg.bookingStep.hidden = false;
      cfg.bookingStep.classList.remove('hire-form-submitted--animating');
      requestAnimationFrame(function () {
        requestAnimationFrame(function () {
          cfg.bookingStep.classList.add('hire-form-submitted--animating');
        });
      });
      if (cfg.pickerWrap) cfg.pickerWrap.hidden = true;
      if (cfg.confirmedWrap) cfg.confirmedWrap.hidden = false;
      if (cfg.confirmedText) {
        cfg.confirmedText.textContent = 'You’re set for ' + callPhrase(saved.callTypeLabel) + ' on ' +
          formatSlotFull(new Date(saved.startISO)) + '. A confirmation was sent to ' + saved.email + '.';
      }
      state.loaded = true;
      return true;
    }

    async function openBookingStep() {
      applyQueryPrefill();
      cfg.bookingStep.hidden = false;
      cfg.bookingStep.classList.remove('hire-form-submitted--animating');
      requestAnimationFrame(function () {
        requestAnimationFrame(function () {
          cfg.bookingStep.classList.add('hire-form-submitted--animating');
        });
      });
      if (cfg.source !== 'schedule') {
        cfg.bookingStep.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' });
      }

      if (state.loaded) return;
      if (!rtdbReady()) {
        if (cfg.emptyMsgEl) {
          cfg.emptyMsgEl.hidden = false;
          cfg.emptyMsgEl.textContent = 'Scheduling isn’t available right now — no worries, I’ll follow up by email.';
        }
        return;
      }
      try {
        var availability = await loadAvailability();
        if (!availability || !Array.isArray(availability.callTypes) || !availability.callTypes.length) {
          if (cfg.emptyMsgEl) {
            cfg.emptyMsgEl.hidden = false;
            cfg.emptyMsgEl.textContent = 'Scheduling isn’t set up yet — no worries, I’ll follow up by email.';
          }
          return;
        }
        state.availability = availability;
        state.bookedRanges = await loadBookedRanges();
        state.loaded = true;
        if (cfg.pickerWrap) cfg.pickerWrap.hidden = false;
        if (cfg.confirmedWrap) cfg.confirmedWrap.hidden = true;

        var preTypeId = readQueryLead().type || cfg.preselectTypeId || '';
        var types = Array.isArray(availability.callTypes) ? availability.callTypes : [];
        var preCt = null;
        if (preTypeId) {
          for (var ti = 0; ti < types.length; ti++) {
            if (String(types[ti].id) === String(preTypeId)) {
              preCt = types[ti];
              break;
            }
          }
        }

        var lockInvite = hasCompleteInviteParams() && !!preCt;
        if (lockInvite) {
          setInviteLockedUi(true, preCt);
          selectCallType(preCt, { lockInvite: true });
        } else if (!pickType) {
          setInviteLockedUi(false, null);
          cfg.typesContainer.hidden = true;
          selectCallType(preCt || PUBLIC_CALL);
        } else {
          setInviteLockedUi(false, null);
          renderCallTypes(availability);
          if (preCt) {
            selectCallType(preCt);
            var cards = cfg.typesContainer.querySelectorAll('.hire-booking-type-card');
            for (var ci = 0; ci < types.length && ci < cards.length; ci++) {
              if (String(types[ci].id) === String(preCt.id)) {
                cards[ci].classList.add('is-selected');
                cards[ci].setAttribute('aria-checked', 'true');
              }
            }
          }
        }
      } catch (e) {
        console.warn('Failed to load availability', e);
        if (cfg.emptyMsgEl) {
          cfg.emptyMsgEl.hidden = false;
          cfg.emptyMsgEl.textContent = 'Couldn’t load open times right now — no worries, I’ll follow up by email.';
        }
      }
    }

    cfg.confirmBtn.addEventListener('click', confirmBooking);
    if (cfg.changeTypeBtn) {
      cfg.changeTypeBtn.addEventListener('click', showTypeStep);
    }
    if (cfg.calPrevBtn) {
      cfg.calPrevBtn.addEventListener('click', function () {
        state.calendarMonth = new Date(state.calendarMonth.getFullYear(), state.calendarMonth.getMonth() - 1, 1);
        renderCalendar();
      });
    }
    if (cfg.calNextBtn) {
      cfg.calNextBtn.addEventListener('click', function () {
        state.calendarMonth = new Date(state.calendarMonth.getFullYear(), state.calendarMonth.getMonth() + 1, 1);
        renderCalendar();
      });
    }
    if (cfg.skipBtn && cfg.showSkip !== false) {
      cfg.skipBtn.addEventListener('click', function () {
        cfg.bookingStep.hidden = true;
      });
    } else if (cfg.skipBtn) {
      cfg.skipBtn.hidden = true;
    }
    if (cfg.scheduleBtn) {
      cfg.scheduleBtn.addEventListener('click', openBookingStep);
    }

    return {
      open: openBookingStep,
      restoreConfirmed: restoreConfirmedFromStorage,
      applyQueryPrefill: applyQueryPrefill
    };
  }

  /**
   * Exposed so other surfaces can mount the same booking flow — the client
   * portal opens it in a sheet rather than sending clients to /schedule.
   * Everything is driven by the cfg element map, so the caller owns the markup.
   */
  window.CwrBooking = window.CwrBooking || {};
  window.CwrBooking.createController = createBookingController;

  function initHireMeBooking() {
    var scheduleBtn = document.getElementById('hire-success-schedule-btn');
    var bookingStep = document.querySelector('[data-hire-booking-step]');
    if (!scheduleBtn || !bookingStep) return null;

    return createBookingController({
      source: 'hire_me',
      allowHireMeInquiry: true,
      autoOpen: false,
      showSkip: true,
      scheduleBtn: scheduleBtn,
      bookingStep: bookingStep,
      pickerWrap: document.querySelector('[data-hire-booking-picker]'),
      confirmedWrap: document.querySelector('[data-hire-booking-confirmed]'),
      confirmedText: document.getElementById('hire-booking-confirmed-text'),
      typesContainer: document.getElementById('hire-booking-types'),
      selectedTypeWrap: document.getElementById('hire-booking-selected-type'),
      selectedTypeLabelEl: document.getElementById('hire-booking-selected-type-label'),
      changeTypeBtn: document.getElementById('hire-booking-change-type-btn'),
      slotsWrap: document.getElementById('hire-booking-slots'),
      calMonthEl: document.getElementById('hire-booking-cal-month'),
      calPrevBtn: document.getElementById('hire-booking-cal-prev'),
      calNextBtn: document.getElementById('hire-booking-cal-next'),
      calGridEl: document.getElementById('hire-booking-cal-grid'),
      slotGridEl: document.getElementById('hire-booking-slot-grid'),
      emptyMsgEl: document.getElementById('hire-booking-empty'),
      confirmRowEl: document.getElementById('hire-booking-confirm-row'),
      selectedLabelEl: document.getElementById('hire-booking-selected-label'),
      confirmBtn: document.getElementById('hire-booking-confirm-btn'),
      skipBtn: document.getElementById('hire-booking-skip-btn')
    });
  }

  function initSchedulePageBooking() {
    var page = document.querySelector('[data-page="schedule"]');
    var bookingStep = document.querySelector('[data-schedule-booking-step]');
    if (!page || !bookingStep) return null;

    return createBookingController({
      source: 'schedule',
      allowHireMeInquiry: false,
      autoOpen: true,
      showSkip: false,
      bookingStep: bookingStep,
      pickerWrap: document.querySelector('[data-schedule-booking-picker]'),
      confirmedWrap: document.querySelector('[data-schedule-booking-confirmed]'),
      confirmedText: document.getElementById('schedule-booking-confirmed-text'),
      typesContainer: document.getElementById('schedule-booking-types'),
      selectedTypeWrap: document.getElementById('schedule-booking-selected-type'),
      selectedTypeLabelEl: document.getElementById('schedule-booking-selected-type-label'),
      changeTypeBtn: document.getElementById('schedule-booking-change-type-btn'),
      slotsWrap: document.getElementById('schedule-booking-slots'),
      calMonthEl: document.getElementById('schedule-booking-cal-month'),
      calPrevBtn: document.getElementById('schedule-booking-cal-prev'),
      calNextBtn: document.getElementById('schedule-booking-cal-next'),
      calGridEl: document.getElementById('schedule-booking-cal-grid'),
      slotGridEl: document.getElementById('schedule-booking-slot-grid'),
      emptyMsgEl: document.getElementById('schedule-booking-empty'),
      confirmRowEl: document.getElementById('schedule-booking-confirm-row'),
      selectedLabelEl: document.getElementById('schedule-booking-selected-label'),
      confirmBtn: document.getElementById('schedule-booking-confirm-btn'),
      skipBtn: document.getElementById('schedule-booking-skip-btn'),
      nameInput: document.getElementById('schedule-guest-name'),
      emailInput: document.getElementById('schedule-guest-email'),
      identityWrap: document.getElementById('schedule-identity-fields'),
      inviteSummaryEl: document.getElementById('schedule-invite-summary'),
      inviteSummaryTextEl: document.getElementById('schedule-invite-summary-text'),
      leadTextEl: document.getElementById('schedule-booking-lead'),
      titleEl: document.getElementById('schedule-booking-title')
    });
  }

  var hireMeCtrl = initHireMeBooking();
  var scheduleCtrl = initSchedulePageBooking();

  if (hireMeCtrl) {
    window.restoreHireMeBookingConfirmedUI = function () {
      return hireMeCtrl.restoreConfirmed();
    };
    window.openHireMeBookingStep = function () {
      return hireMeCtrl.open();
    };
  }

  function openSchedulePageBooking() {
    if (!scheduleCtrl) return;
    if (scheduleCtrl.restoreConfirmed()) return;
    scheduleCtrl.applyQueryPrefill();
    scheduleCtrl.open();
  }

  window.openSchedulePageBooking = openSchedulePageBooking;

  function tryAutoOpenSchedule() {
    if (!scheduleCtrl) return;
    var page = document.querySelector('[data-page="schedule"]');
    if (!page || !page.classList.contains('active')) return;
    openSchedulePageBooking();
  }

  if (scheduleCtrl) {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', function () {
        setTimeout(tryAutoOpenSchedule, 400);
      });
    } else {
      setTimeout(tryAutoOpenSchedule, 400);
    }
    // Retry once RTDB bindings appear
    var tries = 0;
    var timer = setInterval(function () {
      tries += 1;
      if (rtdbReady() || tries > 25) {
        clearInterval(timer);
        tryAutoOpenSchedule();
      }
    }, 200);
  }
})();

/*
 * Start a project: the required phone box. The form's submit code (script.js) only sends
 * name, email and message, so just before it runs we put "Phone: …" at the top of the
 * message. That lands the number in the admin inbox and the email notification with no
 * server change. Runs in the capture phase so it is first, on both the button click and the
 * submit event; doing it twice is harmless (an old Phone line is replaced, not repeated).
 */
(function () {
  'use strict';
  var PHONE_LINE = /^Phone: [^\n]*\n\n/;
  /** Returns false (and shows the browser's hint) when the number is missing or too short. */
  function addPhone(form) {
    if (!form || !form.closest('[data-hireme-form-section]')) return true;
    var phone = form.querySelector('[data-hire-phone]');
    var message = form.querySelector('textarea[name="message"]');
    if (!phone || !message) return true;
    var value = String(phone.value || '').trim();
    // Counted here, not with a pattern attribute: browsers drop a pattern they can't parse.
    var digits = value.replace(/\D/g, '').length;
    var es = (document.documentElement.lang || '').indexOf('es') === 0;
    phone.setCustomValidity(digits >= 10 && digits <= 15 ? '' :
      (es ? 'Escribe tu n\u00famero de tel\u00e9fono (10 d\u00edgitos o m\u00e1s).' : 'Please enter your phone number (10 digits or more).'));
    if (!phone.checkValidity()) { phone.reportValidity(); return false; }
    var body = String(message.value || '').replace(PHONE_LINE, '');
    message.value = 'Phone: ' + value + '\n\n' + body;
    return true;
  }
  // The form's own handler only checks that boxes aren't empty, so a bad number is stopped here.
  function guard(e, form) {
    if (addPhone(form)) return;
    e.preventDefault();
    e.stopImmediatePropagation();
  }
  document.addEventListener('input', function (e) {
    if (e.target && e.target.matches && e.target.matches('[data-hire-phone]')) e.target.setCustomValidity('');
  }, true);
  document.addEventListener('submit', function (e) { guard(e, e.target); }, true);
  document.addEventListener('click', function (e) {
    var btn = e.target && e.target.closest && e.target.closest('[data-form-btn]');
    if (btn) guard(e, btn.form || btn.closest('form'));
  }, true);
})();
