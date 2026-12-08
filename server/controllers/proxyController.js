const { axios } = require('#util/common')

const TIMEOUT = 180000
// Mocks only /mtStatus (the button shows off the server network); /ctxTranslate always hits MT.
const useMockMTStatus = process.env.MOCK_CTX_TRANSLATE === 'true'
// Keeps proxied paths under REVITA_URL even if they look absolute; MT calls need absolute URLs.
const REVITA_ONLY = { allowAbsoluteUrls: false }

// Forwards a GET to the Revita backend with the trimmed headers.
const proxyGet = async (req, res) => {
  const { url } = req
  const response = await axios.get(url, {
    ...REVITA_ONLY,
    headers: req.proxyHeaders,
    timeout: TIMEOUT,
  })
  res.send(response.data)
}

// Forwards a POST and its body to the Revita backend with the trimmed headers.
const proxyPost = async (req, res) => {
  const { url } = req
  const response = await axios.post(url, req.body, {
    ...REVITA_ONLY,
    headers: req.proxyHeaders,
    timeout: TIMEOUT,
  })
  res.send(response.data)
}

// Re-sends an uploaded file and its form fields to the backend; axios sets the multipart headers.
const proxyFilePost = async (req, res) => {
  const url = req.url.slice(5)

  const data = new FormData()
  const file = new Blob([req.file.buffer], { type: req.file.mimetype })
  data.append('file', file, req.file.originalname)
  Object.entries(req.body).forEach(entry => data.append(entry[0], entry[1]))

  const response = await axios.post(url, data, {
    ...REVITA_ONLY,
    headers: { authorization: req.headers.authorization },
    timeout: TIMEOUT,
  })
  res.send(response.data)
}

// Context translation via the MT service (never mocked: off its network it fails with 504).
const mtProxyPost = async (req, res) => {
  const url = (process.env.MT_URL || 'http://svm-58.cs.helsinki.fi:8888') + '/api/translate'
  const response = await axios.post(url, req.body, { headers: req.proxyHeaders, timeout: TIMEOUT })
  res.send({
    ...response.data,
    ...req.body,
  })    
}

// Languages the MT service supports.
const mtStatus = async (req, res) => {
  if (useMockMTStatus) {
    return res.send({
      languages: {
        en: ['fi', 'de', 'ru', 'es', 'fr', 'it', 'sv'],
        fi: ['en'],
        de: ['en'],
        ru: ['en'],
        es: ['en'],
        fr: ['en'],
        it: ['en'],
        sv: ['en'],
      },
    })
  }

  const url = (process.env.MT_URL || 'http://svm-58.cs.helsinki.fi:8888') + '/api/languages'
  const response = await axios.get(url, { headers: req.proxyHeaders, timeout: TIMEOUT })
  res.send(response.data)    
}


module.exports = { proxyGet, proxyPost, proxyFilePost, mtProxyPost, mtStatus }
