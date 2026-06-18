const CreatorCardMessages = {
  SLUG_TAKEN: 'Slug is already taken',
  MISSING_ACCESS_CODE: 'access_code is required when access_type is private',
  ACCESS_CODE_ON_PUBLIC: 'access_code can only be set on private cards',

  CARD_NOT_FOUND: 'Creator card not found',
  CARD_IS_DRAFT: 'Creator card not found',
  CARD_IS_PRIVATE: 'This card is private. An access code is required',
  INVALID_ACCESS_CODE: 'Invalid access code',

  CREATED: 'Creator Card Created Successfully.',
  RETRIEVED: 'Creator Card Retrieved Successfully.',
  DELETED: 'Creator Card Deleted Successfully.',
};

const CreatorCardStatusCode = {
  SLUG_TAKEN: 'SL02',
  MISSING_ACCESS_CODE: 'AC01',
  ACCESS_CODE_ON_PUBLIC: 'AC05',
  NOT_FOUND: 'NF01',
  IS_DRAFT: 'NF02',
  PRIVATE_NO_CODE: 'AC03',
  PRIVATE_BAD_CODE: 'AC04',
};

module.exports = { CreatorCardMessages, CreatorCardStatusCode };
