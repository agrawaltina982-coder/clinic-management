import { AppError } from '../utils/AppError.js';

export const validate = (schema, source = 'body') => (req, _res, next) => {
  const result = schema.safeParse(req[source]);
  if (!result.success) {
    return next(
      new AppError(
        400,
        'Validation failed',
        'VALIDATION_ERROR',
        result.error.issues.map((issue) => ({ field: issue.path.join('.'), message: issue.message }))
      )
    );
  }
  req[source] = result.data;
  next();
};
