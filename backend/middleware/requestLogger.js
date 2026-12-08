// Global request logger.
// Logs one line per request AFTER the response is finished, so we can
// capture the final status code with res.on("finish").
// Format: [METHOD] [PATH] [STATUS] [RESPONSE-TIME ms]
const requestLogger = (req, res, next) => {
  const start = Date.now();

  res.on("finish", () => {
    const responseTime = Date.now() - start;
    console.log(`[${req.method}] [${req.originalUrl}] [${res.statusCode}] [${responseTime}ms]`);
  });

  next();
};

module.exports = requestLogger;
