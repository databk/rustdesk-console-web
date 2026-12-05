export default {
  dev: {
    '/api/web-client/socket': {
      target: 'http://localhost:3000',
      changeOrigin: true,
      ws: true,
    },
    '/api/': {
      target: 'http://localhost:3000',
      changeOrigin: true,
    },
  },
  test: {
    '/api/': {
      target: 'http://localhost:3000',
      changeOrigin: true,
    },
  },
  pre: {
    '/api/': {
      target: 'http://localhost:3000',
      changeOrigin: true,
    },
  },
};
