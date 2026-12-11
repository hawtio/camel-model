const fs = require('fs')
const path = require('path')

const pomPath = path.resolve(__dirname, '../pom.xml')
const pom = fs.readFileSync(pomPath, 'utf8')
const match = pom.match(/<version\.org\.apache\.camel>([^<]+)<\/version\.org\.apache\.camel>/)

if (!match) {
  console.error('Could not find version.org.apache.camel in pom.xml')
  process.exit(1)
}

console.log(match[1].trim())
