// Webpack 4 hashes files with MD4, which OpenSSL 3 (Node.js 17+) disables,
// so `yarn build` fails with "error:0308010C:digital envelope routines::unsupported".
// Use SHA-256 instead; this works on old and new Node.js versions alike.
// eslint-disable-next-line @typescript-eslint/no-var-requires
const crypto = require("crypto");
const createHash = crypto.createHash;
crypto.createHash = (algorithm, options) =>
  createHash(algorithm === "md4" ? "sha256" : algorithm, options);

module.exports = {
  publicPath: "/",
};
