const DIRECTIVES = [
  /^\s*eslint-(disable|enable)(-next-line|-line)?\s+\S/,
  /^\s*@ts-expect-error\b/,
  /^\/\s*<reference\s/,
  /^\*?\s*@jest-environment\s+\S/,
];

function isDirective(comment) {
  return comment.type === 'Shebang' || DIRECTIVES.some((pattern) => pattern.test(comment.value));
}

module.exports = {
  meta: {
    type: 'suggestion',
    docs: { description: 'Code carries no comments; only tool directives are allowed (AGENTS.md, Rules).' },
    schema: [],
    messages: {
      comment:
        'No comments in code. Put the intent in names, types, small functions or tests; only tool directives are allowed.',
    },
  },
  create(context) {
    return {
      Program() {
        for (const comment of context.sourceCode.getAllComments()) {
          if (!isDirective(comment)) context.report({ loc: comment.loc, messageId: 'comment' });
        }
      },
    };
  },
};
