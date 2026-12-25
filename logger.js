const { randomUUID } = require('crypto');
const pino = require('pino');
const pinoHttp = require('pino-http');

// JSON lines on stdout; the hosting platform collects them
const logger = pino({
  level: process.env.LOG_LEVEL || 'info',
  base: { service: 'users' },
  timestamp: pino.stdTimeFunctions.isoTime,
});

// Logs one line per request with its status and duration
const requestLogger = pinoHttp({
  logger,
  quietReqLogger: true,
  customAttributeKeys: { reqId: 'requestId' },
  // Reuse the caller's id so one request can be followed across services
  genReqId: (req, res) => {
    const incoming = req.headers['x-request-id'];
    const id = incoming && /^[\w-]{1,64}$/.test(incoming) ? incoming : randomUUID();
    res.setHeader('x-request-id', id);
    return id;
  },
  customLogLevel: (req, res, err) => {
    if (err || res.statusCode >= 500) return 'error';
    return res.statusCode >= 400 ? 'warn' : 'info';
  },
  // Headers are left out because they can carry cookies and tokens
  serializers: {
    req: ({ method, url }) => ({ method, url }),
    res: ({ statusCode }) => ({ statusCode }),
  },
});

module.exports = { logger, requestLogger };
