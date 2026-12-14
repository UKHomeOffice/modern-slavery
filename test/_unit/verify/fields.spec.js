'use strict';

const fields = require('../../../apps/verify/fields');
const format = require('hof/controller/formatting');

describe('verify email field', () => {
  it('normalises the email when form values are formatted', () => {
    const formatField = format(fields, ['trim', 'singlespaces', 'hyphens']);

    expect(formatField('user-email', '  Test@EXAMPLE.COM  ')).to.equal('test@example.com');
  });
});
