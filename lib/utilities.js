/**
 * Trims and lower-cases an email address so it can be compared and stored consistently.
 *
 * @param {*} email - The email address to normalise.
 * @returns {string} The normalised email, or an empty string if it is missing or not a string.
 */
const normaliseEmail = email => {
  if (!email || typeof email !== 'string') {
    return '';
  }
  return email.trim().toLowerCase();
};

const encodeEmail = email => {
  const normalisedEmail = normaliseEmail(email);
  return Buffer.from(normalisedEmail).toString('hex');
};

module.exports = {
  encodeEmail,
  normaliseEmail
};
