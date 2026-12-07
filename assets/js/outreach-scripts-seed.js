/**
 * Starter content for the Template Outreach Scripts composer.
 *
 * This file is NOT referenced from any page. outreach-composer.js injects it
 * on demand, and only when RTDB `agencyOutreachScripts` is empty — so these
 * scripts are never served to a public visitor of the site, and after the
 * first seed the live copy lives in RTDB where you can edit it from the admin.
 *
 * Placeholders the composer fills: [Name], [Company], [City], [demo link].
 * Any other bracketed text (e.g. "[later today / tomorrow]") is left alone.
 *
 * Once RTDB is seeded this file is disposable — delete it and the composer
 * keeps working from RTDB.
 */
(function (global) {
  'use strict';

  global.OUTREACH_SCRIPT_SEEDS = [
    {
      id: 'realtor',
      label: 'Realtor & insurance',
      tag: 'Realtor & Insurance Platform',
      vertical: 'real estate and insurance offices',
      demoLink: '',
      order: 10,
      text: '[Name], Ruben here with CodeWithRuben. [What you noticed — e.g. your listings look great, but quotes and signed docs still go through email.] Your clients could get quotes, sign documents and message you in one app with your name on it, instead of email, DocuSign and text. I build that for real estate and insurance offices in [City], and I’ll put together a free mockup with [Company]’s name on it, no strings. Want me to send it?\n\nNot for you? Just say so and I won’t text again.',
      subject: 'Subject: [Company] — one place for listings, quotes & client docs?',
      email:
        'Hi [Name],\n' +
        '\n' +
        'A lot of real estate and insurance offices in [City] juggle listings or plans, quote requests, signed documents and client messages across email, DocuSign and text, and it’s easy for something to slip through.\n' +
        '\n' +
        'I build a branded app that puts all of it in one place: property or plan browsing, a guided quote flow, a client portal for documents and payments, and direct messaging, plus a dashboard for your leads.\n' +
        '\n' +
        'I’d like to put together a free mockup with [Company]’s name on it. No cost, no strings. Want me to send it over?\n' +
        '\n' +
        '— Ruben\n' +
        'CodeWithRuben · (559) 653-7380\n' +
        '\n' +
        'Not for you? Reply “no” and I won’t email again.',
      call:
        'You:\n' +
        '"Hi, is this [Name]? This is Ruben with CodeWithRuben. Have I caught you for 20 seconds, or is [later today / tomorrow] better?"\n' +
        '[continue] "I work with real estate and insurance offices in [City]. Your clients could get quotes, sign documents and message you in one app with your name on it, instead of email, DocuSign and text. I’d like to make you a free mockup with [Company]’s name on it. No cost, no strings. Want me to text it to you when it’s ready?"\n' +
        '[if yes] "Great. Is this the best number to text? You’ll have it in [a day or two]."\n' +
        '[if they ask the price] "Depends on what you’d want in it. You’ll get the exact price when I show you the mockup, so you can judge it with the real thing in front of you."'
    },
    {
      id: 'lawn',
      label: 'Lawn & landscape',
      tag: 'Lawnscaper Platform',
      vertical: 'lawn care and landscape crews',
      demoLink: 'https://lawncare.expo.app',
      order: 20,
      text: '[Name], Ruben here with CodeWithRuben. [What you noticed — e.g. saw customers book you through Facebook messages.] Your customers could book recurring service and seasonal add-ons from their phone and pay up front, so you stop re-quoting prices in text threads every week. I build that for lawn and landscape crews in [City], and I’ll put together a free mockup with [Company]’s name on it, no strings. Want me to send it?\n\nNot for you? Just say so and I won’t text again.',
      subject: 'Subject: [Company] — routes & pricing off of text threads?',
      email:
        'Hi [Name],\n' +
        '\n' +
        'A lot of lawn and landscape crews in [City] are running recurring routes and seasonal add-ons over text — re-explaining pricing every week and chasing payment after the job is done.\n' +
        '\n' +
        'I build a branded scheduling app for lawn care crews: customers book recurring service, add seasonal work, and pay through the app — you see every route and job in one dashboard instead of a group chat.\n' +
        '\n' +
        'If it’s relevant for [Company], I’ll send a one-pager and hold 15 minutes — fit call, not a pitch deck — to see if it matches how your crew runs routes today.\n' +
        '\n' +
        '— Ruben',
      call:
        'You:\n' +
        '"Hi, is this [Name]? This is Ruben with CodeWithRuben. Have I caught you for 20 seconds, or is [later today / tomorrow] better?"\n' +
        '[continue] "I work with lawn and landscape crews in [City]. Your customers could book recurring service and seasonal add-ons from their phone and pay up front, so you stop re-quoting prices in text threads every week. I’d like to make you a free mockup with [Company]’s name on it. No cost, no strings. Want me to text it to you when it’s ready?"\n' +
        '[if yes] "Great. Is this the best number to text? You’ll have it in [a day or two]."\n' +
        '[if they ask the price] "Depends on what you’d want in it. You’ll get the exact price when I show you the mockup, so you can judge it with the real thing in front of you."'
    },
    {
      id: 'trades',
      label: 'Trade services',
      tag: 'Trade Services Platform (reference demo)',
      vertical: 'trade crews',
      demoLink: 'https://roofcleaning.expo.app',
      order: 30,
      text: '[Name], Ruben here with CodeWithRuben. [What you noticed — e.g. saw the only way to book you is to call.] Your customers could pick a service and a time slot and pay a deposit before you drive out, so you spend less time on phone tag. I build that for [trade] crews in [City], and I’ll put together a free mockup with [Company]’s name on it, no strings. Want me to send it?\n\nNot for you? Just say so and I won’t text again.',
      subject: 'Subject: [Company] — fewer calls, more booked jobs?',
      email:
        'Hi [Name],\n' +
        '\n' +
        'A lot of [trade] crews in [City] are still running scheduling through phone tag and texts — and it’s easy for a job to slip through the cracks between the quote and the deposit.\n' +
        '\n' +
        'I build a branded booking app for trade crews: customers pick a service, a time slot, and pay a deposit before you show up — you see every request and job status in one dashboard. Live reference build: https://roofcleaning.expo.app\n' +
        '\n' +
        'If it’s relevant for [Company], I’ll send a one-pager and hold 15 minutes — fit call, not a pitch deck — to see if it maps to how you run jobs today.\n' +
        '\n' +
        '— Ruben',
      call:
        'You:\n' +
        '"Hi, is this [Name]? This is Ruben with CodeWithRuben. Have I caught you for 20 seconds, or is [later today / tomorrow] better?"\n' +
        '[continue] "I work with [trade] crews in [City]. Your customers could pick a service and a time slot and pay a deposit before you drive out, so you spend less time on phone tag. I’d like to make you a free mockup with [Company]’s name on it. No cost, no strings. Want me to text it to you when it’s ready?"\n' +
        '[if yes] "Great. Is this the best number to text? You’ll have it in [a day or two]."\n' +
        '[if they ask the price] "Depends on what you’d want in it. You’ll get the exact price when I show you the mockup, so you can judge it with the real thing in front of you."'
    },
    {
      id: 'salon',
      label: 'Salon / barber / tattoo',
      tag: 'Salon / Barber / Tattoo Platform (reference demo)',
      vertical: 'barbers, salons, and tattoo studios',
      demoLink: 'https://barbershoptemplate.expo.app',
      order: 40,
      text: '[Name], Ruben here with CodeWithRuben. [What you noticed — e.g. saw you’re booking through IG DMs.] Your clients could pick a stylist or artist, book a slot and pay a deposit from their phone, so no more booking in DMs at 11pm and fewer no-shows. I build that for salons, barbershops and tattoo studios in [City], and I’ll put together a free mockup with [Company]’s name on it, no strings. Want me to send it?\n\nNot for you? Just say so and I won’t text again.',
      subject: 'Subject: [Company] — still booking through IG DMs?',
      email:
        'Hi [Name],\n' +
        '\n' +
        'A lot of salons, barbershops, and tattoo studios in [City] are still booking through Instagram DMs and texts — easy to lose track of who’s confirmed and who’s a no-show.\n' +
        '\n' +
        'I build a branded booking app for appearance-based businesses: clients pick a stylist or artist, a service, and a time slot, and pay a deposit up front — you see your whole day in one dashboard. Reference build: https://barbershoptemplate.expo.app\n' +
        '\n' +
        'If it’s relevant for [Company], I’ll send a one-pager and hold 15 minutes — fit call, not a pitch deck — to see if it fits your shop.\n' +
        '\n' +
        '— Ruben',
      call:
        'You:\n' +
        '"Hi, is this [Name]? This is Ruben with CodeWithRuben. Have I caught you for 20 seconds, or is [later today / tomorrow] better?"\n' +
        '[continue] "I work with salons, barbershops and tattoo studios in [City]. Your clients could pick a stylist or artist, book a slot and pay a deposit from their phone, so no more booking in DMs at 11pm and fewer no-shows. I’d like to make you a free mockup with [Company]’s name on it. No cost, no strings. Want me to text it to you when it’s ready?"\n' +
        '[if yes] "Great. Is this the best number to text? You’ll have it in [a day or two]."\n' +
        '[if they ask the price] "Depends on what you’d want in it. You’ll get the exact price when I show you the mockup, so you can judge it with the real thing in front of you."'
    },
    {
      id: 'electrician',
      label: 'Electrician',
      tag: 'Electrician Platform (Sunergy Electric demo)',
      vertical: 'electrical contractors',
      demoLink: 'https://sunergyelectricservices.expo.app',
      order: 42,
      text: '[Name], Ruben here with CodeWithRuben. [What you noticed — e.g. saw the only way to get a quote is to call.] Homeowners could request a panel upgrade, EV charger or wiring job with the details already filled in, so you’re not calling back just to figure out the job. I build that for electricians in [City], and I’ll put together a free mockup with [Company]’s name on it, no strings. Want me to send it?\n\nNot for you? Just say so and I won’t text again.',
      subject: 'Subject: [Company] — quote requests with the job details already filled in?',
      email:
        'Hi [Name],\n' +
        '\n' +
        'A lot of electrical contractors in [City] get quote requests as missed calls and vague texts — “need an outlet looked at” — and spend the callback just figuring out what the job is.\n' +
        '\n' +
        'I build a branded app for electricians: homeowners pick the service (panel upgrade, EV charger, wiring, troubleshooting), describe the job, and request a quote or a visit. You see every request in one dashboard, and your field techs get their jobs on their phone.\n' +
        '\n' +
        'Here’s a live electrician build you can tap through: [demo link]\n' +
        '\n' +
        'If it’s relevant for [Company], I’ll hold 15 minutes — fit call, not a pitch deck — to see if it maps to how you run jobs today.\n' +
        '\n' +
        '— Ruben',
      call:
        'You:\n' +
        '"Hi, is this [Name]? This is Ruben with CodeWithRuben. Have I caught you for 20 seconds, or is [later today / tomorrow] better?"\n' +
        '[continue] "I work with electricians in [City]. Homeowners could request a panel upgrade, EV charger or wiring job with the details already filled in, so you’re not calling back just to figure out the job. I’d like to make you a free mockup with [Company]’s name on it. No cost, no strings. Want me to text it to you when it’s ready?"\n' +
        '[if yes] "Great. Is this the best number to text? You’ll have it in [a day or two]."\n' +
        '[if they ask the price] "Depends on what you’d want in it. You’ll get the exact price when I show you the mockup, so you can judge it with the real thing in front of you."'
    },
    {
      id: 'carpet',
      label: 'Carpet & upholstery cleaning',
      tag: 'Carpet Cleaning Platform (Master’s Carpet demo)',
      vertical: 'carpet and upholstery cleaners',
      demoLink: 'https://carpet.expo.app',
      order: 44,
      text: '[Name], Ruben here with CodeWithRuben. [What you noticed — e.g. saw customers have to call for a price.] Your customers could pick carpet, upholstery or floors, tell you the rooms and request a quote from their phone, so you’re not pricing every job over the phone. I build that for carpet cleaners in [City], and I’ll put together a free mockup with [Company]’s name on it, no strings. Want me to send it?\n\nNot for you? Just say so and I won’t text again.',
      subject: 'Subject: [Company] — quotes without the “how many rooms?” back-and-forth?',
      email:
        'Hi [Name],\n' +
        '\n' +
        'A lot of carpet cleaners in [City] spend half their calls just pricing the job — how many rooms, any stairs, a couch too? — and a lot of those callers never book.\n' +
        '\n' +
        'I build a branded app for carpet and upholstery cleaners: customers pick carpet, upholstery, or floor cleaning, tell you the rooms, and request a free quote or a time. You see every request in one dashboard, and your crew sees the day’s jobs on their phone.\n' +
        '\n' +
        'Here’s a live carpet cleaning build you can tap through: [demo link]\n' +
        '\n' +
        'If it’s relevant for [Company], I’ll hold 15 minutes — fit call, not a pitch deck — to see if it fits how you book jobs today.\n' +
        '\n' +
        '— Ruben',
      call:
        'You:\n' +
        '"Hi, is this [Name]? This is Ruben with CodeWithRuben. Have I caught you for 20 seconds, or is [later today / tomorrow] better?"\n' +
        '[continue] "I work with carpet cleaners in [City]. Your customers could pick carpet, upholstery or floors, tell you the rooms and request a quote from their phone, so you’re not pricing every job over the phone. I’d like to make you a free mockup with [Company]’s name on it. No cost, no strings. Want me to text it to you when it’s ready?"\n' +
        '[if yes] "Great. Is this the best number to text? You’ll have it in [a day or two]."\n' +
        '[if they ask the price] "Depends on what you’d want in it. You’ll get the exact price when I show you the mockup, so you can judge it with the real thing in front of you."'
    },
    {
      id: 'grooming',
      label: 'Dog grooming & pet wash',
      tag: 'Pet Grooming Platform (Paws & Shine demo)',
      vertical: 'dog groomers and pet wash shops',
      demoLink: 'https://pawshine.expo.app',
      order: 46,
      text: '[Name], Ruben here with CodeWithRuben. [What you noticed — e.g. saw you book through DMs and voicemail.] Owners could book a wash or groom for their dog’s size from their phone, so you’re not answering DMs and voicemail mid-groom. I build that for dog groomers in [City], and I’ll put together a free mockup with [Company]’s name on it, no strings. Want me to send it?\n\nNot for you? Just say so and I won’t text again.',
      subject: 'Subject: [Company] — grooming appointments without the DMs?',
      email:
        'Hi [Name],\n' +
        '\n' +
        'A lot of groomers in [City] are booking through Instagram DMs, texts, and voicemail — while they’re in the middle of a groom — and it’s easy to double-book or lose a regular.\n' +
        '\n' +
        'I build a branded booking app for groomers and pet wash shops: owners pick a wash or full groom, their dog’s size, and a time, or request a free groom quote. You see your whole day in one dashboard, and your team sees it too.\n' +
        '\n' +
        'Here’s a live grooming build you can tap through: [demo link]\n' +
        '\n' +
        'If it’s relevant for [Company], I’ll hold 15 minutes — fit call, not a pitch deck — to see if it fits your shop.\n' +
        '\n' +
        '— Ruben',
      call:
        'You:\n' +
        '"Hi, is this [Name]? This is Ruben with CodeWithRuben. Have I caught you for 20 seconds, or is [later today / tomorrow] better?"\n' +
        '[continue] "I work with dog groomers in [City]. Owners could book a wash or groom for their dog’s size from their phone, so you’re not answering DMs and voicemail mid-groom. I’d like to make you a free mockup with [Company]’s name on it. No cost, no strings. Want me to text it to you when it’s ready?"\n' +
        '[if yes] "Great. Is this the best number to text? You’ll have it in [a day or two]."\n' +
        '[if they ask the price] "Depends on what you’d want in it. You’ll get the exact price when I show you the mockup, so you can judge it with the real thing in front of you."'
    },
    {
      id: 'roof-exterior',
      label: 'Roof cleaning & exterior wash — Seattle / PNW',
      tag: 'Roof & Exterior Platform (Trade Service Specialists demo)',
      vertical: 'roof cleaning and exterior washing crews',
      demoLink: 'https://roofcleaning.expo.app',
      order: 48,
      text: '[Name], Ruben here with CodeWithRuben. [What you noticed — e.g. your before-and-after photos look great, but quotes are by phone only.] Homeowners could pick roof cleaning, moss removal or a house wash, add their address and request a quote, so you’re not driving out just to price a job. I already build for a Seattle-area exterior cleaning crew. I build that for roof and exterior cleaning crews in [City], and I’ll put together a free mockup with [Company]’s name on it, no strings. Want me to send it?\n\nNot for you? Just say so and I won’t text again.',
      subject: 'Subject: [Company] — roof & exterior quotes with the address already in?',
      email:
        'Hi [Name],\n' +
        '\n' +
        'A lot of roof cleaning and exterior crews in [City] burn time on calls and drive-bys just to price a job — and homeowners who wait for a callback often book someone else.\n' +
        '\n' +
        'I build a branded app for roof and exterior crews: homeowners pick roof cleaning, moss removal, or exterior washing, add their address and job details, and request a free quote. You see every request in one dashboard, and your crew sees the jobs on their phone.\n' +
        '\n' +
        'Here’s a live roof and exterior build you can tap through: [demo link]\n' +
        '\n' +
        'If it’s relevant for [Company], I’ll hold 15 minutes — fit call, not a pitch deck — to see if it maps to how you run jobs today.\n' +
        '\n' +
        '— Ruben',
      call:
        'You:\n' +
        '"Hi, is this [Name]? This is Ruben with CodeWithRuben. Have I caught you for 20 seconds, or is [later today / tomorrow] better?"\n' +
        '[continue] "I work with roof and exterior cleaning crews in [City]. Homeowners could pick roof cleaning, moss removal or a house wash, add their address and request a quote, so you’re not driving out just to price a job. I already build for a Seattle-area crew. I’d like to make you a free mockup with [Company]’s name on it. No cost, no strings. Want me to text it to you when it’s ready?"\n' +
        '[if yes] "Great. Is this the best number to text? You’ll have it in [a day or two]."\n' +
        '[if they ask the price] "Depends on what you’d want in it. You’ll get the exact price when I show you the mockup, so you can judge it with the real thing in front of you."'
    },
    {
      id: 'tree',
      label: 'Tree service',
      tag: 'Tree Service Platform (Tree Service demo)',
      vertical: 'tree service companies',
      demoLink: 'https://treeservice.expo.app',
      order: 49,
      text: '[Name], Ruben here with CodeWithRuben. [What you noticed — e.g. saw estimates are by phone only.] Homeowners could pick trimming, removal or stump grinding, add the address and request an estimate before you even call back. I build that for tree service companies in [City], and I’ll put together a free mockup with [Company]’s name on it, no strings. Want me to send it?\n\nNot for you? Just say so and I won’t text again.',
      subject: 'Subject: [Company] — tree job requests with the address already in?',
      email:
        'Hi [Name],\n' +
        '\n' +
        'A lot of tree service companies in [City] are pricing jobs over the phone and driving out just to see the tree — and homeowners who wait for a callback often call the next company on the list.\n' +
        '\n' +
        'I build a branded booking site for tree crews: homeowners pick trimming, removal, or stump grinding, add their address and job details, and request an estimate or a time before you even call back. You see every request in one dashboard.\n' +
        '\n' +
        'Here’s a live tree service build you can tap through: [demo link]\n' +
        '\n' +
        'If it’s relevant for [Company], I’ll hold 15 minutes — fit call, not a pitch deck — to see if it maps to how you run jobs today.\n' +
        '\n' +
        '— Ruben',
      call:
        'You:\n' +
        '"Hi, is this [Name]? This is Ruben with CodeWithRuben. Have I caught you for 20 seconds, or is [later today / tomorrow] better?"\n' +
        '[continue] "I work with tree service companies in [City]. Homeowners could pick trimming, removal or stump grinding, add the address and request an estimate before you even call back. I’d like to make you a free mockup with [Company]’s name on it. No cost, no strings. Want me to text it to you when it’s ready?"\n' +
        '[if yes] "Great. Is this the best number to text? You’ll have it in [a day or two]."\n' +
        '[if they ask the price] "Depends on what you’d want in it. You’ll get the exact price when I show you the mockup, so you can judge it with the real thing in front of you."'
    },
    {
      id: 'roof-exterior-fresno',
      label: 'Roof cleaning & exterior wash — Fresno / Central Valley',
      tag: 'Roof & Exterior Platform (Trade Service Specialists demo)',
      vertical: 'roof, solar panel and exterior cleaning crews',
      demoLink: 'https://roofcleaning.expo.app',
      order: 48.5,
      text: '[Name], Ruben here with CodeWithRuben. [What you noticed — e.g. your before-and-after photos look great, but quotes are by phone only.] Homeowners could pick solar panel cleaning, a house wash, gutters or driveway pressure washing, add their address and request a quote, so you’re not driving out just to price a job. I build that for exterior cleaning crews in [City], and I’ll put together a free mockup with [Company]’s name on it, no strings. Want me to send it?\n\nNot for you? Just say so and I won’t text again.',
      subject: 'Subject: [Company] — solar & house wash quotes with the address already in?',
      email:
        'Hi [Name],\n' +
        '\n' +
        'A lot of exterior cleaning crews around [City] burn time on calls and drive-bys just to price a solar panel or house wash job — and homeowners who wait for a callback often book someone else.\n' +
        '\n' +
        'I build a branded app for exterior crews: homeowners pick solar panel cleaning, house washing, roof and gutter cleaning, or driveway pressure washing, add their address and job details, and request a free quote. You see every request in one dashboard, and your crew sees the jobs on their phone.\n' +
        '\n' +
        'Dusty panels lose output, so solar cleaning requests pick up every spring and summer here. Now is a good time to have quotes coming in on their own before then.\n' +
        '\n' +
        'Here’s a live exterior build you can tap through: [demo link]\n' +
        '\n' +
        'If it’s relevant for [Company], I’ll hold 15 minutes — fit call, not a pitch deck — to see if it maps to how you run jobs today.\n' +
        '\n' +
        '— Ruben',
      call:
        'You:\n' +
        '"Hi, is this [Name]? This is Ruben with CodeWithRuben. Have I caught you for 20 seconds, or is [later today / tomorrow] better?"\n' +
        '[continue] "I work with exterior cleaning crews in [City]. Homeowners could pick solar panel cleaning, a house wash, gutters or driveway pressure washing, add their address and request a quote, so you’re not driving out just to price a job. I’d like to make you a free mockup with [Company]’s name on it. No cost, no strings. Want me to text it to you when it’s ready?"\n' +
        '[if yes] "Great. Is this the best number to text? You’ll have it in [a day or two]."\n' +
        '[if they ask the price] "Depends on what you’d want in it. You’ll get the exact price when I show you the mockup, so you can judge it with the real thing in front of you."'
    },
    {
      id: 'tree-fresno',
      label: 'Tree service — Fresno / Central Valley',
      tag: 'Tree Service Platform (Tree Service demo)',
      vertical: 'tree service companies',
      demoLink: 'https://treeservice.expo.app',
      order: 49.5,
      text: '[Name], Ruben here with CodeWithRuben. [What you noticed — e.g. saw estimates are by phone only.] Homeowners could pick trimming, palm trimming, dead tree removal or stump grinding, add the address and a photo, and request an estimate before you even call back. I build that for tree service companies in [City], and I’ll put together a free mockup with [Company]’s name on it, no strings. Want me to send it?\n\nNot for you? Just say so and I won’t text again.',
      subject: 'Subject: [Company] — tree estimates booked before spring trimming?',
      email:
        'Hi [Name],\n' +
        '\n' +
        'A lot of tree service companies around [City] are pricing jobs over the phone and driving out just to see the tree — and homeowners who wait for a callback call the next company on the list.\n' +
        '\n' +
        'I build a branded booking site for tree crews: homeowners pick trimming, palm trimming, dead or drought-stressed tree removal, or stump grinding, add their address and a photo, and request an estimate before you even call back. You see every request in one dashboard.\n' +
        '\n' +
        'Winter wind and spring trimming season are when homeowners start looking, so it’s a good time to have estimate requests coming in on their own.\n' +
        '\n' +
        'Here’s a live tree service build you can tap through: [demo link]\n' +
        '\n' +
        'If it’s relevant for [Company], I’ll hold 15 minutes — fit call, not a pitch deck — to see if it maps to how you run jobs today.\n' +
        '\n' +
        '— Ruben',
      call:
        'You:\n' +
        '"Hi, is this [Name]? This is Ruben with CodeWithRuben. Have I caught you for 20 seconds, or is [later today / tomorrow] better?"\n' +
        '[continue] "I work with tree service companies in [City]. Homeowners could pick trimming, palm trimming, dead tree removal or stump grinding, add the address and a photo, and request an estimate before you even call back. I’d like to make you a free mockup with [Company]’s name on it. No cost, no strings. Want me to text it to you when it’s ready?"\n' +
        '[if yes] "Great. Is this the best number to text? You’ll have it in [a day or two]."\n' +
        '[if they ask the price] "Depends on what you’d want in it. You’ll get the exact price when I show you the mockup, so you can judge it with the real thing in front of you."'
    },
    {
      id: 'tree-seattle',
      label: 'Tree service — Seattle / PNW',
      tag: 'Tree Service Platform (Tree Service demo)',
      vertical: 'tree service companies',
      demoLink: 'https://treeservice.expo.app',
      order: 49.6,
      text: '[Name], Ruben here with CodeWithRuben. [What you noticed — e.g. saw estimates are by phone only.] Homeowners could pick hazard tree removal, storm cleanup, view pruning or stump grinding, add the address and a photo, and request an estimate before you even call back. I already build for a Seattle-area service crew. I build that for tree service companies in [City], and I’ll put together a free mockup with [Company]’s name on it, no strings. Want me to send it?\n\nNot for you? Just say so and I won’t text again.',
      subject: 'Subject: [Company] — storm-season estimates with the address already in?',
      email:
        'Hi [Name],\n' +
        '\n' +
        'A lot of tree service companies in [City] get slammed with calls every storm season — pricing jobs over the phone, driving out just to see the tree, and losing homeowners who don’t wait for a callback.\n' +
        '\n' +
        'I build a branded booking site for tree crews: homeowners pick hazard tree removal, storm cleanup, view pruning, or stump grinding, add their address and a photo, and request an estimate before you even call back. You see every request in one dashboard.\n' +
        '\n' +
        'I already build and maintain the booking app for a Seattle-area service company, live on the App Store and Google Play.\n' +
        '\n' +
        'Here’s a live tree service build you can tap through: [demo link]\n' +
        '\n' +
        'If it’s relevant for [Company], I’ll hold 15 minutes — fit call, not a pitch deck — to see if it maps to how you run jobs today.\n' +
        '\n' +
        '— Ruben',
      call:
        'You:\n' +
        '"Hi, is this [Name]? This is Ruben with CodeWithRuben. Have I caught you for 20 seconds, or is [later today / tomorrow] better?"\n' +
        '[continue] "I work with tree service companies in [City]. Homeowners could pick hazard tree removal, storm cleanup, view pruning or stump grinding, add the address and a photo, and request an estimate before you even call back. I already build for a Seattle-area crew. I’d like to make you a free mockup with [Company]’s name on it. No cost, no strings. Want me to text it to you when it’s ready?"\n' +
        '[if yes] "Great. Is this the best number to text? You’ll have it in [a day or two]."\n' +
        '[if they ask the price] "Depends on what you’d want in it. You’ll get the exact price when I show you the mockup, so you can judge it with the real thing in front of you."'
    },
    {
      id: 'lawn-ads',
      label: 'Lawn & landscape — running ads',
      tag: 'Running Ads · No Website — Lawn & Landscape',
      vertical: 'lawn care and landscape crews',
      demoLink: 'https://lawncare.expo.app',
      order: 50,
      text: '[Name], Ruben here with CodeWithRuben. Saw [Company]’s ad. Quick question: does it mostly lead to people messaging your Facebook page for a price? I build booking pages for lawn and landscape crews in [City] that take the address and the service right from the ad, so nobody waits on a reply. Happy to make you a free mockup with your name on it, no strings. Want me to send it?\n\nNot for you? Just say so and I won’t text again.',
      subject: 'Subject: [Company] — your ad sends people to Facebook, not a quote',
      email:
        'Hi [Name],\n' +
        '\n' +
        'I saw [Company] running ads — the link goes to your Facebook page. That means someone ready to book has to message you and then wait for a reply, and most people don’t wait.\n' +
        '\n' +
        'The fix isn’t a bigger ad budget. It’s sending that same traffic to a page that takes the address, the yard size, and the service they want, then puts the request in front of you.\n' +
        '\n' +
        '[demo link]\n' +
        '\n' +
        'That’s a live build you can tap through right now. If it looks like it’d fit [Company], I’ll hold 15 minutes — fit call, not a pitch deck.\n' +
        '\n' +
        '— Ruben',
      call:
        'You:\n' +
        '"Hi, is this [Name]? This is Ruben with CodeWithRuben. Have I caught you for 20 seconds, or is [later today / tomorrow] better?"\n' +
        '[continue] "Saw you’re running ads that point at your Facebook page. Do most people who click end up messaging you for a price? I build the page that turns those clicks into quote requests with the address and service already filled in. I’d like to make you a free mockup with [Company]’s name on it. No cost, no strings. Want me to text it to you when it’s ready?"\n' +
        '[if yes] "Great. Is this the best number to text? You’ll have it in [a day or two]."\n' +
        '[if they ask the price] "Depends on what you’d want in it. You’ll get the exact price when I show you the mockup, so you can judge it with the real thing in front of you."'
    },
    {
      id: 'cleaning-ads',
      label: 'Cleaning — running ads',
      tag: 'Running Ads · No Website — Cleaning',
      vertical: 'cleaning and field service crews',
      demoLink: 'https://procleaning.expo.app',
      order: 60,
      text: '[Name], Ruben here with CodeWithRuben. Saw [Company]’s ad. Quick question: does it land on your Facebook page, so people have to message for a price and then again for a time? I build booking pages for cleaning crews in [City]: they pick the type of clean, beds and baths and a date, and leave a deposit. Happy to make you a free mockup with your name on it, no strings. Want me to send it?\n\nNot for you? Just say so and I won’t text again.',
      subject: 'Subject: [Company] — paying for ads that land on a Facebook page?',
      email:
        'Hi [Name],\n' +
        '\n' +
        'I saw [Company] running ads, and the link goes to your Facebook page. Someone ready to book a clean has to message you, wait for a price, and then wait again to pick a time — that’s three chances to lose them.\n' +
        '\n' +
        'I build the page that ad should land on: they pick the type of clean, how many beds and baths, a date, and pay a deposit — before you ever pick up the phone. Recurring customers rebook themselves.\n' +
        '\n' +
        '[demo link]\n' +
        '\n' +
        'That’s a live cleaning build you can tap through. If it fits how [Company] runs, I’ll hold 15 minutes — fit call, not a pitch deck.\n' +
        '\n' +
        '— Ruben',
      call:
        'You:\n' +
        '"Hi, is this [Name]? This is Ruben with CodeWithRuben. Have I caught you for 20 seconds, or is [later today / tomorrow] better?"\n' +
        '[continue] "Saw your ads land on Facebook. Does every booking start as a DM asking for a price? I build the page that quotes and books them and takes the deposit, without you touching it. I’d like to make you a free mockup with [Company]’s name on it. No cost, no strings. Want me to text it to you when it’s ready?"\n' +
        '[if yes] "Great. Is this the best number to text? You’ll have it in [a day or two]."\n' +
        '[if they ask the price] "Depends on what you’d want in it. You’ll get the exact price when I show you the mockup, so you can judge it with the real thing in front of you."'
    },
    {
      id: 'trades-ads',
      label: 'Trade services — running ads',
      tag: 'Running Ads · No Website — Trades',
      vertical: 'trade crews',
      demoLink: 'https://roofcleaning.expo.app',
      order: 70,
      text: '[Name], Ruben here with CodeWithRuben. Saw [Company]’s ad. Quick question: does it point at your Facebook page, so someone with a problem right now has to message and wait? I build booking pages for trade crews in [City]: service, time slot and deposit, before you drive out. Happy to make you a free mockup with your name on it, no strings. Want me to send it?\n\nNot for you? Just say so and I won’t text again.',
      subject: 'Subject: [Company] — ad traffic going to Facebook instead of your calendar',
      email:
        'Hi [Name],\n' +
        '\n' +
        'I saw [Company] running ads and the link points at your Facebook page. For a trade, that’s the expensive kind of leak — you paid for a click from someone with a problem right now, and then asked them to send a message and wait.\n' +
        '\n' +
        'I build the page that ad should land on: they pick the service, describe the job, choose a time slot, and leave a deposit. You see the request and the job status in one dashboard instead of phone tag.\n' +
        '\n' +
        '[demo link]\n' +
        '\n' +
        'That’s a live build you can tap through right now. If it maps to how [Company] runs jobs, I’ll hold 15 minutes — fit call, not a pitch deck.\n' +
        '\n' +
        '— Ruben',
      call:
        'You:\n' +
        '"Hi, is this [Name]? This is Ruben with CodeWithRuben. Have I caught you for 20 seconds, or is [later today / tomorrow] better?"\n' +
        '[continue] "Saw your ads point at Facebook. When someone with a burst pipe clicks, they have to DM you, and some call the next guy while they wait. I build the page that books the job and takes the deposit instead. I’d like to make you a free mockup with [Company]’s name on it. No cost, no strings. Want me to text it to you when it’s ready?"\n' +
        '[if yes] "Great. Is this the best number to text? You’ll have it in [a day or two]."\n' +
        '[if they ask the price] "Depends on what you’d want in it. You’ll get the exact price when I show you the mockup, so you can judge it with the real thing in front of you."'
    },
    {
      id: 'salon-ads',
      label: 'Salon / barber — running ads',
      tag: 'Running Ads · No Website — Salon / Barber',
      vertical: 'barbers, salons, and tattoo studios',
      demoLink: 'https://barbershoptemplate.expo.app',
      order: 80,
      text: '[Name], Ruben here with CodeWithRuben. Saw [Company]’s ad. Quick question: does it land on your IG, so ready-to-book clients end up in your DMs next to every other message? I build booking pages for shops in [City]: barber, service, time and deposit, no DM needed. Happy to make you a free mockup with your name on it, no strings. Want me to send it?\n\nNot for you? Just say so and I won’t text again.',
      subject: 'Subject: [Company] — ads pointing at your IG instead of your books',
      email:
        'Hi [Name],\n' +
        '\n' +
        'I saw [Company] running ads that land on your Instagram. That sends a ready-to-book client into your DMs, where they sit next to every other message — and you end up booking after hours.\n' +
        '\n' +
        'I build the page that ad should land on: they pick the barber or stylist, the service, and a time, and leave a deposit so no-shows cost them instead of you. Your whole day shows up in one dashboard.\n' +
        '\n' +
        '[demo link]\n' +
        '\n' +
        'That’s a live build you can tap through. If it fits your shop, I’ll hold 15 minutes — fit call, not a pitch deck.\n' +
        '\n' +
        '— Ruben',
      call:
        'You:\n' +
        '"Hi, is this [Name]? This is Ruben with CodeWithRuben. Have I caught you for 20 seconds, or is [later today / tomorrow] better?"\n' +
        '[continue] "Saw your ads point at your IG. Does every booking start as a DM you answer at 11pm? I build the page that books the chair and takes the deposit, so no-shows cost them instead of you. I’d like to make you a free mockup with [Company]’s name on it. No cost, no strings. Want me to text it to you when it’s ready?"\n' +
        '[if yes] "Great. Is this the best number to text? You’ll have it in [a day or two]."\n' +
        '[if they ask the price] "Depends on what you’d want in it. You’ll get the exact price when I show you the mockup, so you can judge it with the real thing in front of you."'
    },
    {
      id: 'no-site-ig',
      label: 'No website — Instagram DM',
      tag: 'No Website · Instagram DM (risk-reversal)',
      vertical: 'local businesses on Instagram without a website',
      demoLink: '',
      order: 90,
      text: 'Hey! I’m Ruben with @codewithruben. [What you noticed — e.g. love the work on your page.] [Company] doesn’t have a website yet, so everyone who finds you has to DM to book or ask prices. I build simple sites for local businesses, and I’ll put together a free mockup with your name on it, no strings. Want me to send it?\n\n[demo line]\n\n[package line]\n\n[link tree line]',
      subject: 'Subject: [Company] — free mockup for a simple website?',
      email:
        'Hi,\n' +
        '\n' +
        'I\'m Ruben with CodeWithRuben (@codewithruben). I noticed [Company] doesn\'t have a website up yet.\n' +
        '\n' +
        'Happy to put together a free mockup with [Company]’s name on it first, no strings. If you like it, we talk about the details from there.\n' +
        '\n' +
        'Want me to put together a quick mockup?\n' +
        '\n' +
        '[demo line]\n' +
        '\n' +
        '[package line]\n' +
        '\n' +
        '[link tree line]\n' +
        '\n' +
        '— Ruben',
      call:
        'You:\n' +
        '"Hey — is this the owner for [Company]? This is Ruben with CodeWithRuben. Have I caught you for 20 seconds?"\n' +
        '[continue] "I noticed you\'re on Instagram but don\'t have a website yet. I’d like to make you a free mockup with [Company]’s name on it. No cost, no strings. Want me to send it?"\n' +
        '[if not ready for a site] "No problem — I can start you with a custom link page for your Instagram bio, a branded Linktree. Live in a few days, from {pkg_linktree}. Want me to text you an example?"\n' +
        '[if they ask the price] "For reference, [package]. Nothing is billed until your site goes live."'
    },
    {
      id: 'no-site-ig-trades',
      label: 'No website — IG · trades / junk / field',
      tag: 'No Website · IG DM · Trades / Junk / Field',
      vertical: 'trade, junk removal, and field service crews',
      demoLink: 'https://roofcleaning.expo.app',
      order: 100,
      text: 'Hey! I’m Ruben with @codewithruben. [What you noticed — e.g. your job photos look great.] [Company] doesn’t have a website yet, so people who find you online have to call or DM before they can book. I build simple sites with online booking or quote requests for trade and field crews, and I’ll put together a free mockup with your name on it, no strings. Want me to send it?\n\nLive example: [demo link]\n\n[package line]\n\n[link tree line]',
      subject: 'Subject: [Company] — mockup for a site (no deposit)?',
      email:
        'Hi,\n' +
        '\n' +
        'I\'m Ruben with CodeWithRuben (@codewithruben). I noticed [Company] in [City] doesn\'t have a website up yet — mostly Instagram / Google.\n' +
        '\n' +
        'Happy to put together a free mockup of a simple site (booking + quote flow optional) with [Company]’s name on it, no strings. If you like it, we talk about the details from there.\n' +
        '\n' +
        'Live example you can tap through: [demo link]\n' +
        '\n' +
        'Want a quick mockup for [Company]?\n' +
        '\n' +
        '[package line]\n' +
        '\n' +
        '[link tree line]\n' +
        '\n' +
        '— Ruben',
      call:
        'You:\n' +
        '"Hey — is this [Name] with [Company]? This is Ruben with CodeWithRuben. Got 20 seconds?"\n' +
        '[continue] "I saw you\'re active online but don\'t have a website yet. I’d like to make you a free mockup with [Company]’s name on it. No cost, no strings. Want me to send it, or a live booking demo?"\n' +
        '[if not ready for a site] "No problem — I can start you with a custom link page for your Instagram bio, a branded Linktree. Live in a few days, from {pkg_linktree}. Want me to text you an example?"\n' +
        '[if they ask the price] "For reference, [package]. Nothing is billed until your site goes live."'
    },
    {
      id: 'no-site-ig-bump',
      label: 'No website — IG follow-up bump',
      tag: 'No Website · Instagram DM · Follow-up',
      vertical: 'local businesses on Instagram without a website',
      demoLink: '',
      order: 110,
      text: 'Hey, Ruben again. Still happy to put together a free mockup for [Company], with your name on it and no strings. Want me to send one over?\n\n[demo line]\n\n[package line]\n\n[link tree line]',
      subject: 'Subject: Re: mockup for [Company]?',
      email:
        'Hi,\n' +
        '\n' +
        'Quick bump — still glad to put a free mockup together for [Company], with your name on it and no strings.\n' +
        '\n' +
        'Want me to send one over?\n' +
        '\n' +
        '[demo line]\n' +
        '\n' +
        '[package line]\n' +
        '\n' +
        '[link tree line]\n' +
        '\n' +
        '— Ruben',
      call:
        'You:\n' +
        '"Hey — Ruben again with CodeWithRuben, quick follow-up on [Company]. Still open to a free mockup with your name on it, no strings?"\n' +
        '[if not ready for a site] "Totally fine — I can start you with a branded link page for your Instagram bio instead. From {pkg_linktree}. Want an example?"\n' +
        '[if they ask the price] "For reference, [package]. Nothing is billed until your site goes live."'
    },
    {
      id: 'restaurant',
      label: 'Restaurant & pizzeria',
      tag: 'Restaurant Ordering Platform (CWR restaurant template) · call between 2–4pm, never during the lunch or dinner rush',
      vertical: 'local restaurants, pizzerias, and takeout kitchens',
      demoLink: 'https://pizza.expo.app',
      order: 92,
      text: 'Hey! I’m Ruben with CodeWithRuben here in [City]. [What you noticed — e.g. saw you’re on DoorDash and Uber Eats.] Your regulars could order and pay ahead for pickup straight from you, with no 15–30% delivery-app cut, and the orders land on a kitchen screen. A local pizzeria I built this for saw online orders go up 40%. Want me to set up a free mockup with [Company]’s menu?\n\nNot for you? Just say so and I won’t text again.',
      subject: 'Subject: [Company] — your own online ordering (no app fees)',
      email:
        'Hi [Name],\n' +
        '\n' +
        'I’m Ruben with CodeWithRuben here in [City]. A lot of restaurants are either missing calls during the rush or giving DoorDash and Uber Eats 15–30% of every order.\n' +
        '\n' +
        'I build branded online ordering for local restaurants: customers browse your menu, add extras and a tip, pay ahead for pickup, and track their order live. Your kitchen sees every order on one board, can mark items sold out, and can switch ordering off when you’re slammed.\n' +
        '\n' +
        'A local pizzeria I built this for saw online orders go up 40%.\n' +
        '\n' +
        'Live demo you can order from: [demo link]\n' +
        '\n' +
        'It also runs pop-up event and promo banners, and can take catering and event orders. Want me to set it up with [Company]’s menu so you can see it?\n' +
        '\n' +
        '— Ruben',
      call:
        'You:\n' +
        '"Hey — is this [Name] with [Company]? This is Ruben with CodeWithRuben here in [City]. I know you’re busy — got 20 seconds?"\n' +
        '[continue] "I build online ordering for local restaurants. People order and pay ahead for pickup, and it shows up on a kitchen screen, with no delivery-app cut on each order."\n' +
        '[if they use DoorDash / Uber Eats] "Keep them for delivery if they work. This is for your regulars, so those orders stop losing 15–30%."\n' +
        '[close] "A pizzeria I built this for saw online orders go up 40%. Want me to set up a free mockup with your menu?"'
    },
    {
      id: 'restaurant-ads',
      label: 'Restaurant — running ads',
      tag: 'Running Ads · Restaurant (the ad sends people to Facebook or a delivery app)',
      vertical: 'local restaurants, pizzerias, and takeout kitchens',
      demoLink: 'https://pizza.expo.app',
      order: 93,
      text: 'Hey! I’m Ruben with CodeWithRuben here in [City]. Saw [Company]’s ad. Quick question: does it send people to Facebook or a delivery app? Either way, some wait on a reply and order somewhere else, or the app keeps 15–30%. I build ordering pages that take the order and payment straight from the ad. Want a free mockup with your menu?\n\nNot for you? Just say so and I won’t text again.',
      subject: 'Subject: [Company] — your ad is paying a delivery app',
      email:
        'Hi [Name],\n' +
        '\n' +
        'I saw [Company] running ads — nice. The link goes to Facebook or a delivery app, which means someone hungry right now either waits on a reply or pays through an app that keeps 15–30% of the order.\n' +
        '\n' +
        'The fix is not a bigger ad budget. It is sending that same traffic to your own ordering page: they pick from your menu, pay, and the order lands on your kitchen screen.\n' +
        '\n' +
        'Live demo you can order from: [demo link]\n' +
        '\n' +
        'A local pizzeria I built this for saw online orders go up 40%. If it looks like a fit for [Company], I will hold 15 minutes — fit call, not a pitch deck.\n' +
        '\n' +
        '— Ruben',
      call:
        'You:\n' +
        '"Hey — is this [Name] with [Company]? This is Ruben with CodeWithRuben here in [City]. Got 20 seconds?"\n' +
        '[continue] "I saw your ad. Does it send people to Facebook or a delivery app? I build ordering pages so that ad traffic orders and pays with you directly, no app cut."\n' +
        '[close] "Want me to set up a free mockup with your menu?"'
    },
    {
      id: 'food-truck',
      label: 'Food truck / pop-up / caterer',
      tag: 'Food Truck · Pop-up · Caterer (open/closed toggle, event banner, pre-orders, catering requests)',
      vertical: 'food trucks, pop-ups, and caterers',
      demoLink: 'https://pizza.expo.app',
      order: 94,
      text: 'Hey! I’m Ruben with CodeWithRuben here in [City]. [What you noticed — e.g. saw the line at your last stop on IG.] Your customers could see where you’ll be next, order and pay ahead, and get a text when it’s ready, so nobody leaves the line. You flip ordering on and off from your phone. Want me to set up a free mockup with [Company]’s menu?\n\nNot for you? Just say so and I won’t text again.',
      subject: 'Subject: [Company] — pre-orders + where you’ll be next',
      email:
        'Hi [Name],\n' +
        '\n' +
        'I’m Ruben with CodeWithRuben here in [City]. A lot of food trucks and pop-ups lose orders to the line — people see the wait, or can’t find where you’ll be next, and leave.\n' +
        '\n' +
        'I build ordering apps for trucks, pop-ups, and caterers: a live banner with your next stop or event, pay-ahead pre-orders, live “ready” tracking, and one switch to open or close ordering from your phone. It can also take catering and event requests, so private bookings come to you directly.\n' +
        '\n' +
        'Live demo you can order from: [demo link]\n' +
        '\n' +
        'Want me to set it up with [Company]’s menu?\n' +
        '\n' +
        '— Ruben',
      call:
        'You:\n' +
        '"Hey — is this [Name] with [Company]? This is Ruben with CodeWithRuben here in [City]. Got 20 seconds?"\n' +
        '[continue] "I build ordering apps for food trucks and pop-ups — people see your next stop, pre-order and pay, and you turn ordering on or off from your phone."\n' +
        '[if they cater] "It can also take catering and event requests, so those come straight to you."\n' +
        '[close] "Want me to set up a free mockup with your menu?"'
    },
    {
      id: 'photographer',
      label: 'Photographer — weddings & quince',
      tag: 'Photographer Booking Platform (CWR photographer template) · send photographer.expo.app/es to Spanish-speaking leads',
      vertical: 'wedding, quinceañera, and portrait photographers',
      demoLink: 'https://photographer.expo.app',
      order: 95,
      text: '[Name], Ruben here with CodeWithRuben. [What you noticed — e.g. your quince photos are beautiful.] Couples and families could see your packages, pick their date and pay the retainer online, instead of “how much for a quince?” in your DMs. English and Spanish pages included. I’ll put together a free mockup with [Company]’s name on it, no strings. Want me to send it?\n\nNot for you? Just say so and I won’t text again.',
      subject: 'Subject: [Company] — book dates and retainers without the DMs?',
      email:
        'Hi [Name],\n' +
        '\n' +
        'A lot of wedding and quinceañera photographers in [City] book through Instagram DMs: “how much?”, “are you free on the 14th?”, then chasing the retainer over Venmo and sending the contract as a PDF.\n' +
        '\n' +
        'I build booking sites for photographers that handle that part for you. Clients browse your gallery by session type, compare your packages, pick their date, and pay the retainer to hold it. After that they get a client portal with their session status, balance due, and contract in one place. Every page comes in English and Spanish, so families searching in Spanish find you too.\n' +
        '\n' +
        'Here’s a live demo you can click through: [demo link]\n' +
        '\n' +
        'If it’s relevant for [Company], I’ll set it up with your packages and hold 15 minutes — fit call, not a pitch deck.\n' +
        '\n' +
        '— Ruben',
      call:
        'You:\n' +
        '"Hi, is this [Name]? This is Ruben with CodeWithRuben — I build booking sites for wedding and quinceañera photographers in [City]. Have I caught you for 20 seconds, or is [later today / tomorrow] better?"\n' +
        '[continue] "Most of your bookings probably start as a DM asking for prices. This lets clients see your packages, pick a date, and pay the retainer online, then follow their session and contract in a client portal. English and Spanish."\n' +
        '[if they say DMs work fine] "Keep Instagram for showing your work. This just takes the back-and-forth off your phone once someone is ready to book."\n' +
        '[close] "Want me to make you a free mockup with [Company]’s name on it?"'
    },
    {
      id: 'photographer-ads',
      label: 'Photographer — running ads',
      tag: 'Running Ads — Photographer · send photographer.expo.app/es to Spanish-speaking leads',
      vertical: 'wedding, quinceañera, and portrait photographers',
      demoLink: 'https://photographer.expo.app',
      order: 96,
      text: '[Name], Ruben here with CodeWithRuben. Saw [Company]’s ad. Quick question: does it land on your Instagram, so ready-to-book couples end up in your DMs asking for prices? I build the page an ad should land on: packages, date and retainer, no DM needed. Want a free mockup with your name on it?\n\nNot for you? Just say so and I won’t text again.',
      subject: 'Subject: [Company] — your ads are landing in your DMs',
      email:
        'Hi [Name],\n' +
        '\n' +
        'I saw [Company] running ads that land on your Instagram. That sends a couple who is ready to book into your DMs to ask about prices and dates, and by the time you reply, some have booked someone else.\n' +
        '\n' +
        'I build the page that ad should land on: they see your packages, check your date, and pay the retainer to hold it, in English or Spanish. Their contract and balance live in a client portal, so you’re not chasing either one.\n' +
        '\n' +
        '[demo link]\n' +
        '\n' +
        'That’s a live demo you can click through. If it fits [Company], I’ll hold 15 minutes — fit call, not a pitch deck.\n' +
        '\n' +
        '— Ruben',
      call:
        'You:\n' +
        '"Hi, is this [Name]? This is Ruben — I build booking sites for wedding and quinceañera photographers in [City]. Have I caught you for 20 seconds, or is [later today / tomorrow] better?"\n' +
        '[continue] "Do your ads point at your Instagram, so every lead starts as a DM asking how much? I build the page the ad lands on: packages, date, and the retainer paid online. Want a free mockup with your name on it?"'
    },
    {
      id: 'no-site-ig-photographer',
      label: 'No website — IG · photographer',
      tag: 'No Website · IG DM · Photographer · send photographer.expo.app/es to Spanish-speaking leads',
      vertical: 'photographers on Instagram without a website',
      demoLink: 'https://photographer.expo.app',
      order: 105,
      text: 'Hey! I’m Ruben with @codewithruben. [What you noticed — e.g. your quince photos are beautiful.] Your Instagram already shows your work, but [Company] doesn’t have a website where clients can book. I build booking sites for photographers: packages, date and retainer online, in English and Spanish. I’ll put together a free mockup with your name on it, no strings. Want me to send it?\n\nLive example: [demo link]\n\n[package line]\n\n[link tree line]',
      subject: 'Subject: [Company] — a booking site to go with your Instagram?',
      email:
        'Hi,\n' +
        '\n' +
        'I\'m Ruben with CodeWithRuben (@codewithruben). Your Instagram already shows your work, but [Company] doesn\'t have a website yet, so every booking starts as a DM.\n' +
        '\n' +
        'Happy to build you a booking site to your needs: your gallery by session type, your packages, and online booking that takes the retainer to hold the date, with English and Spanish pages. I’ll put together a free mockup with [Company]’s name on it first, no strings.\n' +
        '\n' +
        'Live example you can click through: [demo link]\n' +
        '\n' +
        'Want a quick mockup for [Company]?\n' +
        '\n' +
        '[package line]\n' +
        '\n' +
        '[link tree line]\n' +
        '\n' +
        '— Ruben',
      call:
        'You:\n' +
        '"Hey — is this [Name] with [Company]? This is Ruben with CodeWithRuben. Got 20 seconds?"\n' +
        '[continue] "I saw your work on Instagram but couldn\'t find a website to book you. I build booking sites for photographers: packages, date, and the retainer paid online, in English and Spanish. I’d make you a free mockup first, no strings. Want me to send it, or the live demo?"\n' +
        '[if not ready for a site] "No problem — I can start you with a custom link page for your Instagram bio, a branded Linktree. Live in a few days, from {pkg_linktree}. Want me to text you an example?"\n' +
        '[if they ask the price] "For reference, [package]. Nothing is billed until your site goes live."'
    },
    {
      id: 'site-down',
      label: 'Website down / error',
      tag: 'Website Down · Heads-up (site not loading or showing an error) · check it again right before you send',
      vertical: 'local businesses whose website is down or erroring',
      demoLink: '',
      order: 115,
      text: 'Hey! I’m Ruben with CodeWithRuben here in [City]. Quick heads-up: I tried [Company]’s website and it isn’t loading right now (it shows an error), so customers searching for you may be hitting the same thing. Happy to help get it back up, or build a fresh one on the same domain. Want me to take a look?\n\n[package line]\n\n[link tree line]',
      subject: 'Subject: Heads up — [Company]’s website is down',
      email:
        'Hi [Name],\n' +
        '\n' +
        'This is Ruben with CodeWithRuben here in [City]. Heads up — I noticed [Company]’s website is currently down (it isn’t loading / shows an error).\n' +
        '\n' +
        'I build websites and apps for local service businesses. Here’s one I built: [demo link]\n' +
        '\n' +
        'You’d keep your same domain. Happy to help either way.\n' +
        '\n' +
        '[package line]\n' +
        '\n' +
        '[link tree line]\n' +
        '\n' +
        '— Ruben',
      call:
        'You:\n' +
        '"Hey — is this [Name] with [Company]? This is Ruben with CodeWithRuben here in [City]. Got 20 seconds?"\n' +
        '[continue] "Quick heads-up — I tried your website today and it isn’t loading, it shows an error. Were you aware?"\n' +
        '[if no] "Customers searching for you are probably hitting the same thing. I build websites for local businesses, and you’d keep your same domain. Want me to send you a quick mockup or a fix-it plan?"\n' +
        '[if yes] "Got it. If you want a hand getting it back up, or a fresh site on the same domain, I can send a quick mockup. No pressure either way."\n' +
        '[stopgap] "While it’s down, I can also put up a branded link page so customers can still reach you — live in a day or two, from {pkg_linktree}."\n' +
        '[if they ask the price] "For reference, [package]. Nothing is billed until your site goes live."'
    },
    {
      id: 'site-outdated',
      label: 'Website outdated',
      tag: 'Website Problems · Outdated (old design, not mobile-friendly, slow) · open their site on your phone first so you can be specific',
      vertical: 'local businesses with an outdated website',
      demoLink: '',
      order: 116,
      text: 'Hey! I’m Ruben with CodeWithRuben here in [City]. I pulled up [Company]’s website on my phone and a couple of things are hard to tap there, which is where most of your customers look. I can rebuild it mobile-friendly with the same content and web address, and add online booking or estimate requests. Want me to put together a free mockup of the new homepage?\n\n[package line]\n\n[link tree line]',
      subject: 'Subject: A fresh, mobile-friendly site for [Company]?',
      email:
        'Hi [Name],\n' +
        '\n' +
        'I’m Ruben with CodeWithRuben here in [City]. I came across [Company]’s website and pulled it up on my phone — a couple of things are hard to tap there, and that’s where most of your customers are looking.\n' +
        '\n' +
        'I’d love to give it a fresh, mobile-friendly rebuild: same content, same web address, nothing lost, plus a way for customers to book or request an estimate right from the site.\n' +
        '\n' +
        'Here’s one I built: [demo link]\n' +
        '\n' +
        '[package line]\n' +
        '\n' +
        '[link tree line]\n' +
        '\n' +
        'Want me to put together a quick mockup of the new homepage?\n' +
        '\n' +
        '— Ruben',
      call:
        'You:\n' +
        '"Hey — is this [Name] with [Company]? This is Ruben with CodeWithRuben here in [City]. Got 20 seconds?"\n' +
        '[continue] "I pulled up your website on my phone and a couple of things are hard to tap there. I rebuild sites mobile-friendly — same content, same web address — and add online booking or estimate requests."\n' +
        '[if they ask the price] "For reference, [package]. Nothing is billed until your site goes live."\n' +
        '[if not ready for a site] "No problem — I can start you with a custom link page for your Instagram bio. Live in a few days, from {pkg_linktree}. Want me to text you an example?"\n' +
        '[close] "Want me to send a quick mockup of what the new homepage could look like?"'
    },
    {
      id: 'site-platform',
      label: 'Upgrade from WordPress / Wix / Squarespace',
      tag: 'Website Problems · Platform upgrade (paying a builder monthly, plugins breaking, no booking) · check the footer or page source to confirm the platform',
      vertical: 'businesses on WordPress, Wix, Squarespace, or GoDaddy builders',
      demoLink: '',
      order: 117,
      text: 'Hey! I’m Ruben with CodeWithRuben here in [City]. Quick question: is [Company]’s site on a website builder like Wix or Squarespace? A lot of owners pay for the builder plus add-ons every month and still don’t have online booking. I can move you to a mobile-friendly site with booking built in, same content and web address, with hosting included in one monthly plan. Want a free mockup?\n\n[package line]\n\n[link tree line]',
      subject: 'Subject: [Company] — off the website builder, with booking built in',
      email:
        'Hi [Name],\n' +
        '\n' +
        'I’m Ruben with CodeWithRuben here in [City]. I noticed [Company]’s site runs on a website builder (WordPress, Wix, Squarespace and similar). A lot of owners are paying for the builder plus add-ons every month, fixing plugins that break after updates, and still don’t have a simple way for customers to book.\n' +
        '\n' +
        'I can move you to a custom, mobile-friendly site: same content, same web address, nothing lost, with online booking or estimate requests built in. Hosting is included in one monthly plan with $0 down, so you’re not paying for a builder and add-ons on top.\n' +
        '\n' +
        'Here’s one I built: [demo link]\n' +
        '\n' +
        '[package line]\n' +
        '\n' +
        '[link tree line]\n' +
        '\n' +
        'Want me to put together a quick mockup?\n' +
        '\n' +
        '— Ruben',
      call:
        'You:\n' +
        '"Hey — is this [Name] with [Company]? This is Ruben with CodeWithRuben here in [City]. Got 20 seconds?"\n' +
        '[continue] "I noticed your site runs on a website builder. Are you paying for that plus add-ons every month?"\n' +
        '[if yes] "I move businesses to a custom, mobile-friendly site — same content and web address — with booking built in, and hosting is included in one monthly plan."\n' +
        '[if they ask the price] "For reference, [package]. Nothing is billed until your site goes live."\n' +
        '[if not ready for a site] "No problem — I can start you with a custom link page for your Instagram bio. From {pkg_linktree}. Want an example?"\n' +
        '[close] "Want me to send a quick mockup?"'
    },
    {
      id: 'landline',
      label: 'Landline — email/form first, then call',
      tag: 'Landline number · Text step = paste into their website contact form (use Copy, not Text) · call only after 3–4 days with no reply',
      vertical: 'businesses whose listed number is a landline',
      demoLink: '',
      order: 120,
      text:
        'Hi, I’m Ruben with CodeWithRuben here in [City]. I build websites and booking apps for local service businesses, and I have a few ideas for [Company]. Here’s a live example: [demo link]\n' +
        '\n' +
        'Want a free mockup of your homepage? No commitment. You can reach me at (559) 653-7380 or ruben.jim.co@gmail.com.',
      subject: 'Subject: [Company] — free homepage mockup?',
      email:
        'Hi [Name],\n' +
        '\n' +
        'I’m Ruben with CodeWithRuben here in [City]. I build websites and booking apps for local service businesses, so customers can request quotes and book online instead of waiting on a callback.\n' +
        '\n' +
        'Here’s a live example you can tap through: [demo link]\n' +
        '\n' +
        'If it’s useful, I’ll put together a free mockup of the [Company] homepage. No commitment. Just reply here and I’ll send it over.\n' +
        '\n' +
        'Not interested? Reply “no” and I won’t follow up.\n' +
        '\n' +
        '— Ruben\n' +
        'CodeWithRuben · (559) 653-7380 · rubenjimenez.dev',
      call:
        'Only call if there’s no reply 3–4 days after the email or contact form.\n' +
        '\n' +
        'You:\n' +
        '"Hi, is this [Name]? This is Ruben with CodeWithRuben. I sent [Company] a quick note a few days ago about a free website mockup. Have I caught you for 20 seconds, or is [later today / tomorrow] better?"\n' +
        '[continue] "I build websites and booking apps for local service businesses, so customers can request quotes online instead of waiting on a callback. I can send you the live example right now. Worth a 15-minute look?"\n' +
        '\n' +
        'Voicemail (under 20 seconds):\n' +
        '"Hi, this is Ruben with CodeWithRuben in [City]. I sent [Company] a note about a free website mockup. If you’d like to see it, call or text me at 559-653-7380. Thanks!"'
    },

    // ——— Mockup first (2026-11-05) ———
    // Hormozi-style first touch for the newer niches: one real detail about the
    // business, the outcome they want, a free mockup with their name on it, then a
    // yes/no ask. No price and no link until they say yes; price and the deposit
    // come on the walkthrough call. Follow-ups: day 4 text, day 7 call, day 14 check-in.
    {
      id: 'mf-contractors',
      label: 'Home contractors & remodeling',
      tag: 'Mockup first · First touch: text or call, then email the next day',
      vertical: 'home contractors and remodelers',
      demoLink: 'https://generalcontractor.expo.app',
      order: 130,
      text: '[Name], Ruben here with CodeWithRuben. [What you noticed — e.g. your remodel photos look great, but the only way to get an estimate is to call.] I build estimate-request apps for contractors in [City]: homeowners send photos, scope and budget before you ever drive out. I’ll put together a free mockup with [Company]’s name on it, no strings. Want me to send it?\n\nNot for you? Just say so and I won’t text again.',
      subject: 'Subject: estimates for [Company]',
      email:
        'Hi [Name],\n' +
        '\n' +
        '[What you noticed — e.g. Your kitchen remodels look great, but the only way to get an estimate is to call.]\n' +
        '\n' +
        'A lot of contractors in [City] lose good jobs to whoever calls back first, and spend evenings driving out to quote jobs that were never a fit.\n' +
        '\n' +
        'I build estimate-request apps for remodelers: homeowners send photos, the scope and their budget up front, so you only drive out for real jobs.\n' +
        '\n' +
        'I’d like to put together a free mockup with [Company]’s name on it. No cost, no strings. Want me to send it over?\n' +
        '\n' +
        '— Ruben\n' +
        'CodeWithRuben · (559) 653-7380\n' +
        '\n' +
        'Not for you? Reply “no” and I won’t email again.',
      call:
        'You:\n' +
        '"Hi, is this [Name]? This is Ruben with CodeWithRuben. I know you’re busy, and yes, this is a cold call. Can I take 30 seconds to tell you why I called, and you tell me if it’s worth talking?"\n' +
        '[continue] "I build estimate-request apps for contractors in [City], so homeowners send photos and a budget before you drive out. I’d like to make you a free mockup with [Company]’s name on it. No cost, no strings. Want me to text it to you when it’s ready?"\n' +
        '[if yes] "Great. Is this the best number to text? You’ll have it in [a day or two]."\n' +
        '[if they ask the price] "Depends on what you’d want in it. You’ll get exact prices when I show you the mockup, so you can judge it with the real thing in front of you."\n' +
        '\n' +
        'Voicemail (under 20 seconds):\n' +
        '"Hi [Name], Ruben with CodeWithRuben in [City]. I’d like to make [Company] a free mockup of an estimate-request app. No cost, no strings. Text or call me at 559-653-7380."'
    },
    {
      id: 'mf-event-rentals',
      label: 'Event & party rentals',
      tag: 'Mockup first · First touch: text or call, then email the next day',
      vertical: 'event and party rental companies',
      demoLink: 'https://rentals.expo.app',
      order: 131,
      text: '[Name], Ruben here with CodeWithRuben. [What you noticed — e.g. saw you’re taking bounce house bookings through Facebook messages.] I build booking apps for party rental companies in [City]: customers pick a date, see what’s free and pay the deposit, so no more “is it open Saturday?” back-and-forth. I’ll put together a free mockup with [Company]’s name on it, no strings. Want me to send it?\n\nNot for you? Just say so and I won’t text again.',
      subject: 'Subject: weekend bookings for [Company]',
      email:
        'Hi [Name],\n' +
        '\n' +
        '[What you noticed — e.g. Saw you’re taking bounce house bookings through Facebook messages.]\n' +
        '\n' +
        'A lot of party rental owners in [City] spend the week answering “is it open Saturday?” and chasing deposits, and one mix-up means two parties booked for the same tent.\n' +
        '\n' +
        'I build booking apps for rental companies: customers pick the date, see what’s still free, and pay the deposit to lock it in. Nothing gets double-booked.\n' +
        '\n' +
        'I’d like to put together a free mockup with [Company]’s name on it. No cost, no strings. Want me to send it over?\n' +
        '\n' +
        '— Ruben\n' +
        'CodeWithRuben · (559) 653-7380\n' +
        '\n' +
        'Not for you? Reply “no” and I won’t email again.',
      call:
        'You:\n' +
        '"Hi, is this [Name]? This is Ruben with CodeWithRuben. I know you’re busy, and yes, this is a cold call. Can I take 30 seconds to tell you why I called, and you tell me if it’s worth talking?"\n' +
        '[continue] "I build booking apps for party rental companies in [City]. Customers pick a date, see what’s free and pay the deposit, so you’re not answering “is it open Saturday?” all week. I’d like to make you a free mockup with [Company]’s name on it. No cost, no strings. Want me to text it to you when it’s ready?"\n' +
        '[if yes] "Great. Is this the best number to text? You’ll have it in [a day or two]."\n' +
        '[if they ask the price] "Depends on what you’d want in it. You’ll get exact prices when I show you the mockup, so you can judge it with the real thing in front of you."\n' +
        '\n' +
        'Voicemail (under 20 seconds):\n' +
        '"Hi [Name], Ruben with CodeWithRuben in [City]. I’d like to make [Company] a free mockup of a booking app for your rentals. No cost, no strings. Text or call me at 559-653-7380."'
    },
    {
      id: 'mf-junk',
      label: 'Junk removal',
      tag: 'Mockup first · First touch: text or call, then email the next day',
      vertical: 'junk removal and hauling crews',
      demoLink: 'https://junk.expo.app',
      order: 132,
      text: '[Name], Ruben here with CodeWithRuben. [What you noticed — e.g. saw you quote every job by phone.] I build booking apps for junk haulers in [City]: customers snap photos of the pile, get a quote and pick a pickup window, so fewer wasted trips and a fuller truck. I’ll put together a free mockup with [Company]’s name on it, no strings. Want me to send it?\n\nNot for you? Just say so and I won’t text again.',
      subject: 'Subject: photo quotes for [Company]',
      email:
        'Hi [Name],\n' +
        '\n' +
        '[What you noticed — e.g. Saw that the only way to get a quote from you is to call.]\n' +
        '\n' +
        'A lot of junk haulers in [City] drive out to eyeball jobs, quote over the phone, and still get surprised by what’s in the garage, or by a customer who isn’t home.\n' +
        '\n' +
        'I build booking apps for junk removal: customers send photos of the pile, get a quote and book a pickup window. You see the job before you roll, and the truck stays full.\n' +
        '\n' +
        'I’d like to put together a free mockup with [Company]’s name on it. No cost, no strings. Want me to send it over?\n' +
        '\n' +
        '— Ruben\n' +
        'CodeWithRuben · (559) 653-7380\n' +
        '\n' +
        'Not for you? Reply “no” and I won’t email again.',
      call:
        'You:\n' +
        '"Hi, is this [Name]? This is Ruben with CodeWithRuben. I know you’re busy, and yes, this is a cold call. Can I take 30 seconds to tell you why I called, and you tell me if it’s worth talking?"\n' +
        '[continue] "I build booking apps for junk haulers in [City]. Customers snap photos of the pile, get a quote and pick a pickup window, so you’re not driving out just to eyeball a job. I’d like to make you a free mockup with [Company]’s name on it. No cost, no strings. Want me to text it to you when it’s ready?"\n' +
        '[if yes] "Great. Is this the best number to text? You’ll have it in [a day or two]."\n' +
        '[if they ask the price] "Depends on what you’d want in it. You’ll get exact prices when I show you the mockup, so you can judge it with the real thing in front of you."\n' +
        '\n' +
        'Voicemail (under 20 seconds):\n' +
        '"Hi [Name], Ruben with CodeWithRuben in [City]. I’d like to make [Company] a free mockup of a booking app where customers send photos for a quote. No cost, no strings. Text or call me at 559-653-7380."'
    },
    {
      id: 'mf-roadside',
      label: 'Mobile mechanic & roadside',
      tag: 'Mockup first · First touch: text or call, then email the next day',
      vertical: 'mobile mechanics and roadside crews',
      demoLink: 'https://roadsidefix.expo.app',
      order: 133,
      text: '[Name], Ruben here with CodeWithRuben. [What you noticed — e.g. saw customers can only reach you by calling.] I build service-request apps for mobile mechanics in [City]: customers send their location, the car and what’s wrong, so you know the job and the parts before you roll. I’ll put together a free mockup with [Company]’s name on it, no strings. Want me to send it?\n\nNot for you? Just say so and I won’t text again.',
      subject: 'Subject: service requests for [Company]',
      email:
        'Hi [Name],\n' +
        '\n' +
        '[What you noticed — e.g. Saw that customers can only reach you by phone, and you’re probably under a car half the day.]\n' +
        '\n' +
        'A lot of mobile mechanics in [City] miss calls while they’re working, then play phone tag to get the car, the problem and the location before they can quote.\n' +
        '\n' +
        'I build service-request apps for mobile mechanics: customers send their location, the car and what’s wrong, and pay from their phone when the job’s done. You know the parts before you roll.\n' +
        '\n' +
        'I’d like to put together a free mockup with [Company]’s name on it. No cost, no strings. Want me to send it over?\n' +
        '\n' +
        '— Ruben\n' +
        'CodeWithRuben · (559) 653-7380\n' +
        '\n' +
        'Not for you? Reply “no” and I won’t email again.',
      call:
        'You:\n' +
        '"Hi, is this [Name]? This is Ruben with CodeWithRuben. I know you’re busy, and yes, this is a cold call. Can I take 30 seconds to tell you why I called, and you tell me if it’s worth talking?"\n' +
        '[continue] "I build service-request apps for mobile mechanics in [City]. Customers send their location, the car and what’s wrong, so you know the job before you roll and you’re not missing calls while you work. I’d like to make you a free mockup with [Company]’s name on it. No cost, no strings. Want me to text it to you when it’s ready?"\n' +
        '[if yes] "Great. Is this the best number to text? You’ll have it in [a day or two]."\n' +
        '[if they ask the price] "Depends on what you’d want in it. You’ll get exact prices when I show you the mockup, so you can judge it with the real thing in front of you."\n' +
        '\n' +
        'Voicemail (under 20 seconds):\n' +
        '"Hi [Name], Ruben with CodeWithRuben in [City]. I’d like to make [Company] a free mockup of a service-request app. No cost, no strings. Text or call me at 559-653-7380."'
    },
    {
      id: 'mf-preview-built',
      label: 'Preview already built — show it',
      tag: 'Mockup first · You built their preview before reaching out · Best in person: show it on your phone, then text the link · Put the preview link in Demo (Custom URL)',
      vertical: 'any business you already built a preview for',
      demoLink: '',
      order: 133.5,
      text: '[Name], Ruben here with CodeWithRuben in [City]. I built [Company] a website preview with your name, your photos and your services. It’s live here: [demo link]\n\nTap around like one of your customers would. If you like it, I’ll walk you through how it would work and what it costs. Got 10 minutes today or tomorrow?\n\nNot for you? Just say so and I won’t text again.',
      subject: 'Subject: your [Company] preview',
      email:
        'Hi [Name],\n' +
        '\n' +
        'I built [Company] a website preview with your name, your photos and your services already on it: [demo link]\n' +
        '\n' +
        'Tap around like one of your customers would. If you like it, I’ll walk you through how it would work day to day and what it costs. Got 10 minutes today or tomorrow?\n' +
        '\n' +
        '— Ruben\n' +
        'CodeWithRuben · (559) 653-7380\n' +
        '\n' +
        'Not for you? Reply “no” and I won’t email again.',
      call:
        'In person (best):\n' +
        '"Hi, is [Name] around? … I’m Ruben, I build websites here in [City]. I made [Company] a preview of a new website. Can I show you on my phone? It takes one minute."\n' +
        '[after they look] "What would you change?" Then: "If you like it, I can have it live in [about a week]. It’s [package]: nothing up front, and the first payment is due when it goes live."\n' +
        '\n' +
        'By phone:\n' +
        '"Hi, is this [Name]? This is Ruben with CodeWithRuben in [City]. I built [Company] a website preview, with your name and photos already on it. Can I text you the link and walk you through it for 10 minutes?"\n' +
        '\n' +
        'Voicemail (under 20 seconds):\n' +
        '"Hi [Name], Ruben with CodeWithRuben in [City]. I built [Company] a website preview with your name on it. I’ll text you the link. Call or text me at 559-653-7380."'
    },
    {
      id: 'mf-mockup-ready',
      label: 'Mockup ready — send it',
      tag: 'Mockup first · After they say yes · Put the mockup link in Demo (Custom URL) and pick the Package',
      vertical: 'any niche, once they asked for the mockup',
      demoLink: '',
      order: 134,
      text: '[Name], here’s the mockup I made for [Company]: [demo link]\n\nTap around like one of your customers would. If you like it, I’ll walk you through how it would work for you and what it costs. Got 15 minutes today or tomorrow?\n\nNot for you? Just say so and I won’t text again.',
      subject: 'Subject: your [Company] mockup',
      email:
        'Hi [Name],\n' +
        '\n' +
        'Here’s the mockup I made for [Company]: [demo link]\n' +
        '\n' +
        'Tap around like one of your customers would. Your name is on it, and it shows how new jobs would come in.\n' +
        '\n' +
        'If you like it, I’ll walk you through how it would work day to day and what it costs. Got 15 minutes today or tomorrow?\n' +
        '\n' +
        '— Ruben\n' +
        'CodeWithRuben · (559) 653-7380\n' +
        '\n' +
        'Not for you? Reply “no” and I won’t email again.',
      call:
        'You:\n' +
        '"Hi [Name], Ruben with CodeWithRuben. The mockup for [Company] is ready, I just texted you the link. Got 15 minutes to walk through it, now or [later today / tomorrow]?"\n' +
        '\n' +
        'On the walkthrough call:\n' +
        '1. Let them tap through it. Ask: “What would you change?”\n' +
        '2. Ask what a typical job is worth to them, and how many they lose to missed calls or slow replies.\n' +
        '3. Then the price: “[package].” Then stop talking and let them answer (objections: docs/sales/CALL_PLAYBOOK.md).\n' +
        '4. To lock it in: “There’s nothing to pay today. I’ll send the plan agreement to sign, and billing starts the day your site goes live. It’s a 12-month minimum, then month to month.”'
    },
    {
      id: 'mf-bump',
      label: 'Follow-up — free mockup bump (day 4)',
      tag: 'Mockup first · Follow-up · Text on day 4, call on day 7',
      vertical: 'any niche, no reply yet',
      demoLink: '',
      order: 135,
      text: '[Name], Ruben again. Still happy to make that free mockup for [Company]: your name, your services, ready to tap through like a customer. No cost, no strings. Want me to send it?\n\nNot for you? Just say so and I won’t text again.',
      subject: 'Subject: still want the mockup?',
      email:
        'Hi [Name],\n' +
        '\n' +
        'Quick follow-up. I’m still happy to make a free mockup for [Company], with your name and your services, ready to tap through like one of your customers would.\n' +
        '\n' +
        'No cost, no strings. Want me to send it over?\n' +
        '\n' +
        '— Ruben\n' +
        'CodeWithRuben · (559) 653-7380\n' +
        '\n' +
        'Not for you? Reply “no” and I won’t email again.',
      call:
        'Day 7, if there’s still no reply.\n' +
        '\n' +
        'You:\n' +
        '"Hi [Name], Ruben with CodeWithRuben. I texted you last week about a free mockup for [Company]. I know you’re busy. Is that something you’d want to see, or should I stop bugging you?"\n' +
        '[if yes] "Great. Is this the best number to text? You’ll have it in [a day or two]."\n' +
        '[if no] "No problem at all. Thanks for telling me straight."\n' +
        '\n' +
        'Voicemail (under 20 seconds):\n' +
        '"Hi [Name], Ruben with CodeWithRuben. Still happy to make [Company] a free mockup, no strings. Text or call me at 559-653-7380."'
    },
    {
      id: 'mf-last-check',
      label: 'Follow-up — last check-in (day 14)',
      tag: 'Mockup first · Follow-up · Day 14, the last message',
      vertical: 'any niche, no reply after the bump',
      demoLink: '',
      order: 136,
      text: '[Name], are you still taking on new jobs this month?\n\nNot for you? Just say so and I won’t text again.',
      subject: 'Subject: quick question',
      email:
        'Hi [Name],\n' +
        '\n' +
        'Are you still taking on new jobs this month?\n' +
        '\n' +
        '— Ruben\n' +
        'CodeWithRuben · (559) 653-7380\n' +
        '\n' +
        'Not for you? Reply “no” and I won’t email again.',
      call:
        'No call for this one. It’s the last message.\n' +
        '\n' +
        'If they reply yes: “Great. I’d like to make [Company] a free mockup, no strings. Want me to send it?” Then use “Mockup ready” once it’s built.'
    }
  ];
})(window);
