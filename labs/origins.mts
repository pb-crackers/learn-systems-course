// Part 1: Find the boundaries. Run with Node.js 24: node origins.mts
import assert from 'node:assert/strict'
import { test } from 'node:test'

type Token = {
  kind: 'number' | 'name' | '+' | '*' | '(' | ')' | 'end'
  text: string
  start: number
  end: number
}

function scan(source: string): Token[] {
  const tokens: Token[] = []
  let i = 0
  while (i < source.length) {
    const start = i
    const char = source[i++]
    if (/\s/.test(char)) continue
    let kind: Token['kind']
    if (/[0-9]/.test(char)) {
      while (i < source.length && /[0-9]/.test(source[i])) i++
      kind = 'number'
    } else if (/[a-zA-Z_]/.test(char)) {
      while (i < source.length && /[a-zA-Z_0-9]/.test(source[i])) i++
      kind = 'name'
    } else if (char === '+' || char === '*' || char === '(' || char === ')') {
      kind = char
    } else {
      throw new SyntaxError(`Unexpected character at [${start},${i})`)
    }
    tokens.push({ kind, text: source.slice(start, i), start, end: i })
  }
  tokens.push({ kind: 'end', text: '', start: i, end: i })
  return tokens
}

test('whitespace counts toward positions but never becomes a token', () => {
  assert.deepEqual(scan('12 + n2'), [
    { kind: 'number', text: '12', start: 0, end: 2 },
    { kind: '+', text: '+', start: 3, end: 4 },
    { kind: 'name', text: 'n2', start: 5, end: 7 },
    { kind: 'end', text: '', start: 7, end: 7 },
  ])
  assert.throws(() => scan('12 @ n2'), /Unexpected character at \[3,4\)/)
})

// Part 2: Build the tree without calculating a result.
type Tree = { leaf: Token } | { op: '+' | '*'; left: Tree; right: Tree }

function parse(source: string, plusFirst = false): Tree {
  const tokens = scan(source)
  let cursor = 0
  const peek = () => tokens[cursor]
  const rank = plusFirst ? { '+': 2, '*': 1 } : { '+': 1, '*': 2 }

  function expected(what: string): never {
    const { start, end } = peek()
    throw new SyntaxError(`Expected ${what} at [${start},${end})`)
  }

  function atom(): Tree {
    const token = peek()
    if (token.kind === 'number' || token.kind === 'name') {
      cursor++
      return { leaf: token }
    }
    if (token.kind !== '(') expected('a value')
    cursor++
    const inside = expression(1)
    if (peek().kind !== ')') expected(')')
    cursor++
    return inside
  }

  function expression(minimum: number): Tree {
    let left = atom()
    while (true) {
      const op = peek().kind
      if (op !== '+' && op !== '*') return left
      if (rank[op] < minimum) return left
      cursor++
      const right = expression(rank[op] + 1)
      left = { op, left, right }
    }
  }

  const tree = expression(1)
  if (peek().kind !== 'end') expected('end of input')
  return tree
}

test('the root is the last operation, and a whole expression must consume the input', () => {
  const ordinary = parse('2 + 3 * 4')
  assert.ok('op' in ordinary && ordinary.op === '+')
  assert.ok('op' in ordinary.right && ordinary.right.op === '*')
  const reversed = parse('2 + 3 * 4', true)
  assert.ok('op' in reversed && reversed.op === '*')
  assert.ok('op' in reversed.left && reversed.left.op === '+')
  assert.deepEqual(parse('tax'), { leaf: { kind: 'name', text: 'tax', start: 0, end: 3 } })
  assert.throws(() => parse('2 + * 4'), /Expected a value at \[4,5\)/)
  assert.throws(() => parse('(2 + 3'), /Expected \) at \[6,6\)/)
  assert.throws(() => parse('12 34'), /Expected end of input at \[3,5\)/)
})

// Part 3: Compute with the tree.
type Lookup = (name: string) => number | undefined
function evaluate(tree: Tree, lookup: Lookup = () => undefined): number {
  if ('leaf' in tree) {
    const { kind, text, start, end } = tree.leaf
    if (kind === 'number') return Number(text)
    const value = lookup(text)
    if (value === undefined) throw new ReferenceError(`Unknown name ${text} at [${start},${end})`)
    return value
  }
  const a = evaluate(tree.left, lookup)
  const b = evaluate(tree.right, lookup)
  return tree.op === '+' ? a + b : a * b
}

test('grouping changes the tree, not the arithmetic', () => {
  assert.equal(evaluate(parse('2 + 3 * 4')), 14)
  assert.equal(evaluate(parse('(2 + 3) * 4')), 20)
  assert.equal(evaluate(parse('2 + 3 * 4', true)), 20)
  assert.equal(evaluate(parse('2 * 3 + 4', true)), 14)
})

test('a missing name stops evaluation; zero is a value', () => {
  const tree = parse('n + 1')
  assert.equal(evaluate(tree, () => 6), 7)
  assert.equal(evaluate(tree, () => 0), 1)
  assert.throws(() => evaluate(tree), /Unknown name n at \[0,1\)/)
  const names: string[] = []
  assert.throws(() => evaluate(parse('missing + tax'), name => {
    names.push(name)
    return undefined
  }), ReferenceError)
  assert.deepEqual(names, ['missing'])
})

// Part 4: Give one name a controlled source of data.
type ReadText = (path: string) => string
function pageSize(read: ReadText): number {
  const text = read('page_size.txt').trim()
  const size = Number(text)
  if (!/^[0-9]+$/.test(text) || !Number.isSafeInteger(size)) {
    throw new RangeError('Expected a safe nonnegative integer')
  }
  return size
}

function run(source: string, read: ReadText): number {
  return evaluate(parse(source), name => name === 'size' ? pageSize(read) : undefined)
}

test('swap the reader without changing the expression', () => {
  const paths: string[] = []
  assert.equal(run('size + 2', path => {
    paths.push(path)
    return '50\n'
  }), 52)
  assert.deepEqual(paths, ['page_size.txt'])
  assert.equal(run('size + 2', () => '0'), 2)
  assert.throws(() => run('size', () => '50px'), RangeError)
  assert.throws(() => run('size', () => { throw new Error('Denied') }), /Denied/)
})

test('unknown names cannot trigger arbitrary file reads', () => {
  assert.throws(() => run('tax', () => assert.fail('Unexpected read')), ReferenceError)
})
