import { S3Config } from './types';
declare class Config {
    input: {
        key: string;
        path: string;
        restoreKeys?: string;
        awsAccessKeyId: string;
        awsSecretAccessKey: string;
        awsRegion: string;
        s3Bucket: string;
        s3Prefix: string;
        compressionLevel: string;
        compressionMethod: string;
        failOnCacheMiss: boolean;
    };
    githubContext: {
        owner: string;
        repo: string;
        repository: string;
        ref: string;
    };
    parsedInputs: {
        paths: string[];
        restoreKeys?: string[];
        compressionLevel: number;
        compressionMethod: string;
    };
    constructor();
    /**
     * Settings for the S3 client. With the key inputs: those keys. Without them:
     * no credentials, so the AWS SDK's default chain supplies them, e.g. the
     * AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY and AWS_SESSION_TOKEN that
     * aws-actions/configure-aws-credentials exports for a role assumed with
     * GitHub's OIDC token. A session token cannot be passed as an input.
     */
    s3ClientConfig(): S3Config;
    /**
     * Generate S3 cache key
     */
    generateS3Key(): string;
}
export default Config;
