'use strict';

const { isValidEmail } = require('../../common/validators.js');
const { normaliseEmail } = require('../../../lib/utilities');

module.exports = {
  'user-email': {
    mixin: 'input-text',
    formatter: normaliseEmail,
    validate: ['required', isValidEmail, { type: 'maxlength', arguments: [15000] }],
    type: 'email'
  }
};
