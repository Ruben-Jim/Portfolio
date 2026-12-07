/* CodeWithRuben — Bilingual i18n (English / Spanish)
   Covers: Home, About, Portfolio, Services & Pricing, Contact
   Admin page is intentionally excluded.
*/
(function () {
  'use strict';

  var CWR_I18N = {
    en: {
      /* ── Navbar ─────────────────────────────────────────── */
      'nav.home':             'Home',
      'nav.about':            'About',
      'nav.testimonials':     'Reviews',
      'nav.portfolio':        'Portfolio',
      'nav.services_pricing': 'Pricing', 'nav.kits': 'Kits',
      'nav.contact':          'Contact',
      'nav.get_started':      'Get started',
      'nav.start_project':    'Start a project',
      'nav.toggle_aria':      'Switch language',
      'portal.recovery_lead': 'Existing client?',
      'portal.recovery_cta':  'Open your portal',
      'portal.recovery_submit': 'Email me my portal link',
      'portal.recovery_email_ph': 'Your client email',

      /* ── Home ───────────────────────────────────────────── */
      'home.brand_sub':       'Web &amp; Mobile Dev Studio',
      'home.hero_title':      'Run your business<br>from your phone',
      'home.price_line':      'Packages from <strong>{pkg_from}</strong> · Maintenance starting as low as <strong>{ess_permo}/mo</strong>',
      'home.proof_line':      '<span class="cwr-landing-proof-accent">Fresno-based studio</span> · Web + iOS + Android · Real-time admin dashboards <span class="cwr-landing-stars" aria-hidden="true">★★★★★</span>',
      'home.cta_start':       'Get my free mockup',
      'home.cta_pricing':     'See pricing',
      'home.cta_work':        'View work',
      'home.clients_label':   'Trusted by',
      'home.stores_kicker':   'From idea to launch',
      'home.stores_title':    'We put your app on the App Store and Google Play',
      'home.stores_lead':     'Full native builds, submitted and published under your name — not just a website wrapped in a shell.',
      'home.demo_badge':      '<ion-icon name="play-circle-outline"></ion-icon> Live demos',
      'home.demo_kicker':     'Demo reel',
      'home.demo_title':      'See what we ship for local businesses',
      'home.demo_lead':       'Custom websites, booking flows, admin dashboards, and mobile apps — built for how service businesses actually run day to day.',
      'home.demo_link_full':  'Full portfolio',
      'home.process_kicker':  'Process',
      'home.process_title':   'How it works',
      'home.process_lead':    'From first message to launch — clear milestones, no surprises.',
      'home.step1_title':     'Share your idea',
      'home.step1_desc':      'Tell us your goals, timeline, and what tools you want to replace.',
      'home.step2_title':     'Discovery call',
      'home.step2_desc':      'Quick call to align on scope, users, and the right stack.',
      'home.step3_title':     'Build &amp; review',
      'home.step3_desc':      'We design, develop, and QA with check-ins so you see progress early.',
      'home.step4_title':     'Launch &amp; support',
      'home.step4_desc':      'Ship to web and app stores with docs, training, and 1 month of the maintenance plan you pick.',
      'home.proof_kicker':    'Social proof',
      'home.proof_title':     'Trusted by local businesses',
      'home.proof_view':      'View project',
      'home.testimonials_kicker': 'Reviews & Testimonials',
      'home.testimonials_title':  'What clients say',
      'home.testimonials_link':   'Read more',
      'home.cta_title':       'Ready to run your business from your phone?',
      'home.cta_lead':        'Packages from <strong>{pkg_from}</strong> · Maintenance starting as low as <strong>{ess_permo}/mo</strong> · Fresno-based studio',

      /* ── About ──────────────────────────────────────────── */
      'about.title':          'About',
      'about.intro':          '<span class="highlight-primary">CodeWithRuben</span> is a <span class="highlight-secondary">Fresno-based dev studio</span> — we design, build, and ship <span class="highlight-accent">web and mobile apps</span> for local service businesses. Real software, not templates.',
      'about.link_work':      'Work',
      'about.link_services':  'Services',
      'about.link_start':     'Start a project',
      'about.founder_role':   'Founder &amp; Developer',
      'about.founder_bio':    'Self-taught developer based in Fresno, CA. I started CWR because local businesses deserve software built for how they actually operate — not generic tools that barely fit. I handle every project personally from first call to launch.',
      'about.stat_builds':    'Paid builds',
      'about.stat_live':      'Live on iOS &amp; Android',
      'about.stat_location':  'Central Valley, CA',
      'about.stat_founded':   'Founded',
      'about.why_title':      'Why CWR',
      'about.why1_title':     'Local, not outsourced',
      'about.why1_desc':      'You talk directly to the person writing your code — not a project manager relaying messages to an overseas team. Fresno-based means fast responses and real accountability.',
      'about.why2_title':     'Real apps in production',
      'about.why2_desc':      'ProCleaning Seattle is live on the App Store — full booking system, Stripe payments, worker management. That\'s the standard we build to for every client.',
      'about.why3_title':     'Built for your operations',
      'about.why3_desc':      'Every build includes a custom admin dashboard so you control bookings, messages, and content without calling a developer. Your business, your software.',
      'about.testimonials_title': 'What Clients Say',
      'about.testimonial_roberto': 'Ruben was hired to create an ordering ecosystem featuring dual interfaces for customers and kitchen staff. Customers enjoy a seamless experience with real-time order tracking and menu browsing, while the Cook Dashboard empowers staff to manage orders from Pending to Completed in real time.',
      'about.cta_title':      'Ready to build something real?',
      'about.cta_lead':       'Packages from <strong>{pkg_from}</strong> · Web + iOS + Android · Fresno-based studio',
      'about.cta_btn':        'Start a project',

      /* ── Testimonials ───────────────────────────────────── */
      'testimonials.title':       'Reviews & Testimonials',
      'testimonials.lead':        'Real feedback from clients who run their businesses on software we built — booking, ordering, and day-to-day ops.',
      'testimonials.list_title':   'What clients say',
      'testimonials.cta_title':    'Want results like these?',
      'testimonials.cta_lead':     'Packages from <strong>{pkg_from}</strong> · Web + iOS + Android · Fresno-based studio',
      'testimonials.cta_btn':      'Start a project',

      /* ── Portfolio ──────────────────────────────────────── */
      'portfolio.title':       'Portfolio',
      'portfolio.industry':    'Industry',
      'portfolio.filter_all':  'All',
      'portfolio.loading':     'Loading projects\u2026',
      'portfolio.load_error':  'Couldn\u2019t load projects. Check your connection and try again.',
      'portfolio.retry':       'Retry',

      /* ── Services & Pricing ─────────────────────────────── */
      'services.title':        'Pricing &amp; Services',
      'services.intro':        'Housecall Pro, Jobber, GoDaddy, and tools like them rent you a generic template, on their rules. We build a branded website around how you actually work, for $0 down: one monthly plan covers the build, hosting, updates, and support. Rather own it outright? Pay once with an ownership package.',

      /* Monthly plans: $0 down, 12-month minimum. Prices come from care-pricing.js
         (the same figures as the care tiers), so they move with Admin → Pricing. */
      'services.plans_eyebrow':  'Monthly plans · $0 down',
      'services.plans_title':    'We build it. You show it off.',
      'services.plans_lead':     '$0 down and no setup fee. We build your site, host it, and keep it updated for one monthly price. 12-month minimum, then month-to-month. Paying yearly <strong>saves {yearly_pct}</strong>.',
      'services.plan_badge':     '$0 down',
      'services.plan_mo_note':   '$0 down · no setup fee',
      'services.plan_cta':       'Get started for $0 down',
      'services.plan_own_note':  'CodeWithRuben owns and hosts the site. Want to own it outright? <a href="#sp-own" class="sp-own-link" data-sp-own-link>See Ownership options</a>.',

      'services.plan_web_title': 'Monthly Website Plan',
      'services.plan_web_sub':   'One branded page for your customers, plus an owner admin. We build it, host it, and keep it updated.',
      'services.plan_web_ann_note': '{ess_permo}/mo, paid yearly · save {ess_save} vs {ess_full}',
      'services.plan_web_terms': '12-month minimum, then month-to-month · Live in about a week',
      'services.plan_web_f1':    'One branded page for customers',
      'services.plan_web_f2':    'Owner admin at /admin: quotes, inbox, and a simple job list',
      'services.plan_web_f3':    'Update services, photos, and hours yourself',
      'services.plan_web_f4':    'Reviews + English and Spanish',
      'services.plan_web_f5':    'Hosting, updates, and maintenance included',

      'services.plan_std_title': 'Standard Plan',
      'services.plan_std_sub':   'A 1–3 page branded site plus iOS &amp; Android apps for you and your team, with monthly updates included.',
      'services.plan_std_ann_note': '{std_permo}/mo, paid yearly · save {std_save} vs {std_full}',
      'services.plan_std_terms': '12-month minimum, then month-to-month · Live in about 2–3 weeks',
      'services.plan_std_f1':    'Everything in the Monthly Website Plan',
      'services.plan_std_f2':    '1–3 pages, live chat, gallery, and SEO',
      'services.plan_std_f3':    'iOS &amp; Android apps for you and your team, with app store setup',
      'services.plan_std_f4':    'Send photos and videos any time, published every month',
      'services.plan_std_f5':    'New features on request · replies in 2 business days, 4 hours if your site or app is down',

      'services.plan_pri_title': 'Priority Plan',
      'services.plan_pri_sub':   'Everything in the Standard Plan, with weekly updates, the fastest replies, and first place in line.',
      'services.plan_pri_ann_note': '{pri_permo}/mo, paid yearly · save {pri_save} vs {pri_full}',
      'services.plan_pri_terms': '12-month minimum, then month-to-month · Live in about 2–3 weeks',
      'services.plan_pri_f1':    'Everything in the Standard Plan',
      'services.plan_pri_f2':    'Content published weekly',
      'services.plan_pri_f3':    'One major update every 6 months (like a redesign, or new pages or tools)',
      'services.plan_pri_f4':    'Replies in 3 business hours · 2 hours if down, nights and weekends included',
      'services.plan_pri_f5':    'First in line, ahead of every other client',

      'services.own_title':      'Own it outright',
      'services.own_lead':       'Rather pay once? Each package is a one-time price, and the site is yours. Your first month of care is included; after that, pick a care plan below to keep it hosted and updated.',

      'services.platform_website': 'Website',
      'services.platform_web_admin': 'Website + Admin',
      'services.platform_app':     'App',
      'services.platform_web_app': 'Website + App',

      'services.page_title':   'Starter Package',
      'services.page_sub':     'One public page for customers, plus an owner admin — like a lawn-care site with quotes, jobs, and messages. No phone app.',
      'services.page_note':    'Fixed price \u00b7 ~1 week \u00b7 First month of care included',
      'services.page_f1':      'One branded page (home) for customers',
      'services.page_f2':      'Owner admin at /admin',
      'services.page_f3':      'Quotes, inbox, and a simple job list',
      'services.page_f4':      'Change services, photos, and hours yourself',
      'services.page_f5':      'Reviews + English and Spanish',
      'services.page_cta':     'Choose {pkg_starter_page} Package',

      'services.examples_btn':          'See examples',
      'services.examples_live_demo':    'Live demo',
      'services.examples_lead':         'Projects built at this package level.',
      'services.examples_open':         'Open details',
      'services.examples_title_page':   'Starter Package examples',
      'services.examples_title_web':    'Multi-Page Package examples',
      'services.examples_title_starter':'Website + App Package examples',
      'services.examples_title_growth': 'Growth Package examples',
      'services.examples_title_linktree':'Link Tree examples',

      'services.web_title':    'Multi-Page Package',
      'services.web_sub':      'A 1\u20133 page branded site plus the same owner admin \u2014 more room than Starter Package, still no phone app.',
      'services.web_note':     'Fixed price \u00b7 ~1\u20132 weeks \u00b7 First month of care included',
      'services.web_f1':       'Everything in Starter Package',
      'services.web_f2':       '1\u20133 pages instead of one',
      'services.web_f3':       'Live chat, gallery, and extra forms',
      'services.web_f4':       'SEO, hosting, and a branded Link Tree',
      'services.web_cta':      'Choose {pkg_website} Package',

      'services.starter_title': 'Website + App Package',
      'services.starter_sub':   'The same branded site, plus iOS &amp; Android for you and the team. Customers stay on the website \u2014 quotes and chat, not a full ops dashboard.',
      'services.starter_note':  'Fixed price \u00b7 ~2\u20133 weeks \u00b7 First month of care included',
      'services.starter_f1':    'Everything in Multi-Page Package',
      'services.starter_f2':    'iOS &amp; Android for you and the team',
      'services.starter_f3':    'App store setup',
      'services.starter_f4':    'Alerts on new inquiries',
      'services.starter_cta':   'Choose {pkg_starter} Package',

      'services.growth_badge':  'Most Popular',
      'services.growth_title':  'Growth Package',
      'services.growth_sub':    'One branded website for customers, iOS &amp; Android for the crew, and an admin to run leads, jobs, money, and the team.',
      'services.growth_note':   'Fixed price \u00b7 3\u20134 weeks \u00b7 First month of care included',
      'services.growth_f1':     'Everything in Website + App Package',
      'services.growth_f2':     'Admin: calendar, crew, and job workflow',
      'services.growth_f3':     'Stripe, PDFs, and Tap to Pay',
      'services.growth_f4':     'Crew hours + before/after you approve',
      'services.growth_cta':    'Choose {pkg_growth} Package',



      'services.std_recommended': 'Recommended',
      'services.faq_h3':        'Details',
      /* Services FAQ (split layout) */
      'services.faq_eyebrow': 'FAQ',
      'services.faq_title': 'Questions, answered',
      'services.faq_lead': 'Plain answers before you call.',
      'services.faq_call_cta': 'Book a 15-min call',
      'hire.free_note': 'Free mockup first: you see your design before you pay anything. Prefer to talk? <a href="/schedule/">Book a 15-minute call</a>',
      'hire.submit': 'Get my free mockup',
      'hire.ph_phone': 'Phone (so I can text you your mockup)',
      'services.faq_text_cta': 'Text Ruben \u2192',
      'services.faq_start_cta': 'Get my free mockup',
      'services.faq_q1': 'How long until my site is live?',
      'services.faq_a1': 'A Monthly Website Plan site is live in about a week. A site with its own iOS and Android app (Standard and Priority plans, or an app package) takes 2\u20133 weeks, and a Link Tree page takes 3\u20135 days. Bigger platforms get scheduled after a short discovery call.',
      'services.faq_q2': 'What do I pay upfront?',
      'services.faq_a2': 'On a monthly plan, $0: no deposit and no setup fee, just your monthly price. If you buy an ownership package, you see a free mockup first; then 50% starts the build and the other 50% is due when your site goes live. You pay through your client portal with Zelle, PayPal or Venmo.',
      'services.faq_q9': 'What does the 12-month plan mean?',
      'services.faq_a9': 'Monthly plans have a 12-month minimum: you pay your plan\u2019s price for at least the first 12 months, monthly or once a year (which saves {yearly_pct}). That minimum is what lets us build your site for $0 down.',
      'services.faq_q10': 'What happens after 12 months?',
      'services.faq_a10': 'Your plan goes month-to-month. Keep it as long as you like, or cancel anytime with 30 days\u2019 notice.',
      'services.faq_q3': 'Who owns the website?',
      'services.faq_a3': 'On a monthly plan, CodeWithRuben owns and hosts the site. You own your domain and your content: your business name, logo, photos, and text. Want to own the site itself? Pick an ownership package instead, or buy your site later.',
      'services.faq_q11': 'Can I buy my site later?',
      /* TODO(Ruben): add the buyout price for plan sites here and in the ES string. */
      'services.faq_a11': 'Yes. You can buy your plan site outright at any time; ask us for a buyout price. See <a href="#sp-own" class="sp-own-link" data-sp-own-link>Ownership options</a>.',
      'services.faq_q4': 'What does a care plan cover?',
      'services.faq_a4': 'Care plans are for sites you own: hosting, security, and keeping things running. <strong>Essential</strong> ({ess_mo}/mo) covers a website. <strong>Standard</strong> ({std_mo}/mo) covers a website and app, with monthly updates and new features on request. <strong>Priority</strong> ({pri_mo}/mo) adds weekly updates and the fastest replies. Paying yearly saves {yearly_pct}.',
      'services.faq_q5': 'Can I cancel my care plan?',
      'services.faq_a5': 'Yes \u2014 you can cancel going forward, anytime. A month or year that has already started isn\u2019t refunded.',
      'services.faq_q6': 'I already have a domain. Can I keep it?',
      'services.faq_a6': 'Yes. You keep your domain and we point it to your new site. No domain yet? We\u2019ll register one for you, and it\u2019s covered by your plan.',
      'services.faq_q7': 'Do you build in Spanish?',
      'services.faq_a7': 'Yes. Every plan and package includes English and Spanish.',
      'services.faq_q8': 'How do I ask for a change or report a problem?',
      'services.faq_a8': 'Open a request in your client portal \u2014 that\u2019s fastest. Email and text work too. Support hours are weekdays 10am\u20136pm Pacific, and Standard and Priority also cover nights and weekends if your site is down.',
      'services.linktree_h3':    'Just need a bio link?',
      'services.linktree_lead':  'A branded Link Tree for Instagram and TikTok — one link that sends people to book, call, or visit your site. No full website required.',
      'services.linktree_badge': 'Standalone',
      'services.linktree_title': 'Link Tree',
      'services.linktree_sub':   'One polished link-in-bio page with your brand — avatar, bio, stacked action links, and social icons. Perfect when you only need the bio link.',
      'services.linktree_note':  'One-time \u00b7 ~3\u20135 days \u00b7 Design + setup',
      'services.linktree_f1':    'Branded page for Instagram, TikTok, and other social bios',
      'services.linktree_f2':    'Avatar, business name, short bio, and your brand colors',
      'services.linktree_f3':    'Stacked action links — book, call, website, menu, and more',
      'services.linktree_f4':    'Social icons row + mobile-first, fast-loading layout',
      'services.linktree_f5':    'One revision round \u00b7 hosting setup help (subdomain or path)',
      'services.linktree_cta':   'Start from {pkg_linktree}',

      'services.maint_title':   'Maintenance Plans',
      'services.maint_lead':    'For sites you own. Essential covers a website; Standard and Priority cover a website and app. Annual pricing: Essential {ess_annual}/year · Standard {std_annual}/year · Priority {pri_annual}/year. Paying annually <strong>saves {yearly_pct}</strong>.',
      'services.maint_promo':   'New clients: {promo_period_en} on a monthly plan are {promo_pct} off \u2014 Essential {promo_ess}/mo, Standard {promo_std}/mo, Priority {promo_pri}/mo.',
      'services.ess_promo':     '{promo_card_en}: {promo_ess}/mo',
      'services.std_promo':     '{promo_card_en}: {promo_std}/mo',
      'services.pri_promo':     '{promo_card_en}: {promo_pri}/mo',
      'services.monthly_label': 'Monthly',

      'services.ess_title':     'Essential Care',
      'services.ess_sub':       'For a website you own: it stays hosted, secure, and online. Content changes and new features are quoted separately.',
      'services.ess_mo_note':   'Replies in 5 business days',
      'services.ess_ann_label': 'Annual <span class="maintenance-save-badge">Save {yearly_pct}</span>',
      'services.ess_ann_note':  'Just {ess_permo}/mo, paid yearly \u00b7 save {ess_save}',
      'services.ess_f1':        'Website stays hosted, secure, and online',
      'services.ess_f2':        'Security and software updates',
      'services.ess_f3':        'Questions answered in 5 business days',
      'services.ess_f4':        'If your site is down, reply in 1 business day \u2014 weekdays only',
      'services.ess_f5':        'Website content changes and new features are quoted separately',

      'services.std_title':     'Standard Care',
      'services.std_sub':       'For a website and app you own. Everything in Essential, plus monthly content, included features, and faster replies \u2014 {std_diff_year} more a year, about {std_diff_month} a month.',
      'services.std_mo_note':   'Replies in 2 business days',
      'services.std_ann_label': 'Annual <span class="maintenance-save-badge">Save {yearly_pct}</span>',
      'services.std_ann_note':  'Just {std_permo}/mo, paid yearly \u00b7 save {std_save}',
      'services.std_f1':        'Everything in Essential Care',
      'services.std_f2':        'Send photos and videos any time \u2014 published every month',
      'services.std_f3':        'App Store updates every month if needed',
      'services.std_f4':        'New features and improvements on request, plus one major update each year (like a page redesign, or new pages or tools) \u2014 no separate bill',
      'services.std_f5':        'Questions in 2 business days \u00b7 if your app is down, reply in 4 hours, nights and weekends included',

      'services.pri_title':     'Priority Care',
      'services.pri_sub':       'Everything in Standard, plus weekly content, faster replies, and first place in line \u2014 {pri_diff_year} more a year, about {pri_diff_month} a month.',
      'services.pri_mo_note':   'Replies in 3 business hours',
      'services.pri_ann_label': 'Annual <span class="maintenance-save-badge">Save {yearly_pct}</span>',
      'services.pri_ann_note':  'Just {pri_permo}/mo, paid yearly \u00b7 save {pri_save}',
      'services.pri_f1':        'Everything in Standard Care',
      'services.pri_f2':        'Content published weekly \u00b7 one major update every 6 months',
      'services.pri_f4':        'Questions in 3 business hours \u00b7 if your app is down, reply in 2 hours, nights and weekends included',
      'services.pri_f5':        'First in line, ahead of every other client',
      'services.maint_cta':     'Discuss Plan',
      'services.maint_policy':  'Your first included month is the plan you pick. Queue is Priority, then Standard, then Essential. Custom work beyond the add-on cadence is quoted separately. We reply on the clock; the repair uses leftover hours. Weekdays 10am\u20136pm Pacific. Portal preferred; email and text also count.',

      'services.buyout_jump':   'Want to own it outright? See Ownership options \u2193',

      /* ── Hire Me form ───────────────────────────────────── */
      'hire.package_label':       'Package or service',
      'hire.package_placeholder': 'Not sure yet / custom scope',
      'hire.package_none':        'Not sure yet / custom scope',
      'hire.package_linktree':    'Link Tree — {pkg_linktree_range}',
      'hire.package_page':        'Starter Package — {pkg_starter_page}',
      'hire.package_website':     'Multi-Page Package — {pkg_website}',
      'hire.package_starter':     'Website + App Package — {pkg_starter}',
      'hire.package_growth':      'Growth Package — {pkg_growth}',
      'hire.package_agency':      'Business Platform (Website + App) — {pkg_agency_k}–{pkg_agency_max_k}',
      'hire.package_studio':      'Studio Build (Website + App) — {pkg_studio_k}–{pkg_studio_max_k}',
      'hire.package_hint':        'Need help choosing?',
      'hire.package_hint_link':   'See package details',

      /* ── Onboarding banners ─────────────────────────────── */
      'cookie.title':   'Cookies & analytics',
      'cookie.desc':    'With your OK, we use Google Analytics cookies to see which pages are visited and which buttons are used, so we can improve the site. No ads, and your data is never sold. If you reject, analytics stays off.',
      'cookie.decline': 'Reject',
      'cookie.accept':  'Accept',
      'cookie.learn':   'Cookie policy \u00b7 change your choice anytime',

      /* ── Contact ────────────────────────────────────────── */
      'contact.title':          'Contact',
      'contact.page_lead':      'Quick questions, maintenance, or ownership \u2014 for a full project brief,',
      'contact.page_lead_link': 'start a project',
      'contact.form_title':     'Send a quick message',
      'contact.form_lead':      'Ask anything short — I\u2019ll reply in your private thread.',
      'contact.ph_name':        'Full name',
      'contact.ph_email':       'Email address',
      'contact.ph_message':     'Your quick question or note',
      'contact.send_btn':       'Send Message',
      'contact.recaptcha':      'Protected by reCAPTCHA. Google\u2019s <a href="https://policies.google.com/privacy" target="_blank" rel="noopener">Privacy Policy</a> and <a href="https://policies.google.com/terms" target="_blank" rel="noopener">Terms</a> apply.',
      'contact.success_title':  'Message received',
      'contact.success_text':   'Your message is saved \u2014 we typically reply within 24\u201372 hours. Open your private thread to keep the conversation going.',
      'contact.success_btn':    'Open your conversation',
    },

    es: {
      /* ── Navbar ─────────────────────────────────────────── */
      'nav.home':             'Inicio',
      'nav.about':            'Nosotros',
      'nav.testimonials':     'Reseñas',
      'nav.portfolio':        'Portafolio',
      'nav.services_pricing': 'Precios', 'nav.kits': 'Kits',
      'nav.contact':          'Contacto',
      'nav.get_started':      'Comenzar',
      'nav.start_project':    'Iniciar un proyecto',
      'nav.toggle_aria':      'Cambiar idioma',
      'portal.recovery_lead': '¿Ya eres cliente?',
      'portal.recovery_cta':  'Abrir tu portal',
      'portal.recovery_submit': 'Envíame mi enlace del portal',
      'portal.recovery_email_ph': 'Tu correo de cliente',

      /* ── Home ───────────────────────────────────────────── */
      'home.brand_sub':       'Estudio de Desarrollo Web y M\u00f3vil',
      'home.hero_title':      'Administra tu negocio<br>desde tu tel\u00e9fono',
      'home.price_line':      'Paquetes desde <strong>{pkg_from}</strong> \u00b7 Mantenimiento desde <strong>{ess_permo}/mes</strong>',
      'home.proof_line':      '<span class="cwr-landing-proof-accent">Estudio en Fresno</span> \u00b7 Web + iOS + Android \u00b7 Paneles en tiempo real <span class="cwr-landing-stars" aria-hidden="true">\u2605\u2605\u2605\u2605\u2605</span>',
      'home.cta_start':       'Quiero mi dise\u00f1o gratis',
      'home.cta_pricing':     'Ver precios',
      'home.cta_work':        'Ver trabajos',
      'home.clients_label':   'Con la confianza de',
      'home.stores_kicker':   'De la idea al lanzamiento',
      'home.stores_title':    'Publicamos tu app en App Store y Google Play',
      'home.stores_lead':     'Builds nativas completas, enviadas y publicadas a tu nombre — no solo un sitio web envuelto en un shell.',
      'home.demo_badge':      '<ion-icon name="play-circle-outline"></ion-icon> Demos en vivo',
      'home.demo_kicker':     'Demo',
      'home.demo_title':      'Mira lo que construimos para negocios locales',
      'home.demo_lead':       'Sitios web personalizados, flujos de reservas, paneles de administraci\u00f3n y apps m\u00f3viles \u2014 construidos para c\u00f3mo los negocios de servicios operan d\u00eda a d\u00eda.',
      'home.demo_link_full':  'Portafolio completo',
      'home.process_kicker':  'Proceso',
      'home.process_title':   'C\u00f3mo funciona',
      'home.process_lead':    'Del primer mensaje al lanzamiento \u2014 pasos claros, sin sorpresas.',
      'home.step1_title':     'Comparte tu idea',
      'home.step1_desc':      'Cu\u00e9ntanos tus metas, tiempos y qu\u00e9 herramientas quieres reemplazar.',
      'home.step2_title':     'Llamada de descubrimiento',
      'home.step2_desc':      'Llamada r\u00e1pida para alinear el alcance, usuarios y tecnolog\u00eda.',
      'home.step3_title':     'Construir y revisar',
      'home.step3_desc':      'Dise\u00f1amos, desarrollamos y hacemos pruebas con seguimientos para que veas el progreso.',
      'home.step4_title':     'Lanzamiento y soporte',
      'home.step4_desc':      'Publicamos en web y tiendas de apps con documentaci\u00f3n, capacitaci\u00f3n y 1 mes del plan de mantenimiento que elijas.',
      'home.proof_kicker':    'Clientes satisfechos',
      'home.proof_title':     'La confianza de negocios locales',
      'home.proof_view':      'Ver proyecto',
      'home.testimonials_kicker': 'Reseñas y testimonios',
      'home.testimonials_title':  'Lo que dicen los clientes',
      'home.testimonials_link':   'Leer m\u00e1s',
      'home.cta_title':       '\u00bfListo para administrar tu negocio desde tu tel\u00e9fono?',
      'home.cta_lead':        'Paquetes desde <strong>{pkg_from}</strong> \u00b7 Mantenimiento desde <strong>{ess_permo}/mes</strong> \u00b7 Estudio en Fresno',

      /* ── About ──────────────────────────────────────────── */
      'about.title':          'Nosotros',
      'about.intro':          '<span class="highlight-primary">CodeWithRuben</span> es un <span class="highlight-secondary">estudio en Fresno</span> \u2014 dise\u00f1amos, construimos y publicamos <span class="highlight-accent">apps web y m\u00f3viles</span> para negocios locales de servicios. Software real, no plantillas.',
      'about.link_work':      'Trabajo',
      'about.link_services':  'Servicios',
      'about.link_start':     'Iniciar un proyecto',
      'about.founder_role':   'Fundador y Desarrollador',
      'about.founder_bio':    'Desarrollador autodidacta en Fresno, CA. Empec\u00e9 CWR porque los negocios locales merecen software hecho para c\u00f3mo operan de verdad \u2014 no herramientas gen\u00e9ricas que apenas encajan. Manejo cada proyecto personalmente, de la primera llamada al lanzamiento.',
      'about.stat_builds':    'Proyectos pagados',
      'about.stat_live':      'En vivo en iOS y Android',
      'about.stat_location':  'Valle Central, CA',
      'about.stat_founded':   'Fundado',
      'about.why_title':      'Por qu\u00e9 CWR',
      'about.why1_title':     'Local, no subcontratado',
      'about.why1_desc':      'Hablas directamente con la persona que escribe tu c\u00f3digo \u2014 no con un gerente de proyectos que transmite mensajes a un equipo en el extranjero. Con base en Fresno significa respuestas r\u00e1pidas y responsabilidad real.',
      'about.why2_title':     'Apps reales en producci\u00f3n',
      'about.why2_desc':      'ProCleaning Seattle est\u00e1 en el App Store \u2014 sistema completo de reservas, pagos con Stripe, gesti\u00f3n de empleados. Ese es el est\u00e1ndar con el que construimos para cada cliente.',
      'about.why3_title':     'Construido para tu negocio',
      'about.why3_desc':      'Cada proyecto incluye un panel de administraci\u00f3n personalizado para que controles reservas, mensajes y contenido sin llamar a un desarrollador. Tu negocio, tu software.',
      'about.testimonials_title': 'Lo que dicen los clientes',
      'about.testimonial_roberto': 'Ruben fue contratado para crear un ecosistema de pedidos con interfaces duales para clientes y personal de cocina. Los clientes disfrutan una experiencia fluida con seguimiento de pedidos en tiempo real, mientras el Panel de Cocina permite al personal gestionar pedidos de Pendiente a Completado en tiempo real.',
      'about.cta_title':      '\u00bfListo para construir algo real?',
      'about.cta_lead':       'Paquetes desde <strong>{pkg_from}</strong> \u00b7 Web + iOS + Android \u00b7 Estudio en Fresno',
      'about.cta_btn':        'Iniciar un proyecto',

      /* ── Testimonials ───────────────────────────────────── */
      'testimonials.title':       'Reseñas y testimonios',
      'testimonials.lead':        'Comentarios reales de clientes que administran su negocio con el software que construimos — reservas, pedidos y operaciones del d\u00eda a d\u00eda.',
      'testimonials.list_title':   'Lo que dicen los clientes',
      'testimonials.cta_title':    '\u00bfQuieres resultados como estos?',
      'testimonials.cta_lead':     'Paquetes desde <strong>{pkg_from}</strong> \u00b7 Web + iOS + Android \u00b7 Estudio en Fresno',
      'testimonials.cta_btn':      'Iniciar un proyecto',

      /* ── Portfolio ──────────────────────────────────────── */
      'portfolio.title':      'Portafolio',
      'portfolio.industry':   'Industria',
      'portfolio.filter_all': 'Todos',
      'portfolio.loading':    'Cargando proyectos\u2026',
      'portfolio.load_error': 'No se pudieron cargar los proyectos. Revisa tu conexi\u00f3n e int\u00e9ntalo de nuevo.',
      'portfolio.retry':      'Reintentar',

      /* ── Services & Pricing ─────────────────────────────── */
      'services.title':       'Precios y Servicios',
      'services.intro':       'Housecall Pro, Jobber, GoDaddy y herramientas as\u00ed te rentan una plantilla gen\u00e9rica, con sus reglas. Nosotros armamos un sitio con tu marca alrededor de c\u00f3mo trabajas, con $0 de enganche: un solo plan mensual cubre la construcci\u00f3n, el hospedaje, las actualizaciones y el soporte. \u00bfPrefieres que sea tuyo por completo? Paga una sola vez con un paquete de propiedad.',

      'services.plans_eyebrow':  'Planes mensuales \u00b7 $0 de enganche',
      'services.plans_title':    'Nosotros lo construimos. T\u00fa lo presumes.',
      'services.plans_lead':     '$0 de enganche y sin cargo de instalaci\u00f3n. Construimos tu sitio, lo hospedamos y lo mantenemos al d\u00eda por un solo precio mensual. M\u00ednimo de 12 meses, luego mes a mes. Pagar anual <strong>ahorra {yearly_pct}</strong>.',
      'services.plan_badge':     '$0 de enganche',
      'services.plan_mo_note':   '$0 de enganche \u00b7 sin cargo de instalaci\u00f3n',
      'services.plan_cta':       'Empieza con $0 de enganche',
      'services.plan_own_note':  'CodeWithRuben es due\u00f1o del sitio y lo hospeda. \u00bfQuieres que sea tuyo por completo? <a href="#sp-own" class="sp-own-link" data-sp-own-link>Ver opciones de propiedad</a>.',

      'services.plan_web_title': 'Plan Mensual de Sitio Web',
      'services.plan_web_sub':   'Una p\u00e1gina con tu marca para tus clientes, m\u00e1s un panel de due\u00f1o. Nosotros lo construimos, lo hospedamos y lo mantenemos al d\u00eda.',
      'services.plan_web_ann_note': '{ess_permo}/mes, pago anual \u00b7 ahorra {ess_save} vs {ess_full}',
      'services.plan_web_terms': 'M\u00ednimo de 12 meses, luego mes a mes \u00b7 Listo en una semana aprox.',
      'services.plan_web_f1':    'Una p\u00e1gina con tu marca para clientes',
      'services.plan_web_f2':    'Panel de due\u00f1o en /admin: cotizaciones, bandeja y lista simple de trabajos',
      'services.plan_web_f3':    'Cambia servicios, fotos y horarios t\u00fa mismo',
      'services.plan_web_f4':    'Rese\u00f1as + ingl\u00e9s y espa\u00f1ol',
      'services.plan_web_f5':    'Hospedaje, actualizaciones y mantenimiento incluidos',

      'services.plan_std_title': 'Plan Est\u00e1ndar',
      'services.plan_std_sub':   'Un sitio de 1\u20133 p\u00e1ginas con tu marca m\u00e1s apps de iOS y Android para ti y tu equipo, con actualizaciones mensuales incluidas.',
      'services.plan_std_ann_note': '{std_permo}/mes, pago anual \u00b7 ahorra {std_save} vs {std_full}',
      'services.plan_std_terms': 'M\u00ednimo de 12 meses, luego mes a mes \u00b7 Listo en 2\u20133 semanas aprox.',
      'services.plan_std_f1':    'Todo lo del Plan Mensual de Sitio Web',
      'services.plan_std_f2':    '1\u20133 p\u00e1ginas, chat en vivo, galer\u00eda y SEO',
      'services.plan_std_f3':    'Apps de iOS y Android para ti y tu equipo, con configuraci\u00f3n en las tiendas',
      'services.plan_std_f4':    'Env\u00eda fotos y videos cuando quieras \u2014 se publican cada mes',
      'services.plan_std_f5':    'Funciones nuevas a pedido \u00b7 respuestas en 2 d\u00edas h\u00e1biles, 4 horas si tu sitio o app se cae',

      'services.plan_pri_title': 'Plan Prioritario',
      'services.plan_pri_sub':   'Todo lo del Plan Est\u00e1ndar, con actualizaciones semanales, las respuestas m\u00e1s r\u00e1pidas y el primer lugar en la fila.',
      'services.plan_pri_ann_note': '{pri_permo}/mes, pago anual \u00b7 ahorra {pri_save} vs {pri_full}',
      'services.plan_pri_terms': 'M\u00ednimo de 12 meses, luego mes a mes \u00b7 Listo en 2\u20133 semanas aprox.',
      'services.plan_pri_f1':    'Todo lo del Plan Est\u00e1ndar',
      'services.plan_pri_f2':    'Contenido publicado cada semana',
      'services.plan_pri_f3':    'Una actualizaci\u00f3n mayor cada 6 meses (como un redise\u00f1o, o nuevas p\u00e1ginas o herramientas)',
      'services.plan_pri_f4':    'Respuestas en 3 horas h\u00e1biles \u00b7 2 horas si se cae, incluyendo noches y fines de semana',
      'services.plan_pri_f5':    'Primero en la fila, delante de todos los dem\u00e1s clientes',

      'services.own_title':      'Que sea tuyo por completo',
      'services.own_lead':       '\u00bfPrefieres pagar una sola vez? Cada paquete tiene un precio \u00fanico y el sitio es tuyo. Tu primer mes de cuidado va incluido; despu\u00e9s, elige un plan de cuidado abajo para mantenerlo hospedado y al d\u00eda.',

      'services.platform_website': 'Sitio web',
      'services.platform_web_admin': 'Sitio + Admin',
      'services.platform_app':     'App',
      'services.platform_web_app': 'Sitio + App',

      'services.page_title':   'Paquete Inicial',
      'services.page_sub':     'Una p\u00e1gina p\u00fablica para clientes, m\u00e1s un panel de due\u00f1o \u2014 como un sitio de jardiner\u00eda con cotizaciones, trabajos y mensajes. Sin app de tel\u00e9fono.',
      'services.page_note':    'Precio fijo \u00b7 ~1 semana \u00b7 Primer mes de cuidado incluido',
      'services.page_f1':      'Una p\u00e1gina con tu marca (inicio) para clientes',
      'services.page_f2':      'Panel de due\u00f1o en /admin',
      'services.page_f3':      'Cotizaciones, bandeja y lista simple de trabajos',
      'services.page_f4':      'Cambia servicios, fotos y horarios t\u00fa mismo',
      'services.page_f5':      'Rese\u00f1as + ingl\u00e9s y espa\u00f1ol',
      'services.page_cta':     'Elegir paquete de {pkg_starter_page}',

      'services.examples_btn':          'Ver ejemplos',
      'services.examples_live_demo':    'Demo en vivo',
      'services.examples_lead':         'Proyectos de este nivel de paquete.',
      'services.examples_open':         'Ver detalles',
      'services.examples_title_page':   'Ejemplos del Paquete Inicial',
      'services.examples_title_web':    'Ejemplos del Paquete Multip\u00e1gina',
      'services.examples_title_starter':'Ejemplos del Paquete Sitio + App',
      'services.examples_title_growth': 'Ejemplos del Paquete Crecimiento',
      'services.examples_title_linktree':'Ejemplos de Link Tree',

      'services.web_title':    'Paquete Multip\u00e1gina',
      'services.web_sub':      'Un sitio de 1\u20133 p\u00e1ginas con tu marca m\u00e1s el mismo panel de due\u00f1o \u2014 m\u00e1s espacio que el Paquete Inicial, a\u00fan sin app.',
      'services.web_note':     'Precio fijo \u00b7 ~1\u20132 semanas \u00b7 Primer mes de cuidado incluido',
      'services.web_f1':       'Todo lo del Paquete Inicial',
      'services.web_f2':       '1\u20133 p\u00e1ginas en vez de una',
      'services.web_f3':       'Chat en vivo, galer\u00eda y formularios extra',
      'services.web_f4':       'SEO, hospedaje y Link Tree con tu marca',
      'services.web_cta':      'Elegir paquete de {pkg_website}',

      'services.starter_title': 'Paquete Sitio + App',
      'services.starter_sub':   'El mismo sitio con tu marca, m\u00e1s iOS y Android para ti y el equipo. Los clientes se quedan en la web \u2014 cotizaciones y chat, no un panel de operaciones.',
      'services.starter_note':  'Precio fijo \u00b7 ~2\u20133 semanas \u00b7 Primer mes de cuidado incluido',
      'services.starter_f1':    'Todo lo del Paquete Multip\u00e1gina',
      'services.starter_f2':    'iOS y Android para ti y el equipo',
      'services.starter_f3':    'Configuraci\u00f3n en las tiendas de apps',
      'services.starter_f4':    'Alertas cuando alguien consulta',
      'services.starter_cta':   'Elegir paquete de {pkg_starter}',

      'services.growth_badge':  'M\u00e1s Popular',
      'services.growth_title':  'Paquete Crecimiento',
      'services.growth_sub':    'Un sitio con tu marca para clientes, iOS y Android para el equipo, y un panel para leads, trabajos, dinero y el personal.',
      'services.growth_note':   'Precio fijo \u00b7 3\u20134 semanas \u00b7 Primer mes de cuidado incluido',
      'services.growth_f1':     'Todo lo del Paquete Sitio + App',
      'services.growth_f2':     'Admin: calendario, equipo y flujo de trabajos',
      'services.growth_f3':     'Stripe, PDFs y Tap to Pay',
      'services.growth_f4':     'Horas del equipo + antes/despu\u00e9s que t\u00fa apruebas',
      'services.growth_cta':    'Elegir paquete de {pkg_growth}',



      'services.std_recommended': 'Recomendado',
      'services.faq_h3':        'Detalles',
      /* FAQ de servicios */
      'services.faq_eyebrow': 'Preguntas frecuentes',
      'services.faq_title': 'Preguntas, respondidas',
      'services.faq_lead': 'Respuestas claras antes de llamar.',
      'services.faq_call_cta': 'Agenda una llamada de 15 min',
      'hire.free_note': 'Primero un dise\u00f1o gratis: ves tu sitio antes de pagar nada. \u00bfPrefieres hablar? <a href="/schedule/">Agenda una llamada de 15 minutos</a>',
      'hire.submit': 'Quiero mi dise\u00f1o gratis',
      'hire.ph_phone': 'Tel\u00e9fono (para mandarte tu dise\u00f1o por mensaje)',
      'services.faq_text_cta': 'Escr\u00edbele a Ruben \u2192',
      'services.faq_start_cta': 'Quiero mi dise\u00f1o gratis',
      'services.faq_q1': '\u00bfCu\u00e1nto tarda mi sitio en estar listo?',
      'services.faq_a1': 'Un sitio del Plan Mensual de Sitio Web est\u00e1 listo en una semana aprox. Un sitio con su propia app para iOS y Android (planes Est\u00e1ndar y Prioritario, o un paquete con app) toma 2\u20133 semanas, y una p\u00e1gina Link Tree toma 3\u20135 d\u00edas. Las plataformas m\u00e1s grandes se programan despu\u00e9s de una breve llamada inicial.',
      'services.faq_q2': '\u00bfCu\u00e1nto pago al inicio?',
      'services.faq_a2': 'En un plan mensual, $0: sin enganche y sin cargo de instalaci\u00f3n, solo tu precio mensual. Si compras un paquete de propiedad, primero ves un boceto gratis; luego el 50% inicia el proyecto y el otro 50% se paga cuando tu sitio est\u00e9 en l\u00ednea. Pagas desde tu portal de cliente con Zelle, PayPal o Venmo.',
      'services.faq_q9': '\u00bfQu\u00e9 significa el plan de 12 meses?',
      'services.faq_a9': 'Los planes mensuales tienen un m\u00ednimo de 12 meses: pagas el precio de tu plan por lo menos los primeros 12 meses, cada mes o una vez al a\u00f1o (lo que ahorra {yearly_pct}). Ese m\u00ednimo es lo que nos permite construir tu sitio con $0 de enganche.',
      'services.faq_q10': '\u00bfQu\u00e9 pasa despu\u00e9s de 12 meses?',
      'services.faq_a10': 'Tu plan pasa a mes a mes. Qu\u00e9date el tiempo que quieras, o cancela cuando quieras con 30 d\u00edas de aviso.',
      'services.faq_q3': '\u00bfQui\u00e9n es due\u00f1o del sitio web?',
      'services.faq_a3': 'En un plan mensual, CodeWithRuben es due\u00f1o del sitio y lo hospeda. T\u00fa eres due\u00f1o de tu dominio y tu contenido: el nombre de tu negocio, tu logo, fotos y textos. \u00bfQuieres ser due\u00f1o del sitio? Elige un paquete de propiedad, o compra tu sitio m\u00e1s adelante.',
      'services.faq_q11': '\u00bfPuedo comprar mi sitio m\u00e1s adelante?',
      /* TODO(Ruben): precio de compra para sitios de plan (igual que en EN). */
      'services.faq_a11': 'S\u00ed. Puedes comprar tu sitio del plan en cualquier momento; p\u00eddenos el precio de compra. Ve las <a href="#sp-own" class="sp-own-link" data-sp-own-link>opciones de propiedad</a>.',
      'services.faq_q4': '\u00bfQu\u00e9 incluye un plan de cuidado?',
      'services.faq_a4': 'Los planes de cuidado son para sitios que son tuyos: hospedaje, seguridad y mantener todo funcionando. <strong>Esencial</strong> ({ess_mo}/mes) cubre un sitio web. <strong>Est\u00e1ndar</strong> ({std_mo}/mes) cubre un sitio y app, con actualizaciones mensuales y nuevas funciones a petici\u00f3n. <strong>Prioritario</strong> ({pri_mo}/mes) agrega actualizaciones semanales y las respuestas m\u00e1s r\u00e1pidas. Pagar anualmente ahorra {yearly_pct}.',
      'services.faq_q5': '\u00bfPuedo cancelar mi plan de cuidado?',
      'services.faq_a5': 'S\u00ed, puedes cancelar en cualquier momento para los periodos siguientes. Un mes o a\u00f1o que ya comenz\u00f3 no se reembolsa.',
      'services.faq_q6': 'Ya tengo un dominio, \u00bfpuedo conservarlo?',
      'services.faq_a6': 'S\u00ed. Conservas tu dominio y lo conectamos a tu nuevo sitio. \u00bfA\u00fan no tienes dominio? Te registramos uno y est\u00e1 cubierto por tu plan.',
      'services.faq_q7': '\u00bfHacen sitios en espa\u00f1ol?',
      'services.faq_a7': 'S\u00ed. Cada plan y paquete incluye ingl\u00e9s y espa\u00f1ol.',
      'services.faq_q8': '\u00bfC\u00f3mo pido un cambio o reporto un problema?',
      'services.faq_a8': 'Abre una solicitud en tu portal de cliente, es lo m\u00e1s r\u00e1pido. Tambi\u00e9n puedes escribir por correo o mensaje de texto. El horario de soporte es de lunes a viernes de 10am a 6pm (hora del Pac\u00edfico), y los planes Est\u00e1ndar y Prioritario tambi\u00e9n cubren noches y fines de semana si tu sitio deja de funcionar.',
      'services.linktree_h3':    '\u00bfSolo necesitas un enlace de bio?',
      'services.linktree_lead':  'Un Link Tree con tu marca para Instagram y TikTok — un enlace que lleva a reservar, llamar o visitar tu sitio. No necesitas un sitio completo.',
      'services.linktree_badge': 'Independiente',
      'services.linktree_title': 'Link Tree',
      'services.linktree_sub':   'Una p\u00e1gina de enlaces con tu marca — avatar, bio, botones de acci\u00f3n e iconos sociales. Ideal cuando solo necesitas el enlace de bio.',
      'services.linktree_note':  'Pago \u00fanico \u00b7 ~3\u20135 d\u00edas \u00b7 Dise\u00f1o + configuraci\u00f3n',
      'services.linktree_f1':    'P\u00e1gina con tu marca para Instagram, TikTok y otras redes',
      'services.linktree_f2':    'Avatar, nombre del negocio, bio corta y tus colores',
      'services.linktree_f3':    'Enlaces de acci\u00f3n — reservar, llamar, sitio, men\u00fa y m\u00e1s',
      'services.linktree_f4':    'Fila de iconos sociales + dise\u00f1o m\u00f3vil r\u00e1pido',
      'services.linktree_f5':    'Una ronda de revisi\u00f3n \u00b7 ayuda con hospedaje (subdominio o ruta)',
      'services.linktree_cta':   'Comenzar desde {pkg_linktree}',

      'services.maint_title':   'Planes de Mantenimiento',
      'services.maint_lead':    'Para sitios que son tuyos. Esencial cubre un sitio web; Est\u00e1ndar y Prioritario cubren sitio y app. Precio anual: Esencial {ess_annual}/a\u00f1o \u00b7 Est\u00e1ndar {std_annual}/a\u00f1o \u00b7 Prioritario {pri_annual}/a\u00f1o. Pagar anual <strong>ahorra {yearly_pct}</strong>.',
      'services.maint_promo':   'Clientes nuevos: {promo_period_es} en un plan mensual tienen {promo_pct} de descuento \u2014 Esencial {promo_ess}/mes, Est\u00e1ndar {promo_std}/mes, Prioritario {promo_pri}/mes.',
      'services.ess_promo':     '{promo_card_es}: {promo_ess}/mes',
      'services.std_promo':     '{promo_card_es}: {promo_std}/mes',
      'services.pri_promo':     '{promo_card_es}: {promo_pri}/mes',
      'services.monthly_label': 'Mensual',

      'services.ess_title':     'Cuidado Esencial',
      'services.ess_sub':       'Para un sitio web que es tuyo: se queda hospedado, seguro y en l\u00ednea. Cambios de contenido y funciones nuevas se cotizan aparte.',
      'services.ess_mo_note':   'Respuestas en 5 d\u00edas h\u00e1biles',
      'services.ess_ann_label': 'Anual <span class="maintenance-save-badge">Ahorra {yearly_pct}</span>',
      'services.ess_ann_note':  'Solo {ess_permo}/mes, pago anual \u00b7 ahorra {ess_save}',
      'services.ess_f1':        'El sitio se queda hospedado, seguro y en l\u00ednea',
      'services.ess_f2':        'Actualizaciones de seguridad y software',
      'services.ess_f3':        'Preguntas contestadas en 5 d\u00edas h\u00e1biles',
      'services.ess_f4':        'Si tu sitio se cae, respuesta en 1 d\u00eda h\u00e1bil \u2014 solo de lunes a viernes',
      'services.ess_f5':        'Cambios de contenido y funciones nuevas se cotizan aparte',

      'services.std_title':     'Cuidado Est\u00e1ndar',
      'services.std_sub':       'Para un sitio y app que son tuyos. Todo lo de Esencial, m\u00e1s contenido mensual, funciones incluidas y respuestas m\u00e1s r\u00e1pidas \u2014 {std_diff_year} m\u00e1s al a\u00f1o, unos {std_diff_month} al mes.',
      'services.std_mo_note':   'Respuestas en 2 d\u00edas h\u00e1biles',
      'services.std_ann_label': 'Anual <span class="maintenance-save-badge">Ahorra {yearly_pct}</span>',
      'services.std_ann_note':  'Solo {std_permo}/mes, pago anual \u00b7 ahorra {std_save}',
      'services.std_f1':        'Todo lo de Cuidado Esencial',
      'services.std_f2':        'Env\u00eda fotos y videos cuando quieras \u2014 se publican cada mes',
      'services.std_f3':        'Actualizaciones a App Store cada mes si hace falta',
      'services.std_f4':        'Funciones nuevas y mejoras a pedido, m\u00e1s una actualizaci\u00f3n mayor al a\u00f1o (como el redise\u00f1o de p\u00e1ginas, o nuevas p\u00e1ginas o herramientas) \u2014 sin cobro aparte',
      'services.std_f5':        'Preguntas en 2 d\u00edas h\u00e1biles \u00b7 si tu app se cae, respuesta en 4 horas, incluyendo noches y fines de semana',

      'services.pri_title':     'Cuidado Prioritario',
      'services.pri_sub':       'Todo lo de Est\u00e1ndar, m\u00e1s contenido semanal, respuestas m\u00e1s r\u00e1pidas y el primer lugar en la fila \u2014 {pri_diff_year} m\u00e1s al a\u00f1o, unos {pri_diff_month} al mes.',
      'services.pri_mo_note':   'Respuestas en 3 horas h\u00e1biles',
      'services.pri_ann_label': 'Anual <span class="maintenance-save-badge">Ahorra {yearly_pct}</span>',
      'services.pri_ann_note':  'Solo {pri_permo}/mes, pago anual \u00b7 ahorra {pri_save}',
      'services.pri_f1':        'Todo lo de Cuidado Est\u00e1ndar',
      'services.pri_f2':        'Contenido publicado cada semana \u00b7 una actualizaci\u00f3n mayor cada 6 meses',
      'services.pri_f4':        'Preguntas en 3 horas h\u00e1biles \u00b7 si tu app se cae, respuesta en 2 horas, incluyendo noches y fines de semana',
      'services.pri_f5':        'Primero en la fila, delante de todos los dem\u00e1s clientes',
      'services.maint_cta':     'Hablar sobre el Plan',
      'services.maint_policy':  'Tu primer mes incluido es el plan que elijas. La cola es Prioritario, luego Est\u00e1ndar, luego Esencial. El trabajo a la medida fuera del ritmo de extras se cotiza aparte. Respondemos en el reloj; la reparaci\u00f3n usa las horas que queden. D\u00edas de semana 10am\u20136pm Pac\u00edfico. Portal de preferencia; correo y texto tambi\u00e9n cuentan.',

      'services.buyout_jump':   '\u00bfQuieres que sea tuyo por completo? Ver opciones de propiedad \u2193',

      /* ── Hire Me form ───────────────────────────────────── */
      'hire.package_label':       'Paquete o servicio',
      'hire.package_placeholder': 'A\u00fan no s\u00e9 / alcance personalizado',
      'hire.package_none':        'A\u00fan no s\u00e9 / alcance personalizado',
      'hire.package_linktree':    'Link Tree — {pkg_linktree_range}',
      'hire.package_page':        'Paquete Inicial — {pkg_starter_page}',
      'hire.package_website':     'Paquete Multip\u00e1gina — {pkg_website}',
      'hire.package_starter':     'Paquete Sitio + App — {pkg_starter}',
      'hire.package_growth':      'Paquete Crecimiento — {pkg_growth}',
      'hire.package_agency':      'Plataforma Empresarial (Sitio + App) — {pkg_agency_k}–{pkg_agency_max_k}',
      'hire.package_studio':      'Studio Build (Sitio + App) — {pkg_studio_k}–{pkg_studio_max_k}',
      'hire.package_hint':        '\u00bfNecesitas ayuda para elegir?',
      'hire.package_hint_link':   'Ver detalles de paquetes',

      /* ── Onboarding banners ─────────────────────────────── */
      'cookie.title':   'Cookies y anal\u00edtica',
      'cookie.desc':    'Con tu permiso, usamos cookies de Google Analytics para ver qu\u00e9 p\u00e1ginas se visitan y qu\u00e9 botones se usan, y as\u00ed mejorar el sitio. Sin anuncios y nunca vendemos tus datos. Si rechazas, la anal\u00edtica queda apagada.',
      'cookie.decline': 'Rechazar',
      'cookie.accept':  'Aceptar',
      'cookie.learn':   'Pol\u00edtica de cookies \u00b7 cambia tu elecci\u00f3n cuando quieras',

      /* ── Contact ────────────────────────────────────────── */
      'contact.title':          'Contacto',
      'contact.page_lead':      'Preguntas r\u00e1pidas, mantenimiento o propiedad \u2014 para un brief completo,',
      'contact.page_lead_link': 'iniciar un proyecto',
      'contact.form_title':     'Env\u00eda un mensaje r\u00e1pido',
      'contact.form_lead':      'Pregunta algo breve — te respondo en tu hilo privado.',
      'contact.ph_name':        'Nombre completo',
      'contact.ph_email':       'Correo electr\u00f3nico',
      'contact.ph_message':     'Tu pregunta o nota breve',
      'contact.send_btn':       'Enviar mensaje',
      'contact.recaptcha':      'Protegido por reCAPTCHA. Se aplican la <a href="https://policies.google.com/privacy" target="_blank" rel="noopener">Pol\u00edtica de privacidad</a> y los <a href="https://policies.google.com/terms" target="_blank" rel="noopener">T\u00e9rminos</a> de Google.',
      'contact.success_title':  'Mensaje recibido',
      'contact.success_text':   'Tu mensaje fue guardado \u2014 normalmente respondemos en 24 a 72 horas. Abre tu hilo privado para continuar la conversaci\u00f3n.',
      'contact.success_btn':    'Abrir tu conversaci\u00f3n',
    }
  };

  /** {token} values come from care-pricing.js so prices are set in one place. */
  function interpolate(val) {
    var vars = window.CWR_I18N_VARS || {};
    return String(val).replace(/\{([a-z_]+)\}/g, function (m, k) {
      return vars[k] != null ? vars[k] : m;
    });
  }

  function applyTranslations(lang) {
    if (!CWR_I18N[lang]) lang = 'en';
    document.documentElement.setAttribute('data-lang', lang);
    localStorage.setItem('cwr-lang', lang);

    document.querySelectorAll('[data-i18n]').forEach(function (el) {
      var key = el.getAttribute('data-i18n');
      var val = CWR_I18N[lang][key];
      if (val !== undefined) el.innerHTML = interpolate(val);
    });

    document.querySelectorAll('[data-i18n-ph]').forEach(function (el) {
      var key = el.getAttribute('data-i18n-ph');
      var val = CWR_I18N[lang][key];
      if (val === undefined) return;
      el.placeholder = val;
      // Placeholder-only fields carry the same text as their accessible name.
      if (el.hasAttribute('aria-label')) el.setAttribute('aria-label', val);
    });

    document.querySelectorAll('.cwr-lang-btn').forEach(function (btn) {
      var active = btn.getAttribute('data-lang-target') === lang;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });

    // Package offers rewrite prices/CTAs after the translated text lands.
    if (window.PackagePricing) window.PackagePricing.applyToPage();

    var hirePackageInput = document.querySelector('[data-page="hire-me"] [data-hire-package-input]');
    if (hirePackageInput && typeof window.syncBusinessDocSelectUI === 'function') {
      window.syncBusinessDocSelectUI(hirePackageInput);
    }

    // Script-rendered text (e.g. the homepage spotlight) redraws in the new language.
    try {
      document.dispatchEvent(new CustomEvent('cwr:langchange', { detail: { lang: lang } }));
    } catch (e) {}
  }

  // Read by scripts/lib/prices.mjs, which writes the {pkg_*} strings into the
  // page shells' static text with the current prices.
  window.CWR_I18N = CWR_I18N;
  window.cwrSetLang = function (lang) { applyTranslations(lang); };
  window.cwrGetLang = function () {
    return document.documentElement.getAttribute('data-lang') || 'en';
  };
  window.cwrT = function (key, fallback) {
    var lang = document.documentElement.getAttribute('data-lang') || localStorage.getItem('cwr-lang') || 'en';
    if (!CWR_I18N[lang]) lang = 'en';
    var val = CWR_I18N[lang][key];
    if (val == null && lang !== 'en') val = CWR_I18N.en[key];
    if (val == null) return fallback || '';
    return interpolate(val).replace(/<[^>]*>/g, '');
  };
  window.cwrToggleLang = function () {
    var cur = document.documentElement.getAttribute('data-lang') || 'en';
    applyTranslations(cur === 'en' ? 'es' : 'en');
  };

  /** ?lang=es on a link (e.g. the Spanish ad → /hire-me) wins over the saved choice. */
  function initialLang() {
    try {
      var fromUrl = new URLSearchParams(window.location.search).get('lang');
      if (fromUrl && CWR_I18N[fromUrl.toLowerCase()]) return fromUrl.toLowerCase();
    } catch (e) { /* old browsers */ }
    return localStorage.getItem('cwr-lang') || 'en';
  }

  // Apply linked, saved, or default language once DOM is ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () {
      applyTranslations(initialLang());
    });
  } else {
    applyTranslations(initialLang());
  }
})();
