export function notFound(req, res) {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });
}

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, _next) {
  let status = err.status || 500;
  let message = err.message || 'Server error';

  if (err.name === 'ValidationError') {
    status = 400;
    message = Object.values(err.errors).map((e) => e.message).join('. ');
  } else if (err.name === 'CastError') {
    status = 400;
    message = `Invalid value for ${err.path}`;
  } else if (err.code === 11000) {
    status = 409;
    message = 'That value already exists (duplicate)';
  }

  if (status >= 500) console.error(err);
  const body = { message: status >= 500 && process.env.NODE_ENV === 'production' ? 'Server error' : message };
  if (err.code && typeof err.code === 'string') body.code = err.code;
  res.status(status).json(body);
}
