const noComments = {
  create: (context) => ({
    Program() {
      for (const comment of context.sourceCode.getAllComments()) {
        context.report({
          loc: comment.loc,
          message:
            'Comments are banned. Make the code say it with a clearer name or a smaller function. ' +
            "If it is a reason the code can't show, add it to AGENTS.md.",
        })
      }
    },
  }),
}

const nameOf = ({ property, computed }) => (computed ? property.value : property.name)

const banMembers = (isBanned, message) => ({
  create: (context) => ({
    MemberExpression(node) {
      if (isBanned(node, nameOf(node))) context.report({ node, message })
    },
  }),
})

const isIdentifier = (node, name) => node.type === 'Identifier' && node.name === name

const noRawFormat = banMembers(
  (node, name) => /^(toLocale(Date|Time)?String|toFixed)$/.test(name) || isIdentifier(node.object, 'Intl'),
  'Use fmtMoney, fmtDollars, fmtDay or monthLabel from src/lib/format.ts. If none fits, add a helper there.'
)

const noSlicedIso = banMembers(
  ({ object }, name) =>
    /^(slice|split|substring)$/.test(name) &&
    object.type === 'CallExpression' &&
    object.callee.type === 'MemberExpression' &&
    nameOf(object.callee) === 'toISOString',
  'This is the UTC day. Use today() for now, or isoDay() for a stored date, from src/lib/date.ts.'
)

const noRawDateParts = banMembers(
  (node, name) =>
    /^get(UTC)?(Date|Day|Month|FullYear)$/.test(name) || (name === 'UTC' && isIdentifier(node.object, 'Date')),
  'Use the month helpers in src/lib/date.ts, such as currentMonth, monthRange, addMonths or daysInMonth. If none fits, add one there.'
)

export default {
  meta: { name: 'homebase' },
  rules: {
    'no-comments': noComments,
    'no-raw-format': noRawFormat,
    'no-sliced-iso': noSlicedIso,
    'no-raw-date-parts': noRawDateParts,
  },
}
