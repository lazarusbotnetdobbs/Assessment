const { randomBytes } = require('@app-core/randomness');

function generateSlugCandidate(title) {
  return title
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9_-]/g, '');
}

function generateSuffix() {
  return randomBytes(6);
}

module.exports = { generateSlugCandidate, generateSuffix };
