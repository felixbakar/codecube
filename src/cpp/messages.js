/**
 * Every message the C++ interpreter can show.
 * Keep them here so wording can change without touching the interpreter.
 * They follow "Line N: " on screen, so they start with a lowercase letter.
 */
const EXAMPLE_FOR = 'for (int i = 0; i < 3; i++)';
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

export const msg = {
  // Lexer
  badCharacter: (c) => `the character ${c} doesn't belong here.`,
  colon: () => 'C++ doesn\'t use a colon ( : ) like this. Did you mean a semicolon ( ; ) or a brace ( { )?',

  // Parser
  missingSemicolon: () => 'there is no semicolon ( ; ) at the end of the line.',
  extraParen: () => 'there is one closing parenthesis ) too many.',
  missingCloseParen: () => 'a closing parenthesis ) is missing.',
  missingOpenParen: (word) => `an opening parenthesis ( is missing after ${word}.`,
  codeEndsEarly: () => 'the code ends too early. Something is missing.',
  unexpected: (t) => `${t} doesn't belong here.`,
  missingBefore: (t) => `something is missing before ${t}`,
  variableNeedsName: (type) => `the variable needs a name after ${type}.`,
  voidVariable: () => 'void means "nothing", so a variable can\'t be void. Did you mean int?',
  constNeedsType: () => 'const goes before a type, for example const int size = 5;',
  constNeedsValue: (v) => `${v} is const, so it needs its value right away, for example const int ${v} = 5;`,
  missingCloseBracket: () => 'a closing bracket ] is missing.',
  arrayNeedsSize: (v) => `the list ${v} needs a size, for example int ${v}[5];`,
  arrayNeedsBraces: (v) => `the values of a list go inside braces, for example int ${v}[3] = {1, 2, 3};`,
  missingCloseBrace: () => 'a closing brace } is missing after the list of values.',
  cannotChange: () => 'only a variable can be changed with =.',
  assignInCondition: () => 'one = sets a value. To compare, use two: ==',
  semicolonAfterHeader: (word) => `the semicolon right after ${word} ( … ) makes it do nothing. Remove it.`,
  nothingAfter: (word) => `there is no code after ${word}.`,
  unclosedBrace: () => 'the brace { opened here is never closed. A } is missing.',
  extraBrace: () => 'there is one } too many.',
  forParts: () => `a for loop has three parts with semicolons between them: ${EXAMPLE_FOR}`,
  elseWithoutIf: () => 'else has to come right after an if.',
  switchNeedsBrace: () => 'a { is missing after switch ( … ).',
  switchNeedsCase: () => 'the code inside a switch has to come after a case, for example case RED:',
  caseOutside: (word) => `${word} only works inside a switch.`,
  caseNeedsColon: (label) => `there is no colon ( : ) after ${label}.`,
  unknownWord: (w, hint) => `${w} isn't a word C++ knows.${hint}`,
  functionNeedsType: (name) => `${name} looks like a function, but its type is missing. Write void ${name}( … ) if it doesn't answer with a value.`,
  functionNeedsBrace: (name) => `a { is missing after ${name}( … ).`,
  functionInside: (name) => `${name} is defined inside something else. Move the function to the top of the code.`,
  parameterForm: () => 'every parameter needs a type and a name, for example int steps.',

  // Analyzer (what a real compiler would complain about)
  notDeclared: (v, hint) => `${v} hasn't been declared.${hint || ` Write the type first, for example int ${v} = 0;`}`,
  alreadyDeclared: (v) => `${v} already exists. To change it, write ${v} = … without the type.`,
  shadowsItself: (v, type) => `${type} creates a new variable that is also called ${v}. Remove ${type} to change the one you already have.`,
  isConst: (v) => `${v} is const, so it can't be changed.`,
  isList: (v) => `${v} is a list. Pick one value from it with brackets, for example ${v}[0].`,
  isNotList: (v) => `${v} is a single value, not a list, so it can't be used with [ ].`,
  tooManyValues: (v, size) => `${v} has room for ${plural(size, 'value')}, but gets more.`,
  constantName: (v) => `${v} is a word the game already uses. Pick another name.`,
  missingCallParens: (name) => `the parentheses are missing. Write ${name}()`,
  unknownFunction: (name, hint) => `there is no command called ${name}.${hint}`,
  tooManyArgs: (name, want) => want
    ? `${name} takes ${plural(want, 'value')}, but got more.`
    : `${name} doesn't take a value. Leave the parentheses empty: ${name}()`,
  tooFewArgs: (name, want) => `${name} needs ${plural(want, 'value')} in its parentheses, for example ${name}(${Array(want).fill(3).join(', ')}).`,
  usedBeforeDefined: (name) => `${name} is used before it exists. Move the function above this line.`,
  voidAsValue: (name) => `${name}() doesn't answer with a value, so it can't be used here.`,
  functionExists: (name) => `${name} already exists. Pick another name.`,
  missingReturn: (name, type) => `${name} promises to answer with ${type}, but it has no return.`,
  returnValueInVoid: (name) => `${name} is void, so it can't answer with a value. Change void to int, or remove the value.`,
  returnNeedsValue: (name, type) => `${name} should answer with ${type}. Write a value after return.`,
  loopWordOutside: (word) => `${word} only works inside a loop${word === 'break' ? ' or a switch' : ''}.`,
  caseTwice: (label) => `case ${label} is already in this switch.`,
  caseNotConstant: () => 'a case needs a fixed value, like a number or RED. Variables don\'t work here.',
  switchOnDecimal: () => 'switch only works with whole numbers.',

  // Runtime
  noValueYet: (v) => `${v} has no value yet. Give it one, for example int ${v} = 0;`,
  outsideList: (v, index, size) => `${v}[${index}] doesn't exist. ${v} has ${plural(size, 'value')}, numbered 0 to ${size - 1}.`,
  badListSize: (v) => `the size of ${v} has to be 1 or more.`,
  noValueInList: (v, index) => `${v}[${index}] has no value yet.`,
  divideByZero: () => 'you can\'t divide by zero.',
  endless: (why) => (why ? `this loop never ends, because ${why}.` : 'the program never ends, so it was stopped.'),
  tooDeep: (name) => `${name} calls itself too many times.`,
  noReturnReached: (name) => `${name} finished without reaching a return.`,

  // "Did you mean"
  didYouMean: (word) => ` Did you mean ${word}?`,
  caseMatters: () => ' C++ cares about upper and lower case.',
};
