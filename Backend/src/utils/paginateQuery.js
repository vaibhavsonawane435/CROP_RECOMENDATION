/**
 * Helper to paginate any Mongoose query
 * Usage:
 *   const result = await paginate(Model, query, { page, limit, sort, populate })
 */
const paginate = async (Model, query = {}, options = {}) => {
  const {
    page = 1,
    limit = 20,
    sort = { createdAt: -1 },
    populate = null,
    select = null,
  } = options;

  const skip = (parseInt(page) - 1) * parseInt(limit);

  let q = Model.find(query).sort(sort).skip(skip).limit(parseInt(limit));
  if (populate) q = q.populate(populate);
  if (select) q = q.select(select);

  const [docs, total] = await Promise.all([q, Model.countDocuments(query)]);

  return {
    docs,
    total,
    page: parseInt(page),
    pages: Math.ceil(total / parseInt(limit)),
    hasNext: parseInt(page) < Math.ceil(total / parseInt(limit)),
    hasPrev: parseInt(page) > 1,
  };
};

module.exports = { paginate };
