const { encodeEmail, normaliseEmail } = require('../../../lib/utilities');

describe('utilities ', () => {
  describe('normaliseEmail', () => {
    it('trims and lowercases an email address', () => {
      expect(normaliseEmail('  Anju.Rajan@EXAMPLE.COM  ')).to.equal('anju.rajan@example.com');
    });

    it('returns an empty string for missing or non-string inputs', () => {
      [undefined, null, '', 42, {}].forEach(value => {
        expect(normaliseEmail(value)).to.equal('');
      });
    });
  });

  describe('encodeEmail', () => {
    it('should return encoded email', () => {
      expect(encodeEmail('test@test.com')).to.equal(
        '7465737440746573742e636f6d'
      );
    });

    it('encodes mixed-case and whitespace-padded emails consistently', () => {
      expect(encodeEmail('  TEST@Test.COM  ')).to.equal(encodeEmail('test@test.com'));
    });
  });
});
