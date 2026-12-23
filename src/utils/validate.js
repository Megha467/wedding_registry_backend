const HttpError = require("./httpError");

const isEmpty = (value) => value === undefined || value === null || value === "";

// Trimmed string, or undefined when the field is empty and optional.
exports.text = (value, field, { required = false, max = 200 } = {}) => {
  if (isEmpty(value)) {
    if (required) throw new HttpError(400, `${field} is required`);
    return undefined;
  }
  if (typeof value !== "string") {
    throw new HttpError(400, `${field} must be text`);
  }

  const trimmed = value.trim();
  if (required && !trimmed) {
    throw new HttpError(400, `${field} is required`);
  }
  if (trimmed.length > max) {
    throw new HttpError(400, `${field} must be at most ${max} characters`);
  }
  return trimmed;
};

// Lowercased, so "Megha@x.com" and "megha@x.com" are the same account.
exports.email = (value, field = "email", { required = true } = {}) => {
  const email = exports.text(value, field, { required, max: 254 })?.toLowerCase();
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new HttpError(400, `${field} is not a valid email`);
  }
  return email;
};

exports.password = (value, field = "password") => {
  if (typeof value !== "string" || value.length < 6) {
    throw new HttpError(400, `${field} must be at least 6 characters`);
  }
  if (value.length > 100) {
    throw new HttpError(400, `${field} must be at most 100 characters`);
  }
  return value;
};

// Date, or null when empty (so an update can clear it).
exports.date = (value, field) => {
  if (isEmpty(value)) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    throw new HttpError(400, `${field} is not a valid date`);
  }
  return date;
};

// "HH:mm" (24-hour), or undefined when empty.
exports.time = (value, field) => {
  const time = exports.text(value, field, { max: 5 });
  if (time && !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) {
    throw new HttpError(400, `${field} must be a time like 18:30`);
  }
  return time;
};

// IANA time zone such as "Asia/Kolkata", or undefined when empty.
exports.timeZone = (value, field) => {
  const zone = exports.text(value, field, { max: 64 });
  if (zone) {
    try {
      new Intl.DateTimeFormat("en", { timeZone: zone });
    } catch {
      throw new HttpError(400, `${field} is not a valid time zone`);
    }
  }
  return zone;
};

// Number within [min, max], or null when empty.
exports.number = (value, field, { min = 0, max = Infinity, integer = false } = {}) => {
  if (isEmpty(value)) return null;
  const number = Number(value);
  if (!Number.isFinite(number) || number < min || number > max || (integer && !Number.isInteger(number))) {
    throw new HttpError(400, `${field} must be ${integer ? "a whole number" : "a number"} between ${min} and ${max}`);
  }
  return number;
};

exports.url = (value, field) => {
  const url = exports.text(value, field, { max: 500 });
  if (url && !/^https?:\/\/\S+$/i.test(url)) {
    throw new HttpError(400, `${field} must start with http:// or https://`);
  }
  return url;
};

// Builds a partial update from the fields present in body.
// parsers maps field name -> function(value) returning the parsed value.
// Optional text fields that come back undefined are cleared to "".
exports.pickUpdates = (body, parsers) => {
  const updates = {};
  for (const [field, parse] of Object.entries(parsers)) {
    if (body && Object.prototype.hasOwnProperty.call(body, field)) {
      const value = parse(body[field]);
      updates[field] = value === undefined ? "" : value;
    }
  }
  if (Object.keys(updates).length === 0) {
    throw new HttpError(400, "Nothing to update");
  }
  return updates;
};
