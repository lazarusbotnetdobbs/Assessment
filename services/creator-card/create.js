const validator = require('@app-core/validator');
const { throwAppError } = require('@app-core/errors');
const { appLogger } = require('@app-core/logger');
const { hash } = require('@app-core/security');
const { CreatorCardMessages, CreatorCardStatusCode } = require('@app/messages/creator-card');
const CreatorCardRepository = require('@app/repository/creator-card');
const { generateSlugCandidate, generateSuffix } = require('./helpers/generate-slug');
const serializeCard = require('./helpers/serialize-card');

const parsedSpec = validator.parse(`root {
  title              string<trim|minLength:3|maxLength:100>
  description?       string<trim|maxLength:500>
  slug?              string<trim|minLength:5|maxLength:50>
  creator_reference  string<trim|length:20>
  links[]? {
    title  string<trim|minLength:1|maxLength:100>
    url    string<trim|maxLength:200|startsWith:http>
  }
  service_rates? {
    currency string(NGN|USD|GBP|GHS)
    rates[] {
      name        string<trim|minLength:3|maxLength:100>
      description string<trim|maxLength:250>
      amount      number<min:1>
    }
  }
  status      string(draft|published)
  access_type? string(public|private)
  access_code? string<trim>
}`);

async function isSlugTaken(slug) {
  const existing = await CreatorCardRepository.findOne({ query: { slug } });
  return !!existing;
}

async function createCreatorCard(serviceData) {
  let response;
  const data = validator.validate(serviceData, parsedSpec);

  try {
    if (data.service_rates) {
      const hasNonIntegerAmount = data.service_rates.rates.some(
        (rate) => !Number.isInteger(rate.amount)
      );
      if (hasNonIntegerAmount) {
        throwAppError(CreatorCardMessages.INVALID_RATE_AMOUNT, 'VALIDATIONERR');
      }
    }

    if (!data.access_type) data.access_type = 'public';

    const isPrivate = data.access_type === 'private';

    if (isPrivate && !data.access_code) {
      throwAppError(
        CreatorCardMessages.MISSING_ACCESS_CODE,
        CreatorCardStatusCode.MISSING_ACCESS_CODE
      );
    }

    if (!isPrivate && data.access_code) {
      throwAppError(
        CreatorCardMessages.ACCESS_CODE_ON_PUBLIC,
        CreatorCardStatusCode.ACCESS_CODE_ON_PUBLIC
      );
    }

    if (isPrivate && !/^[a-zA-Z0-9]{6}$/.test(data.access_code)) {
      throwAppError(
        CreatorCardMessages.INVALID_ACCESS_CODE_FORMAT,
        CreatorCardStatusCode.MISSING_ACCESS_CODE
      );
    }

    let { slug } = data;

    if (slug) {
      if (!/^[a-z0-9_-]+$/.test(slug)) {
        throwAppError(CreatorCardMessages.INVALID_SLUG_FORMAT, 'VALIDATIONERR');
      }
      if (await isSlugTaken(slug)) {
        throwAppError(CreatorCardMessages.SLUG_TAKEN, CreatorCardStatusCode.SLUG_TAKEN);
      }
    } else {
      slug = generateSlugCandidate(data.title);
      const needsSuffix = slug.length < 5 || (await isSlugTaken(slug));
      if (needsSuffix) {
        slug = `${slug || 'card'}-${generateSuffix()}`;
      }
      if (await isSlugTaken(slug)) {
        slug = `${generateSlugCandidate(data.title) || 'card'}-${generateSuffix()}`;
        if (await isSlugTaken(slug)) {
          throwAppError(CreatorCardMessages.SLUG_UNIQUE_FAILED, CreatorCardStatusCode.SLUG_TAKEN);
        }
      }
    }

    const storedCode = isPrivate ? await hash.createBHash(data.access_code) : undefined;

    const created = await CreatorCardRepository.create({
      title: data.title,
      description: data.description,
      slug,
      creator_reference: data.creator_reference,
      links: data.links,
      service_rates: data.service_rates,
      status: data.status,
      access_type: data.access_type,
      access_code: storedCode,
      deleted: null,
    });

    response = serializeCard(created, { includeAccessCode: false });
    response.access_code = isPrivate ? data.access_code : null;
  } catch (error) {
    appLogger.errorX(error, 'create-creator-card-error');
    throw error;
  }

  return response;
}

module.exports = createCreatorCard;
