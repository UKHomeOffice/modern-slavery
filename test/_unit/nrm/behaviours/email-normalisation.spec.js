'use strict';

const proxyquire = require('proxyquire').noCallThru();

describe('report email normalisation', () => {
  let request;
  let req;
  let values;
  let saveBehaviour;
  let resumeBehaviour;
  let continueBehaviour;
  let deleteBehaviour;
  let confirmDeleteBehaviour;

  class Base {
    saveValues(formRequest, res, next) {
      return next();
    }

    getValues(formRequest, res, next) {
      return next();
    }
  }

  beforeEach(() => {
    request = sinon.stub().resolves({ data: [] });
    const dependencies = {
      hof: { model: function () { this._request = request; } },
      '../../../config': {
        env: 'development',
        saveService: { host: 'http://localhost', port: 3000 }
      }
    };
    saveBehaviour = proxyquire('../../../../apps/nrm/behaviours/save-form-session', dependencies);
    resumeBehaviour = proxyquire('../../../../apps/nrm/behaviours/resume-form-session', dependencies);
    continueBehaviour = proxyquire('../../../../apps/nrm/behaviours/continue-report', dependencies);
    deleteBehaviour = proxyquire('../../../../apps/nrm/behaviours/delete-form-session', dependencies);
    confirmDeleteBehaviour = proxyquire('../../../../apps/nrm/behaviours/are-you-sure', dependencies);
    values = { 'user-email': '  Test@EXAMPLE.COM  ', steps: ['/reference'] };
    req = {
      sessionModel: {
        attributes: values,
        get: key => values[key],
        set: (key, value) => {
          if (typeof key === 'object') {
            Object.assign(values, key);
          } else {
            values[key] = value;
          }
        },
        unset: sinon.stub(),
        toJSON: () => Object.assign({}, values)
      },
      path: '/reference',
      body: {},
      query: {},
      form: { options: {} },
      log: sinon.stub()
    };
  });

  it('saves the normalised email in the report and session', async () => {
    await new Promise((resolve, reject) => {
      new (saveBehaviour(Base))().saveValues(req, {}, err => err ? reject(err) : resolve());
    });

    const { data } = request.firstCall.args[0];
    expect(data.email).to.equal('test@example.com');
    expect(data.session['user-email']).to.equal('test@example.com');
    expect(values['user-email']).to.equal('test@example.com');
  });

  it('reports an error instead of saving when the email is missing', async () => {
    values['user-email'] = '   ';
    const error = await new Promise(resolve => {
      new (saveBehaviour(Base))().saveValues(req, {}, resolve);
    });

    expect(error).to.be.instanceOf(Error);
    expect(error.message).to.equal('Email is required to save a report');
    expect(request).not.to.have.been.called;
  });

  it('uses the normalised email for report lookup', async () => {
    await new (resumeBehaviour(Base))().getValues(req, {}, err => {
      if (err) {
        throw err;
      }
    });

    const params = request.firstCall.args[0];
    expect(params.method).to.equal('GET');
    expect(params.url).to.equal('http://localhost:3000/reports/74657374406578616d706c652e636f6d');
  });

  it('uses the normalised email to continue a report', async () => {
    req.query.id = '123';
    request.resolves({ data: [{ session: { steps: ['/reference'], reference: 'saved reference' } }] });

    await new (continueBehaviour(Base))().getValues(req, {}, err => {
      if (err) {
        throw err;
      }
    });

    expect(request.firstCall.args[0]).to.include({
      method: 'GET',
      url: 'http://localhost:3000/reports/74657374406578616d706c652e636f6d/123'
    });
    expect(values.reference).to.equal('saved reference');
    expect(values.id).to.equal('123');
    expect(values['redirect-to-reports']).to.equal(true);
  });

  it('uses the normalised email when deleting a report session', async () => {
    values.id = '123';
    await new Promise((resolve, reject) => {
      new (deleteBehaviour(Base))().saveValues(req, {}, err => err ? reject(err) : resolve());
    });

    expect(request.firstCall.args[0]).to.include({
      method: 'DELETE',
      url: 'http://localhost:3000/reports/74657374406578616d706c652e636f6d/123'
    });
  });

  it('uses the normalised email when confirming report deletion', async () => {
    req.body.confirm = '123';
    await new (confirmDeleteBehaviour(Base))().saveValues(req, {}, err => {
      if (err) {
        throw err;
      }
    });

    expect(request.firstCall.args[0]).to.include({
      method: 'DELETE',
      url: 'http://localhost:3000/reports/74657374406578616d706c652e636f6d/123'
    });
  });
});
