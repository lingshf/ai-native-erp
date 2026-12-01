import { z } from "zod";
import {
  accountAtQuerySchema,
  accountCodeSchema,
  accountCommandSchema,
  accountSchema,
  accountsPageSchema,
  accountsQuerySchema,
  companiesPageSchema,
  companiesQuerySchema,
  companyInputSchema,
  companySchema,
  periodCommandSchema,
  periodSchema,
  periodsPageSchema,
  periodsQuerySchema,
} from "../master-data.ts";

const schemas = {
  CompanyInput: companyInputSchema,
  Company: companySchema,
  CompaniesPage: companiesPageSchema,
  AccountCommand: accountCommandSchema,
  Account: accountSchema,
  AccountsPage: accountsPageSchema,
  PeriodCommand: periodCommandSchema,
  Period: periodSchema,
  PeriodsPage: periodsPageSchema,
};
function operation(id: string, result: string, query?: z.ZodObject, body?: string, status = 200) {
  const json = query ? z.toJSONSchema(query) : undefined;
  const ref = (name: string) => ({
    content: { "application/json": { schema: { $ref: `#/components/schemas/${name}` } } },
  });
  return {
    operationId: id,
    ...(json
      ? {
          parameters: Object.entries(json.properties ?? {}).map(([name, schema]) => ({
            name,
            in: "query",
            required: json.required?.includes(name) ?? false,
            schema,
          })),
        }
      : {}),
    ...(body ? { requestBody: { required: true, ...ref(body) } } : {}),
    responses: {
      [status]: {
        description: "Local master data. Writes use revision CAS and append configuration history.",
        ...ref(result),
      },
      ...Object.fromEntries(
        [400, 403, 404, 405, 409, 415, 500, 503].map((code) => [
          code,
          { description: "Explicit safe error.", ...ref("ErrorResponse") },
        ]),
      ),
    },
  };
}
const history = operation("getAccountAt", "Account", accountAtQuerySchema);
export const masterDataOpenApi = {
  paths: {
    "/api/v1/companies": {
      get: operation("listCompanies", "CompaniesPage", companiesQuerySchema),
      post: operation("createCompany", "Company", undefined, "CompanyInput", 201),
    },
    "/api/v1/accounts": {
      get: operation("listAccounts", "AccountsPage", accountsQuerySchema),
      post: operation("createAccount", "Account", undefined, "AccountCommand", 201),
      put: operation("updateAccount", "Account", undefined, "AccountCommand"),
    },
    "/api/v1/accounts/{code}": {
      get: {
        ...history,
        parameters: [
          { name: "code", in: "path", required: true, schema: z.toJSONSchema(accountCodeSchema) },
          ...(history.parameters ?? []),
        ],
      },
    },
    "/api/v1/periods": {
      get: operation("listPeriods", "PeriodsPage", periodsQuerySchema),
      put: operation("updatePeriod", "Period", undefined, "PeriodCommand"),
    },
  },
  schemas: Object.fromEntries(
    Object.entries(schemas).map(([name, schema]) => [name, z.toJSONSchema(schema)]),
  ),
};
