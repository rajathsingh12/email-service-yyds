import { Command, CommanderError } from "commander";

import { YydsMailClient } from "./client";
import {
  createClientConfigFromOptions,
  requireAuthConfig,
  type CommonCliOptions,
} from "./cli-auth";

export interface CliIo {
  print: (value: unknown) => void;
  error: (message: string) => void;
}

export interface CliDeps {
  createClient: (options: CommonCliOptions, requireAuth?: boolean) => YydsMailClient;
  io: CliIo;
}

function collectOptions(command: Command): CommonCliOptions {
  const merged: Record<string, unknown> = {};
  let current: Command | null = command;

  while (current) {
    Object.assign(merged, current.opts());
    current = current.parent ?? null;
  }

  return merged as CommonCliOptions;
}

function addCommonOptions(command: Command): Command {
  return command
    .option("--api-key <apiKey>", "Use API key auth")
    .option("--jwt <jwt>", "Use JWT auth")
    .option("--temp-token <token>", "Use temp token auth")
    .option("--base-url <url>", "Override API base URL");
}

function defaultIo(): CliIo {
  return {
    print: (value) => {
      process.stdout.write(`${JSON.stringify(value, null, 2)}\n`);
    },
    error: (message) => {
      process.stderr.write(`${message}\n`);
    },
  };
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
    .action(async (_options, command) => {
      const client = resolved.createClient(collectOptions(command), false);
      resolved.io.print(await client.public.domains());
    });

  const plans = program.command("plans").description("Plan endpoints");
  plans
    .command("list")
    .description("List plans")
    .action(async (_options, command) => {
      const client = resolved.createClient(collectOptions(command), false);
      resolved.io.print(await client.public.plans());
    });

  const pricing = program.command("pricing").description("Pricing endpoints");
  pricing
    .command("show")
    .description("Show pricing")
    .action(async (_options, command) => {
      const client = resolved.createClient(collectOptions(command), false);
      resolved.io.print(await client.public.pricing());
    });

  const stats = program.command("stats").description("Stats endpoints");
  stats
    .command("show")
    .description("Show platform stats")
    .action(async (_options, command) => {
      const client = resolved.createClient(collectOptions(command), false);
      resolved.io.print(await client.public.stats());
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
    .action(async (options, command) => {
      const client = resolved.createClient(collectOptions(command), true);
      resolved.io.print(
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
    .action(async (_options, command) => {
      const client = resolved.createClient(collectOptions(command), true);
      resolved.io.print(await client.accounts.me());
    });

  accounts
    .command("get <id>")
    .description("Get a temp inbox by id")
    .action(async (id, _options, command) => {
      const client = resolved.createClient(collectOptions(command), true);
      resolved.io.print(await client.accounts.get(id));
    });

  accounts
    .command("delete <id>")
    .description("Delete a temp inbox by id")
    .action(async (id, _options, command) => {
      const client = resolved.createClient(collectOptions(command), true);
      await client.accounts.remove(id);
      resolved.io.print({ success: true });
    });

  accounts
    .command("refresh-token")
    .description("Refresh a temp inbox token")
    .requiredOption("--address <address>", "Final temp inbox address")
    .action(async (options, command) => {
      const client = resolved.createClient(collectOptions(command), true);
      resolved.io.print(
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
    .action(async (options, command) => {
      const client = resolved.createClient(collectOptions(command), true);
      resolved.io.print(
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
    .action(async (id, options, command) => {
      const client = resolved.createClient(collectOptions(command), true);
      resolved.io.print(
        await client.messages.get(id, { address: options.address }),
      );
    });

  messages
    .command("mark-read")
    .description("Mark the current mailbox as read")
    .requiredOption("--address <address>", "Inbox address")
    .action(async (options, command) => {
      const client = resolved.createClient(collectOptions(command), true);
      resolved.io.print(
        await client.messages.markRead({ address: options.address }),
      );
    });

  const webhooks = program.command("webhooks").description("Webhook endpoints");
  addCommonOptions(webhooks);

  webhooks
    .command("list")
    .description("List webhooks")
    .action(async (_options, command) => {
      const client = resolved.createClient(collectOptions(command), true);
      resolved.io.print(await client.webhooks.list());
    });

  webhooks
    .command("create")
    .description("Create a webhook")
    .requiredOption("--url <url>", "Webhook callback URL")
    .action(async (options, command) => {
      const client = resolved.createClient(collectOptions(command), true);
      resolved.io.print(await client.webhooks.create({ url: options.url }));
    });

  webhooks
    .command("delete <id>")
    .description("Delete a webhook")
    .action(async (id, _options, command) => {
      const client = resolved.createClient(collectOptions(command), true);
      await client.webhooks.delete(id);
      resolved.io.print({ success: true });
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
