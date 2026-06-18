function serializeCard(doc, options = {}) {
  const { includeAccessCode = false } = options;

  const card = {
    id: doc._id,
    title: doc.title,
    description: doc.description || null,
    slug: doc.slug,
    creator_reference: doc.creator_reference,
    links: doc.links || [],
    service_rates: doc.service_rates || null,
    status: doc.status,
    access_type: doc.access_type,
    created: doc.created,
    updated: doc.updated,
    deleted: doc.deleted !== undefined ? doc.deleted : null,
  };

  if (includeAccessCode) {
    card.access_code = doc.access_code || null;
  }

  return card;
}

module.exports = serializeCard;
