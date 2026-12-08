const NodeCache = require("node-cache");

// One shared in-memory cache for the whole backend, 60-second TTL.
// Used so repeated GET /doctors requests are served from memory
// instead of hitting MongoDB every time (see Task 5).
const cache = new NodeCache({ stdTTL: 60 });

module.exports = cache;
