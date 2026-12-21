const mongoose = require("mongoose");

// Check that a value is a plain JSON object (not null, array, or primitive)
const isPlainObject = (value) => {
  return value !== null && typeof value === "object" && !Array.isArray(value);
};

// Check that a value is a non-empty string after trimming spaces
const isNonEmptyString = (value) => {
  return typeof value === "string" && value.trim().length > 0;
};

// Basic email format validation (e.g. name@domain.com)
const isValidEmail = (email) => {
  if (!isNonEmptyString(email)) {
    return false;
  }
  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailPattern.test(email.trim());
};

// Enforce a minimum password length of 6 characters
const isValidPassword = (password) => {
  return typeof password === "string" && password.trim().length >= 6;
};

// Validate optional phone number (empty string allowed, otherwise 7-20 phone chars)
const isValidPhone = (phone) => {
  if (typeof phone !== "string") {
    return false;
  }
  const trimmed = phone.trim();
  if (trimmed === "") {
    return true;
  }
  const phonePattern = /^[0-9+\-\s()]{7,20}$/;
  return phonePattern.test(trimmed);
};

// Validate academic year (must be an integer from 1 to 4)
const isValidYear = (year) => {
  if (year === "" || year === null || year === undefined || typeof year === "boolean") {
    return false;
  }
  const parsed = Number(year);
  return Number.isInteger(parsed) && parsed >= 1 && parsed <= 4;
};

// Validate a 24-character hex MongoDB ObjectId strictly
const isValidObjectId = (id) => {
  if (typeof id !== "string" && !(id instanceof mongoose.Types.ObjectId)) {
    return false;
  }
  const idString = String(id);
  return (
    /^[0-9a-fA-F]{24}$/.test(idString) && mongoose.Types.ObjectId.isValid(idString)
  );
};

// Escape special regex characters so department search input cannot break regex matching
const escapeRegex = (value) => {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
};

// Copy only allowed keys that exist on the source object
const pickAllowedFields = (source, allowedFields) => {
  const result = {};
  for (const field of allowedFields) {
    if (source[field] !== undefined) {
      result[field] = source[field];
    }
  }
  return result;
};

module.exports = {
  isPlainObject,
  isNonEmptyString,
  isValidEmail,
  isValidPassword,
  isValidPhone,
  isValidYear,
  isValidObjectId,
  escapeRegex,
  pickAllowedFields,
};
