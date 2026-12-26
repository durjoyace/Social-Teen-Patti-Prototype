// Metro's legacy tooling and rimraf 3 use the callback API.
const modern = require("glob");
function glob(pattern, options, callback) {
  if (typeof options === "function") {
    callback = options;
    options = {};
  }
  const result = modern.glob(pattern, options);
  if (!callback) return result;
  result.then(paths => callback(null, paths), callback);
}
module.exports = Object.assign(glob, modern, { glob });
