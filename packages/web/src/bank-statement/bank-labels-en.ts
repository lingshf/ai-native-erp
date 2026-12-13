// FG26-A (D1177, D1178): the bank statements page's English text, downloaded with its lazy chunk.
// The Chinese text is bank-labels.ts; the entry adds only `shell.bankStatements`.
export const bankEn = {
  "bankStatement.title": "Bank statements",
  "bankStatement.description":
    "Register bank accounts and import bank statements (canonical CSV v1), each following the last. An imported statement is never edited; void the latest one and import it again under a new number.",
  "bankStatement.teachingTitle": "Teaching note",
  "bankStatement.teaching":
    "A statement's opening plus all its lines equals its closing. The first statement's opening equals the ledger balance before its start date; each later one opens at the previous closing.",
  "bankStatement.back": "Back to the list",
  "bankStatement.invalidId": "This is not a valid statement id.",
  "bankStatement.notFound": "This statement does not exist.",
  "bankStatement.loadFailed": "Loading failed.",
  "bankStatement.account": "Bank account",
  "bankStatement.accountOption": "{name} (account {accountCode})",
  "bankStatement.chooseAccount": "Choose an account",
  "bankStatement.register": "Register a bank account",
  "bankStatement.registerHint":
    "One bank account per cash ledger account: asset, cash group, general purpose, active.",
  "bankStatement.accountCode": "Ledger account code",
  "bankStatement.accountName": "Account name",
  "bankStatement.registerSubmit": "Register",
  "bankStatement.noAccounts": "No bank account is registered yet.",
  "bankStatement.list": "Statements",
  "bankStatement.none": "This account has no statements yet.",
  "bankStatement.loadMore": "Load more",
  "bankStatement.import": "Import",
  "bankStatement.column.number": "Number",
  "bankStatement.column.period": "Period",
  "bankStatement.column.opening": "Opening",
  "bankStatement.column.closing": "Closing",
  "bankStatement.column.lineCount": "Lines",
  "bankStatement.column.status": "Status",
  "bankStatement.periodRange": "{start} to {end}",
  "bankStatement.status.open": "Open",
  "bankStatement.status.completed": "Completed",
  "bankStatement.status.voided": "Voided",
  "bankStatement.field.number": "Statement number",
  "bankStatement.field.startDate": "Start date",
  "bankStatement.field.endDate": "End date",
  "bankStatement.field.opening": "Opening balance",
  "bankStatement.field.closing": "Closing balance",
  "bankStatement.field.replacesNumber": "Replaces voided number (optional)",
  "bankStatement.field.file": "CSV file",
  "bankStatement.field.csv": "CSV text",
  "bankStatement.numberHint":
    "1–40 printable ASCII characters. A number stays taken for good, even once voided.",
  "bankStatement.amountHint": "For example 1150.00 or -20.5, without grouping or currency signs.",
  "bankStatement.csvHint": "Header: {header}. Choose a file or paste the text.",
  "bankStatement.preview": "Preview",
  "bankStatement.confirm": "Confirm import",
  "bankStatement.previewFirst": "Preview what is on screen before confirming the import.",
  "bankStatement.issues": "This cannot be imported. Correct the following:",
  "bankStatement.lineIssue": "Line {line}: {message}",
  "bankStatement.summary": "{count} lines; deposits {deposits}; withdrawals {withdrawals}",
  "bankStatement.firstLines": "Showing the first {shown} of {count} lines.",
  "bankStatement.lines": "Lines",
  "bankStatement.column.lineNo": "Line",
  "bankStatement.column.date": "Date",
  "bankStatement.column.amount": "Amount",
  "bankStatement.column.reference": "Reference",
  "bankStatement.column.bankRef": "Bank reference",
  "bankStatement.detail": "Statement {number}",
  "bankStatement.replaces": "Replaces voided {number}",
  "bankStatement.pageOf": "Page {page} of {pageCount}",
  "bankStatement.previousPage": "Previous page",
  "bankStatement.nextPage": "Next page",
  "bankStatement.void": "Void",
  "bankStatement.voidQuestion":
    "A voided statement cannot be restored. The same file can be imported again under a new number. Void it?",
  "bankStatement.voidConfirm": "Confirm void",
  "bankStatement.voidCancel": "Cancel",
  "bankStatement.error.account_not_cash": "This is not a cash asset account, or it does not exist.",
  "bankStatement.error.account_inactive": "This account is inactive.",
  "bankStatement.error.account_purpose": "This account is not a general purpose account.",
  "bankStatement.error.currency_scale":
    "The company currency does not have two decimals, so no bank account can be registered.",
  "bankStatement.error.account_taken": "This account is already registered as a bank account.",
  "bankStatement.error.command_reused":
    "This submission clashes with an earlier request. Preview again, then retry.",
  "bankStatement.error.number_format":
    "Use 1–40 printable ASCII characters, not starting with a space.",
  "bankStatement.error.date_format": "Enter a valid date (year-month-day).",
  "bankStatement.error.date_order": "The end date cannot be before the start date.",
  "bankStatement.error.amount_format":
    "Enter an amount with at most two decimals, without grouping or currency signs.",
  "bankStatement.error.amount_total":
    "The opening, closing, deposits or withdrawals exceed the largest amount that can be recorded.",
  "bankStatement.error.balance_mismatch": "The opening plus all lines does not equal the closing.",
  "bankStatement.error.opening_mismatch":
    "The opening differs from the previous statement's closing (for the first statement, from the ledger balance before its start date).",
  "bankStatement.error.statement_gap":
    "The start date does not follow the previous statement's end date; there is a gap.",
  "bankStatement.error.statement_overlap": "The period overlaps the previous statement's.",
  "bankStatement.error.duplicate_file": "This file has already been imported.",
  "bankStatement.error.duplicate_bank_ref":
    "This bank reference is already on another statement of this account.",
  "bankStatement.error.duplicate_number":
    "This number is already used, including by voided statements.",
  "bankStatement.error.line_count": "The file needs 1–2,000 lines below the header.",
  "bankStatement.error.too_large": "The file is larger than 400,000 bytes.",
  "bankStatement.error.csv_header": "The header must be {header}.",
  "bankStatement.error.line_columns":
    "A line needs exactly 5 columns (write amounts without grouping).",
  "bankStatement.error.line_date": "The date must be year-month-day.",
  "bankStatement.error.line_date_range": "The date is outside the statement period.",
  "bankStatement.error.line_amount": "The amount is malformed or zero.",
  "bankStatement.error.line_reference":
    "The reference is over 100 characters or has control characters.",
  "bankStatement.error.line_description":
    "The description is over 200 characters or has control characters.",
  "bankStatement.error.line_bank_ref":
    "The bank reference must be 1–60 printable ASCII characters, not starting with a space.",
  "bankStatement.error.line_bank_ref_repeat": "The bank reference repeats within the file.",
  "bankStatement.error.stale": "The content changed after the preview. Preview again.",
  "bankStatement.error.statement_completed":
    "A completed statement cannot be voided; reopen it first.",
  "bankStatement.error.void_blocked":
    "Only the account's latest statement without live matches or adjustments can be voided.",
  "bankStatement.error.unknown": "The request could not be processed ({reason}).",
} as const;

export type BankKey = keyof typeof bankEn;
