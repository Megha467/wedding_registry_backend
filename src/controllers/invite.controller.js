const User = require("../models/user.model");
const Wedding = require("../models/wedding.model");
const Invite = require("../models/invite.model");
const HttpError = require("../utils/httpError");
const ownWedding = require("../utils/ownWedding");
const validate = require("../utils/validate");
const mailer = require("../utils/mailer");
const { buildInviteEmail, formatDate } = require("../utils/inviteEmail");

const MAX_GUESTS_PER_INVITE = 20;

const inviteParsers = {
  name: (v) => validate.text(v, "name", { required: true, max: 100 }),
  email: (v) => validate.email(v, "email", { required: false }),
  phone: (v) => validate.text(v, "phone", { max: 30 }),
  relation: (v) => validate.text(v, "relation", { max: 50 }),
  note: (v) => validate.text(v, "note", { max: 500 }),
  guestMessage: (v) => validate.text(v, "guestMessage", { max: 500 }),
  guestsCount: (v) =>
    validate.number(v, "guestsCount", { min: 1, max: MAX_GUESTS_PER_INVITE, integer: true }) ?? 1,
};

const MAX_EMAILS_PER_BATCH = 200;
const DAY_MS = 24 * 60 * 60 * 1000;

// Guests can RSVP (or change their answer) until the end of the deadline day.
const rsvpOpen = (wedding) =>
  !wedding.rsvpDeadline || Date.now() < new Date(wedding.rsvpDeadline).getTime() + DAY_MS;

// Applies an RSVP to the invite, keeping attendingCount consistent with the status.
const applyRsvp = (invite, status, attendingCount) => {
  if (!["pending", "attending", "declined"].includes(status)) {
    throw new HttpError(400, "rsvpStatus must be pending, attending or declined");
  }

  invite.rsvpStatus = status;
  if (status === "attending") {
    const count = validate.number(attendingCount, "attendingCount", { min: 1, max: invite.guestsCount, integer: true });
    invite.attendingCount = count ?? invite.guestsCount;
  } else {
    invite.attendingCount = 0;
  }
  invite.respondedAt = status === "pending" ? undefined : new Date();
};

// ---- Couple dashboard ----

const findOwnInvite = async (req) => {
  const wedding = await ownWedding(req);
  const invite = await Invite.findOne({ _id: req.params.inviteId, weddingId: wedding._id });
  if (!invite) throw new HttpError(404, "Invite not found");
  return invite;
};

exports.listInvites = async (req, res) => {
  const wedding = await ownWedding(req);
  const invites = await Invite.find({ weddingId: wedding._id }).sort({ createdAt: -1 });
  res.json(invites);
};

exports.createInvite = async (req, res) => {
  const wedding = await ownWedding(req);
  const body = req.body || {};

  const invite = await Invite.create({
    weddingId: wedding._id,
    ...Object.fromEntries(
      Object.entries(inviteParsers).map(([field, parse]) => [field, parse(body[field])])
    ),
  });

  res.status(201).json(invite);
};

exports.updateInvite = async (req, res) => {
  const invite = await findOwnInvite(req);

  // The couple can also record an RSVP they received by phone etc.
  const { rsvpStatus, attendingCount, ...details } = req.body || {};
  const hasDetails = Object.keys(details).length > 0;
  if (!hasDetails && rsvpStatus === undefined) {
    throw new HttpError(400, "Nothing to update");
  }

  if (hasDetails) {
    invite.set(validate.pickUpdates(details, inviteParsers));
  }
  if (rsvpStatus !== undefined) {
    applyRsvp(invite, rsvpStatus, attendingCount);
  } else {
    invite.attendingCount = Math.min(invite.attendingCount, invite.guestsCount);
  }

  await invite.save();
  res.json(invite);
};

// Base address of the site guests open, e.g. https://our-wedding.com.
// FRONTEND_URL in .env wins; otherwise the dashboard's own address is used.
const siteUrl = (req) => {
  const url = (process.env.FRONTEND_URL || req.get("origin") || "").replace(/\/+$/, "");
  if (!/^https?:\/\//i.test(url)) {
    throw new HttpError(400, "Set FRONTEND_URL in the backend .env so invite emails can link to your site");
  }
  return url;
};

const emailInvite = async ({ invite, wedding, coupleName, couple, baseUrl }) => {
  const mail = buildInviteEmail({
    invite,
    wedding,
    coupleName,
    link: `${baseUrl}/invite/${invite.inviteCode}`,
  });
  await mailer.sendMail({ to: invite.email, replyTo: couple?.email, ...mail });
  invite.emailSentAt = new Date();
  invite.emailSentCount = (invite.emailSentCount || 0) + 1;
  await invite.save();
};

const mailContext = async (req) => {
  const wedding = await ownWedding(req);
  const couple = await User.findById(req.user.id).select("coupleName email");
  return { wedding, couple, coupleName: couple?.coupleName ?? "", baseUrl: siteUrl(req) };
};

// Sends (or re-sends) one guest's invite email.
exports.sendInvite = async (req, res) => {
  const context = await mailContext(req);
  const invite = await Invite.findOne({ _id: req.params.inviteId, weddingId: context.wedding._id });
  if (!invite) throw new HttpError(404, "Invite not found");
  if (!invite.email) throw new HttpError(400, `${invite.name} has no email address`);

  try {
    await emailInvite({ invite, ...context });
  } catch (err) {
    if (err instanceof HttpError) throw err;
    console.error("Invite email failed:", err.message);
    throw new HttpError(502, `Could not send the email to ${invite.email}: ${err.message}`);
  }
  res.json(invite);
};

// Emails every guest who has an email address but hasn't been emailed yet.
exports.sendUnsentInvites = async (req, res) => {
  const context = await mailContext(req);
  mailer.assertConfigured();

  const invites = await Invite.find({
    weddingId: context.wedding._id,
    email: { $exists: true, $ne: "" },
    emailSentAt: { $exists: false },
  })
    .sort({ createdAt: 1 })
    .limit(MAX_EMAILS_PER_BATCH);

  const sent = [];
  const failed = [];
  for (const invite of invites) {
    try {
      await emailInvite({ invite, ...context });
      sent.push(invite);
    } catch (err) {
      console.error(`Invite email to ${invite.email} failed:`, err.message);
      failed.push({ _id: invite._id, name: invite.name, email: invite.email, error: err.message });
    }
  }

  res.json({ sent, failed });
};

exports.deleteInvite = async (req, res) => {
  const invite = await findOwnInvite(req);
  await invite.deleteOne();
  res.json({ message: "Invite deleted", inviteId: invite._id });
};

// ---- Public (the invited guest, via their code) ----

const findByCode = async (code) => {
  const invite = typeof code === "string" && await Invite.findOne({ inviteCode: code });
  if (!invite) throw new HttpError(404, "Invite not found");
  return invite;
};

// Only what the guest needs: no contact details or the couple's private note.
// relation is sent so the wedding page can pre-fill the guest's wish form.
const publicInvite = (invite) => ({
  name: invite.name,
  relation: invite.relation,
  guestMessage: invite.guestMessage,
  songRequest: invite.songRequest,
  guestsCount: invite.guestsCount,
  rsvpStatus: invite.rsvpStatus,
  attendingCount: invite.attendingCount,
  respondedAt: invite.respondedAt,
});

exports.getInviteByCode = async (req, res) => {
  const invite = await findByCode(req.params.inviteCode);
  const wedding = await Wedding.findById(invite.weddingId).select(
    "title date time timeZone venue description coupleId cardTemplate rsvpDeadline"
  );
  if (!wedding) throw new HttpError(404, "Invite not found");
  const couple = await User.findById(wedding.coupleId).select("coupleName");

  res.json({
    invite: publicInvite(invite),
    wedding: {
      _id: wedding._id,
      title: wedding.title,
      date: wedding.date,
      time: wedding.time,
      timeZone: wedding.timeZone,
      venue: wedding.venue,
      description: wedding.description,
      coupleName: couple?.coupleName ?? "",
      cardTemplate: wedding.cardTemplate,
      rsvpDeadline: wedding.rsvpDeadline,
      rsvpOpen: rsvpOpen(wedding),
    },
  });
};

exports.respondToInvite = async (req, res) => {
  const invite = await findByCode(req.params.inviteCode);
  const { status, attendingCount, songRequest } = req.body || {};

  if (!["attending", "declined"].includes(status)) {
    throw new HttpError(400, "status must be attending or declined");
  }

  const wedding = await Wedding.findById(invite.weddingId).select("rsvpDeadline");
  if (wedding && !rsvpOpen(wedding)) {
    throw new HttpError(
      403,
      `RSVPs closed on ${formatDate(wedding.rsvpDeadline)}. Please contact the couple directly.`
    );
  }

  applyRsvp(invite, status, attendingCount);
  // Optional; only asked of guests who are coming. Sending "" clears it.
  if (songRequest !== undefined) {
    invite.songRequest = validate.text(songRequest, "songRequest", { max: 200 }) ?? "";
  }
  await invite.save();

  res.json({ message: "RSVP saved", invite: publicInvite(invite) });
};
