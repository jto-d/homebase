const message =
  'Comments are banned. Make the code say it with a clearer name or a smaller function. ' +
  "If it is a reason the code can't show, add it to AGENTS.md."

const ban = {
  create: (context) => ({
    Program() {
      for (const comment of context.sourceCode.getAllComments()) context.report({ loc: comment.loc, message })
    },
  }),
}

export default { meta: { name: 'homebase' }, rules: { 'no-comments': ban } }
