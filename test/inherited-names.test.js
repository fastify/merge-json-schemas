'use strict'

const assert = require('node:assert/strict')
const { test } = require('node:test')
const { mergeSchemas } = require('../index')
const { defaultResolver } = require('./utils')

// JSON.parse, because "__proto__" in an object literal sets the prototype
const owning = (key, value) => JSON.parse(`{${JSON.stringify(key)}:${JSON.stringify(value)}}`)

for (const name of ['constructor', 'toString', '__proto__']) {
  test(`should keep a property named "${name}"`, () => {
    const schema1 = { type: 'object', properties: owning(name, { type: 'string' }) }
    const schema2 = { type: 'object', properties: { id: { type: 'integer' } } }

    const mergedSchema = mergeSchemas([schema1, schema2], { defaultResolver })
    assert.deepStrictEqual(mergedSchema, {
      type: 'object',
      properties: { ...schema1.properties, id: { type: 'integer' } }
    })
  })

  test(`should merge a property named "${name}" found in both schemas`, () => {
    const schema1 = { properties: owning(name, { type: 'string', minLength: 1 }) }
    const schema2 = { properties: owning(name, { type: 'string', minLength: 3 }) }

    const mergedSchema = mergeSchemas([schema1, schema2], { defaultResolver })
    assert.deepStrictEqual(mergedSchema, { properties: owning(name, { type: 'string', minLength: 3 }) })
  })

  for (const keyword of ['definitions', '$defs', 'patternProperties', 'dependentSchemas']) {
    test(`should keep an entry named "${name}" in ${keyword}`, () => {
      const schema1 = { [keyword]: owning(name, { type: 'string' }) }
      const schema2 = { [keyword]: { id: { type: 'integer' } } }

      const mergedSchema = mergeSchemas([schema1, schema2], { defaultResolver })
      assert.deepStrictEqual(mergedSchema, { [keyword]: { ...schema1[keyword], id: { type: 'integer' } } })
    })
  }

  test(`should merge dependencies of a property named "${name}"`, () => {
    const schema1 = { dependencies: owning(name, ['a']) }
    const schema2 = { dependencies: owning(name, ['b']) }

    const mergedSchema = mergeSchemas([schema1, schema2], { defaultResolver })
    assert.deepStrictEqual(mergedSchema, { dependencies: owning(name, ['a', 'b']) })
  })
}
