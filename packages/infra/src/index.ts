import type { RuntimeInfo, RuntimeInfoPort } from "@erp/core/application";

export interface RuntimeEnvironment {
  readonly ERP_PROFILE?: string;
  readonly ERP_HOST?: string;
  readonly ERP_PORT?: string;
}

export interface RuntimeConfiguration {
  readonly profile: "local";
  readonly host: "127.0.0.1" | "::1";
  readonly port: number;
}

/** Static, safe diagnostic: names the setting and its allowed values, never the configured value. */
export type ConfigurationDiagnostic = {
  readonly setting: string;
  readonly allowed: readonly string[];
};

export class RuntimeConfigurationError extends Error {
  readonly diagnostic: ConfigurationDiagnostic | undefined;
  constructor(diagnostic?: ConfigurationDiagnostic) {
    super("Invalid Local runtime configuration");
    this.name = "RuntimeConfigurationError";
    this.diagnostic = diagnostic;
  }
}

export function parseRuntimeConfiguration(
  environment: RuntimeEnvironment = {},
  options: { readonly allowPortZero?: boolean } = {},
): RuntimeConfiguration {
  const profile = environment.ERP_PROFILE === undefined ? "local" : environment.ERP_PROFILE;
  const host = environment.ERP_HOST === undefined ? "127.0.0.1" : environment.ERP_HOST;
  const text = environment.ERP_PORT === undefined ? "4180" : environment.ERP_PORT;
  if (
    profile !== "local" ||
    (host !== "127.0.0.1" && host !== "::1") ||
    typeof text !== "string" ||
    !/^[0-9]+$/.test(text)
  ) {
    throw new RuntimeConfigurationError();
  }
  const port = Number(text);
  if (
    !Number.isSafeInteger(port) ||
    port < (options.allowPortZero === true ? 0 : 1) ||
    port > 65535 ||
    port === 4173
  ) {
    throw new RuntimeConfigurationError();
  }
  return Object.freeze({ profile, host, port });
}

export type AiProvider = "copilot" | "demo";
/** D849: unset/empty keeps the copilot default; anything but copilot or demo stops startup. */
export function parseAiProvider(value: string | undefined): AiProvider {
  if (value === undefined || value === "" || value === "copilot") return "copilot";
  if (value === "demo") return "demo";
  throw new RuntimeConfigurationError({ setting: "AI_PROVIDER", allowed: ["copilot", "demo"] });
}

export class LocalRuntimeInfo implements RuntimeInfoPort {
  private readonly configuration: RuntimeConfiguration;
  private readonly data: RuntimeInfo["data"];

  constructor(configuration: RuntimeConfiguration, data: RuntimeInfo["data"] = "unconfigured") {
    this.data = data;
    this.configuration = parseRuntimeConfiguration(
      {
        ERP_PROFILE: configuration.profile,
        ERP_HOST: configuration.host,
        ERP_PORT: String(configuration.port),
      },
      { allowPortZero: true },
    );
  }

  getRuntimeInfo(): RuntimeInfo {
    return {
      service: "ai-native-erp",
      profile: this.configuration.profile,
      data: this.data,
    };
  }
}
