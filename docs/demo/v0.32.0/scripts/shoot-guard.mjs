// Orders the checks around one screenshot so a scene cannot record a shot whose precondition failed at the capture moment.
// settle: wait until stable; check("before the shot"): immediately before the capture; capture; check("after the shot"): immediately after.
// record runs only if every step resolved; any rejection propagates (nothing is swallowed).
export async function guardedShot({ settle, check, capture, record }) {
  await settle();
  await check("before the shot");
  await capture();
  await check("after the shot");
  record();
}
