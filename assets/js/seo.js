/**
 * Per-route titles, descriptions, canonicals, and robots.
 * Loaded synchronously in <head> so it runs from the URL before paint.
 * switchToPage() calls CWR_SEO.apply(pageName) on in-app navigation.
 */
(function (window, document) {
  var ORIGIN = 'https://rubenjimenez.dev';
  var OG_DIR = ORIGIN + '/assets/images/og/';
  // Link-preview images (1200×630) — regenerate with examples/og/export-og.sh.
  var OG_IMAGE = OG_DIR + 'home.jpg';
  var INDEX = 'index, follow';
  var NOINDEX = 'noindex, nofollow';

  var PAGES = {
    home: {
      path: '/',
      title: 'CodeWithRuben — Web & Mobile Dev Studio | Fresno, CA',
      description:
        'Fresno studio that builds web and mobile apps for local businesses. React Native, Firebase, Node. Available for new projects.',
      robots: INDEX
    },
    about: {
      path: '/about/',
      title: 'About CodeWithRuben | Fresno Web & Mobile Studio',
      description:
        'Meet Ruben Jimenez and the Fresno studio behind CodeWithRuben — custom web apps, iOS/Android, and admin dashboards for service businesses.',
      robots: INDEX
    },
    testimonials: {
      path: '/testimonials/',
      title: 'Reviews & Testimonials | CodeWithRuben',
      description:
        'What clients say about CodeWithRuben — real feedback on booking apps, ordering systems, and custom software for service businesses.',
      robots: INDEX
    },
    portfolio: {
      path: '/portfolio/',
      image: 'portfolio.jpg',
      title: 'Work — Apps & Sites We’ve Built | CodeWithRuben',
      description:
        'Client builds: booking, ordering, cleaning ops, and mobile apps. See what the studio ships for Fresno and remote businesses.',
      robots: INDEX
    },
    'services-pricing': {
      path: '/services-pricing/',
      image: 'services.jpg',
      // $79 / $150 are the plan monthly prices, fixed in care-pricing.js MONTHLY (not admin-editable).
      title: 'Services & Pricing | Websites from $79/mo, $0 Down',
      description:
        'A branded website for $79/month with $0 down: hosting, updates, and an owner admin included. Website + app plans from $150/mo. Hosting, updates, and support included.',
      robots: INDEX
    },
    'business-systems': {
      path: '/business-systems/',
      title: 'What We Build — Booking, Payments & Admin | CodeWithRuben',
      description:
        'Custom systems: booking, payments, staff dashboards, and customer apps — built to replace spreadsheets and DMs.',
      robots: INDEX
    },
    contact: {
      path: '/contact/',
      title: 'Contact CodeWithRuben | Fresno, CA',
      description:
        'Ask about a web or mobile app for your business. Fresno-based, typically replies within 24 hours.',
      robots: INDEX
    },
    'hire-me': {
      path: '/hire-me/',
      image: 'hire-me.jpg',
      title: 'Start a Project | Hire CodeWithRuben',
      description:
        'Tell us what you need — site, mobile app, or full operations system. Monthly plans from {pkg_from} with $0 down. Remote-friendly.',
      robots: INDEX
    },
    resume: {
      path: '/resume/',
      title: 'Experience | CodeWithRuben',
      description: 'Background and experience from the CodeWithRuben studio.',
      robots: NOINDEX
    },
    blog: {
      path: '/blog/',
      title: 'Blog | CodeWithRuben',
      description: 'Notes from CodeWithRuben.',
      robots: NOINDEX
    },
    schedule: {
      path: '/schedule/',
      title: 'Schedule a Call | CodeWithRuben',
      description: 'Book a time to talk about a web or mobile project.',
      robots: NOINDEX
    },
    messages: {
      path: '/messages/',
      title: 'Messages | CodeWithRuben',
      description: 'Private client messages.',
      robots: NOINDEX
    },
    admin: {
      path: '/admin/',
      title: 'Admin | CodeWithRuben',
      description: 'Studio admin.',
      robots: NOINDEX
    },
    privacy: {
      path: '/privacy/',
      title: 'Privacy Policy | CodeWithRuben',
      description:
        'How CodeWithRuben collects and uses information from contact forms, project inquiries, scheduling, messages, and analytics on rubenjimenez.dev.',
      robots: INDEX
    },
    terms: {
      path: '/terms/',
      title: 'Terms of Service | CodeWithRuben',
      description:
        'Terms for using rubenjimenez.dev — acceptable use, project ownership, liability limits, and how studio work is scoped.',
      robots: INDEX
    },
    cookies: {
      path: '/cookies/',
      title: 'Cookie & Analytics Notice | CodeWithRuben',
      description:
        'Cookies and local storage on rubenjimenez.dev — language preference, consent choice, and optional Google Analytics.',
      robots: INDEX
    },
    refund: {
      path: '/refund/',
      title: 'Refund & Cancellation Policy | CodeWithRuben',
      description:
        'Refunds and cancellations for CodeWithRuben monthly plans, mockups, and one-time work.',
      robots: INDEX
    },
    'acceptable-use': {
      path: '/acceptable-use/',
      title: 'Acceptable Use Policy | CodeWithRuben',
      description:
        'Rules for using rubenjimenez.dev forms, messaging, and studio tools — what is allowed and what is not.',
      robots: INDEX
    },
    accessibility: {
      path: '/accessibility/',
      title: 'Accessibility Statement | CodeWithRuben',
      description:
        'Accessibility efforts on rubenjimenez.dev and how to report barriers to CodeWithRuben.',
      robots: INDEX
    }
  };

  var ALIASES = {
    'service-pricing': 'services-pricing',
    home: 'home'
  };

  function setMeta(attr, key, value) {
    var el = document.head.querySelector('meta[' + attr + '="' + key + '"]');
    if (!el) {
      el = document.createElement('meta');
      el.setAttribute(attr, key);
      document.head.appendChild(el);
    }
    el.setAttribute('content', value);
  }

  function setCanonical(href) {
    var el = document.head.querySelector('link[rel="canonical"]');
    if (!el) {
      el = document.createElement('link');
      el.setAttribute('rel', 'canonical');
      document.head.appendChild(el);
    }
    el.setAttribute('href', href);
  }

  function pageFromPath(pathname) {
    var raw = String(pathname || '').split('?')[0].split('#')[0];
    var slug = raw.replace(/^\/+|\/+$/g, '') || '';
    if (!slug || slug === 'index.html' || slug === 'home') return 'home';
    if (ALIASES[slug]) return ALIASES[slug];
    return slug;
  }

  function resolve(pageName) {
    var key = ALIASES[pageName] || pageName;
    if (PAGES[key]) return PAGES[key];
    return {
      path: '/' + String(pageName || '').replace(/^\/+|\/+$/g, '') + '/',
      title: 'CodeWithRuben',
      description:
        'Fresno studio that builds web and mobile apps for local businesses.',
      robots: NOINDEX
    };
  }

  /**
   * {pkg_*} package prices come from care-pricing.js, which loads after this
   * file and calls applyFromLocation() again once prices arrive. The shells are
   * stamped with the prices filled (scripts/sync-spa-shells.mjs), so an early
   * pass that can't fill them yet leaves the stamped tags alone.
   */
  function withPrices(entry) {
    var fill = window.PackagePricing && window.PackagePricing.fill;
    if (!fill) return entry;
    var out = {};
    Object.keys(entry).forEach(function (k) {
      out[k] = typeof entry[k] === 'string' ? fill(entry[k]) : entry[k];
    });
    return out;
  }

  /** /portfolio/<slug>/: a project page. Its tags are stamped into the page file
   *  (scripts/sync-projects.mjs) and kept current by script.js, so leave them alone. */
  function onProjectPage() {
    try {
      // Once the page exists, whether a project is showing; before that (this file runs in
      // <head>), the address.
      var el = document.getElementById && document.getElementById('portfolio-project-page');
      if (el) return !el.hidden;
      return /^\/portfolio\/[a-z0-9-]{1,80}\/?$/.test(window.location.pathname);
    } catch (e) { return false; }
  }

  function apply(pageName) {
    if (!document.head) return resolve(pageName);
    if (onProjectPage()) return resolve(pageName);
    var seo = withPrices(resolve(pageName));
    if (/\{pkg_[a-z_]+\}/.test(seo.title + seo.description)) return seo;
    var url = ORIGIN + seo.path;
    document.title = seo.title;
    setMeta('name', 'title', seo.title);
    setMeta('name', 'description', seo.description);
    setMeta('name', 'robots', seo.robots);
    setMeta('property', 'og:type', 'website');
    setMeta('property', 'og:url', url);
    setMeta('property', 'og:title', seo.title);
    setMeta('property', 'og:description', seo.description);
    var image = seo.image ? OG_DIR + seo.image : OG_IMAGE;
    setMeta('property', 'og:image', image);
    setMeta('property', 'twitter:image', image);
    setMeta('property', 'og:image:width', '1200');
    setMeta('property', 'og:image:height', '630');
    setMeta('property', 'og:image:type', 'image/jpeg');
    setMeta('property', 'og:image:alt', 'CodeWithRuben — Web & Mobile Dev Studio');
    setMeta('property', 'og:site_name', 'CodeWithRuben');
    setMeta('property', 'og:locale', 'en_US');
    setMeta('property', 'twitter:card', 'summary_large_image');
    setMeta('property', 'twitter:url', url);
    setMeta('property', 'twitter:title', seo.title);
    setMeta('property', 'twitter:description', seo.description);
    setMeta('property', 'twitter:image', OG_IMAGE);
    setCanonical(url);
    return seo;
  }

  function applyFromLocation() {
    return apply(pageFromPath(window.location && window.location.pathname));
  }

  window.CWR_SEO = {
    ORIGIN: ORIGIN,
    OG_IMAGE: OG_IMAGE,
    PAGES: PAGES,
    pageFromPath: pageFromPath,
    resolve: resolve,
    apply: apply,
    applyFromLocation: applyFromLocation
  };

  applyFromLocation();
})(window, document);
