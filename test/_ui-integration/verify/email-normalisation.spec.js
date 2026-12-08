'use strict';

const supertestSession = require('supertest-session');
const axios = require('axios').default;
const { NotifyClient } = require('notifications-node-client');
const config = require('../../../config');
const tokenGenerator = require('../../../apps/verify/models/save-token');
const checkToken = require('../../../apps/nrm/models/check-token');
const { initSession, passStep } = require('../../helpers/supertest_session/supertest-utilities');

describe('email normalisation from verification to report save', () => {
  it('saves a report under the normalised verified email', async () => {
    const settings = require('../../../hof.settings');
    const originalPort = settings.port;
    settings.port = 0;
    let server;
    try {
      server = require('../../../server').server;
    } finally {
      settings.port = originalPort;
    }
    const app = supertestSession(server);
    const sandbox = sinon.createSandbox();
    const originalEnv = config.env;
    const originalAdapter = axios.defaults.adapter;
    const requests = [];
    let verifiedEmail;

    try {
      sandbox.stub(tokenGenerator, 'save').callsFake(email => {
        verifiedEmail = email;
        return 'test-token';
      });
      sandbox.stub(checkToken, 'read').callsFake(async token => ({
        valid: token === 'test-token',
        email: verifiedEmail
      }));
      sandbox.stub(checkToken, 'delete').resolves();
      const sendEmail = sandbox.stub(NotifyClient.prototype, 'sendEmail').resolves();
      axios.defaults.adapter = async options => {
        requests.push(options);
        return {
          data: options.method === 'post' ? [{ id: 'report-id' }] : [],
          status: 200,
          statusText: 'OK',
          headers: {},
          config: options
        };
      };
      config.env = 'development';

      await initSession(app, 'verify', '/who-do-you-work-for', undefined, '/verify');
      await passStep(app, '/verify/who-do-you-work-for', { 'user-email': '  Anju@HOMEoffice.gov.uk  ' });
      expect(verifiedEmail).to.equal('anju@homeoffice.gov.uk');
      expect(sendEmail.firstCall.args[1]).to.equal('anju@homeoffice.gov.uk');

      await passStep(app, '/nrm/start?token=test-token', {});
      await passStep(app, '/nrm/reports', {});
      await passStep(app, '/nrm/reference', { reference: 'test reference' });

      const save = requests.find(options => options.method === 'post' && options.url.endsWith('/reports'));
      expect(save).to.exist;
      const savedReport = JSON.parse(save.data);
      expect(savedReport.email).to.equal('anju@homeoffice.gov.uk');
      expect(savedReport.session['user-email']).to.equal('anju@homeoffice.gov.uk');
    } finally {
      config.env = originalEnv;
      axios.defaults.adapter = originalAdapter;
      sandbox.restore();
    }
  });
});
