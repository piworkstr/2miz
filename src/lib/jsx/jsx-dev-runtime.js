const R = require('react/jsx-dev-runtime');
const { adjust } = require('./scale');

exports.Fragment = R.Fragment;
exports.jsxDEV = (type, props, key, isStatic, source, self) => R.jsxDEV(type, adjust(type, props), key, isStatic, source, self);
