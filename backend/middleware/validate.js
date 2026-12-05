const { AppError } = require("./errorHandler");

function validate(schema, source = "body") {
  return (req, _res, next) => {
    const result = schema.safeParse(req[source]);
    if (!result.success) {
      const issues = result.error.issues || result.error.errors || [];
      const details = issues.map((issue) => ({
        field: issue.path.join(".") || source,
        message: issue.message,
      }));
      return next(
        new AppError(details[0]?.message || "Validation error", 400, details)
      );
    }
    req[source] = result.data;
    next();
  };
}

module.exports = { validate };
