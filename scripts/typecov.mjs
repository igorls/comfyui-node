#!/usr/bin/env node
/**
 * Runs `type-coverage` using TypeScript 6's JS compiler API (`ts.createProgram`),
 * since `typescript@7.0.x` (tsgo) does not export the legacy JS compiler API yet.
 */
import Module from "node:module";

const require = Module.createRequire(import.meta.url);
const ts6Path = require.resolve("typescript6");
const originalResolveFilename = Module._resolveFilename;

Module._resolveFilename = function resolveFilename(request, parent, isMain, options) {
  if (request === "typescript") {
    return ts6Path;
  }
  return originalResolveFilename.call(this, request, parent, isMain, options);
};

require("type-coverage/dist/index.js");
