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
      'home.price_line':      'Monthly plans from <strong>{pkg_from}</strong> · <strong>$0 down</strong> · Hosting &amp; updates included',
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
      'home.cta_lead':        'Monthly plans from <strong>{pkg_from}</strong> · $0 down · Fresno-based studio',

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
      'about.cta_lead':       'Monthly plans from <strong>{pkg_from}</strong>, $0 down · Web + iOS + Android · Fresno-based studio',
      'about.cta_btn':        'Start a project',

      /* ── Testimonials ───────────────────────────────────── */
      'testimonials.title':       'Reviews & Testimonials',
      'testimonials.lead':        'Real feedback from clients who run their businesses on software we built — booking, ordering, and day-to-day ops.',
      'testimonials.list_title':   'What clients say',
      'testimonials.cta_title':    'Want results like these?',
      'testimonials.cta_lead':     'Monthly plans from <strong>{pkg_from}</strong>, $0 down · Web + iOS + Android · Fresno-based studio',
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
      'services.intro':        'Housecall Pro, Jobber, GoDaddy, and tools like them rent you a generic template, on their rules. We build a branded website around how you actually work, for $0 down: one monthly plan covers the build, hosting, updates, and support.',

      /* Monthly plans: $0 down, 12-month minimum. Prices come from care-pricing.js
         (the same figures as the care tiers), so they move with Admin → Pricing. */
      'services.plans_eyebrow':  'Monthly plans · $0 down',
      'services.plans_title':    'We build it. You show it off.',
      'services.plans_lead':     '$0 down and no setup fee. We build your site, host it, and keep it updated for one monthly price. 12-month minimum, then month-to-month. Paying yearly <strong>saves {yearly_pct}</strong>.',
      'services.plan_badge':     '$0 down',
      'services.plan_mo_note':   '$0 down · no setup fee',
      'services.plan_cta':       'Get started for $0 down',
      'services.plan_own_note':  'CodeWithRuben owns and hosts the site. Want to own it outright? <a href="#contact" class="sp-own-link" data-sp-buyout-link>Ask about buying it</a>.',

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

      /* Plan comparison table (services page). */
      'services.cmp_eyebrow': 'Compare plans',
      'services.cmp_title': 'Everything included',
      'services.cmp_feature': 'What you get',
      'services.cmp_col_web': 'Website',
      'services.cmp_col_std': 'Standard',
      'services.cmp_col_pri': 'Priority',
      'services.cmp_yes': 'Included',
      'services.cmp_no': 'Not included',
      'services.r_site': 'Branded website',
      'services.c_site_1': '1 page',
      'services.c_site_3': '1\u20133 pages',
      'services.r_admin': 'Owner admin at /admin: quotes, inbox, job list',
      'services.r_self': 'Update services, photos, and hours yourself',
      'services.r_reviews': 'Reviews',
      'services.r_lang': 'English + Spanish',
      'services.r_host': 'Hosting, security, and software updates',
      'services.r_domain': 'Domain setup (we register one if you need it)',
      'services.r_chat': 'Live chat, gallery, and SEO',
      'services.r_app': 'iOS &amp; Android apps for you and your team',
      'services.r_store': 'App store setup and updates',
      'services.r_features': 'New features on request',
      'services.r_content': 'Photos and videos published for you',
      'services.c_monthly': 'Monthly',
      'services.c_weekly': 'Weekly',
      'services.r_major': 'Major update (redesign, new pages or tools)',
      'services.c_yearly': 'Once a year',
      'services.c_6mo': 'Every 6 months',
      'services.r_reply': 'Replies to questions',
      'services.c_5d': '5 business days',
      'services.c_2d': '2 business days',
      'services.c_3h': '3 business hours',
      'services.r_down': 'If your site or app is down',
      'services.c_down1': '1 business day',
      'services.c_down4': '4 hours, 24/7',
      'services.c_down2': '2 hours, 24/7',
      'services.r_first': 'First in line, ahead of other clients',
      'services.r_live': 'Live in',
      'services.c_1w': 'About a week',
      'services.c_23w': '2\u20133 weeks',
      'services.r_terms': '$0 down \u00b7 12-month minimum, then month-to-month',


      'services.platform_website': 'Website',
      'services.platform_web_admin': 'Website + Admin',
      'services.platform_app':     'App',
      'services.platform_web_app': 'Website + App',


      'services.examples_btn':          'See examples',
      'services.examples_live_demo':    'Live demo',
      'services.examples_lead':         'Projects built at this package level.',
      'services.examples_open':         'Open details',
      'services.examples_title_page':   'Starter Package examples',
      'services.examples_title_web':    'Multi-Page Package examples',
      'services.examples_title_starter':'Website + App Package examples',
      'services.examples_title_growth': 'Growth Package examples',
      'services.examples_title_linktree':'Link Tree examples',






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
      'services.faq_a1': 'A Monthly Website Plan site is live in about a week. A site with its own iOS and Android app (Standard and Priority plans) takes 2\u20133 weeks, and a Link Tree page takes 3\u20135 days.',
      'services.faq_q2': 'What do I pay upfront?',
      'services.faq_a2': '$0. There\u2019s no deposit and no setup fee, just your plan\u2019s monthly or yearly price, and you see a free mockup of your site first. Your first payment is due the day your site goes live. You pay through your client portal with Zelle, PayPal or Venmo.',
      'services.faq_q9': 'What does the 12-month plan mean?',
      'services.faq_a9': 'Monthly plans have a 12-month minimum: you pay your plan\u2019s price for at least the first 12 months, monthly or once a year (which saves {yearly_pct}). That minimum is what lets us build your site for $0 down.',
      'services.faq_q10': 'What happens after 12 months?',
      'services.faq_a10': 'Your plan goes month-to-month. Keep it as long as you like, or cancel anytime with 30 days\u2019 notice.',
      'services.faq_q12': 'What if I cancel in the first 12 months?',
      'services.faq_a12': 'The payments left in your first 12 months are still due. If you cancel before your site goes live, you owe nothing.',
      'services.faq_q13': 'Do I need a plan for a Link Tree?',
      'services.faq_a13': 'No. A Link Tree is a one-time price ({pkg_linktree_range}), with no monthly plan.',
      'services.faq_q3': 'Who owns the website?',
      'services.faq_a3': 'On a monthly plan, CodeWithRuben owns and hosts the site. You own your domain and your content: your business name, logo, photos, and text. Want to own the site itself? You can buy it later.',
      'services.faq_q11': 'Can I buy my site later?',
      /* TODO(Ruben): add the buyout price for plan sites here and in the ES string. */
      'services.faq_a11': 'Yes. You can buy your site outright at any time. <a href="#contact" class="sp-own-link" data-sp-buyout-link>Ask us for a buyout price</a>.',
      'services.faq_q6': 'I already have a domain. Can I keep it?',
      'services.faq_a6': 'Yes. You keep your domain and we point it to your new site. No domain yet? We\u2019ll register one for you, and it\u2019s covered by your plan.',
      'services.faq_q7': 'Do you build in Spanish?',
      'services.faq_a7': 'Yes. Every plan includes English and Spanish.',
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

      'services.monthly_label': 'Monthly',

      'services.ess_ann_label': 'Annual <span class="maintenance-save-badge">Save {yearly_pct}</span>',

      'services.std_ann_label': 'Annual <span class="maintenance-save-badge">Save {yearly_pct}</span>',

      'services.pri_ann_label': 'Annual <span class="maintenance-save-badge">Save {yearly_pct}</span>',


      /* ── Hire Me form ───────────────────────────────────── */
      'hire.package_label':       'Plan or service',
      'hire.package_placeholder': 'Not sure yet / custom scope',
      'hire.package_none':        'Not sure yet / custom scope',
      'hire.package_essential':   'Monthly Website Plan — {pkg_plan_essential}, $0 down',
      'hire.package_standard':    'Standard Plan (Website + App) — {pkg_plan_standard}, $0 down',
      'hire.package_priority':    'Priority Plan (Website + App) — {pkg_plan_priority}, $0 down',
      'hire.package_linktree':    'Link Tree — {pkg_linktree_range}',
      'hire.package_hint':        'Need help choosing?',
      'hire.package_hint_link':   'Compare plans',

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
      'home.price_line':      'Planes mensuales desde <strong>{ess_mo}/mes</strong> \u00b7 <strong>$0 de enganche</strong> \u00b7 Hosting y actualizaciones incluidos',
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
      'home.cta_lead':        'Planes mensuales desde <strong>{ess_mo}/mes</strong> \u00b7 $0 de enganche \u00b7 Estudio en Fresno',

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
      'about.cta_lead':       'Planes mensuales desde <strong>{ess_mo}/mes</strong>, $0 de enganche \u00b7 Web + iOS + Android \u00b7 Estudio en Fresno',
      'about.cta_btn':        'Iniciar un proyecto',

      /* ── Testimonials ───────────────────────────────────── */
      'testimonials.title':       'Reseñas y testimonios',
      'testimonials.lead':        'Comentarios reales de clientes que administran su negocio con el software que construimos — reservas, pedidos y operaciones del d\u00eda a d\u00eda.',
      'testimonials.list_title':   'Lo que dicen los clientes',
      'testimonials.cta_title':    '\u00bfQuieres resultados como estos?',
      'testimonials.cta_lead':     'Planes mensuales desde <strong>{ess_mo}/mes</strong>, $0 de enganche \u00b7 Web + iOS + Android \u00b7 Estudio en Fresno',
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
      'services.intro':       'Housecall Pro, Jobber, GoDaddy y herramientas as\u00ed te rentan una plantilla gen\u00e9rica, con sus reglas. Nosotros armamos un sitio con tu marca alrededor de c\u00f3mo trabajas, con $0 de enganche: un solo plan mensual cubre la construcci\u00f3n, el hospedaje, las actualizaciones y el soporte.',

      'services.plans_eyebrow':  'Planes mensuales \u00b7 $0 de enganche',
      'services.plans_title':    'Nosotros lo construimos. T\u00fa lo presumes.',
      'services.plans_lead':     '$0 de enganche y sin cargo de instalaci\u00f3n. Construimos tu sitio, lo hospedamos y lo mantenemos al d\u00eda por un solo precio mensual. M\u00ednimo de 12 meses, luego mes a mes. Pagar anual <strong>ahorra {yearly_pct}</strong>.',
      'services.plan_badge':     '$0 de enganche',
      'services.plan_mo_note':   '$0 de enganche \u00b7 sin cargo de instalaci\u00f3n',
      'services.plan_cta':       'Empieza con $0 de enganche',
      'services.plan_own_note':  'CodeWithRuben es due\u00f1o del sitio y lo hospeda. \u00bfQuieres que sea tuyo por completo? <a href="#contact" class="sp-own-link" data-sp-buyout-link>Pregunta por comprarlo</a>.',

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

      /* Plan comparison table (services page). */
      'services.cmp_eyebrow': 'Compara los planes',
      'services.cmp_title': 'Todo lo que incluye',
      'services.cmp_feature': 'Lo que recibes',
      'services.cmp_col_web': 'Sitio Web',
      'services.cmp_col_std': 'Est\u00e1ndar',
      'services.cmp_col_pri': 'Prioritario',
      'services.cmp_yes': 'Incluido',
      'services.cmp_no': 'No incluido',
      'services.r_site': 'Sitio web con tu marca',
      'services.c_site_1': '1 p\u00e1gina',
      'services.c_site_3': '1\u20133 p\u00e1ginas',
      'services.r_admin': 'Panel de due\u00f1o en /admin: cotizaciones, bandeja, trabajos',
      'services.r_self': 'Cambia servicios, fotos y horarios t\u00fa mismo',
      'services.r_reviews': 'Rese\u00f1as',
      'services.r_lang': 'Ingl\u00e9s + espa\u00f1ol',
      'services.r_host': 'Hospedaje, seguridad y actualizaciones',
      'services.r_domain': 'Configuraci\u00f3n de dominio (te registramos uno si hace falta)',
      'services.r_chat': 'Chat en vivo, galer\u00eda y SEO',
      'services.r_app': 'Apps de iOS y Android para ti y tu equipo',
      'services.r_store': 'Configuraci\u00f3n y actualizaciones en las tiendas',
      'services.r_features': 'Funciones nuevas a pedido',
      'services.r_content': 'Publicamos tus fotos y videos',
      'services.c_monthly': 'Cada mes',
      'services.c_weekly': 'Cada semana',
      'services.r_major': 'Actualizaci\u00f3n mayor (redise\u00f1o, p\u00e1ginas o herramientas)',
      'services.c_yearly': 'Una vez al a\u00f1o',
      'services.c_6mo': 'Cada 6 meses',
      'services.r_reply': 'Respuesta a preguntas',
      'services.c_5d': '5 d\u00edas h\u00e1biles',
      'services.c_2d': '2 d\u00edas h\u00e1biles',
      'services.c_3h': '3 horas h\u00e1biles',
      'services.r_down': 'Si tu sitio o app se cae',
      'services.c_down1': '1 d\u00eda h\u00e1bil',
      'services.c_down4': '4 horas, 24/7',
      'services.c_down2': '2 horas, 24/7',
      'services.r_first': 'Primero en la fila, antes que otros clientes',
      'services.r_live': 'Listo en',
      'services.c_1w': 'Una semana aprox.',
      'services.c_23w': '2\u20133 semanas',
      'services.r_terms': '$0 de enganche \u00b7 m\u00ednimo 12 meses, luego mes a mes',


      'services.platform_website': 'Sitio web',
      'services.platform_web_admin': 'Sitio + Admin',
      'services.platform_app':     'App',
      'services.platform_web_app': 'Sitio + App',


      'services.examples_btn':          'Ver ejemplos',
      'services.examples_live_demo':    'Demo en vivo',
      'services.examples_lead':         'Proyectos de este nivel de paquete.',
      'services.examples_open':         'Ver detalles',
      'services.examples_title_page':   'Ejemplos del Paquete Inicial',
      'services.examples_title_web':    'Ejemplos del Paquete Multip\u00e1gina',
      'services.examples_title_starter':'Ejemplos del Paquete Sitio + App',
      'services.examples_title_growth': 'Ejemplos del Paquete Crecimiento',
      'services.examples_title_linktree':'Ejemplos de Link Tree',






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
      'services.faq_a1': 'Un sitio del Plan Mensual de Sitio Web est\u00e1 listo en una semana aprox. Un sitio con su propia app para iOS y Android (planes Est\u00e1ndar y Prioritario) toma 2\u20133 semanas, y una p\u00e1gina Link Tree toma 3\u20135 d\u00edas.',
      'services.faq_q2': '\u00bfCu\u00e1nto pago al inicio?',
      'services.faq_a2': '$0. No hay enganche ni cargo de instalaci\u00f3n, solo el precio mensual o anual de tu plan, y primero ves un boceto gratis de tu sitio. Tu primer pago se hace el d\u00eda que tu sitio est\u00e1 en l\u00ednea. Pagas desde tu portal de cliente con Zelle, PayPal o Venmo.',
      'services.faq_q9': '\u00bfQu\u00e9 significa el plan de 12 meses?',
      'services.faq_a9': 'Los planes mensuales tienen un m\u00ednimo de 12 meses: pagas el precio de tu plan por lo menos los primeros 12 meses, cada mes o una vez al a\u00f1o (lo que ahorra {yearly_pct}). Ese m\u00ednimo es lo que nos permite construir tu sitio con $0 de enganche.',
      'services.faq_q10': '\u00bfQu\u00e9 pasa despu\u00e9s de 12 meses?',
      'services.faq_a10': 'Tu plan pasa a mes a mes. Qu\u00e9date el tiempo que quieras, o cancela cuando quieras con 30 d\u00edas de aviso.',
      'services.faq_q12': '\u00bfY si cancelo en los primeros 12 meses?',
      'services.faq_a12': 'Los pagos que faltan de tus primeros 12 meses se tienen que pagar. Si cancelas antes de que tu sitio est\u00e9 en l\u00ednea, no debes nada.',
      'services.faq_q13': '\u00bfNecesito un plan para un Link Tree?',
      'services.faq_a13': 'No. Un Link Tree tiene un precio \u00fanico ({pkg_linktree_range}), sin plan mensual.',
      'services.faq_q3': '\u00bfQui\u00e9n es due\u00f1o del sitio web?',
      'services.faq_a3': 'En un plan mensual, CodeWithRuben es due\u00f1o del sitio y lo hospeda. T\u00fa eres due\u00f1o de tu dominio y tu contenido: el nombre de tu negocio, tu logo, fotos y textos. \u00bfQuieres ser due\u00f1o del sitio? Puedes comprarlo m\u00e1s adelante.',
      'services.faq_q11': '\u00bfPuedo comprar mi sitio m\u00e1s adelante?',
      /* TODO(Ruben): precio de compra para sitios de plan (igual que en EN). */
      'services.faq_a11': 'S\u00ed. Puedes comprar tu sitio en cualquier momento. <a href="#contact" class="sp-own-link" data-sp-buyout-link>P\u00eddenos el precio de compra</a>.',
      'services.faq_q6': 'Ya tengo un dominio, \u00bfpuedo conservarlo?',
      'services.faq_a6': 'S\u00ed. Conservas tu dominio y lo conectamos a tu nuevo sitio. \u00bfA\u00fan no tienes dominio? Te registramos uno y est\u00e1 cubierto por tu plan.',
      'services.faq_q7': '\u00bfHacen sitios en espa\u00f1ol?',
      'services.faq_a7': 'S\u00ed. Cada plan incluye ingl\u00e9s y espa\u00f1ol.',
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

      'services.monthly_label': 'Mensual',

      'services.ess_ann_label': 'Anual <span class="maintenance-save-badge">Ahorra {yearly_pct}</span>',

      'services.std_ann_label': 'Anual <span class="maintenance-save-badge">Ahorra {yearly_pct}</span>',

      'services.pri_ann_label': 'Anual <span class="maintenance-save-badge">Ahorra {yearly_pct}</span>',


      /* ── Hire Me form ───────────────────────────────────── */
      'hire.package_label':       'Plan o servicio',
      'hire.package_placeholder': 'A\u00fan no s\u00e9 / alcance personalizado',
      'hire.package_none':        'A\u00fan no s\u00e9 / alcance personalizado',
      'hire.package_essential':   'Plan Mensual de Sitio Web — {pkg_plan_essential}, $0 de enganche',
      'hire.package_standard':    'Plan Est\u00e1ndar (Sitio + App) — {pkg_plan_standard}, $0 de enganche',
      'hire.package_priority':    'Plan Prioritario (Sitio + App) — {pkg_plan_priority}, $0 de enganche',
      'hire.package_linktree':    'Link Tree — {pkg_linktree_range}',
      'hire.package_hint':        '\u00bfNecesitas ayuda para elegir?',
      'hire.package_hint_link':   'Comparar planes',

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
