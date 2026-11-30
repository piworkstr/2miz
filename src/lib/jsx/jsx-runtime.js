const R = require('react/jsx-runtime');
const { adjust } = require('./scale');

exports.Fragment = R.Fragment;
exports.jsx = (type, props, key) => R.jsx(type, adjust(type, props), key);
exports.jsxs = (type, props, key) => R.jsxs(type, adjust(type, props), key);
