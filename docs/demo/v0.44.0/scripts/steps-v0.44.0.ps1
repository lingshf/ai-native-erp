# -StepsFile for slot-run.ps1 (D442 slot): one step that runs the v0.44.0 Demo runner once, from the app tree.
# Invoke the tool tree's slot-run.ps1 by absolute path with the cwd set to the APP tree (cwd equal to -BaseRoot exits 4, SLOT-04); -BaseRoot = the tool tree, which holds this file and the merged scripts. -Root is the app tree
# (a build of the tag target) and is the step's working directory. Port: set ERP_DEMO_PORT to the slot's approved port
# (the same one given to slot-run -Ports); it is never 4173. The account receipt is written to <OutDir>\account-receipt.txt.
param([string] $OutDir, [string] $Root, [string] $BaseRoot)
$port = [int]$env:ERP_DEMO_PORT
if (-not $port -or $port -in 4173, 4392, 4393) { throw "set ERP_DEMO_PORT to the slot's approved port (never 4173, 4392 or 4393)" }
$runner = Join-Path $BaseRoot "docs/demo/v0.44.0/scripts/run-v0.44.0.ps1"
@(@{ name = "demo-v0.44.0"; dir = $Root; file = "pwsh"; args = "-NoProfile -File `"$runner`" -Shots `"$(Join-Path $OutDir 'shots')`" -Port $port"; env = @{} })
