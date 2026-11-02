const Couple = require("../models/couple.model");
const Wedding = require("../models/wedding.model");
const Invite = require("../models/invite.model");
const HttpError = require("../utils/httpError");
const ownWedding = require("../utils/ownWedding");
const validate = require("../utils/validate");

const MAX_GUESTS_PER_INVITE = 20;

const inviteParsers = {
  name: (v) => validate.text(v, "name", { required: true, max: 100 }),
  email: (v) => validate.email(v, "email", { required: false }),
  phone: (v) => validate.text(v, "phone", { max: 30 }),
  relation: (v) => validate.text(v, "relation", { max: 50 }),
  note: (v) => validate.text(v, "note", { max: 500 }),
  guestsCount: (v) =>
    validate.number(v, "guestsCount", { min: 1, max: MAX_GUESTS_PER_INVITE, integer: true }) ?? 1,
};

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
const publicInvite = (invite) => ({
  name: invite.name,
  guestsCount: invite.guestsCount,
  rsvpStatus: invite.rsvpStatus,
  attendingCount: invite.attendingCount,
  respondedAt: invite.respondedAt,
});

exports.getInviteByCode = async (req, res) => {
  const invite = await findByCode(req.params.inviteCode);
  const wedding = await Wedding.findById(invite.weddingId).select("title date venue description coupleId");
  if (!wedding) throw new HttpError(404, "Invite not found");
  const couple = await Couple.findById(wedding.coupleId).select("coupleName");

  res.json({
    invite: publicInvite(invite),
    wedding: {
      _id: wedding._id,
      title: wedding.title,
      date: wedding.date,
      venue: wedding.venue,
      description: wedding.description,
      coupleName: couple?.coupleName ?? "",
    },
  });
};

exports.respondToInvite = async (req, res) => {
  const invite = await findByCode(req.params.inviteCode);
  const { status, attendingCount } = req.body || {};

  if (!["attending", "declined"].includes(status)) {
    throw new HttpError(400, "status must be attending or declined");
  }
  applyRsvp(invite, status, attendingCount);
  await invite.save();

  res.json({ message: "RSVP saved", invite: publicInvite(invite) });
};
