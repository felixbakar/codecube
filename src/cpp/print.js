/** Turns an expression from the parser back into code, for messages and explanations. */
export function print(node) {
  switch (node.type) {
    case 'Literal': return String(node.value);
    case 'Name': return node.name;
    case 'Element': return `${node.name}[${print(node.index)}]`;
    case 'Call': return `${node.name}(${node.args.map(print).join(', ')})`;
    case 'Unary': return `${node.op}${node.value.type === 'Binary' ? `(${print(node.value)})` : print(node.value)}`;
    case 'Binary': {
      const side = (child) => (child.type === 'Binary' && RANK[child.op] < RANK[node.op] ? `(${print(child)})` : print(child));
      return `${side(node.left)} ${node.op} ${side(node.right)}`;
    }
    default: return '…';
  }
}
const RANK = { '||': 1, '&&': 2, '==': 3, '!=': 3, '<': 4, '>': 4, '<=': 4, '>=': 4, '+': 5, '-': 5, '*': 6, '/': 6, '%': 6 };

/** Indents code by its braces. Case labels in a switch get one step, and what follows them one more. */
export function format(code) {
  let depth = 0;
  const switches = []; // depth of every open switch
  return code.split('\n').map((raw) => {
    const line = raw.trim();
    if (line.startsWith('}')) {
      depth--;
      if (switches.at(-1) === depth) switches.pop();
    }
    const isCase = /^(case\b|default\s*:)/.test(line);
    const inSwitch = switches.filter((at) => at < depth).length;
    const text = line ? '  '.repeat(Math.max(depth + inSwitch - (isCase ? 1 : 0), 0)) + line : '';
    if (/^switch\b.*\{$/.test(line)) switches.push(depth);
    if (line.endsWith('{')) depth++;
    return text;
  }).join('\n');
}
