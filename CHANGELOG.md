# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added
- **Credentials from the environment** (2026-12-08): `aws-access-key-id` and `aws-secret-access-key` are now optional, both or neither
  - Neither: the S3 client gets no credentials and the AWS SDK's default chain supplies them (`AWS_ACCESS_KEY_ID`/`AWS_SECRET_ACCESS_KEY`/`AWS_SESSION_TOKEN`, web identity, instance role). This lets a role assumed with GitHub's OIDC token by `aws-actions/configure-aws-credentials` reach the action; its temporary credentials need a session token, which no input takes
  - Both: unchanged, the keys are passed to the S3 client as before. Only one: the action fails with a clear error
  - `Config.s3ClientConfig()` builds the client settings for both restore and save; `S3Config.credentials` is optional
  - Logs which kind of credentials it uses (`access key inputs` or `default credential chain`), never the values
  - Tests: new `config.test.ts`; `inputs.test.ts` and `save.test.ts` cover both modes; `edge-cases.test.ts` no longer lists the key inputs as required
  - Why: SkimSafe-AB/workflows adds an `aws-oidc-enabled` switch that signs in as a role instead of with keys
  - Status: merged to `main` on 2026-12-08 (from `feature/default-credential-chain`); jest 82 passed (1 skipped, as before), `tsc --noEmit` clean, `dist/` rebuilt with ncc (a rebuild of the unchanged source was byte-identical). Not yet run on GitHub. The 4 eslint errors are older and in untouched files (`utils/cache.ts`, `utils/github.ts`, `__tests__/s3.test.ts`)

### Fixed
- **Cache Filename Conflicts**: Fixed issue where multiple concurrent cache operations would conflict by using the same hardcoded archive filename
  - Changed from hardcoded `cache.tar.gz`/`cache.tar.zst` to using the S3 key basename as the local archive filename
  - This prevents the error: `zstd: cache.tar.zst.tar already exists; overwrite (y/n)?` when running multiple cache restore/save operations in parallel
  - Example: Cache key `MAIN 3.X DEV-root-composer-cache-Linux-ARM64-hash` now uses `MAIN 3.X DEV-root-composer-cache-Linux-ARM64-hash.tar.zst` as the local filename instead of `cache.tar.zst`

- **Cache Cleanup**: Fixed cleanup of intermediate `.tar` file after zstd cache extraction
  - The `extractZstdArchive` function now properly removes the `cache.tar.zst.tar` file after extraction
  - Cleanup is guaranteed even if extraction fails (using try-finally pattern)
  - Added comprehensive tests to verify cleanup behavior in both success and failure scenarios

### Technical Details
- **Concurrent Cache Fix**:
  - Added `CacheUtils.getLocalArchivePath(s3Key)` in `src/utils/cache.ts:14-17` to extract basename from S3 keys
  - Modified `src/restore.ts:78` to use `CacheUtils.getLocalArchivePath(s3Key)` instead of hardcoded filename
  - Modified `src/save.ts:83` to use `CacheUtils.getLocalArchivePath(s3Key)` instead of hardcoded filename
  - Each cache operation now uses a unique filename based on its cache key, preventing conflicts

- **Cleanup Fix**:
  - Modified `src/utils/cache.ts:extractZstdArchive()` to call `CacheUtils.cleanup()` after tar extraction
  - Added try-finally block to ensure cleanup happens even on extraction errors
  - Added three new test cases in `src/__tests__/cache.test.ts` to cover cleanup scenarios

## [1.0.1] - 2025-10-29

### Fixed
- **Job Status Detection**: Fixed cache saving on failed jobs using GitHub Actions' built-in `post-if: 'success()'` condition
- **Action Definition**: Fixed `action.yml` file to remove `${{ github.token }}` example from description that was causing parsing errors
- **Duplicate Code**: Removed duplicate Config instantiation and logging in `src/save.ts`

### Changed
- **Simplified Architecture**: Adopted the same approach as `actions/cache` using `post-if: 'success()'` instead of complex GitHub API calls
- **Removed GitHub Token Requirement**: No longer requires `github-token` input parameter
- **Cleaner Code**: Removed complex job status detection logic in favor of GitHub Actions' native failure handling

### Technical Details
- Added `post-if: 'success()'` to `action.yml` to prevent cache saving on job failures
- Removed `getJobStatus()` function and related GitHub API logic
- Removed `github-token` input parameter from action definition
- Simplified `src/save.ts` by removing job status checking
- Updated tests to reflect simplified architecture

## [1.0.0] - 2024-10-29

### Added
- Initial implementation of S3 Cache GitHub Action
- TypeScript-based implementation replacing original bash scripts
- Complete test suite with comprehensive coverage
- S3-based cache storage with AWS SDK v3
- Support for cache restore keys and fallback logic
- Configurable compression levels for cache archives
- GitHub Actions compatible interface matching `actions/cache`
- Error handling with proper GitHub Actions logging
- Metadata tracking for cache objects in S3

### Features
- **S3 Storage**: Store cache data in AWS S3 buckets
- **Drop-in Replacement**: Compatible interface with `actions/cache`
- **Restore Keys**: Support for fallback cache keys
- **Compression**: Configurable compression levels (1-9)
- **Cross-Repository**: Share caches across repositories
- **Type Safety**: Full TypeScript implementation with proper types
- **Testing**: Comprehensive test suite with mocking
- **Error Handling**: Graceful error handling and logging

### Technical Details
- Built with TypeScript and AWS SDK v3
- Uses @vercel/ncc for bundling
- Comprehensive Jest test suite
- ESLint and Prettier configuration
- GitHub Actions composite action format
- S3 key structure: `{prefix}/{repo}/{branch}/{key}.tar.gz`

### Development Commands
- `npm run build:all` - Build both restore and save entry points
- `npm test` - Run test suite
- `npm run test:coverage` - Run tests with coverage
- `npm run lint` - Lint TypeScript code
- `npm run typecheck` - Type check without compilation

### Current Status
✅ **COMPLETED**: Full TypeScript implementation with comprehensive testing
✅ **COMPLETED**: Build compilation with dist/ files ready for GitHub Actions
✅ **READY**: Action is fully built and ready for deployment
🔄 **NEXT**: Repository deployment and end-to-end testing

### Architecture
- **Entry Points**: Separate TypeScript files for restore and save operations
- **Utilities**: Modular utilities for S3, cache operations, and input parsing
- **Types**: Comprehensive TypeScript interfaces and error classes
- **Testing**: Mock-based testing for AWS SDK and file operations
- **Configuration**: ESLint, Prettier, Jest, and TypeScript configurations

### Dependencies
- **Runtime**: @actions/core, @actions/exec, @actions/io, @aws-sdk/client-s3, @aws-sdk/lib-storage
- **Development**: TypeScript, Jest, ESLint, Prettier, @vercel/ncc

### Migration from Bash
- Converted bash scripts to TypeScript for better maintainability
- Added comprehensive error handling and type safety
- Improved testing capabilities with proper mocking
- Enhanced logging and debugging support
- Better AWS SDK integration with modern v3 APIs