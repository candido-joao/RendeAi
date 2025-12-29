module.exports = function (options, webpack) {
  return {
    ...options,
    externals: {
      ...options.externals,
      'mock-aws-s3': 'mock-aws-s3',
      'aws-sdk': 'aws-sdk',
      'nock': 'nock',
    },
    module: {
      ...options.module,
      rules: [
        ...options.module.rules,
        {
          test: /\.html$/,
          loader: 'ignore-loader',
        },
      ],
    },
  };
};
