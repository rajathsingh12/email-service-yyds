import { Command, CommanderError } from "commander";

import { YydsMailClient } from "./client";
import {
  createClientConfigFromOptions,
  requireAuthConfig,
  type CommonCliOptions,
} from "./cli-auth";

export interface CliIo {
  print: (value: string) => void;
  error: (message: string) => void;
}

export interface CliDeps {
  createClient: (options: CommonCliOptions, requireAuth?: boolean) => YydsMailClient;
  io: CliIo;
}

function collectOptions(command: Command): CommonCliOptions {
  const chain: Command[] = [];
  let current: Command | null = command;

  while (current) {
    chain.unshift(current);
    current = current.parent ?? null;
  }

  const merged: Record<string, unknown> = {};

  for (const item of chain) {
    for (const [key, value] of Object.entries(item.opts())) {
      if (value === undefined) {
        continue;
      }

      if (typeof value === "boolean" && value === false) {
        if (!(key in merged)) {
          merged[key] = value;
        }
        continue;
      }

      if (Array.isArray(value) && value.length === 0) {
        if (!(key in merged)) {
          merged[key] = value;
        }
        continue;
      }

      merged[key] = value;
    }
  }

  return merged as CommonCliOptions;
}

function addCommonOptions(command: Command): Command {
  return command
    .option("--api-key <apiKey>", "Use API key auth")
    .option("--jwt <jwt>", "Use JWT auth")
    .option("--temp-token <token>", "Use temp token auth")
    .option("--json", "Print compact JSON output")
    .option("--raw", "Print raw output when possible")
    .option("--base-url <url>", "Override API base URL");
}

function defaultIo(): CliIo {
  return {
    print: (value) => {
      process.stdout.write(`${value}\n`);
    },
    error: (message) => {
      process.stderr.write(`${message}\n`);
    },
  };
}

function formatValue(value: unknown, options: CommonCliOptions): string {
  if (options.raw) {
    if (typeof value === "string") {
      return value;
    }
    if (
      value === null ||
      typeof value === "number" ||
      typeof value === "boolean" ||
      typeof value === "bigint"
    ) {
      return String(value);
    }
    return JSON.stringify(value);
  }

  if (options.json) {
    return JSON.stringify(value);
  }

  return JSON.stringify(value, null, 2);
}

function emitValue(
  resolved: CliDeps,
  command: Command,
  value: unknown,
): void {
  resolved.io.print(formatValue(value, collectOptions(command)));
}

function parseBooleanFlag(value: string): boolean {
  if (value === "true") return true;
  if (value === "false") return false;
  throw new Error("Boolean options must be either true or false");
}

function collectString(
  value: string,
  previous: string[] = [],
): string[] {
  return [...previous, value];
}

const COMPLETION_TREE: Record<string, string[]> = {
  domains: ["list"],
  plans: ["list"],
  pricing: ["show"],
  stats: ["show"],
  accounts: ["create", "me", "get", "delete", "refresh-token"],
  messages: ["list", "get", "mark-read", "delete"],
  webhooks: ["list", "create", "update", "delete"],
  completion: ["bash", "zsh", "fish"],
};

function generateCompletionScript(shell: string): string {
  const topLevel = Object.keys(COMPLETION_TREE).join(" ");
  const cases = Object.entries(COMPLETION_TREE)
    .map(
      ([name, subs]) =>
        `    ${name})\n      COMPREPLY=( $(compgen -W "${subs.join(" ")}" -- "$cur") )\n      return 0\n      ;;`,
    )
    .join("\n");

  if (shell === "bash") {
    return `# bash completion for yyds
_yyds_completion() {
  local cur prev
  COMPREPLY=()
  cur="\${COMP_WORDS[COMP_CWORD]}"
  prev="\${COMP_WORDS[1]}"

  if [[ \${COMP_CWORD} -eq 1 ]]; then
    COMPREPLY=( $(compgen -W "${topLevel}" -- "$cur") )
    return 0
  fi

  case "$prev" in
${cases}
  esac
}
complete -F _yyds_completion yyds`;
  }

  if (shell === "zsh") {
    return `#compdef yyds

_yyds() {
  local -a commands
  commands=(${topLevel})

  if (( CURRENT == 2 )); then
    _describe 'command' commands
    return
  fi

  case "$words[2]" in
${Object.entries(COMPLETION_TREE)
  .map(
    ([name, subs]) =>
      `    ${name})\n      _describe 'subcommand' '(${subs.join(" ")})'\n      ;;`,
  )
  .join("\n")}
  esac
}

_yyds "$@"`;
  }

  if (shell === "fish") {
    const rootCommands = Object.keys(COMPLETION_TREE)
      .map((name) => `complete -c yyds -n '__fish_use_subcommand' -a '${name}'`)
      .join("\n");
    const subCommands = Object.entries(COMPLETION_TREE)
      .flatMap(([name, subs]) =>
        subs.map(
          (sub) =>
            `complete -c yyds -n '__fish_seen_subcommand_from ${name}' -a '${sub}'`,
        ),
      )
      .join("\n");

    return `# fish completion for yyds
${rootCommands}
${subCommands}`;
  }

  throw new Error("Unsupported shell. Use bash, zsh, or fish.");
}

function defaultDeps(): CliDeps {
  return {
    createClient: (options, requireAuth = false) => {
      const config = requireAuth
        ? requireAuthConfig(options)
        : createClientConfigFromOptions(options);
      return new YydsMailClient(config);
    },
    io: defaultIo(),
  };
}

export function createCliProgram(deps: Partial<CliDeps> = {}): Command {
  const resolved = { ...defaultDeps(), ...deps };

  const program = new Command();
  program
    .name("yyds")
    .description("CLI for the YYDS Mail API")
    .showHelpAfterError()
    .exitOverride()
    .version("0.1.0");

  addCommonOptions(program);

  const domains = program.command("domains").description("Public domain endpoints");
  domains
    .command("list")
    .description("List public domains")
    .option("--api-key <apiKey>", "Use API key auth")
    .option("--jwt <jwt>", "Use JWT auth")
    .option("--temp-token <token>", "Use temp token auth")
    .option("--json", "Print compact JSON output")
    .option("--raw", "Print raw output when possible")
    .option("--base-url <url>", "Override API base URL")
    .action(async (_options, command) => {
      const client = resolved.createClient(collectOptions(command), false);
      emitValue(resolved, command, await client.public.domains());
    });

  const plans = program.command("plans").description("Plan endpoints");
  plans
    .command("list")
    .description("List plans")
    .option("--api-key <apiKey>", "Use API key auth")
    .option("--jwt <jwt>", "Use JWT auth")
    .option("--temp-token <token>", "Use temp token auth")
    .option("--json", "Print compact JSON output")
    .option("--raw", "Print raw output when possible")
    .option("--base-url <url>", "Override API base URL")
    .action(async (_options, command) => {
      const client = resolved.createClient(collectOptions(command), false);
      emitValue(resolved, command, await client.public.plans());
    });

  const pricing = program.command("pricing").description("Pricing endpoints");
  pricing
    .command("show")
    .description("Show pricing")
    .option("--api-key <apiKey>", "Use API key auth")
    .option("--jwt <jwt>", "Use JWT auth")
    .option("--temp-token <token>", "Use temp token auth")
    .option("--json", "Print compact JSON output")
    .option("--raw", "Print raw output when possible")
    .option("--base-url <url>", "Override API base URL")
    .action(async (_options, command) => {
      const client = resolved.createClient(collectOptions(command), false);
      emitValue(resolved, command, await client.public.pricing());
    });

  const stats = program.command("stats").description("Stats endpoints");
  stats
    .command("show")
    .description("Show platform stats")
    .option("--api-key <apiKey>", "Use API key auth")
    .option("--jwt <jwt>", "Use JWT auth")
    .option("--temp-token <token>", "Use temp token auth")
    .option("--json", "Print compact JSON output")
    .option("--raw", "Print raw output when possible")
    .option("--base-url <url>", "Override API base URL")
    .action(async (_options, command) => {
      const client = resolved.createClient(collectOptions(command), false);
      emitValue(resolved, command, await client.public.stats());
    });

  const accounts = program.command("accounts").description("Temporary inbox endpoints");
  addCommonOptions(accounts);

  accounts
    .command("create")
    .description("Create a temporary inbox")
    .requiredOption("--address <address>", "Local part or legacy address value")
    .option("--domain <domain>", "Domain name")
    .option("--local-part <localPart>", "Preferred localPart field")
    .option("--subdomain <subdomain>", "Pinned wildcard child domain")
    .option("--api-key <apiKey>", "Use API key auth")
    .option("--jwt <jwt>", "Use JWT auth")
    .option("--temp-token <token>", "Use temp token auth")
    .option("--json", "Print compact JSON output")
    .option("--raw", "Print raw output when possible")
    .option("--base-url <url>", "Override API base URL")
    .action(async (options, command) => {
      const client = resolved.createClient(collectOptions(command), true);
      emitValue(
        resolved,
        command,
        await client.accounts.createTemporary({
          address: options.address,
          domain: options.domain,
          localPart: options.localPart,
          subdomain: options.subdomain,
        }),
      );
    });

  accounts
    .command("me")
    .description("Get the current temp inbox profile")
    .option("--api-key <apiKey>", "Use API key auth")
    .option("--jwt <jwt>", "Use JWT auth")
    .option("--temp-token <token>", "Use temp token auth")
    .option("--json", "Print compact JSON output")
    .option("--raw", "Print raw output when possible")
    .option("--base-url <url>", "Override API base URL")
    .action(async (_options, command) => {
      const client = resolved.createClient(collectOptions(command), true);
      emitValue(resolved, command, await client.accounts.me());
    });

  accounts
    .command("get <id>")
    .description("Get a temp inbox by id")
    .option("--api-key <apiKey>", "Use API key auth")
    .option("--jwt <jwt>", "Use JWT auth")
    .option("--temp-token <token>", "Use temp token auth")
    .option("--json", "Print compact JSON output")
    .option("--raw", "Print raw output when possible")
    .option("--base-url <url>", "Override API base URL")
    .action(async (id, _options, command) => {
      const client = resolved.createClient(collectOptions(command), true);
      emitValue(resolved, command, await client.accounts.get(id));
    });

  accounts
    .command("delete <id>")
    .description("Delete a temp inbox by id")
    .option("--api-key <apiKey>", "Use API key auth")
    .option("--jwt <jwt>", "Use JWT auth")
    .option("--temp-token <token>", "Use temp token auth")
    .option("--json", "Print compact JSON output")
    .option("--raw", "Print raw output when possible")
    .option("--base-url <url>", "Override API base URL")
    .action(async (id, _options, command) => {
      const client = resolved.createClient(collectOptions(command), true);
      await client.accounts.remove(id);
      emitValue(resolved, command, { success: true });
    });

  accounts
    .command("refresh-token")
    .description("Refresh a temp inbox token")
    .requiredOption("--address <address>", "Final temp inbox address")
    .option("--api-key <apiKey>", "Use API key auth")
    .option("--jwt <jwt>", "Use JWT auth")
    .option("--temp-token <token>", "Use temp token auth")
    .option("--json", "Print compact JSON output")
    .option("--raw", "Print raw output when possible")
    .option("--base-url <url>", "Override API base URL")
    .action(async (options, command) => {
      const client = resolved.createClient(collectOptions(command), true);
      emitValue(
        resolved,
        command,
        await client.accounts.refreshTempToken(options.address),
      );
    });

  const messages = program.command("messages").description("Message endpoints");
  addCommonOptions(messages);

  messages
    .command("list")
    .description("List messages for an inbox")
    .requiredOption("--address <address>", "Inbox address")
    .option("--limit <limit>", "Limit message count", Number)
    .option("--api-key <apiKey>", "Use API key auth")
    .option("--jwt <jwt>", "Use JWT auth")
    .option("--temp-token <token>", "Use temp token auth")
    .option("--json", "Print compact JSON output")
    .option("--raw", "Print raw output when possible")
    .option("--base-url <url>", "Override API base URL")
    .action(async (options, command) => {
      const client = resolved.createClient(collectOptions(command), true);
      emitValue(
        resolved,
        command,
        await client.messages.list({
          address: options.address,
          limit: options.limit,
        }),
      );
    });

  messages
    .command("get <id>")
    .description("Get a message by id")
    .requiredOption("--address <address>", "Inbox address")
    .option("--api-key <apiKey>", "Use API key auth")
    .option("--jwt <jwt>", "Use JWT auth")
    .option("--temp-token <token>", "Use temp token auth")
    .option("--json", "Print compact JSON output")
    .option("--raw", "Print raw output when possible")
    .option("--base-url <url>", "Override API base URL")
    .action(async (id, options, command) => {
      const client = resolved.createClient(collectOptions(command), true);
      emitValue(
        resolved,
        command,
        await client.messages.get(id, { address: options.address }),
      );
    });

  messages
    .command("mark-read")
    .description("Mark the current mailbox as read")
    .requiredOption("--address <address>", "Inbox address")
    .option("--api-key <apiKey>", "Use API key auth")
    .option("--jwt <jwt>", "Use JWT auth")
    .option("--temp-token <token>", "Use temp token auth")
    .option("--json", "Print compact JSON output")
    .option("--raw", "Print raw output when possible")
    .option("--base-url <url>", "Override API base URL")
    .action(async (options, command) => {
      const client = resolved.createClient(collectOptions(command), true);
      emitValue(
        resolved,
        command,
        await client.messages.markRead({ address: options.address }),
      );
    });

  messages
    .command("delete <id>")
    .description("Delete a message by id")
    .requiredOption("--address <address>", "Inbox address")
    .option("--api-key <apiKey>", "Use API key auth")
    .option("--jwt <jwt>", "Use JWT auth")
    .option("--temp-token <token>", "Use temp token auth")
    .option("--json", "Print compact JSON output")
    .option("--raw", "Print raw output when possible")
    .option("--base-url <url>", "Override API base URL")
    .action(async (id, options, command) => {
      const client = resolved.createClient(collectOptions(command), true);
      await client.messages.delete(id, { address: options.address });
      emitValue(resolved, command, { success: true });
    });

  const webhooks = program.command("webhooks").description("Webhook endpoints");
  addCommonOptions(webhooks);

  webhooks
    .command("list")
    .description("List webhooks")
    .option("--api-key <apiKey>", "Use API key auth")
    .option("--jwt <jwt>", "Use JWT auth")
    .option("--temp-token <token>", "Use temp token auth")
    .option("--json", "Print compact JSON output")
    .option("--raw", "Print raw output when possible")
    .option("--base-url <url>", "Override API base URL")
    .action(async (_options, command) => {
      const client = resolved.createClient(collectOptions(command), true);
      emitValue(resolved, command, await client.webhooks.list());
    });

  webhooks
    .command("create")
    .description("Create a webhook")
    .requiredOption("--url <url>", "Webhook callback URL")
    .option("--api-key <apiKey>", "Use API key auth")
    .option("--jwt <jwt>", "Use JWT auth")
    .option("--temp-token <token>", "Use temp token auth")
    .option("--json", "Print compact JSON output")
    .option("--raw", "Print raw output when possible")
    .option("--base-url <url>", "Override API base URL")
    .action(async (options, command) => {
      const client = resolved.createClient(collectOptions(command), true);
      emitValue(
        resolved,
        command,
        await client.webhooks.create({ url: options.url }),
      );
    });

  webhooks
    .command("update <id>")
    .description("Update a webhook")
    .option("--url <url>", "Webhook callback URL")
    .option(
      "--is-active <value>",
      "Set webhook active status (true or false)",
      parseBooleanFlag,
    )
    .option(
      "--event <event>",
      "Add an event value, repeat to provide multiple events",
      collectString,
      [],
    )
    .option("--api-key <apiKey>", "Use API key auth")
    .option("--jwt <jwt>", "Use JWT auth")
    .option("--temp-token <token>", "Use temp token auth")
    .option("--json", "Print compact JSON output")
    .option("--raw", "Print raw output when possible")
    .option("--base-url <url>", "Override API base URL")
    .action(async (id, options, command) => {
      const client = resolved.createClient(collectOptions(command), true);
      const payload: Record<string, unknown> = {};

      if (options.url) payload.url = options.url;
      if (typeof options.isActive === "boolean") payload.isActive = options.isActive;
      if (Array.isArray(options.event) && options.event.length > 0) {
        payload.events = options.event;
      }

      if (Object.keys(payload).length === 0) {
        throw new Error(
          "Provide at least one update field: --url, --is-active, or --event.",
        );
      }

      emitValue(
        resolved,
        command,
        await client.webhooks.update(id, payload),
      );
    });

  webhooks
    .command("delete <id>")
    .description("Delete a webhook")
    .option("--api-key <apiKey>", "Use API key auth")
    .option("--jwt <jwt>", "Use JWT auth")
    .option("--temp-token <token>", "Use temp token auth")
    .option("--json", "Print compact JSON output")
    .option("--raw", "Print raw output when possible")
    .option("--base-url <url>", "Override API base URL")
    .action(async (id, _options, command) => {
      const client = resolved.createClient(collectOptions(command), true);
      await client.webhooks.delete(id);
      emitValue(resolved, command, { success: true });
    });

  program
    .command("completion <shell>")
    .description("Generate shell completion script (bash, zsh, or fish)")
    .option("--api-key <apiKey>", "Use API key auth")
    .option("--jwt <jwt>", "Use JWT auth")
    .option("--temp-token <token>", "Use temp token auth")
    .option("--json", "Print compact JSON output")
    .option("--raw", "Print raw output when possible")
    .option("--base-url <url>", "Override API base URL")
    .action((shell, _options, command) => {
      emitValue(resolved, command, generateCompletionScript(shell));
    });

  return program;
}

export async function runCli(
  argv: string[],
  deps: Partial<CliDeps> = {},
): Promise<number> {
  const resolved = { ...defaultDeps(), ...deps };
  const program = createCliProgram(resolved);

  try {
    await program.parseAsync(argv);
    return 0;
  } catch (error) {
    if (error instanceof CommanderError) {
      if (typeof error.code === "string" && error.code.startsWith("commander.help")) {
        return 0;
      }

      if (error.code !== "commander.helpDisplayed") {
        resolved.io.error(error.message);
      }
      return error.exitCode || 1;
    }

    const message =
      error instanceof Error ? error.message : "Unknown CLI execution error";
    resolved.io.error(message);
    return 1;
  }
}
