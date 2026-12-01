// INV-17b AC14 (D803 item 2): each stocktake contract input, with the path's countId, is a 17a
// command. `npm run typecheck` compiles this file; nothing runs it.
import type {
  ApproveInventoryCount,
  CancelInventoryCount,
  RejectInventoryCount,
  SubmitInventoryCount,
} from "../src/application/inventory-count-repository.ts";
import type {
  InventoryCountApproveInput,
  InventoryCountCancelInput,
  InventoryCountRejectInput,
  InventoryCountSubmitInput,
} from "../src/contracts/inventory-counts.ts";

declare const submit: InventoryCountSubmitInput;
declare const approve: InventoryCountApproveInput;
declare const reject: InventoryCountRejectInput;
declare const cancel: InventoryCountCancelInput;
const countId = "count-1";

submit satisfies SubmitInventoryCount;
({ ...approve, countId }) satisfies ApproveInventoryCount;
({ ...reject, countId }) satisfies RejectInventoryCount;
({ ...cancel, countId }) satisfies CancelInventoryCount;

// @ts-expect-error The contract input alone lacks the path's countId.
approve satisfies ApproveInventoryCount;
// @ts-expect-error The approve contract only accepts an acknowledged simulated approval.
({ ...approve, acknowledgeSimulated: false }) satisfies InventoryCountApproveInput;
