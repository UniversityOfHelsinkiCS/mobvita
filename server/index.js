const path = require('path')
const fs = require('fs')
const express = require('express')
const routes = require('#util/routes')
const errorMiddleware = require('#middleware/errorMiddleware')
const headers = require('#middleware/headerMiddleware')
const swaggerUi = require('swagger-ui-express')
const YAML = require('yaml')
const fileCheck = require('#middleware/fileCheckMiddleware')
const pathCheck = require('#middleware/pathCheckMiddleware')

const swaggerPath = path.join(__dirname, '..', 'swagger.yaml')
const swaggerDocument = YAML.parse(fs.readFileSync(swaggerPath, 'utf8'))
const app = express()

const distPath = path.join(__dirname, '..', 'dist')

app.use(pathCheck)
app.use(express.json({ limit: '10mb' }))
app.use(fileCheck)
app.use(headers)

app.use('/swag', swaggerUi.serve, swaggerUi.setup(swaggerDocument))
app.use(express.static(distPath))
app.use(routes)

app.get('/{*path}', (req, res) => {
  return res.sendFile(path.join(distPath, 'index.html'))
})

app.use(errorMiddleware)

module.exports = app