const { expect } = require('chai');
const createMockServer = require('@app-core/mock-server');
const { MockModelStubs } = require('@app/mock-models');
const { hash } = require('@app-core/security');

const server = createMockServer(['endpoints/creator-cards']);

const post = (body) => server.post('/creator-cards', { body });
const get = (slug, query) => server.get(`/creator-cards/${slug}`, { query });
const del = (slug, body) => server.delete(`/creator-cards/${slug}`, { body });

let hashedA1B2C3;

before(async () => {
  hashedA1B2C3 = await hash.createBHash('A1B2C3');
});

describe('Creator Cards API', () => {
  describe('POST /creator-cards', () => {
    describe('valid creation', () => {
      let findOneStub;

      beforeEach(() => {
        findOneStub = MockModelStubs.CreatorCard.configureStubs({
          method: 'findOne',
          mockNull: true,
        });
      });

      afterEach(() => findOneStub.revert());

      it('TC-01: should create a card and default access_type to public when not provided', async () => {
        const res = await post({
          title: 'George Cooks',
          description: 'Weekly cooking podcast',
          slug: 'george-cooks',
          creator_reference: 'crt_8f2k1m9x4p7w3q5z',
          links: [{ title: 'YouTube', url: 'https://youtube.com/@georgecooks' }],
          service_rates: {
            currency: 'NGN',
            rates: [{ name: 'IG Story Post', description: 'One story mention', amount: 5000000 }],
          },
          status: 'published',
        });

        expect(res.statusCode).to.equal(200);
        expect(res.data.data.access_type).to.equal('public');
        expect(res.data.data.id).to.be.a('string');
        expect(res.data.data).to.not.have.property('_id');
        expect(res.data.data.deleted).to.equal(null);
        expect(res.data.data.access_code).to.equal(null);
      });

      it('TC-02: should auto-generate slug from title when slug is omitted', async () => {
        const res = await post({
          title: 'Ada Designs Things',
          creator_reference: 'crt_a1b2c3d4e5f6g7h8',
          status: 'published',
        });

        expect(res.statusCode).to.equal(200);
        expect(res.data.data.slug).to.match(/^ada-designs-things/);
        expect(res.data.data.id).to.be.a('string');
      });

      it('TC-03: should return access_code in creation response for private cards', async () => {
        const res = await post({
          title: 'VIP Rate Card',
          creator_reference: 'crt_x9y8z7w6v5u4t3s2',
          status: 'published',
          access_type: 'private',
          access_code: 'A1B2C3',
        });

        expect(res.statusCode).to.equal(200);
        expect(res.data.data.access_code).to.equal('A1B2C3');
        expect(res.data.data.access_type).to.equal('private');
      });
    });

    describe('validation failures', () => {
      it('TC-07: should return SL02 when client-provided slug is already taken', async () => {
        const res = await post({
          title: 'Another George',
          slug: 'george-cooks',
          creator_reference: 'crt_m1n2b3v4c5x6z7l8',
          status: 'published',
        });

        expect(res.statusCode).to.equal(400);
        expect(res.data.code).to.equal('SL02');
      });

      it('TC-08: should return AC01 when access_type is private but access_code is absent', async () => {
        const res = await post({
          title: 'Secret Card',
          creator_reference: 'crt_q1w2e3r4t5y6u7i8',
          status: 'published',
          access_type: 'private',
        });

        expect(res.statusCode).to.equal(400);
        expect(res.data.code).to.equal('AC01');
      });

      it('TC-09: should return AC05 when access_code is provided for a public card', async () => {
        const res = await post({
          title: 'Public Card',
          creator_reference: 'crt_q1w2e3r4t5y6u7i8',
          status: 'published',
          access_type: 'public',
          access_code: 'A1B2C3',
        });

        expect(res.statusCode).to.equal(400);
        expect(res.data.code).to.equal('AC05');
      });

      it('TC-10: should return HTTP 400 when status is not draft or published', async () => {
        const res = await post({
          title: 'Bad Status Card',
          creator_reference: 'crt_q1w2e3r4t5y6u7i8',
          status: 'archived',
        });

        expect(res.statusCode).to.equal(400);
      });

      it('should return AC05 when access_code is provided but access_type is omitted', async () => {
        const res = await post({
          title: 'Implicit Public Card',
          creator_reference: 'crt_q1w2e3r4t5y6u7i8',
          status: 'published',
          access_code: 'A1B2C3',
        });

        expect(res.statusCode).to.equal(400);
        expect(res.data.code).to.equal('AC05');
      });

      it('should return HTTP 400 when creator_reference is missing', async () => {
        const res = await post({ title: 'No Reference', status: 'published' });
        expect(res.statusCode).to.equal(400);
      });

      it('should return HTTP 400 when creator_reference is not 20 chars', async () => {
        const res = await post({
          title: 'Short Reference',
          creator_reference: 'short',
          status: 'published',
        });
        expect(res.statusCode).to.equal(400);
      });

      it('should return HTTP 400 when service_rates.rates[].amount is a decimal', async () => {
        const res = await post({
          title: 'Decimal Amount Card',
          creator_reference: 'crt_q1w2e3r4t5y6u7i8',
          status: 'published',
          service_rates: {
            currency: 'NGN',
            rates: [{ name: 'IG Story', description: 'One mention', amount: 500.5 }],
          },
        });

        expect(res.statusCode).to.equal(400);
      });

      it('should return HTTP 400 when links[].url does not start with http', async () => {
        const stub = MockModelStubs.CreatorCard.configureStubs({
          method: 'findOne',
          mockNull: true,
        });
        const res = await post({
          title: 'Bad URL Card',
          creator_reference: 'crt_q1w2e3r4t5y6u7i8',
          status: 'published',
          links: [{ title: 'Bad', url: 'ftp://not-http.com' }],
        });
        stub.revert();

        expect(res.statusCode).to.equal(400);
      });
    });
  });

  describe('GET /creator-cards/:slug', () => {
    describe('successful retrieval', () => {
      it('TC-04: should return card data without access_code when retrieving a public card', async () => {
        const res = await get('george-cooks');

        expect(res.statusCode).to.equal(200);
        expect(res.data.data.id).to.be.a('string');
        expect(res.data.data).to.not.have.property('_id');
        expect(res.data.data).to.not.have.property('access_code');
      });

      it('TC-05: should return card without access_code when correct pin is supplied', async () => {
        const stub = MockModelStubs.CreatorCard.configureStubs({
          method: 'findOne',
          docConfig: { status: 'published', access_type: 'private', access_code: hashedA1B2C3 },
        });

        const res = await get('vip-rate-card', { access_code: 'A1B2C3' });
        stub.revert();

        expect(res.statusCode).to.equal(200);
        expect(res.data.data).to.not.have.property('access_code');
        expect(res.data.data.id).to.be.a('string');
      });
    });

    describe('access control failures', () => {
      it('TC-11: should return NF01 when slug does not exist', async () => {
        const stub = MockModelStubs.CreatorCard.configureStubs({
          method: 'findOne',
          mockNull: true,
        });
        const res = await get('does-not-exist-123');
        stub.revert();

        expect(res.statusCode).to.equal(404);
        expect(res.data.code).to.equal('NF01');
      });

      it('TC-12: should return NF02 when card exists but is in draft status', async () => {
        const stub = MockModelStubs.CreatorCard.configureStubs({
          method: 'findOne',
          docConfig: { status: 'draft' },
        });
        const res = await get('my-draft-card');
        stub.revert();

        expect(res.statusCode).to.equal(404);
        expect(res.data.code).to.equal('NF02');
      });

      describe('private card access', () => {
        let findOneStub;

        beforeEach(() => {
          findOneStub = MockModelStubs.CreatorCard.configureStubs({
            method: 'findOne',
            docConfig: { status: 'published', access_type: 'private', access_code: hashedA1B2C3 },
          });
        });

        afterEach(() => findOneStub.revert());

        it('TC-13: should return AC03 when no access_code is supplied for a private card', async () => {
          const res = await get('vip-rate-card');

          expect(res.statusCode).to.equal(403);
          expect(res.data.code).to.equal('AC03');
        });

        it('TC-14: should return AC04 when access_code does not match', async () => {
          const res = await get('vip-rate-card', { access_code: 'WRONG1' });

          expect(res.statusCode).to.equal(403);
          expect(res.data.code).to.equal('AC04');
        });
      });

      it('TC-16: should return NF01 when card has been deleted', async () => {
        const stub = MockModelStubs.CreatorCard.configureStubs({
          method: 'findOne',
          mockNull: true,
        });
        const res = await get('ada-designs-things');
        stub.revert();

        expect(res.statusCode).to.equal(404);
        expect(res.data.code).to.equal('NF01');
      });
    });
  });

  describe('DELETE /creator-cards/:slug', () => {
    describe('successful deletion', () => {
      it('TC-06: should return the deleted card in creation format with deleted set', async () => {
        const res = await del('ada-designs-things', { creator_reference: 'crt_a1b2c3d4e5f6g7h8' });

        expect(res.statusCode).to.equal(200);
        expect(res.data.data.deleted).to.be.a('number');
        expect(res.data.data.slug).to.equal('ada-designs-things');
        expect(res.data.data).to.not.have.property('_id');
        expect(res.data.data.updated).to.equal(res.data.data.deleted);
        expect(res.data.data.access_code).to.equal(null);
      });
    });

    describe('failures', () => {
      it('TC-15: should return NF01 when deleting a card that does not exist', async () => {
        const stub = MockModelStubs.CreatorCard.configureStubs({
          method: 'findOne',
          mockNull: true,
        });
        const res = await del('does-not-exist-123', { creator_reference: 'crt_q1w2e3r4t5y6u7i8' });
        stub.revert();

        expect(res.statusCode).to.equal(404);
        expect(res.data.code).to.equal('NF01');
      });

      it('should return HTTP 400 when creator_reference is missing on delete', async () => {
        const res = await del('some-card', {});
        expect(res.statusCode).to.equal(400);
      });

      it('should return HTTP 400 when creator_reference is not 20 chars on delete', async () => {
        const res = await del('some-card', { creator_reference: 'tooshort' });
        expect(res.statusCode).to.equal(400);
      });
    });
  });
});
