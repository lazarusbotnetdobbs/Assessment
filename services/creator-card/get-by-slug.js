const { throwAppError } = require('@app-core/errors');
const { hash } = require('@app-core/security');
const { CreatorCardMessages, CreatorCardStatusCode } = require('@app/messages/creator-card');
const CreatorCardRepository = require('@app/repository/creator-card');
const serializeCard = require('./helpers/serialize-card');

async function getCreatorCardBySlug(serviceData) {
  const { slug } = serviceData;
  const accessCode = serviceData.access_code;

  const card = await CreatorCardRepository.findOne({ query: { slug, deleted: null } });
  if (!card) {
    throwAppError(CreatorCardMessages.CARD_NOT_FOUND, CreatorCardStatusCode.NOT_FOUND);
  }

  if (card.status === 'draft') {
    throwAppError(CreatorCardMessages.CARD_IS_DRAFT, CreatorCardStatusCode.IS_DRAFT);
  }

  if (card.access_type === 'private' && !accessCode) {
    throwAppError(CreatorCardMessages.CARD_IS_PRIVATE, CreatorCardStatusCode.PRIVATE_NO_CODE);
  }

  if (card.access_type === 'private') {
    const isValid = await hash.validateBHash(accessCode, card.access_code);
    if (!isValid) {
      throwAppError(
        CreatorCardMessages.INVALID_ACCESS_CODE,
        CreatorCardStatusCode.PRIVATE_BAD_CODE
      );
    }
  }

  const response = serializeCard(card, { includeAccessCode: false });
  return response;
}

module.exports = getCreatorCardBySlug;
