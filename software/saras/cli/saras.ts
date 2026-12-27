// The command-line tool an AI agent runs with the key to a board it was given (decision 0160): one file, built by scripts/build.ts
// and handed over by the server at /agent/saras.mjs. It needs Node.js 20 and nothing else.
import { parseArgs } from 'node:util';
import { Said } from './asking.ts';
import { COMMANDS } from './commands.ts';

async function answer(args: string[]): Promise<string> {
  const { values, positionals: [command = 'help', ...words] } = parseArgs({
    args, allowPositionals: true,
    options: { json: { type: 'boolean', default: false }, full: { type: 'boolean', default: false }, most: { type: 'string' }, help: { type: 'boolean', short: 'h', default: false } },
  });
  const run = Object.hasOwn(COMMANDS, command) ? COMMANDS[command] : undefined;
  if (!run) throw new Said(`No such command: ${command}. "help" tells them.`);
  return (values.help ? COMMANDS.help! : run)({ words, full: values.full, json: values.json, most: values.most });
}

try {
  process.stdout.write(`${await answer(process.argv.slice(2))}\n`);
} catch (error) {
  process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
  process.exitCode = 1;
}
