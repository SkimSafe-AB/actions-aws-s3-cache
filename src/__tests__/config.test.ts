import * as core from '@actions/core';
import Config from '../config';
import { CacheError } from '../types';

const mockGetInput = core.getInput as jest.MockedFunction<typeof core.getInput>;
const mockGetBooleanInput = core.getBooleanInput as jest.MockedFunction<typeof core.getBooleanInput>;

function givenInputs(overrides: Record<string, string>): void {
  const inputs: Record<string, string> = {
    'key': 'test-key',
    'path': 'deps',
    'aws-region': 'us-east-2',
    's3-bucket': 'test-bucket',
    ...overrides
  };
  mockGetInput.mockImplementation((name: string) => inputs[name] || '');
  mockGetBooleanInput.mockReturnValue(false);
}

describe('Config AWS credentials', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    process.env.GITHUB_REPOSITORY = 'test-owner/test-repo';
    process.env.GITHUB_REF_NAME = 'main';
  });

  it('passes the key inputs to the S3 client when both are set', () => {
    givenInputs({
      'aws-access-key-id': 'AKIAIOSFODNN7EXAMPLE',
      'aws-secret-access-key': 'wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY'
    });

    expect(new Config().s3ClientConfig()).toEqual({
      region: 'us-east-2',
      credentials: {
        accessKeyId: 'AKIAIOSFODNN7EXAMPLE',
        secretAccessKey: 'wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY'
      }
    });
  });

  it('leaves credentials to the SDK default chain when neither key input is set', () => {
    givenInputs({});

    const s3Config = new Config().s3ClientConfig();

    expect(s3Config).toEqual({ region: 'us-east-2' });
    expect(s3Config).not.toHaveProperty('credentials');
  });

  it('does not ask for the key inputs as required', () => {
    givenInputs({});

    new Config();

    expect(mockGetInput).toHaveBeenCalledWith('aws-access-key-id', { trimWhitespace: true });
    expect(mockGetInput).toHaveBeenCalledWith('aws-secret-access-key', { trimWhitespace: true });
  });

  it('reports which credentials it uses without printing them', () => {
    givenInputs({});
    new Config();
    expect(core.info).toHaveBeenCalledWith('DEBUG Config: aws-credentials=default credential chain');

    givenInputs({ 'aws-access-key-id': 'AKIAIOSFODNN7EXAMPLE', 'aws-secret-access-key': 'secret' });
    new Config();
    expect(core.info).toHaveBeenCalledWith('DEBUG Config: aws-credentials=access key inputs');
    const logged = (core.info as jest.Mock).mock.calls.map(call => String(call[0])).join('\n');
    expect(logged).not.toContain('AKIAIOSFODNN7EXAMPLE');
    expect(logged).not.toContain('secret\n');
  });

  it.each([
    ['only aws-access-key-id', { 'aws-access-key-id': 'AKIAIOSFODNN7EXAMPLE' }],
    ['only aws-secret-access-key', { 'aws-secret-access-key': 'wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY' }]
  ])('rejects %s', (_label, overrides) => {
    givenInputs(overrides);

    expect(() => new Config()).toThrow(CacheError);
    expect(() => new Config()).toThrow(/Pass both aws-access-key-id and aws-secret-access-key, or neither/);
  });
});
