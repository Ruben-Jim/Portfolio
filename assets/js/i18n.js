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
      'home.demo_link_full':  'Full portfolio',
      'home.process_kicker':  'Real project',
      'home.process_title':   'From template to launched site',
      'home.process_lead':    'Redemption Ink, a tattoo shop in Fresno. Drag the line to compare.',
      'home.ba_before':       'Template',
      'home.ba_after':        'Launched',
      'home.ba_aria':         'Drag to compare the template and the finished site',
      'home.ba_open_before':  'Open the template',
      'home.ba_open_after':   'Open Redemption Ink',
      'home.step1_title':     '1. Start from a template',
      'home.step1_desc':      'We visited the shop and showed the owner a ready-made tattoo shop site, live on a phone.',
      'home.step2_title':     '2. Tell us what fits',
      'home.step2_desc':      'The owner shared the shop\'s style, photos, prices, and websites they liked.',
      'home.step3_title':     '3. We build and launch',
      'home.step3_desc':      'The template became Redemption Ink: online booking, prices, and English and Spanish.',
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
      'services.intro':        'Housecall Pro, Jobber, GoDaddy, and tools like them rent you a generic template, with monthly fees and their rules. We build a branded website and app around how you actually work, and keep it running for you. You pay a setup package, then a monthly care plan for hosting, updates, and support. Every package includes 1 month of the care plan you pick. Want to own the code outright? There’s an Ownership Upgrade.',

      'services.platform_website': 'Website',
      'services.platform_web_admin': 'Website + Admin',
      'services.platform_app':     'App',
      'services.platform_web_app': 'Website + App',

      'services.page_title':   'Starter Package',
      'services.page_sub':     'A one-page site, plus your own dashboard to see quotes, jobs, and messages.',
      'services.page_note':    'About 1 week',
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
      'services.examples_title_web':    'Business Package examples',
      'services.examples_title_starter':'Website + App Package examples',
      'services.examples_title_growth': 'Premium Package examples',
      'services.examples_title_linktree':'Link Tree examples',

      'services.web_title':    'Business Package',
      'services.web_sub':      'Up to 3 pages with your dashboard, live chat, a photo gallery, and help showing up on Google near you.',
      'services.web_note':     'About 1\u20132 weeks',
      'services.web_f1':       'Everything in Starter Package',
      'services.web_f2':       '1\u20133 pages instead of one',
      'services.web_f3':       'Live chat, gallery, and extra forms',
      'services.web_f4':       'SEO, hosting, and a branded Link Tree',
      'services.web_cta':      'Choose {pkg_website} Package',

      'services.starter_title': 'Website + App Package',
      'services.starter_sub':   'The same branded site, plus iOS &amp; Android for you and the team. Customers stay on the website \u2014 quotes and chat, not a full ops dashboard.',
      'services.starter_note':  'Fixed price \u00b7 ~2\u20133 weeks \u00b7 First month of care included',
      'services.starter_f1':    'Everything in Business Package',
      'services.starter_f2':    'iOS &amp; Android for you and the team',
      'services.starter_f3':    'App store setup',
      'services.starter_f4':    'Alerts on new inquiries',
      'services.starter_cta':   'Choose {pkg_starter} Package',

      'services.growth_badge':  'Most Popular',
      'services.growth_title':  'Premium Package',
      'services.growth_sub':    'Your website plus your own iPhone and Android app, with payments built in.',
      'services.growth_note':   '3\u20134 weeks + app store review',
      'services.growth_f1':     'Everything in Business Package',
      'services.growth_f2':     'iOS &amp; Android apps for you and the crew',
      'services.growth_f3':     'App store setup + alerts on new inquiries',
      'services.growth_f4':     'Admin: calendar, crew, and job workflow',
      // Pricing cards + compare table sections
      'services.platform_link': 'Link page',
      'services.platform_one_page': 'One page + dashboard',
      'services.platform_full_site': 'Full website + dashboard',
      'services.platform_web_apps': 'Website + apps',
      'services.popular_badge': 'Most popular',
      'services.offer_banner': 'Holiday pricing',
      'services.up_title': 'Already a client? Upgrade anytime',
      'services.up_lead': 'What you\'ve paid counts toward the next package.',
      'services.up_have': 'I have',
      'services.up_want': 'I want',
      'services.up_pay': 'You pay',
      'services.up_note': 'At today\'s prices. Paid a different price? Your upgrade is the new package\'s price minus what you paid.',
      'services.see_included': 'See what\'s included \u2193',
      'services.cmp_col_linktree': 'Link Tree',
      'services.c_site_link': 'Link page',
      'services.c_addon': 'Add-on',
      'services.c_setup_help': 'Setup help',
      'services.c_35d': '3\u20135 days',
      'services.g_site': 'Your website',
      'services.g_seo': 'SEO and search',
      'services.g_app': 'App and operations',
      'services.g_start': 'Getting started',
      'services.r_linktree': 'Branded Link Tree',
      'services.r_hosting': 'Hosting',
      'services.r_google': 'Found on Google search',
      'services.r_ai': 'Found in AI chats like ChatGPT, Gemini, and Claude',
      'services.r_reviewlink': 'Review request link + QR card',
      'services.r_local': 'Local service + city pages',
      'services.r_maps': 'Bing + Apple Maps listings',
      'services.r_report': 'Monthly search report',
      'services.r_gbp': 'Google Business Profile setup',
      'services.g_linktree': 'Link Tree (included in every package)',
      'services.r_lt_page': 'Branded link-in-bio page for Instagram and TikTok',
      'services.r_lt_brand': 'Your logo, bio, and brand colors',
      'services.r_lt_links': 'Action links: book, call, website, menu',
      'services.r_lt_social': 'Social icons + fast mobile layout',
      'services.r_lt_rev': 'One revision round',
      'services.growth_f5':     'Stripe, PDFs y Tap to Pay',
      'services.growth_f6':     'Horas del equipo + antes/despu\u00e9s que t\u00fa apruebas',
      'services.r_store': 'App store setup',
      'services.r_alerts': 'Alerts on new inquiries',
      // Compare plans table (Starter, Business, Growth)
      'services.cmp_eyebrow': 'Compare plans',
      'services.cmp_title': 'What each package includes',
      'services.cmp_feature': 'What you get',
      'services.cmp_col_starter': 'Starter',
      'services.cmp_col_business': 'Business',
      'services.cmp_col_growth': 'Premium',
      'services.cmp_yes': 'Included',
      'services.cmp_no': 'Not included',
      'services.r_site': 'Branded website',
      'services.c_site_1': '1 page',
      'services.c_site_3': '1\u20133 pages',
      'services.c_site_full': 'Full site',
      'services.r_admin': 'Owner admin: quotes, inbox, and job list',
      'services.r_edit': 'Change services, photos, and hours yourself',
      'services.r_reviews': 'Reviews + English and Spanish',
      'services.r_chat': 'Live chat, gallery, and extra forms',
      'services.r_seo': 'SEO, hosting, and a branded Link Tree',
      'services.r_apps': 'iOS & Android apps for you and the crew',
      'services.r_workflow': 'Calendar, crew, and job workflow',
      'services.r_pay': 'Stripe, PDFs, and Tap to Pay',
      'services.r_crew': 'Crew hours + before/after photos you approve',
      'services.r_care': 'First month of care included',
      'services.r_live': 'Live in',
      'services.c_1w': '~1 week',
      'services.c_12w': '~1\u20132 weeks',
      'services.c_34w': '3\u20134 weeks',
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
      'services.faq_a1': 'Most sites are live in about 1\u20132 weeks. A Link Tree page takes 3\u20135 days, and a website with its own iOS and Android app takes 2\u20133 weeks. Bigger platforms get scheduled after a short discovery call.',
      'services.faq_q2': 'What do I pay upfront?',
      'services.faq_a2': 'Nothing to see your design \u2014 you get a free mockup first. If you like it, 50% starts the build and the other 50% is due when your site goes live. You pay through your client portal with Zelle, PayPal or Venmo, and every package includes your first month of care.',
      'services.faq_q3': 'Do I own my website?',
      'services.faq_a3': 'Your package is a license to use what we build. That way you can fully trust CodeWithRuben to manage the system made for your business: hosting, updates and support are all handled for you. If you\u2019d rather own the code outright, there\u2019s an Ownership Upgrade (buyout), usually $8,000\u2013$15,000 \u2014 most often chosen by larger companies with their own tech team. After a buyout, hosting and support from CWR end.',
      'services.faq_q4': 'What does a care plan cover?',
      'services.faq_a4': 'Hosting, security and keeping your site and app running. <strong>Essential</strong> ({ess_mo}/mo) covers the basics, with app store updates 4 times a year. <strong>Standard</strong> ({std_mo}/mo) adds monthly updates and new features on request. <strong>Priority</strong> ({pri_mo}/mo) adds weekly updates and the fastest replies. Paying yearly saves {yearly_pct}.',
      'services.faq_q5': 'Can I cancel my care plan?',
      'services.faq_a5': 'Yes \u2014 you can cancel going forward, anytime. A month or year that has already started isn\u2019t refunded.',
      'services.faq_q6': 'I already have a domain. Can I keep it?',
      'services.faq_a6': 'Yes. You keep your domain and we point it to your new site. No domain yet? We\u2019ll register one for you, and it\u2019s covered by your care plan.',
      'services.faq_q7': 'Do you build in Spanish?',
      'services.faq_a7': 'Yes. Every package includes English and Spanish.',
      'services.faq_q8': 'How do I ask for a change or report a problem?',
      'services.faq_a8': 'Open a request in your client portal \u2014 that\u2019s fastest. Email and text work too. Support hours are weekdays 10am\u20136pm Pacific, and Standard and Priority also cover nights and weekends if your site is down.',
      'services.linktree_h3':    'Just need a bio link?',
      'services.linktree_lead':  'A branded Link Tree for Instagram and TikTok — one link that sends people to book, call, or visit your site. No full website required.',
      'services.linktree_badge': 'Standalone',
      'services.linktree_title': 'Link Tree',
      'services.linktree_sub':   'A branded link page for your Instagram and TikTok bio, with your links and social icons.',
      'services.linktree_note':  'Or from {pkg_linktree_year_mo}/mo paid yearly \u00b7 No setup fee',
      'services.linktree_f1':    'Branded page for Instagram, TikTok, and other social bios',
      'services.linktree_f2':    'Avatar, business name, short bio, and your brand colors',
      'services.linktree_f3':    'Stacked action links — book, call, website, menu, and more',
      'services.linktree_f4':    'Social icons row + mobile-first, fast-loading layout',
      'services.linktree_f5':    'One revision round \u00b7 hosting setup help (subdomain or path)',
      'services.linktree_cta':   'Choose Link Tree',

      'services.maint_title':   'Maintenance Plans',
      'services.maint_lead':    'Annual pricing: Essential {ess_annual}/year · Standard {std_annual}/year · Priority {pri_annual}/year. Paying annually <strong>saves {yearly_pct}</strong> compared to month-to-month on any plan.',
      'services.maint_promo':   'New clients: {promo_period_en} on a monthly plan are {promo_pct} off \u2014 Essential {promo_ess}/mo, Standard {promo_std}/mo, Priority {promo_pri}/mo.',
      'services.ess_promo':     '{promo_card_en}: {promo_ess}/mo',
      'services.std_promo':     '{promo_card_en}: {promo_std}/mo',
      'services.pri_promo':     '{promo_card_en}: {promo_pri}/mo',
      'services.monthly_label': 'Monthly',

      'services.ess_title':     'Essential Care',
      'services.ess_sub':       'Your website and app stay hosted, secure, and online. Content changes and new features are quoted separately.',
      'services.ess_mo_note':   'Replies in 5 business days',
      'services.ess_ann_label': 'Annual <span class="maintenance-save-badge">Save {yearly_pct}</span>',
      'services.ess_ann_note':  'Just {ess_permo}/mo, paid yearly \u00b7 save {ess_save}',
      'services.ess_f1':        'Website and app stay hosted, secure, and online',
      'services.ess_f2':        'App Store and Play Store updates 4 times a year',
      'services.ess_f3':        'Questions answered in 5 business days',
      'services.ess_f4':        'If your app is down, reply in 1 business day \u2014 weekdays only',
      'services.ess_f5':        'Website content changes and new features are quoted separately',

      'services.std_title':     'Standard Care',
      'services.std_sub':       'Everything in Essential, plus monthly content, included features, and faster replies \u2014 {std_diff_year} more a year, about {std_diff_month} a month.',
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

      'services.buyout_h3':     'Ownership Upgrade (Buyout)',
      'services.buyout_jump':   'Want to own it outright? See Ownership Upgrade \u2192',
      'services.buyout_hide':   'Hide Ownership Upgrade \u2191',
      'services.buyout_badge':  'Optional',
      'services.buyout_title':  'Ownership Upgrade (Buyout Option)',
      'services.buyout_sub':    'Ready to own it outright? This one-time buyout transfers the site, app, code, stores, and accounts to you. After handoff, CodeWithRuben no longer hosts, maintains, or supports the product — it\u2019s yours to run or hand to another developer.',
      'services.buyout_note':   'One-time fee \u00b7 Scope-based \u00b7 Separate from setup packages and monthly care',
      'services.buyout_f1':     'Full ownership — code, files, and store listings transfer to you',
      'services.buyout_f2':     'Accounts, logins, and documentation handed to you or your developer',
      'services.buyout_f3':     'CWR hosting, maintenance, and support stop at handoff',
      'services.buyout_cta':    'Discuss Ownership Transfer',
      'services.note':          '<strong>Note:</strong> Packages are a license to use what we build, plus the monthly care plan you pick (first month included). CodeWithRuben owns the product until an Ownership Upgrade (buyout) is completed. After buyout, hosting, maintenance, and support from CWR end.',

      /* ── Hire Me form ───────────────────────────────────── */
      'hire.package_label':       'Package or service',
      'hire.package_placeholder': 'Not sure yet / custom scope',
      'hire.package_none':        'Not sure yet / custom scope',
      'hire.package_linktree':    'Link Tree — {pkg_linktree_range}',
      'hire.package_page':        'Starter Package — {pkg_starter_page}',
      'hire.package_website':     'Business Package — {pkg_website}',
      'hire.package_starter':     'Website + App Package — {pkg_starter}',
      'hire.package_growth':      'Premium Package — {pkg_growth}',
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
      'home.demo_link_full':  'Portafolio completo',
      'home.process_kicker':  'Proyecto real',
      'home.process_title':   'De plantilla a sitio publicado',
      'home.process_lead':    'Redemption Ink, un estudio de tatuajes en Fresno. Desliza la l\u00ednea para comparar.',
      'home.ba_before':       'Plantilla',
      'home.ba_after':        'Publicado',
      'home.ba_aria':         'Desliza para comparar la plantilla con el sitio terminado',
      'home.ba_open_before':  'Ver la plantilla',
      'home.ba_open_after':   'Ver Redemption Ink',
      'home.step1_title':     '1. Empezamos con una plantilla',
      'home.step1_desc':      'Visitamos el estudio y le mostramos al due\u00f1o un sitio de tatuajes ya hecho, en vivo en el tel\u00e9fono.',
      'home.step2_title':     '2. Nos dices qu\u00e9 te gusta',
      'home.step2_desc':      'El due\u00f1o comparti\u00f3 el estilo del estudio, fotos, precios y sitios web que le gustaban.',
      'home.step3_title':     '3. Lo construimos y lanzamos',
      'home.step3_desc':      'La plantilla se convirti\u00f3 en Redemption Ink: citas en l\u00ednea, precios, e ingl\u00e9s y espa\u00f1ol.',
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
      'services.intro':       'Housecall Pro, Jobber, GoDaddy y herramientas as\u00ed te rentan una plantilla gen\u00e9rica, con cuotas mensuales y sus reglas. Nosotros armamos un sitio y app con tu marca alrededor de c\u00f3mo trabajas, y lo mantenemos funcionando por ti. Pagas un paquete de arranque y luego un plan mensual de cuidado (hospedaje, actualizaciones y soporte). Cada paquete incluye 1 mes del plan de cuidado que elijas. \u00bfQuieres ser due\u00f1o del c\u00f3digo? Existe la Mejora de Propiedad.',

      'services.platform_website': 'Sitio web',
      'services.platform_web_admin': 'Sitio + Admin',
      'services.platform_app':     'App',
      'services.platform_web_app': 'Sitio + App',

      'services.page_title':   'Paquete Inicial',
      'services.page_sub':     'Un sitio de una p\u00e1gina, m\u00e1s tu propio panel para ver cotizaciones, trabajos y mensajes.',
      'services.page_note':    'Alrededor de 1 semana',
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
      'services.examples_title_web':    'Ejemplos del Paquete Negocio',
      'services.examples_title_starter':'Ejemplos del Paquete Sitio + App',
      'services.examples_title_growth': 'Ejemplos del Paquete Premium',
      'services.examples_title_linktree':'Ejemplos de Link Tree',

      'services.web_title':    'Paquete Negocio',
      'services.web_sub':      'Hasta 3 p\u00e1ginas con tu panel, chat en vivo, galer\u00eda de fotos y ayuda para aparecer en Google cerca de ti.',
      'services.web_note':     'Alrededor de 1\u20132 semanas',
      'services.web_f1':       'Todo lo del Paquete Inicial',
      'services.web_f2':       '1\u20133 p\u00e1ginas en vez de una',
      'services.web_f3':       'Chat en vivo, galer\u00eda y formularios extra',
      'services.web_f4':       'SEO, hospedaje y Link Tree con tu marca',
      'services.web_cta':      'Elegir paquete de {pkg_website}',

      'services.starter_title': 'Paquete Sitio + App',
      'services.starter_sub':   'El mismo sitio con tu marca, m\u00e1s iOS y Android para ti y el equipo. Los clientes se quedan en la web \u2014 cotizaciones y chat, no un panel de operaciones.',
      'services.starter_note':  'Precio fijo \u00b7 ~2\u20133 semanas \u00b7 Primer mes de cuidado incluido',
      'services.starter_f1':    'Todo lo del Paquete Negocio',
      'services.starter_f2':    'iOS y Android para ti y el equipo',
      'services.starter_f3':    'Configuraci\u00f3n en las tiendas de apps',
      'services.starter_f4':    'Alertas cuando alguien consulta',
      'services.starter_cta':   'Elegir paquete de {pkg_starter}',

      'services.growth_badge':  'M\u00e1s Popular',
      'services.growth_title':  'Paquete Premium',
      'services.growth_sub':    'Tu sitio m\u00e1s tu propia app para iPhone y Android, con pagos incluidos.',
      'services.growth_note':   '3\u20134 semanas + revisi\u00f3n de la tienda de apps',
      'services.growth_f1':     'Todo lo del Paquete Negocio',
      'services.growth_f2':     'Apps de iOS y Android para ti y tu equipo',
      'services.growth_f3':     'Configuraci\u00f3n en las tiendas de apps + alertas cuando alguien consulta',
      'services.growth_f4':     'Admin: calendario, equipo y flujo de trabajos',
      // Pricing cards + compare table sections
      'services.platform_link': 'P\u00e1gina de enlaces',
      'services.platform_one_page': 'Una p\u00e1gina + panel',
      'services.platform_full_site': 'Sitio completo + panel',
      'services.platform_web_apps': 'Sitio + apps',
      'services.popular_badge': 'M\u00e1s popular',
      'services.offer_banner': 'Precios de temporada',
      'services.up_title': '\u00bfYa eres cliente? Sube de paquete cuando quieras',
      'services.up_lead': 'Lo que ya pagaste cuenta para el siguiente paquete.',
      'services.up_have': 'Tengo',
      'services.up_want': 'Quiero',
      'services.up_pay': 'Pagas',
      'services.up_note': 'Con los precios de hoy. \u00bfPagaste otro precio? Tu mejora es el precio del nuevo paquete menos lo que pagaste.',
      'services.see_included': 'Ver qu\u00e9 incluye \u2193',
      'services.cmp_col_linktree': 'Link Tree',
      'services.c_site_link': 'P\u00e1gina de enlaces',
      'services.c_addon': 'Extra',
      'services.c_setup_help': 'Ayuda para configurar',
      'services.c_35d': '3\u20135 d\u00edas',
      'services.g_site': 'Tu sitio web',
      'services.g_seo': 'SEO y b\u00fasquedas',
      'services.g_app': 'App y operaciones',
      'services.g_start': 'Para empezar',
      'services.r_linktree': 'Link Tree con tu marca',
      'services.r_hosting': 'Hosting',
      'services.r_google': 'Aparece en Google',
      'services.r_ai': 'Aparece en chats de IA como ChatGPT, Gemini y Claude',
      'services.r_reviewlink': 'Link y c\u00f3digo QR para pedir rese\u00f1as',
      'services.r_local': 'P\u00e1ginas por servicio y ciudad',
      'services.r_maps': 'Listado en Bing y Apple Maps',
      'services.r_report': 'Reporte mensual de b\u00fasquedas',
      'services.r_gbp': 'Configuraci\u00f3n de Google Business Profile',
      'services.g_linktree': 'Link Tree (incluido en todos los paquetes)',
      'services.r_lt_page': 'P\u00e1gina de enlaces con tu marca para Instagram y TikTok',
      'services.r_lt_brand': 'Tu logo, bio y colores de marca',
      'services.r_lt_links': 'Botones de acci\u00f3n: reservar, llamar, sitio web, men\u00fa',
      'services.r_lt_social': 'Iconos sociales + dise\u00f1o r\u00e1pido para celular',
      'services.r_lt_rev': 'Una ronda de cambios',
      'services.growth_f5':     'Stripe, PDFs y Tap to Pay',
      'services.growth_f6':     'Horas del equipo + antes/despu\u00e9s que t\u00fa apruebas',
      'services.r_store': 'Configuraci\u00f3n en las tiendas de apps',
      'services.r_alerts': 'Alertas cuando alguien consulta',
      // Compare plans table (Starter, Business, Growth)
      'services.cmp_eyebrow': 'Compara paquetes',
      'services.cmp_title': 'Lo que incluye cada paquete',
      'services.cmp_feature': 'Lo que recibes',
      'services.cmp_col_starter': 'Inicial',
      'services.cmp_col_business': 'Negocio',
      'services.cmp_col_growth': 'Premium',
      'services.cmp_yes': 'Incluido',
      'services.cmp_no': 'No incluido',
      'services.r_site': 'Sitio web con tu marca',
      'services.c_site_1': '1 p\u00e1gina',
      'services.c_site_3': '1\u20133 p\u00e1ginas',
      'services.c_site_full': 'Sitio completo',
      'services.r_admin': 'Panel de due\u00f1o: cotizaciones, mensajes y lista de trabajos',
      'services.r_edit': 'Cambia servicios, fotos y horario t\u00fa mismo',
      'services.r_reviews': 'Rese\u00f1as + ingl\u00e9s y espa\u00f1ol',
      'services.r_chat': 'Chat en vivo, galer\u00eda y formularios extra',
      'services.r_seo': 'SEO, hosting y Link Tree con tu marca',
      'services.r_apps': 'Apps de iOS y Android para ti y tu equipo',
      'services.r_workflow': 'Calendario, equipo y flujo de trabajos',
      'services.r_pay': 'Stripe, PDFs y Tap to Pay',
      'services.r_crew': 'Horas del equipo + fotos de antes/despu\u00e9s que t\u00fa apruebas',
      'services.r_care': 'Primer mes de mantenimiento incluido',
      'services.r_live': 'Listo en',
      'services.c_1w': '~1 semana',
      'services.c_12w': '~1\u20132 semanas',
      'services.c_34w': '3\u20134 semanas',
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
      'services.faq_a1': 'La mayor\u00eda de los sitios est\u00e1n listos en 1\u20132 semanas. Una p\u00e1gina Link Tree toma 3\u20135 d\u00edas, y un sitio con su propia app para iOS y Android toma 2\u20133 semanas. Las plataformas m\u00e1s grandes se programan despu\u00e9s de una breve llamada inicial.',
      'services.faq_q2': '\u00bfCu\u00e1nto pago al inicio?',
      'services.faq_a2': 'Nada para ver tu dise\u00f1o: primero recibes un boceto gratis. Si te gusta, el 50% inicia el proyecto y el otro 50% se paga cuando tu sitio est\u00e9 en l\u00ednea. Pagas desde tu portal de cliente con Zelle, PayPal o Venmo, y cada paquete incluye tu primer mes de cuidado.',
      'services.faq_q3': '\u00bfSoy due\u00f1o de mi sitio web?',
      'services.faq_a3': 'Tu paquete es una licencia para usar lo que construimos. As\u00ed puedes confiar plenamente en CodeWithRuben para administrar el sistema hecho para tu negocio: el hospedaje, las actualizaciones y el soporte quedan a nuestro cargo. Si prefieres ser due\u00f1o del c\u00f3digo, existe la Mejora de Propiedad (compra), normalmente de $8,000\u2013$15,000, que suelen elegir empresas m\u00e1s grandes con su propio equipo t\u00e9cnico. Despu\u00e9s de la compra, el hospedaje y el soporte de CWR terminan.',
      'services.faq_q4': '\u00bfQu\u00e9 incluye un plan de cuidado?',
      'services.faq_a4': 'Hospedaje, seguridad y mantener tu sitio y app funcionando. <strong>Esencial</strong> ({ess_mo}/mes) cubre lo b\u00e1sico, con actualizaciones en las tiendas de apps 4 veces al a\u00f1o. <strong>Est\u00e1ndar</strong> ({std_mo}/mes) agrega actualizaciones mensuales y nuevas funciones a petici\u00f3n. <strong>Prioritario</strong> ({pri_mo}/mes) agrega actualizaciones semanales y las respuestas m\u00e1s r\u00e1pidas. Pagar anualmente ahorra {yearly_pct}.',
      'services.faq_q5': '\u00bfPuedo cancelar mi plan de cuidado?',
      'services.faq_a5': 'S\u00ed, puedes cancelar en cualquier momento para los periodos siguientes. Un mes o a\u00f1o que ya comenz\u00f3 no se reembolsa.',
      'services.faq_q6': 'Ya tengo un dominio, \u00bfpuedo conservarlo?',
      'services.faq_a6': 'S\u00ed. Conservas tu dominio y lo conectamos a tu nuevo sitio. \u00bfA\u00fan no tienes dominio? Te registramos uno y est\u00e1 cubierto por tu plan de cuidado.',
      'services.faq_q7': '\u00bfHacen sitios en espa\u00f1ol?',
      'services.faq_a7': 'S\u00ed. Cada paquete incluye ingl\u00e9s y espa\u00f1ol.',
      'services.faq_q8': '\u00bfC\u00f3mo pido un cambio o reporto un problema?',
      'services.faq_a8': 'Abre una solicitud en tu portal de cliente, es lo m\u00e1s r\u00e1pido. Tambi\u00e9n puedes escribir por correo o mensaje de texto. El horario de soporte es de lunes a viernes de 10am a 6pm (hora del Pac\u00edfico), y los planes Est\u00e1ndar y Prioritario tambi\u00e9n cubren noches y fines de semana si tu sitio deja de funcionar.',
      'services.linktree_h3':    '\u00bfSolo necesitas un enlace de bio?',
      'services.linktree_lead':  'Un Link Tree con tu marca para Instagram y TikTok — un enlace que lleva a reservar, llamar o visitar tu sitio. No necesitas un sitio completo.',
      'services.linktree_badge': 'Independiente',
      'services.linktree_title': 'Link Tree',
      'services.linktree_sub':   'Una p\u00e1gina de enlaces con tu marca para Instagram y TikTok, con tus links e iconos sociales.',
      'services.linktree_note':  'O desde {pkg_linktree_year_mo}/mes pagando al a\u00f1o \u00b7 Sin costo de instalaci\u00f3n',
      'services.linktree_f1':    'P\u00e1gina con tu marca para Instagram, TikTok y otras redes',
      'services.linktree_f2':    'Avatar, nombre del negocio, bio corta y tus colores',
      'services.linktree_f3':    'Enlaces de acci\u00f3n — reservar, llamar, sitio, men\u00fa y m\u00e1s',
      'services.linktree_f4':    'Fila de iconos sociales + dise\u00f1o m\u00f3vil r\u00e1pido',
      'services.linktree_f5':    'Una ronda de revisi\u00f3n \u00b7 ayuda con hospedaje (subdominio o ruta)',
      'services.linktree_cta':   'Elegir Link Tree',

      'services.maint_title':   'Planes de Mantenimiento',
      'services.maint_lead':    'Precio anual: Esencial {ess_annual}/a\u00f1o \u00b7 Est\u00e1ndar {std_annual}/a\u00f1o \u00b7 Prioritario {pri_annual}/a\u00f1o. Pagar anual <strong>ahorra {yearly_pct}</strong> comparado con el mes a mes en cualquier plan.',
      'services.maint_promo':   'Clientes nuevos: {promo_period_es} en un plan mensual tienen {promo_pct} de descuento \u2014 Esencial {promo_ess}/mes, Est\u00e1ndar {promo_std}/mes, Prioritario {promo_pri}/mes.',
      'services.ess_promo':     '{promo_card_es}: {promo_ess}/mes',
      'services.std_promo':     '{promo_card_es}: {promo_std}/mes',
      'services.pri_promo':     '{promo_card_es}: {promo_pri}/mes',
      'services.monthly_label': 'Mensual',

      'services.ess_title':     'Cuidado Esencial',
      'services.ess_sub':       'Tu sitio y app se quedan hospedados, seguros y en l\u00ednea. Cambios de contenido y funciones nuevas se cotizan aparte.',
      'services.ess_mo_note':   'Respuestas en 5 d\u00edas h\u00e1biles',
      'services.ess_ann_label': 'Anual <span class="maintenance-save-badge">Ahorra {yearly_pct}</span>',
      'services.ess_ann_note':  'Solo {ess_permo}/mes, pago anual \u00b7 ahorra {ess_save}',
      'services.ess_f1':        'El sitio y la app se quedan hospedados, seguros y en l\u00ednea',
      'services.ess_f2':        'Actualizaciones a App Store y Play Store 4 veces al a\u00f1o',
      'services.ess_f3':        'Preguntas contestadas en 5 d\u00edas h\u00e1biles',
      'services.ess_f4':        'Si tu app se cae, respuesta en 1 d\u00eda h\u00e1bil \u2014 solo de lunes a viernes',
      'services.ess_f5':        'Cambios de contenido y funciones nuevas se cotizan aparte',

      'services.std_title':     'Cuidado Est\u00e1ndar',
      'services.std_sub':       'Todo lo de Esencial, m\u00e1s contenido mensual, funciones incluidas y respuestas m\u00e1s r\u00e1pidas \u2014 {std_diff_year} m\u00e1s al a\u00f1o, unos {std_diff_month} al mes.',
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

      'services.buyout_h3':     'Mejora de Propiedad (Compra)',
      'services.buyout_jump':   '\u00bfQuieres que sea tuyo por completo? Ver Mejora de Propiedad \u2192',
      'services.buyout_hide':   'Ocultar Mejora de Propiedad \u2191',
      'services.buyout_badge':  'Opcional',
      'services.buyout_title':  'Mejora de Propiedad (Opci\u00f3n de Compra)',
      'services.buyout_sub':    '\u00bfListo para ser due\u00f1o total? Esta compra \u00fanica te transfiere el sitio, la app, el c\u00f3digo, las tiendas y las cuentas. Despu\u00e9s de la entrega, CodeWithRuben ya no hospeda, mantiene ni da soporte \u2014 lo corres t\u00fa o tu desarrollador.',
      'services.buyout_note':   'Pago \u00fanico \u00b7 Basado en alcance \u00b7 Separado de los paquetes de arranque y el cuidado mensual',
      'services.buyout_f1':     'Propiedad total \u2014 c\u00f3digo, archivos y fichas de tienda pasan a ti',
      'services.buyout_f2':     'Cuentas, accesos y documentaci\u00f3n para ti o tu desarrollador',
      'services.buyout_f3':     'El hospedaje, mantenimiento y soporte de CWR terminan en la entrega',
      'services.buyout_cta':    'Hablar sobre la Transferencia',
      'services.note':          '<strong>Nota:</strong> Los paquetes son una licencia para usar lo que construimos, m\u00e1s el plan de cuidado mensual que elijas (primer mes incluido). CodeWithRuben es due\u00f1o del producto hasta que se complete una Mejora de Propiedad (compra). Despu\u00e9s de la compra, el hospedaje, mantenimiento y soporte de CWR terminan.',

      /* ── Hire Me form ───────────────────────────────────── */
      'hire.package_label':       'Paquete o servicio',
      'hire.package_placeholder': 'A\u00fan no s\u00e9 / alcance personalizado',
      'hire.package_none':        'A\u00fan no s\u00e9 / alcance personalizado',
      'hire.package_linktree':    'Link Tree — {pkg_linktree_range_n}/mes',
      'hire.package_page':        'Paquete Inicial — {pkg_starter_page}',
      'hire.package_website':     'Paquete Negocio — {pkg_website}',
      'hire.package_starter':     'Paquete Sitio + App — {pkg_starter}',
      'hire.package_growth':      'Paquete Premium — {pkg_growth}',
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

    document.querySelectorAll('[data-i18n-aria-label]').forEach(function (el) {
      var val = CWR_I18N[lang][el.getAttribute('data-i18n-aria-label')];
      if (val !== undefined) el.setAttribute('aria-label', val);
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
