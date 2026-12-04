/** Wraps an async route handler so rejected promises reach the error middleware. */
const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

export default asyncHandler;

/** Creates an Error carrying an HTTP status code. */
export const httpError = (status, message) => {
  const err = new Error(message);
  err.status = status;
  return err;
};
