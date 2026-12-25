const path = require('path');
const express = require('express');
const { logger, requestLogger } = require('./logger');
const users = require('./data/users.json');

const app = express();
const PORT = process.env.PORT || 5002;

app.use(requestLogger);
app.use('/images', express.static(path.join(__dirname, 'public/images')));

// List users (the full profile is only returned by the detail endpoint)
app.get('/users', (req, res) => {
  res.json(users.map(({ profile, ...summary }) => summary));
});

// User profile detail
app.get('/users/:id', (req, res) => {
  const user = users.find((u) => String(u.id) === req.params.id);
  if (!user) {
    return res.status(404).json({ message: 'User not found' });
  }
  res.json(user);
});

// Express recognises error handlers by their four arguments
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  const status = err.status || 500;
  if (status >= 500) res.err = err; // logged with the request
  res.status(status).json({ message: status >= 500 ? 'Internal server error' : 'Bad request' });
});

app.listen(PORT, (err) => {
  if (err) {
    logger.fatal({ err }, 'server failed to start');
    process.exit(1);
  }
  logger.info({ port: Number(PORT) }, 'server started');
});
