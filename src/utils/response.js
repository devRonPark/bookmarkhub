/**
 * Standard success response
 * @param {object} res - Express response object
 * @param {object} data - Response data
 * @param {number} statusCode - HTTP status code
 */
function success(res, data, statusCode = 200) {
  res.status(statusCode).json({
    success: true,
    data,
  });
}

/**
 * Standard error response
 * @param {object} res - Express response object
 * @param {string} message - Error message
 * @param {number} statusCode - HTTP status code
 */
function error(res, message, statusCode = 500) {
  res.status(statusCode).json({
    success: false,
    error: message,
  });
}

/**
 * Paginated response
 * @param {object} res - Express response object
 * @param {Array} items - Array of items
 * @param {number} page - Current page
 * @param {number} limit - Items per page
 * @param {number} total - Total items count
 */
function paginated(res, items, page, limit, total) {
  if (limit <= 0) {
    limit = 10; // 기본값으로 폴백
  }

  const totalPages = Math.ceil(total / limit);

  res.status(200).json({
    success: true,
    data: {
      items,
      pagination: {
        currentPage: page,
        totalPages,
        totalItems: total,
        itemsPerPage: limit,
        hasNextPage: page < totalPages,
        hasPreviousPage: page > 1,
      },
    },
  });
}

module.exports = {
  success,
  error,
  paginated,
};
