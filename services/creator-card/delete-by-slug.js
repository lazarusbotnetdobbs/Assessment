const validator = require('@app-core/validator');
const { throwAppError } = require('@app-core/errors');
const { CreatorCardMessages, CreatorCardStatusCode } = require('@app/messages/creator-card');
const CreatorCardRepository = require('@app/repository/creator-card');
const serializeCard = require('./helpers/serialize-card');

const parsedSpec = validator.parse(`root {
  creator_reference string<trim|length:20>
}`);

async function deleteCreatorCard(serviceData) {
  validator.validate(serviceData, parsedSpec);

  const { slug } = serviceData;

  const card = await CreatorCardRepository.findOne({ query: { slug, deleted: null } });
  if (!card) {
    throwAppError(CreatorCardMessages.CARD_NOT_FOUND, CreatorCardStatusCode.NOT_FOUND);
  }

  const deletedAt = Date.now();
  await CreatorCardRepository.updateOne({
    query: { _id: card._id },
    updateValues: { $set: { deleted: deletedAt, updated: deletedAt } },
  });

  const response = serializeCard(
    { ...card, deleted: deletedAt, updated: deletedAt },
    { includeAccessCode: false }
  );
  response.access_code = null;
  return response;
}

module.exports = deleteCreatorCard;
