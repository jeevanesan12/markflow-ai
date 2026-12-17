const tsConfig = require("./tsconfig.json");

/** @type {import('jest').Config} */
module.exports = {
  preset: "ts-jest",
  testEnvironment: "node",
  roots: ["<rootDir>/tests"],
  testMatch: ["**/*.test.ts"],
  setupFilesAfterEnv: ["<rootDir>/tests/setup.ts"],
  cacheDirectory: "<rootDir>/.jest-cache",
  transform: {
    "^.+\\.tsx?$": [
      "ts-jest",
      {
        diagnostics: false,
        tsconfig: {
          ...tsConfig.compilerOptions,
          isolatedModules: true
        }
      }
    ]
  },
  verbose: true,
  forceExit: false,
  clearMocks: true,
  workerIdleMemoryLimit: "512MB",
  testTimeout: 20000
};
