/**
 * Standardised API response helpers
 * Usage: return apiResponse.success(res, 200, "Done", { user })
 */

const success = (res, statusCode = 200, message = "Success", data = {}) => {
  return res.status(statusCode).json({ success: true, message, ...data });
};

const error = (res, statusCode = 500, message = "Internal server error", errors = null) => {
  const body = { success: false, message };
  if (errors) body.errors = errors;
  return res.status(statusCode).json(body);
};

const paginated = (res, message, data, page, limit, total) => {
  return res.status(200).json({
    success: true,
    message,
    total,
    page: parseInt(page),
    pages: Math.ceil(total / parseInt(limit)),
    data,
  });
};

module.exports = { success, error, paginated };
