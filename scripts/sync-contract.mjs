import { readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const source = process.env.OPENAPI_SOURCE ?? path.resolve(root, '..', 'Electro-Assist', 'docs', 'openapi.json')
const destination = path.join(root, 'contracts', 'openapi', 'openapi.json')

const contract = JSON.parse(readFileSync(source, 'utf8'))
if (contract.info?.version !== '1.2.0') {
  throw new Error(`Contrat source attendu en 1.2.0, reçu ${contract.info?.version ?? 'inconnu'}`)
}

writeFileSync(destination, `${JSON.stringify(contract, null, 2)}\n`, 'utf8')
process.stdout.write(`Contrat synchronisé depuis ${source}\n`)
