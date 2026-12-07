"use strict";

const admin = require("firebase-admin");
const { onRequest } = require("firebase-functions/v2/https");
const { defineSecret, defineString } = require("firebase-functions/params");
const { Resend } = require("resend");
const { Webhook } = require("svix");

if (!admin.apps.length) {
  admin.initializeApp();
}

/** Must match ADMIN_ALLOWLIST_EMAILS (config.js), isPortfolioAdmin() (firestore.rules), RTDB rules. */
const ADMIN_ALLOWLIST_EMAILS = ["ruben.jim.co@gmail.com"];

async function verifyAdminBearer(req) {
  const authHeader = String(req.headers.authorization || "");
  const match = /^Bearer\s+(.+)$/i.exec(authHeader);
  if (!match) return null;
  try {
    const decoded = await admin.auth().verifyIdToken(match[1]);
    // Admin = the `admin` custom claim (scripts/set-admin-claim.mjs). The email
    // allowlist is the transition fallback until the claim is confirmed live.
    if (decoded.admin === true) return decoded;
    const email = String(decoded.email || "")
      .trim()
      .toLowerCase();
    if (!email || decoded.email_verified !== true || !ADMIN_ALLOWLIST_EMAILS.includes(email)) return null;
    return decoded;
  } catch (err) {
    console.warn("verifyAdminBearer:", err.message || err);
    return null;
  }
}
const {
  buildContactNotificationHtml,
  buildHireMeNotificationHtml,
  buildTestimonialRequestHtml,
  buildPortalInviteHtml,
  buildAdminReplyHtml,
  buildBookingConfirmationHtml,
  buildBookingMeetLinkHtml,
  buildBookingAdminNotificationHtml,
} = require("./emailTemplates");
const { hasInboundRecipient } = require("./inbound-address");
const adminPush = require("./admin-push");
const inboxAutoReply = require("./inbox-auto-reply");

function icsEscapeText(s) {
  return String(s || "")
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\r?\n/g, "\\n");
}

function icsDateStamp(isoOrDate) {
  const d = isoOrDate instanceof Date ? isoOrDate : new Date(isoOrDate);
  return d.toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
}

function buildBookingIcs({ uid, startISO, endISO, summary, description, organizerEmail, attendeeName, attendeeEmail }) {
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//CodeWithRuben//Booking//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    "UID:" + uid + "@rubenjimenez.dev",
    "DTSTAMP:" + icsDateStamp(new Date()),
    "DTSTART:" + icsDateStamp(startISO),
    "DTEND:" + icsDateStamp(endISO),
    "SUMMARY:" + icsEscapeText(summary),
    "DESCRIPTION:" + icsEscapeText(description),
    "ORGANIZER;CN=CodeWithRuben:mailto:" + organizerEmail,
    "ATTENDEE;CN=" + icsEscapeText(attendeeName) + ";RSVP=FALSE:mailto:" + attendeeEmail,
    "STATUS:CONFIRMED",
    "SEQUENCE:0",
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  return lines.join("\r\n");
}

const resendApiKey = defineSecret("RESEND_API_KEY");
const resendWebhookSecret = defineSecret("RESEND_WEBHOOK_SECRET");
const resendOutboundWebhookSecret = defineSecret("RESEND_OUTBOUND_WEBHOOK_SECRET");
const DEFAULT_RESEND_FROM = "CodeWithRuben <contact@rubenjimenez.dev>";
const resendFrom = defineString("RESEND_FROM", {
  default: DEFAULT_RESEND_FROM,
});
const RESEND_INBOUND_DOMAIN = "ouuldeaulk.resend.app";
// Client-facing mail replies here so responses come back through Resend's
// inbound webhook and thread in the Email tab. Admin notification emails keep
// replyTo = the customer's address, so replying from Gmail still reaches them.
const RESEND_REPLY_TO = "replies@" + RESEND_INBOUND_DOMAIN;
const notifyToEmail = defineString("NOTIFY_TO_EMAIL", { default: "" });

/**
 * App Check on the public forms (sendPortfolioEmail). The site sends a reCAPTCHA-backed
 * token in X-Firebase-AppCheck (assets/js/app-check.js). Watch-only by default: the result
 * is logged, nothing is blocked. Set APP_CHECK_ENFORCE=true once the logs show real
 * visitors all arrive with "valid".
 */
const appCheckEnforce = defineString("APP_CHECK_ENFORCE", { default: "false" });

/** "valid" | "missing" | "invalid" for this request's App Check token. */
async function appCheckResult(req) {
  const token = String(req.get("X-Firebase-AppCheck") || "").trim();
  if (!token) return "missing";
  try {
    await admin.appCheck().verifyToken(token);
    return "valid";
  } catch (err) {
    return "invalid";
  }
}

const MAX_BODY_BYTES = 48 * 1024;
const MAX_MESSAGE_LEN = 20000;

function parseBody(req) {
  if (req.body && typeof req.body === "object") return req.body;
  if (typeof req.body === "string") {
    try {
      return JSON.parse(req.body);
    } catch (e) {
      return null;
    }
  }
  return null;
}

function isNonEmptyString(v) {
  return typeof v === "string" && v.trim().length > 0;
}

// Plain-text twin of the admin notification emails. HTML-only mail scores worse with
// spam filters, and Gmail was sending Hire Me / contact notifications to Spam.
function adminNotificationText(title, fields, message) {
  const lines = [title, ""];
  fields.forEach(([label, value]) => {
    const v = String(value || "").trim();
    if (v) lines.push(label + ": " + v);
  });
  lines.push("", "Message:", String(message || "").trim(), "", "Reply to this email to answer them directly.");
  return lines.join("\n");
}

const PUBLIC_SITE = "https://rubenjimenez.dev";

/** Deep link into admin's Compose email drawer for replying to a Hire Me inquiry. */
function adminReplyUrl(name, email, message, timestamp) {
  const q = new URLSearchParams({
    compose: "reply",
    name: String(name || "").slice(0, 120),
    email: String(email || "").slice(0, 180),
    // The inquiry is quoted under the reply; long ones are trimmed to keep the link sane.
    msg: String(message || "").slice(0, 1200),
    at: String(timestamp || "").slice(0, 40),
  });
  return PUBLIC_SITE + "/admin?" + q.toString();
}

function validEmail(v) {
  if (!isNonEmptyString(v)) return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim());
}

function resolveResendFrom(raw) {
  const value = String(raw || "").trim();
  if (!value) return DEFAULT_RESEND_FROM;
  // Guard against legacy no-reply sender leaking into customer-visible emails.
  if (/noreply@/i.test(value) || /no-reply@/i.test(value)) {
    return DEFAULT_RESEND_FROM;
  }
  return value;
}

function parseFromHeader(raw) {
  const value = String(raw || "").trim();
  if (!value) return { from: "", fromEmail: "", fromName: "" };
  const angle = /^(.+?)\s*<([^>]+)>$/.exec(value);
  if (angle) {
    const name = angle[1].replace(/^["']|["']$/g, "").trim();
    const email = angle[2].trim().toLowerCase();
    return {
      from: value,
      fromEmail: email,
      fromName: name || email,
    };
  }
  const email = value.toLowerCase();
  return { from: value, fromEmail: email, fromName: email };
}

function getHeaderValue(headers, name) {
  if (!headers || typeof headers !== "object") return "";
  const target = String(name || "").toLowerCase();
  const direct = headers[target];
  if (direct != null && String(direct).trim()) return String(direct).trim();
  const keys = Object.keys(headers);
  for (let i = 0; i < keys.length; i += 1) {
    const key = String(keys[i] || "");
    if (key.toLowerCase() === target) {
      const val = headers[key];
      if (val != null && String(val).trim()) return String(val).trim();
    }
  }
  return "";
}


async function fetchReceivedEmailBody(emailId, apiKey) {
  const res = await fetch("https://api.resend.com/emails/receiving/" + encodeURIComponent(emailId), {
    method: "GET",
    headers: {
      Authorization: "Bearer " + apiKey,
      Accept: "application/json",
    },
  });
  if (!res.ok) {
    const errText = await res.text().catch(function () {
      return "";
    });
    throw new Error("Receiving API " + res.status + ": " + (errText || res.statusText));
  }
  return res.json();
}

/**
 * Body of an email WE sent. Resend's webhook payload carries only metadata, so
 * the thread had a subject and no message. Mirrors fetchReceivedEmailBody().
 */
async function fetchSentEmailBody(emailId, apiKey) {
  const res = await fetch("https://api.resend.com/emails/" + encodeURIComponent(emailId), {
    method: "GET",
    headers: {
      Authorization: "Bearer " + apiKey,
      Accept: "application/json",
    },
  });
  if (!res.ok) {
    const errText = await res.text().catch(function () {
      return "";
    });
    throw new Error("Emails API " + res.status + ": " + (errText || res.statusText));
  }
  return res.json();
}

function normalizePublicOrigin(raw) {
  const fallback = "https://rubenjimenez.dev";
  const value = String(raw || "").trim();
  if (!value) return fallback;
  if (!/^https?:\/\//i.test(value)) return fallback;
  try {
    const parsed = new URL(value);
    return parsed.origin.replace(/\/$/, "");
  } catch (err) {
    return fallback;
  }
}

function isPortalTokenActive(row, nowMs) {
  if (!row || typeof row !== "object") return false;
  const expiresAt = Number(row.expiresAt || 0);
  if (!expiresAt) return true;
  return expiresAt > nowMs;
}

exports.sendPortfolioEmail = onRequest(
  {
    region: "us-central1",
    cors: true,
    /** Allow browser / curl without Google-signed identity (required for portfolio forms). */
    invoker: "public",
    secrets: [resendApiKey],
    memory: "256MiB",
    timeoutSeconds: 30,
  },
  async (req, res) => {
    if (req.method === "OPTIONS") {
      res.status(204).send("");
      return;
    }
    if (req.method !== "POST") {
      res.status(405).json({ ok: false, error: "Method not allowed" });
      return;
    }

    const rawLen = req.rawBody ? req.rawBody.length : JSON.stringify(req.body || {}).length;
    if (rawLen > MAX_BODY_BYTES) {
      res.status(413).json({ ok: false, error: "Payload too large" });
      return;
    }

    const body = parseBody(req);
    if (!body || typeof body !== "object") {
      res.status(400).json({ ok: false, error: "Invalid JSON body" });
      return;
    }

    const type = body.type;
    const payload = body.payload && typeof body.payload === "object" ? body.payload : {};

    const appCheck = await appCheckResult(req);
    console.log("sendPortfolioEmail app check:", appCheck, String(type || ""));
    if (appCheck !== "valid" && appCheckEnforce.value() === "true") {
      res.status(403).json({ ok: false, error: "Please reload the page and try again." });
      return;
    }

    const from = resolveResendFrom(resendFrom.value());
    const notifyTo = notifyToEmail.value().trim();
    const resend = new Resend(resendApiKey.value());

    try {
      if (type === "contact") {
        if (!notifyTo) {
          res.status(503).json({
            ok: false,
            error: "NOTIFY_TO_EMAIL is not configured on the server",
          });
          return;
        }
        const fullname = String(payload.fullname || "").trim();
        const email = String(payload.email || "").trim();
        const message = String(payload.message || "");
        if (!fullname || !validEmail(email) || !message.trim()) {
          res.status(400).json({ ok: false, error: "Missing fullname, email, or message" });
          return;
        }
        if (message.length > MAX_MESSAGE_LEN) {
          res.status(400).json({ ok: false, error: "Message too long" });
          return;
        }
        const subject = String(payload.subject || "New Contact Form Submission - Portfolio");
        const html = buildContactNotificationHtml({
          fullname,
          email,
          message,
          subject,
          timestamp: String(payload.timestamp || ""),
          website: String(payload.website || ""),
          user_agent: String(payload.user_agent || ""),
        });
        const { data, error } = await resend.emails.send({
          from,
          to: [notifyTo],
          replyTo: email,
          subject,
          html,
          text: adminNotificationText(subject, [["Name", fullname], ["Email", email]], message),
        });
        if (error) {
          console.error("Resend error (contact):", error);
          res.status(502).json({ ok: false, error: error.message || "Resend failed" });
          return;
        }
        res.status(200).json({ ok: true, id: data && data.id });
        return;
      }

      if (type === "hire_me") {
        if (!notifyTo) {
          res.status(503).json({
            ok: false,
            error: "NOTIFY_TO_EMAIL is not configured on the server",
          });
          return;
        }
        const fullname = String(payload.fullname || "").trim();
        const email = String(payload.email || "").trim();
        const message = String(payload.message || "");
        if (!fullname || !validEmail(email) || !message.trim()) {
          res.status(400).json({ ok: false, error: "Missing fullname, email, or message" });
          return;
        }
        if (message.length > MAX_MESSAGE_LEN) {
          res.status(400).json({ ok: false, error: "Message too long" });
          return;
        }
        const subject = String(payload.subject || "New Hire Me Inquiry - Portfolio");
        // "Reply to [name]" opens admin's Compose email drawer, not a mailto: link.
        const replyUrl = adminReplyUrl(fullname, email, message, payload.timestamp);
        const html = buildHireMeNotificationHtml({
          fullname,
          email,
          message,
          subject,
          reply_url: replyUrl,
          project_type: String(payload.project_type || ""),
          budget: String(payload.budget || ""),
          timestamp: String(payload.timestamp || ""),
          website: String(payload.website || ""),
          user_agent: String(payload.user_agent || ""),
        });
        const { data, error } = await resend.emails.send({
          from,
          to: [notifyTo],
          replyTo: email,
          subject,
          html,
          text: adminNotificationText(subject, [
            ["Name", fullname],
            ["Email", email],
            ["Project type", payload.project_type],
            ["Budget", payload.budget],
          ], message) + "\nReply in admin: " + replyUrl,
        });
        if (error) {
          console.error("Resend error (hire_me):", error);
          res.status(502).json({ ok: false, error: error.message || "Resend failed" });
          return;
        }
        res.status(200).json({ ok: true, id: data && data.id });
        return;
      }

      if (type === "booking_confirmation") {
        // Public endpoint, so it only confirms a booking that really exists:
        // recipient, name, call type and time come from agencyBookings, not the
        // request — otherwise anyone could send branded email to any address.
        // Sent once per booking (confirmationSentAt).
        const bookingId = String(payload.booking_id || "").trim();
        if (!/^bkg_[a-z0-9_]{4,60}$/i.test(bookingId)) {
          res.status(400).json({ ok: false, error: "Missing booking_id" });
          return;
        }
        const bookingRef = admin.database().ref("agencyBookings/" + bookingId);
        const booking = (await bookingRef.once("value")).val();
        if (!booking || !booking.email) {
          res.status(404).json({ ok: false, error: "Booking not found" });
          return;
        }
        const claimed = await bookingRef.child("confirmationSentAt").transaction((cur) => (cur ? undefined : Date.now()));
        if (!claimed.committed) {
          res.status(200).json({ ok: true, alreadySent: true });
          return;
        }
        const name = String(booking.name || "").trim().slice(0, 120);
        const email = String(booking.email || "").trim();
        const callTypeLabel = String(booking.callTypeLabel || "Call").trim().slice(0, 80);
        const startISO = String(booking.startISO || "").trim();
        const endISO = String(booking.endISO || "").trim();
        // Display strings are formatting only; keep them short and plain.
        const startDisplay = String(payload.start_display || startISO).trim().slice(0, 80);
        const timezoneLabel = String(payload.timezone_label || "").trim().slice(0, 60);
        const meetUrl = "";
        if (!name || !validEmail(email)) {
          res.status(400).json({ ok: false, error: "Booking is missing a name or email" });
          return;
        }

        const clientHtml = buildBookingConfirmationHtml({
          to_name: name,
          to_email: email,
          call_type_label: callTypeLabel,
          start_display: startDisplay,
          timezone_label: timezoneLabel,
          meet_url: meetUrl,
        });

        let icsAttachment = null;
        const startDate = new Date(startISO);
        const endDate = new Date(endISO);
        if (!isNaN(startDate.getTime()) && !isNaN(endDate.getTime())) {
          const icsContent = buildBookingIcs({
            uid: "booking-" + startDate.getTime(),
            startISO: startDate,
            endISO: endDate,
            summary: callTypeLabel + " with CodeWithRuben",
            description:
              "Discovery call with CodeWithRuben (" +
              callTypeLabel +
              ")." +
              (meetUrl ? " Meet: " + meetUrl : ""),
            organizerEmail: notifyTo || ADMIN_ALLOWLIST_EMAILS[0],
            attendeeName: name,
            attendeeEmail: email,
          });
          icsAttachment = {
            filename: "call-with-codewithruben.ics",
            content: Buffer.from(icsContent, "utf-8"),
          };
        } else {
          console.warn("booking_confirmation: missing/invalid start_iso or end_iso, skipping .ics attachment");
        }

        const { error: clientError } = await resend.emails.send({
          from,
          to: [email],
          replyTo: RESEND_REPLY_TO,
          subject: "Your call with CWR is booked",
          html: clientHtml,
          attachments: icsAttachment ? [icsAttachment] : undefined,
        });
        if (clientError) {
          console.error("Resend error (booking_confirmation client):", clientError);
          res.status(502).json({ ok: false, error: clientError.message || "Resend failed" });
          return;
        }

        if (notifyTo) {
          const adminHtml = buildBookingAdminNotificationHtml({
            name,
            email,
            call_type_label: callTypeLabel,
            start_display: startDisplay,
          });
          const { error: adminError } = await resend.emails.send({
            from,
            to: [notifyTo],
            replyTo: email,
            subject: "New call booked: " + name,
            html: adminHtml,
          });
          if (adminError) {
            console.error("Resend error (booking_confirmation admin):", adminError);
            // Client confirmation already sent — don't fail the request over the admin copy.
          }
        }

        res.status(200).json({ ok: true });
        return;
      }

      if (type === "booking_meet_link") {
        const adminUser = await verifyAdminBearer(req);
        if (!adminUser) {
          res.status(401).json({ ok: false, error: "Unauthorized" });
          return;
        }
        const name = String(payload.name || "").trim();
        const email = String(payload.email || "").trim();
        const callTypeLabel = String(payload.call_type_label || "").trim();
        const startDisplay = String(payload.start_display || "").trim();
        const meetUrl = String(payload.meet_url || "").trim();
        if (!name || !validEmail(email) || !meetUrl || !/^https?:\/\//i.test(meetUrl)) {
          res.status(400).json({
            ok: false,
            error: "Missing name, email, or valid meet_url",
          });
          return;
        }

        const html = buildBookingMeetLinkHtml({
          to_name: name,
          to_email: email,
          call_type_label: callTypeLabel || "call",
          start_display: startDisplay,
          meet_url: meetUrl,
        });
        const { data, error } = await resend.emails.send({
          from,
          to: [email],
          replyTo: RESEND_REPLY_TO,
          subject: "Your Google Meet link for our call",
          html,
        });
        if (error) {
          console.error("Resend error (booking_meet_link):", error);
          res.status(502).json({ ok: false, error: error.message || "Resend failed" });
          return;
        }
        res.status(200).json({ ok: true, id: data && data.id });
        return;
      }

      if (type === "testimonial_request") {
        const adminUser = await verifyAdminBearer(req);
        if (!adminUser) {
          res.status(401).json({ ok: false, error: "Unauthorized" });
          return;
        }
        const toEmail = String(payload.to_email || "").trim();
        const toName = String(payload.to_name || "Customer").trim();
        const product = String(payload.product || "my software").trim();
        const testimonialUrl = String(payload.testimonial_url || "").trim();
        const subject = String(
          payload.subject || "You’re invited to share a quick testimonial"
        ).trim();
        if (!validEmail(toEmail) || !testimonialUrl || !/^https?:\/\//i.test(testimonialUrl)) {
          res.status(400).json({
            ok: false,
            error: "Missing to_email or valid testimonial_url",
          });
          return;
        }
        const html = buildTestimonialRequestHtml({
          to_name: toName,
          to_email: toEmail,
          product,
          testimonial_url: testimonialUrl,
          subject,
        });
        const replyTo = RESEND_REPLY_TO;
        const { data, error } = await resend.emails.send({
          from,
          to: [toEmail],
          replyTo,
          subject,
          html,
        });
        if (error) {
          console.error("Resend error (testimonial_request):", error);
          res.status(502).json({ ok: false, error: error.message || "Resend failed" });
          return;
        }
        res.status(200).json({ ok: true, id: data && data.id });
        return;
      }

      if (type === "portal_invite") {
        const adminUser = await verifyAdminBearer(req);
        if (!adminUser) {
          res.status(401).json({ ok: false, error: "Unauthorized" });
          return;
        }
        const toEmail = String(payload.to_email || "").trim();
        const toName = String(payload.to_name || "Customer").trim();
        const portalUrl = String(payload.portal_url || "").trim();
        const projectTitle = String(payload.project_title || "your project").trim();
        const subject = String(payload.subject || "Your project portal is ready").trim();
        if (!validEmail(toEmail) || !portalUrl || !/^https?:\/\//i.test(portalUrl)) {
          res.status(400).json({
            ok: false,
            error: "Missing to_email or valid portal_url",
          });
          return;
        }
        const html = buildPortalInviteHtml({
          to_name: toName,
          to_email: toEmail,
          portal_url: portalUrl,
          project_title: projectTitle,
          subject,
          from_name: String(payload.from_name || "Ruben Jimenez"),
        });
        const { data, error } = await resend.emails.send({
          from,
          to: [toEmail],
          replyTo: RESEND_REPLY_TO,
          subject,
          html,
        });
        if (error) {
          console.error("Resend error (portal_invite):", error);
          res.status(502).json({ ok: false, error: error.message || "Resend failed" });
          return;
        }
        res.status(200).json({ ok: true, id: data && data.id });
        return;
      }

      if (type === "portal_recover") {
        const email = String(payload.email || "")
          .trim()
          .toLowerCase();
        if (!validEmail(email)) {
          res.status(400).json({ ok: false, error: "Missing valid email" });
          return;
        }

        const db = admin.database();
        const now = Date.now();
        const publicOrigin = normalizePublicOrigin(payload.origin);

        let matchedHub = null;
        let matchedProjectId = "";
        try {
          const projectSnap = await db.ref("agencyProjects").once("value");
          const projects = projectSnap.val() || {};
          Object.keys(projects).some((projectId) => {
            const row = projects[projectId] || {};
            const rowEmail = String(row.clientEmail || "")
              .trim()
              .toLowerCase();
            if (!rowEmail || rowEmail !== email) return false;
            matchedHub = row;
            matchedProjectId = projectId;
            return true;
          });
        } catch (err) {
          console.error("portal_recover: load agencyProjects failed", err);
        }

        if (!matchedHub || !matchedProjectId) {
          res.status(200).json({ ok: true });
          return;
        }

        let token = "";
        let tokenRow = null;
        try {
          const portalSnap = await db.ref("agencyClientPortals").once("value");
          const portals = portalSnap.val() || {};

          const hubToken = String(matchedHub.portalToken || "").trim();
          if (
            hubToken &&
            portals[hubToken] &&
            String(portals[hubToken].projectId || "") === matchedProjectId &&
            isPortalTokenActive(portals[hubToken], now)
          ) {
            token = hubToken;
            tokenRow = portals[hubToken];
          } else {
            let bestToken = "";
            let bestExpires = 0;
            Object.keys(portals).forEach((tok) => {
              const row = portals[tok];
              if (!row || String(row.projectId || "") !== matchedProjectId) return;
              if (!isPortalTokenActive(row, now)) return;
              const exp = Number(row.expiresAt || 0);
              if (!bestToken || exp > bestExpires) {
                bestToken = tok;
                bestExpires = exp;
              }
            });
            if (bestToken) {
              token = bestToken;
              tokenRow = portals[bestToken];
            }
          }
        } catch (err) {
          console.error("portal_recover: load agencyClientPortals failed", err);
        }

        if (!token || !tokenRow) {
          res.status(200).json({ ok: true });
          return;
        }

        const portalUrl = publicOrigin + "/portal.html?token=" + encodeURIComponent(token);
        const toName = String(matchedHub.clientName || "there").trim();
        const projectTitle = String(
          matchedHub.title || matchedHub.clientName || "your project"
        ).trim();
        const subject = "Your client portal link";
        const html = buildPortalInviteHtml({
          to_name: toName,
          to_email: email,
          portal_url: portalUrl,
          project_title: projectTitle,
          subject,
          from_name: "Ruben Jimenez",
        });
        const { data, error } = await resend.emails.send({
          from,
          to: [email],
          replyTo: RESEND_REPLY_TO,
          subject,
          html,
        });
        if (error) {
          console.error("Resend error (portal_recover):", error);
          res.status(502).json({ ok: false, error: error.message || "Resend failed" });
          return;
        }
        res.status(200).json({ ok: true, id: data && data.id });
        return;
      }

      if (type === "admin_reply") {
        const adminUser = await verifyAdminBearer(req);
        if (!adminUser) {
          res.status(401).json({ ok: false, error: "Unauthorized" });
          return;
        }
        const toEmail = String(payload.to_email || "").trim();
        const subject = String(payload.subject || "").trim();
        const message = String(payload.message || "");
        if (!validEmail(toEmail) || !subject || !message.trim()) {
          res.status(400).json({ ok: false, error: "Missing to_email, subject, or message" });
          return;
        }
        if (message.length > MAX_MESSAGE_LEN) {
          res.status(400).json({ ok: false, error: "Message too long" });
          return;
        }
        const html = buildAdminReplyHtml({
          to_email: toEmail,
          to_name: String(payload.to_name || "Customer"),
          from_name: String(payload.from_name || "CodeWithRuben"),
          subject,
          message,
          cta_label: String(payload.cta_label || "").trim(),
          header_subtitle: String(payload.header_subtitle || "").trim(),
          timestamp: String(payload.timestamp || ""),
        });
        const sendOpts = {
          from,
          to: [toEmail],
          replyTo: RESEND_REPLY_TO,
          subject,
          html,
        };
        const inReplyTo = String(payload.in_reply_to || "").trim();
        const references = String(payload.references || "").trim();
        if (inReplyTo || references) {
          sendOpts.headers = {};
          if (inReplyTo) sendOpts.headers["In-Reply-To"] = inReplyTo;
          if (references) sendOpts.headers["References"] = references;
        }
        const { data, error } = await resend.emails.send(sendOpts);
        if (error) {
          console.error("Resend error (admin_reply):", error);
          res.status(502).json({ ok: false, error: error.message || "Resend failed" });
          return;
        }
        res.status(200).json({ ok: true, id: data && data.id });
        return;
      }

      res.status(400).json({ ok: false, error: "Unknown type" });
    } catch (err) {
      console.error("sendPortfolioEmail:", err);
      res.status(500).json({ ok: false, error: err.message || "Server error" });
    }
  }
);

/** Makes a string safe to use as a Realtime Database key. */
function rtdbSafeKey(value) {
  return String(value || "")
    .replace(/[.#$/[\]]/g, "_")
    .slice(0, 200);
}

exports.resendInboundWebhook = onRequest(
  {
    region: "us-central1",
    cors: false,
    invoker: "public",
    secrets: [resendApiKey, resendWebhookSecret],
    memory: "256MiB",
    timeoutSeconds: 60,
  },
  async (req, res) => {
    if (req.method !== "POST") {
      res.status(405).send("Method not allowed");
      return;
    }

    const rawBody = req.rawBody
      ? req.rawBody.toString("utf8")
      : typeof req.body === "string"
        ? req.body
        : JSON.stringify(req.body || {});

    let event;
    try {
      const wh = new Webhook(resendWebhookSecret.value());
      event = wh.verify(rawBody, {
        "svix-id": req.headers["svix-id"],
        "svix-timestamp": req.headers["svix-timestamp"],
        "svix-signature": req.headers["svix-signature"],
      });
    } catch (err) {
      console.warn("resendInboundWebhook verify:", err.message || err);
      res.status(401).send("Invalid webhook");
      return;
    }

    if (!event || event.type !== "email.received") {
      res.status(200).json({ ok: true, skipped: true });
      return;
    }

    const data = event.data && typeof event.data === "object" ? event.data : {};
    const emailId = String(data.email_id || "").trim();
    const toList = Array.isArray(data.to) ? data.to.map(String) : [];

    if (!emailId || !hasInboundRecipient(toList)) {
      res.status(200).json({ ok: true, skipped: true });
      return;
    }

    const db = admin.database();
    // Sanitised for the same reason as the outbound key — an id with a dot in
    // it would throw here and 500 the webhook.
    const dedupeRef = db.ref("agencyInboundDedupe/" + rtdbSafeKey(emailId));

    try {
      const dedupeSnap = await dedupeRef.once("value");
      if (dedupeSnap.exists()) {
        res.status(200).json({ ok: true, duplicate: true });
        return;
      }

      const apiKey = resendApiKey.value();
      const full = await fetchReceivedEmailBody(emailId, apiKey);
      const headers = full && full.headers && typeof full.headers === "object" ? full.headers : {};
      const fromParsed = parseFromHeader(headers.from || full.from || data.from || "");
      const receivedAt =
        String(full.created_at || data.created_at || event.created_at || "").trim() ||
        new Date().toISOString();
      const subject = String(full.subject || data.subject || "").trim();
      const text = full.text != null ? String(full.text) : "";
      const html = full.html != null ? String(full.html) : "";
      const recipients = Array.isArray(full.to) && full.to.length ? full.to.map(String) : toList;
      const messageId =
        getHeaderValue(headers, "message-id")
          .replace(/^<|>$/g, "")
          .trim() || String(full.message_id || "").trim();
      const references = getHeaderValue(headers, "references");

      const record = {
        from: fromParsed.from || String(data.from || "").trim(),
        fromEmail: fromParsed.fromEmail,
        fromName: fromParsed.fromName,
        to: recipients,
        subject,
        text,
        html,
        messageId,
        references,
        receivedAt,
        createdAt: admin.database.ServerValue.TIMESTAMP,
      };

      const inboundRef = db.ref("agencyInboundEmails").push();
      await inboundRef.set(record);
      await dedupeRef.set({
        inboundId: inboundRef.key,
        createdAt: admin.database.ServerValue.TIMESTAMP,
      });

      res.status(200).json({ ok: true, id: inboundRef.key });
    } catch (err) {
      console.error("resendInboundWebhook ingest:", err);
      res.status(500).json({ ok: false, error: err.message || "Ingest failed" });
    }
  }
);

exports.resendOutboundWebhook = onRequest(
  {
    region: "us-central1",
    cors: false,
    invoker: "public",
    secrets: [resendOutboundWebhookSecret, resendApiKey],
    memory: "256MiB",
    timeoutSeconds: 60,
  },
  async (req, res) => {
    if (req.method !== "POST") {
      res.status(405).send("Method not allowed");
      return;
    }

    const rawBody = req.rawBody
      ? req.rawBody.toString("utf8")
      : typeof req.body === "string"
        ? req.body
        : JSON.stringify(req.body || {});

    let event;
    try {
      const wh = new Webhook(resendOutboundWebhookSecret.value());
      event = wh.verify(rawBody, {
        "svix-id": req.headers["svix-id"],
        "svix-timestamp": req.headers["svix-timestamp"],
        "svix-signature": req.headers["svix-signature"],
      });
    } catch (err) {
      console.warn("resendOutboundWebhook verify:", err.message || err);
      res.status(401).send("Invalid webhook");
      return;
    }

    const type = String((event && event.type) || "");
    // email.sent is what puts a composer-sent message in the Emails tab at all —
    // delivered/bounced/complained only add status on top of it. Subscribe to
    // email.sent in the Resend dashboard or nothing will appear.
    const supported = {
      "email.sent": true,
      "email.delivered": true,
      "email.bounced": true,
      "email.complained": true,
    };
    if (!supported[type]) {
      res.status(200).json({ ok: true, skipped: true });
      return;
    }

    const data = event && typeof event.data === "object" && event.data ? event.data : {};
    const emailId = String(data.email_id || "").trim();
    // RTDB keys cannot contain . # $ [ ] or / — and every event type has a dot
    // in it ("email.delivered"). Building the key raw made db.ref() throw before
    // the event was ever written, so every webhook call 500'd and nothing
    // reached agencyOutboundEvents. That is also what got the webhook disabled.
    const dedupeKey = rtdbSafeKey(type + ":" + emailId);

    try {
      const db = admin.database();
      if (emailId) {
        const dedupeRef = db.ref("agencyOutboundDedupe/" + dedupeKey);
        const dedupeSnap = await dedupeRef.once("value");
        if (dedupeSnap.exists()) {
          res.status(200).json({ ok: true, duplicate: true });
          return;
        }
        await dedupeRef.set({
          createdAt: admin.database.ServerValue.TIMESTAMP,
        });
      }

      const record = {
        type,
        emailId,
        from: String(data.from || ""),
        to: Array.isArray(data.to) ? data.to.map(String) : [],
        subject: String(data.subject || ""),
        createdAt: admin.database.ServerValue.TIMESTAMP,
        eventAt: String(data.created_at || event.created_at || ""),
      };
      if (data.bounce) {
        record.bounce = data.bounce;
      }
      if (data.complaint) {
        record.complaint = data.complaint;
      }

      // Only on email.sent — the later delivered/bounced events describe the
      // same message, so one fetch per email is enough. Best-effort: a failure
      // here must not 500 the webhook and get it disabled again.
      if (type === "email.sent" && emailId) {
        try {
          const full = await fetchSentEmailBody(emailId, resendApiKey.value());
          if (full && typeof full === "object") {
            if (full.html) record.html = String(full.html);
            if (full.text) record.text = String(full.text);
            if (!record.subject && full.subject) record.subject = String(full.subject);
          }
        } catch (bodyErr) {
          console.warn("resendOutboundWebhook body fetch:", bodyErr.message || bodyErr);
        }
      }

      const outRef = db.ref("agencyOutboundEvents").push();
      await outRef.set(record);
      res.status(200).json({ ok: true, id: outRef.key });
    } catch (err) {
      console.error("resendOutboundWebhook ingest:", err);
      res.status(500).json({ ok: false, error: err.message || "Ingest failed" });
    }
  }
);

/* ── Website inquiries → Leads Pipeline ─────────────────────────────────
   Hire Me / Contact write a customer message into the DM thread; Schedule a
   call writes agencyBookings. Both are public writes, so leads are made here
   with the admin SDK: booked calls automatically, Hire Me / contact when admin
   presses "Convert to lead". Logic + tests: inbound-leads.js,
   scripts/test-inbound-leads.mjs. */
const { onValueCreated } = require("firebase-functions/v2/database");
const { upsertInboundLead, eventFromBooking, convertConversationToLead } = require("./inbound-leads");

const RTDB_TRIGGER = { instance: "portfolio-2578e-default-rtdb", region: "us-central1" };

// Hire Me / contact messages no longer make leads automatically: admin converts
// them from the DM inbox (inquiryToLead below). Booked calls still do.
exports.leadFromBooking = onValueCreated(
  Object.assign({ ref: "/agencyBookings/{bookingId}" }, RTDB_TRIGGER),
  async (event) => {
    const db = admin.database();
    const ev = eventFromBooking(event.params.bookingId, event.data.val());
    if (!ev) return;
    try {
      const res = await upsertInboundLead(db, ev, Date.now());
      console.log("leadFromBooking", res);
    } catch (err) {
      console.error("leadFromBooking failed", err);
      throw err;
    }
  }
);

/* ── Admin push notifications (functions/admin-push.js) ──────────────────────
   Each trigger turns a new record into one short notification on every device
   Ruben turned on in admin. A push failure is logged and never retried, so it
   can't hold up or repeat the thing that caused it. */
const { onSchedule } = require("firebase-functions/v2/scheduler");
const { onDocumentCreated } = require("firebase-functions/v2/firestore");

async function pushToAdmin(notice, opts) {
  if (!notice) return;
  try {
    const res = await adminPush.sendAdminPush(admin.database(), admin.messaging(), notice, opts);
    console.log("admin push", notice.type, res);
  } catch (err) {
    console.error("admin push failed", notice.type, err && err.message);
  }
}

// Instant reply in the customer's chat after a contact / Hire Me form message.
// Texts: Admin → Messages → Replies (agencyInboxReplies/auto). Once per conversation
// per 12 h; the cooldown is claimed in a transaction so two triggers can't both send.
exports.autoReplyOnInquiry = onValueCreated(
  Object.assign({ ref: "/dm/threadMessages/{convId}/{msgId}" }, RTDB_TRIGGER),
  async (event) => {
    const msg = event.data.val();
    if (!inboxAutoReply.isInquiryMessage(msg)) return;
    const db = admin.database();
    const convId = event.params.convId;
    const [metaSnap, settingsSnap] = await Promise.all([
      db.ref("dm/meta/" + convId).once("value"),
      db.ref("agencyInboxReplies/auto").once("value"),
    ]);
    const plan = inboxAutoReply.autoReplyFor({
      msg, meta: metaSnap.val(), settings: settingsSnap.val(), now: Date.now(),
    });
    if (!plan) return;
    const claim = await db.ref("dm/meta/" + convId + "/autoReplyAt").transaction((cur) =>
      cur && Date.now() - Number(cur) < inboxAutoReply.COOLDOWN_MS ? undefined : Date.now()
    );
    if (!claim.committed) return;
    // The conversation could have been deleted between the read and the claim; the
    // claim would then have recreated meta/<id> with only autoReplyAt. Undo that.
    const stillThere = await db.ref("dm/meta/" + convId + "/customerEmail").once("value");
    if (!stillThere.exists()) {
      await db.ref("dm/meta/" + convId + "/autoReplyAt").remove();
      return;
    }
    const TS = admin.database.ServerValue.TIMESTAMP;
    await db.ref("dm/threadMessages/" + convId).push({
      senderRole: "admin",
      senderName: "CodeWithRuben",
      body: plan.body,
      createdAt: TS,
      readByAdmin: true,
      readByCustomer: false,
      type: "text",
      auto: true,
    });
    await db.ref("dm/meta/" + convId).update({
      unreadCustomer: admin.database.ServerValue.increment(1),
      updatedAt: TS,
    });
  }
);

exports.pushOnDmMessage = onValueCreated(
  Object.assign({ ref: "/dm/threadMessages/{convId}/{msgId}" }, RTDB_TRIGGER),
  async (event) => {
    const msg = event.data.val();
    if (!msg || msg.senderRole !== "customer") return;
    const meta = msg.senderName ? {} : (await admin.database().ref("dm/meta/" + event.params.convId).once("value")).val() || {};
    await pushToAdmin(adminPush.forDmMessage(event.params.convId, msg, meta, Date.now()));
  }
);

exports.pushOnInboundEmail = onValueCreated(
  Object.assign({ ref: "/agencyInboundEmails/{id}" }, RTDB_TRIGGER),
  (event) => pushToAdmin(adminPush.forInboundEmail(event.params.id, event.data.val()))
);

exports.pushOnOutboundEvent = onValueCreated(
  Object.assign({ ref: "/agencyOutboundEvents/{id}" }, RTDB_TRIGGER),
  (event) => pushToAdmin(adminPush.forOutboundEvent(event.data.val()))
);

exports.pushOnBooking = onValueCreated(
  Object.assign({ ref: "/agencyBookings/{bookingId}" }, RTDB_TRIGGER),
  (event) => pushToAdmin(adminPush.forBooking(event.params.bookingId, event.data.val()))
);

exports.pushOnReview = onDocumentCreated(
  { document: "testimonials/{id}", region: "us-central1" },
  (event) => pushToAdmin(adminPush.forReview(event.params.id, event.data && event.data.data()))
);

// Admin → Overview → Phone notifications → Send test. Ignores the switches.
exports.pushTest = onValueCreated(
  Object.assign({ ref: "/adminPushTest/{id}" }, RTDB_TRIGGER),
  async (event) => {
    await pushToAdmin(adminPush.testNotice(), { ignorePrefs: true });
    await event.data.ref.remove();
  }
);

exports.pushDailyDigest = onSchedule(
  { schedule: "0 8 * * *", timeZone: "America/Los_Angeles", region: "us-central1" },
  async () => {
    const db = admin.database();
    const [leads, costs] = await Promise.all([
      db.ref("pipelineLeads").once("value"),
      db.ref("agencyStudioCosts").once("value"),
    ]);
    const today = adminPush.pacificTodayKey(Date.now());
    await pushToAdmin(adminPush.dailyDigest({ leads: leads.val() || {}, studioCosts: costs.val() || {} }, today));
  }
);

/* ── Client portal + customer inbox (see the security notes (~/Dev/Apps/blueprints/portfolio-security.md, kept out of this public repo)) ───────────────────
   The browser never reads client records or other people's conversations
   directly; these endpoints check the portal token / scope the session. */
const portalApi = require("./portal-api");
const dmSession = require("./dm-session");

function clientIp(req) {
  return String(req.headers["x-forwarded-for"] || req.ip || "").split(",")[0].trim();
}

function jsonEndpoint(handler) {
  return async (req, res) => {
    if (req.method === "OPTIONS") { res.status(204).send(""); return; }
    if (req.method !== "POST") { res.status(405).json({ ok: false, error: "Method not allowed" }); return; }
    try {
      const out = await handler(req.body || {}, req);
      res.status(200).json(Object.assign({ ok: true }, out));
    } catch (err) {
      const status = err && err.status ? err.status : 500;
      if (status >= 500) console.error(err);
      res.status(status).json({ ok: false, error: status >= 500 ? "Something went wrong. Try again." : err.message });
    }
  };
}

const PUBLIC_JSON = { region: "us-central1", cors: true, invoker: "public", memory: "256MiB", timeoutSeconds: 30 };

// "My shows" helpers for portalApi. Geocoding: OpenStreetMap Nominatim with a
// generic client name; any failure just means no map pin. Flyers: Storage
// linktreeFlyers/<projectId>/, read through a download-token URL.
const portalShowDeps = {
  async geocode(address) {
    try {
      const url = "https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=us&q=" + encodeURIComponent(address);
      const res = await fetch(url, { headers: { "User-Agent": "CWR-linktree/1.0" }, signal: AbortSignal.timeout(4000) });
      if (!res.ok) return null;
      const hit = (await res.json())[0];
      return hit ? { lat: Number(hit.lat), lng: Number(hit.lon) } : null;
    } catch (err) {
      return null;
    }
  },
  async saveFlyer(projectId, showId, dataUrl) {
    const bucket = admin.storage().bucket();
    const path = "linktreeFlyers/" + projectId + "/" + showId + "-" + Date.now() + ".jpg";
    const token = require("crypto").randomUUID();
    const buf = Buffer.from(String(dataUrl).split(",")[1] || "", "base64");
    await bucket.file(path).save(buf, {
      contentType: "image/jpeg",
      metadata: { cacheControl: "public, max-age=31536000", metadata: { firebaseStorageDownloadTokens: token } },
    });
    return "https://firebasestorage.googleapis.com/v0/b/" + bucket.name + "/o/" + encodeURIComponent(path) + "?alt=media&token=" + token;
  },
};

exports.portalApi = onRequest(PUBLIC_JSON, jsonEndpoint((body) =>
  portalApi.handle(admin.database(), body, Date.now(), (ev) => pushToAdmin(adminPush.forPortal(ev)), portalShowDeps)));

// A prospect opened rubenjimenez.dev/preview/<slug>/ (functions/preview-opens.js):
// counts registered previews only, one admin push per visit.
const previewOpens = require("./preview-opens");
exports.previewOpen = onRequest(PUBLIC_JSON, jsonEndpoint((body) =>
  previewOpens.handle(admin.database(), body, Date.now(), (ev) => pushToAdmin(adminPush.forPreviewOpen(ev)))));

// A Link Tree page's upcoming/past shows (functions/linktree-shows.js). Private
// addresses only after their unlock time.
const linktreeShows = require("./linktree-shows");
exports.linktreeShows = onRequest(PUBLIC_JSON, jsonEndpoint((body) =>
  linktreeShows.handle(admin.database(), body, Date.now())));

exports.dmSession = onRequest(PUBLIC_JSON, jsonEndpoint((body, req) =>
  dmSession.handle({ db: admin.database(), auth: admin.auth() }, body, clientIp(req), Date.now())));

// Admin "Convert to lead" on a Hire Me / contact conversation in the DM inbox.
exports.inquiryToLead = onRequest(PUBLIC_JSON, jsonEndpoint(async (body, req) => {
  if (!(await verifyAdminBearer(req))) {
    const err = new Error("Admin sign-in required.");
    err.status = 401;
    throw err;
  }
  return convertConversationToLead(admin.database(), body.conversationId, Date.now());
}));

/* ---------------------------------------------------------------------------
   Template kit store (functions/kit-store.js): custom checkout on /kits/<kit>,
   Stripe as the processor, automatic GitHub invite after payment.
   Secrets: STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET, GITHUB_KIT_TOKEN.
   --------------------------------------------------------------------------- */
const Stripe = require("stripe");
const kitStore = require("./kit-store");
const stripeSecretKey = defineSecret("STRIPE_SECRET_KEY");
const stripeWebhookSecret = defineSecret("STRIPE_WEBHOOK_SECRET");
const githubKitToken = defineSecret("GITHUB_KIT_TOKEN");

exports.createKitCheckout = onRequest(
  Object.assign({}, PUBLIC_JSON, { secrets: [stripeSecretKey, githubKitToken] }),
  jsonEndpoint(async (body, req) => {
    // Test mode (sk_test_ key): only the signed-in admin can start a checkout. With the live
    // key the store is open to everyone (kits-gate.js hides the pages on the same rule).
    if (stripeSecretKey.value().startsWith("sk_test_") && !(await verifyAdminBearer(req))) {
      throw kitStore.httpError(403, "The store isn't open yet.");
    }
    return kitStore.createCheckout({
    stripe: new Stripe(stripeSecretKey.value()),
    fetch,
    githubToken: githubKitToken.value(),
    db: admin.database(),
    ip: clientIp(req),
    now: Date.now(),
  }, body);
  })
);

// Admin → Studio Costs → Kit sales: re-send a failed GitHub invite.
exports.retryKitInvite = onRequest(
  Object.assign({}, PUBLIC_JSON, { secrets: [githubKitToken, resendApiKey] }),
  jsonEndpoint(async (body, req) => {
    if (!(await verifyAdminBearer(req))) throw kitStore.httpError(401, "Admin sign-in required.");
    const resend = new Resend(resendApiKey.value());
    const from = resolveResendFrom(resendFrom.value());
    return kitStore.retryInvite({
      db: admin.database(),
      fetch,
      githubToken: githubKitToken.value(),
      now: Date.now(),
      sendEmail: async (m) => {
        const { error } = await resend.emails.send({ from, to: m.to, subject: m.subject, html: m.html, text: m.text, replyTo: RESEND_REPLY_TO });
        if (error) throw new Error(error.message || "resend error");
      },
    }, body.orderId);
  })
);

exports.stripeKitWebhook = onRequest(
  {
    region: "us-central1",
    invoker: "public",
    secrets: [stripeSecretKey, stripeWebhookSecret, githubKitToken, resendApiKey],
    memory: "256MiB",
    timeoutSeconds: 60,
  },
  async (req, res) => {
    if (req.method !== "POST") { res.status(405).send("Method not allowed"); return; }
    const stripe = new Stripe(stripeSecretKey.value());
    let event;
    try {
      event = stripe.webhooks.constructEvent(req.rawBody, req.get("stripe-signature"), stripeWebhookSecret.value());
    } catch (err) {
      console.warn("stripe webhook signature rejected", err && err.message);
      res.status(400).send("Bad signature");
      return;
    }
    try {
      const resend = new Resend(resendApiKey.value());
      const from = resolveResendFrom(resendFrom.value());
      const status = await kitStore.handleStripeEvent({
        db: admin.database(),
        fetch,
        githubToken: githubKitToken.value(),
        now: Date.now(),
        sendEmail: async (m) => {
          const { error } = await resend.emails.send({ from, to: m.to, subject: m.subject, html: m.html, text: m.text, replyTo: RESEND_REPLY_TO });
          if (error) throw new Error(error.message || "resend error");
        },
        notify: async (order) => {
          await pushToAdmin(kitStore.saleNotice(order));
          const to = notifyToEmail.value().trim();
          if (to) {
            await resend.emails.send({
              from,
              to,
              subject: (order.invited ? "Kit sold: " : "Kit sold, INVITE FAILED: ") + order.kitName + " · @" + order.github,
              text: "Order " + order.id + "\nBuyer: " + order.email + "\nGitHub: @" + order.github + "\nRepo: " + order.repo +
                (order.invited ? "\nInvite sent." : "\nAdd them by hand: https://github.com/" + order.repo + "/settings/access"),
            });
          }
        },
      }, event);
      console.log("stripe kit webhook", event.type, event.id, status);
      res.status(200).json({ received: true });
    } catch (err) {
      console.error("stripe kit webhook failed", event.type, event.id, err);
      res.status(500).send("Webhook handler failed");
    }
  }
);
