// Rejects full-URL request lines ("GET http://host/..."), which let the proxy reach any host.
const pathCheck = (req, res, next) => {
  if (!req.url.startsWith('/')) return res.sendStatus(400)
  return next()
}

module.exports = pathCheck
