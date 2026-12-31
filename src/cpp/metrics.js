/**
 * Facts about a program that the levels use for their rules and stars.
 */
const CHILD_KEYS = ['body', 'then', 'otherwise', 'init', 'test', 'update', 'value', 'left', 'right', 'args', 'functions', 'cases', 'label', 'index', 'size', 'values', 'target'];

function walk(node, visit) {
  if (Array.isArray(node)) { node.forEach((child) => walk(child, visit)); return; }
  if (!node || typeof node !== 'object') return;
  if (node.type) visit(node);
  for (const key of CHILD_KEYS) if (node[key] && typeof node[key] === 'object') walk(node[key], visit);
}

export function measure(program) {
  const calls = {};
  const uses = new Set();
  let statements = 0;

  // The init and update parts of a for loop belong to the loop itself.
  const partOfFor = new Set();
  const loops = [];
  const counted = ['Expression', 'Declare', 'DeclareList', 'Assign', 'If', 'While', 'For', 'Return', 'Switch', 'Break', 'Continue', 'Function'];

  walk({ body: program.body, functions: program.functions }, (node) => {
    if (node.type === 'For') [node.init, node.update, ...(node.init?.body ?? [])].forEach((part) => partOfFor.add(part));
    if (counted.includes(node.type) && !partOfFor.has(node)) statements++;
    if (node.type === 'Call') calls[node.name] = (calls[node.name] ?? 0) + 1;
    if (node.type === 'For' || node.type === 'While') {
      uses.add('loop').add(node.type.toLowerCase());
      loops.push(node);
    }
    if (node.type === 'Switch' || node.type === 'Break') uses.add(node.type.toLowerCase());
    if (node.type === 'If') { uses.add('if'); if (node.otherwise) uses.add(node.otherwise.type === 'If' ? 'else if' : 'else'); }
    if (node.type === 'Declare' && !partOfFor.has(node)) uses.add('variable');
    if (node.type === 'Declare' && node.varType === 'bool') uses.add('bool');
    if (node.type === 'DeclareList') uses.add('variable').add('list');
    if (node.type === 'Binary' && ['&&', '||'].includes(node.op)) uses.add('logic');
    if (node.type === 'Return' && node.value) uses.add('return');
    if (node.type === 'Function' && node.name === 'loop') uses.add('board');
    if (node.type === 'Function' && !['main', 'setup', 'loop'].includes(node.name)) { uses.add('function'); if (node.params.length) uses.add('parameter'); }
  });

  for (const loop of loops) walk(loop.body, (node) => { if (node.type === 'For' || node.type === 'While') uses.add('nested'); });

  return { calls, uses, statements };
}
